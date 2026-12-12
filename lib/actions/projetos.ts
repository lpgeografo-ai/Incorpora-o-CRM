'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil } from '@/lib/perfil'
import { lerParametros, paramsSimulador } from '@/lib/dados'
import { tarefasDaEtapa, geraChecklist } from '@/lib/dominio/automacoes'
import { codigosChecklist, nomeCertidaoEstadoCivil } from '@/lib/dominio/checklist'
import { ETAPA_ROTULO, ehEtapa, ehReforma, type Etapa, type Finalidade } from '@/lib/dominio/constantes'
import { hojeBrasil, somarDias, somarMeses } from '@/lib/dominio/datas'
import { motivoInovador } from '@/lib/dominio/sistemas'
import { simular, type EntradaSimulacao } from '@/lib/dominio/simulador'
import { ITENS_PRE_ANALISE } from '@/lib/dominio/preAnalise'
import { ITENS_TECNICOS } from '@/lib/dominio/checklistTecnico'
import { booleano, data, erro, inteiro, numero, texto, type Resultado } from './form'

const recarregar = (id: string) => { revalidatePath(`/projetos/${id}`); revalidatePath('/projetos'); revalidatePath('/painel') }

// Regras da Caixa que o banco também garante (mensagem amigável antes do CHECK).
function validarRegras(finalidade: Finalidade, linha: string, antecipacao: boolean): string | null {
  if (finalidade === 'conclusao' && linha === 'sbpe') return 'Conclusão de obra só é financiada com FGTS.'
  if (finalidade === 'reforma_garantia' && linha !== 'sbpe') return 'Reforma Casa com Garantia de Imóvel é só SBPE.'
  if (antecipacao && (linha !== 'sbpe' || !['construcao_terreno_proprio', 'aquisicao_terreno_construcao', 'reforma_garantia'].includes(finalidade)))
    return 'Antecipação de recursos só existe no SBPE (construção, aquisição + construção e Reforma Casa com Garantia).'
  return null
}

export async function criarProjeto(_prev: Resultado, fd: FormData): Promise<Resultado> {
  const perfil = await exigirPerfil()
  const clienteId = texto(fd, 'cliente_id')
  if (!clienteId) return { ok: false, mensagem: 'Escolha o cliente.' }
  const finalidade = (texto(fd, 'finalidade') ?? 'construcao_terreno_proprio') as Finalidade
  const linha = texto(fd, 'linha_recurso') ?? 'sbpe'
  const regra = validarRegras(finalidade, linha, false)
  if (regra) return { ok: false, mensagem: regra }
  const supabase = await createClient()
  const { data: row, error } = await supabase.from('projetos').insert({
    cliente_id: clienteId, titulo: texto(fd, 'titulo'), finalidade, linha_recurso: linha,
    valor_imovel_proposto: numero(fd, 'valor_imovel_proposto'), responsavel_id: texto(fd, 'responsavel_id') ?? perfil.id,
    proximo_passo: 'Agendar primeira reunião', proximo_passo_em: somarDias(hojeBrasil(), 2), criado_por: perfil.id,
  }).select('id').single()
  if (error) return erro(error.message)
  await supabase.from('interacoes').insert({ cliente_id: clienteId, projeto_id: row.id, tipo: 'sistema', descricao: 'Projeto criado.' })
  revalidatePath('/projetos')
  redirect(`/projetos/${row.id}`)
}

export async function atualizarProjeto(_prev: Resultado, fd: FormData): Promise<Resultado> {
  await exigirPerfil()
  const id = texto(fd, 'id')!
  const finalidade = texto(fd, 'finalidade') as Finalidade
  const linha = texto(fd, 'linha_recurso') ?? 'sbpe'
  const antecipacao = booleano(fd, 'antecipacao')
  const regra = validarRegras(finalidade, linha, antecipacao)
  if (regra) return { ok: false, mensagem: regra }
  const pavimentos = Math.min(4, Math.max(1, inteiro(fd, 'pavimentos') ?? 1))
  const sistema = texto(fd, 'sistema_construtivo')
  const usaEps = booleano(fd, 'usa_eps')
  const supabase = await createClient()
  const { error } = await supabase.from('projetos').update({
    titulo: texto(fd, 'titulo'), finalidade, linha_recurso: linha, antecipacao,
    valor_imovel_proposto: numero(fd, 'valor_imovel_proposto'), valor_terreno: numero(fd, 'valor_terreno'),
    responsavel_id: texto(fd, 'responsavel_id'), rtp_id: texto(fd, 'rtp_id'), rte_id: texto(fd, 'rte_id'), sistema_construtivo: sistema, pavimentos, usa_eps: usaEps,
    eps_fornecedor: texto(fd, 'eps_fornecedor'),
    sistema_inovador: booleano(fd, 'sistema_inovador') || !!motivoInovador(sistema, pavimentos, usaEps),
    datec_nome: texto(fd, 'datec_nome'), datec_numero: texto(fd, 'datec_numero'),
    datec_validade: data(fd, 'datec_validade'), datec_detentor: texto(fd, 'datec_detentor'),
    proximo_passo: texto(fd, 'proximo_passo'), proximo_passo_em: data(fd, 'proximo_passo_em'),
    motivo_cancelamento: texto(fd, 'motivo_cancelamento'), observacoes: texto(fd, 'observacoes'),
  }).eq('id', id)
  if (error) return erro(error.message)
  recarregar(id)
  return { ok: true, mensagem: 'Projeto salvo.' }
}

// Gera os itens que faltam no checklist (idempotente).
export async function gerarChecklist(projetoId: string): Promise<number> {
  await exigirPerfil()
  const supabase = await createClient()
  const { data: p } = await supabase.from('projetos')
    .select('id, cliente_id, finalidade, sistema_construtivo, pavimentos, usa_eps, sistema_inovador, clientes(estado_civil, conjuge_nome, fgts_saldo, conjuge_fgts_saldo)')
    .eq('id', projetoId).single()
  if (!p) return 0
  const c = (p as unknown as { clientes: { estado_civil: string | null; conjuge_nome: string | null; fgts_saldo: number | null; conjuge_fgts_saldo: number | null } }).clientes
  const codigos = codigosChecklist({
    finalidade: p.finalidade as Finalidade,
    estadoCivil: (c?.estado_civil ?? null) as never,
    temConjuge: !!c?.conjuge_nome,
    temFgts: (c?.fgts_saldo ?? 0) > 0,
    conjugeTemFgts: (c?.conjuge_fgts_saldo ?? 0) > 0,
    inovador: p.sistema_inovador || !!motivoInovador(p.sistema_construtivo, p.pavimentos, p.usa_eps),
  })
  const { data: existentes } = await supabase.from('documentos').select('tipo').eq('projeto_id', projetoId)
  const ja = new Set((existentes ?? []).map((d) => d.tipo))
  const novos = codigos.filter((k) => !ja.has(k)).map((tipo) => ({
    projeto_id: projetoId, cliente_id: p.cliente_id, tipo,
    descricao: tipo === 'certidao_estado_civil' ? nomeCertidaoEstadoCivil((c?.estado_civil ?? null) as never) : null,
  }))
  if (novos.length) {
    const { error } = await supabase.from('documentos').insert(novos)
    if (error) throw new Error(error.message)
  }
  recarregar(projetoId)
  return novos.length
}

export async function mudarEtapa(projetoId: string, nova: string, motivo?: string): Promise<Resultado> {
  const perfil = await exigirPerfil()
  if (!ehEtapa(nova)) return { ok: false, mensagem: 'Etapa inválida.' }
  const supabase = await createClient()
  const { data: p } = await supabase.from('projetos').select('id, cliente_id, etapa, finalidade, responsavel_id').eq('id', projetoId).single()
  if (!p) return { ok: false, mensagem: 'Projeto não encontrado.' }
  if (p.etapa === nova) return { ok: true, mensagem: '' }

  // O trigger do banco carimba a data e registra a mudança no histórico.
  const { error } = await supabase.from('projetos').update({
    etapa: nova, ...(nova === 'cancelado' ? { motivo_cancelamento: motivo || 'Outro' } : {}),
  }).eq('id', projetoId)
  if (error) return erro(error.message)

  const { data: orc } = await supabase.from('orcamentos').select('prazo_meses').eq('projeto_id', projetoId).order('versao', { ascending: false }).limit(1).maybeSingle()
  const prazoObra = orc?.prazo_meses ?? (ehReforma(p.finalidade as Finalidade) ? 6 : 12)
  const hoje = hojeBrasil()
  const tarefas = tarefasDaEtapa(nova as Etapa, { finalidade: p.finalidade as Finalidade, prazoObraMeses: prazoObra })
  if (tarefas.length) {
    await supabase.from('tarefas').insert(tarefas.map((t) => ({
      titulo: t.titulo, projeto_id: projetoId, cliente_id: p.cliente_id, vencimento: somarDias(hoje, t.emDias),
      responsavel_id: p.responsavel_id ?? perfil.id, automatica: true,
    })))
  }
  const feitos = tarefas.length ? [`${tarefas.length} tarefa(s)`] : []
  if (geraChecklist(nova as Etapa)) {
    const n = await gerarChecklist(projetoId)
    if (n) feitos.push(`checklist com ${n} documento(s)`)
  }
  recarregar(projetoId)
  revalidatePath('/tarefas')
  return { ok: true, mensagem: feitos.length ? `${ETAPA_ROTULO[nova]}: criado(s) ${feitos.join(' e ')}.` : `Projeto em ${ETAPA_ROTULO[nova]}.` }
}

export async function salvarPreAnalise(_prev: Resultado, fd: FormData): Promise<Resultado> {
  await exigirPerfil()
  const id = texto(fd, 'id')!
  const respostas = Object.fromEntries(ITENS_PRE_ANALISE.map(([k]) => [k, texto(fd, k) ?? '']))
  const supabase = await createClient()
  const { error } = await supabase.from('projetos').update({ pre_analise: respostas }).eq('id', id)
  if (error) return erro(error.message)
  recarregar(id)
  return { ok: true, mensagem: 'Pré-análise salva.' }
}

export async function salvarChecklistTecnico(_prev: Resultado, fd: FormData): Promise<Resultado> {
  await exigirPerfil()
  const id = texto(fd, 'id')!
  const respostas = Object.fromEntries(ITENS_TECNICOS.map((i) => [i.codigo, texto(fd, i.codigo) ?? '']).filter(([, v]) => v))
  const supabase = await createClient()
  const { error } = await supabase.from('projetos').update({ checklist_tecnico: respostas }).eq('id', id)
  if (error) return erro(error.message)
  recarregar(id)
  return { ok: true, mensagem: 'Conferência técnica salva.' }
}

export async function salvarSimulacao(projetoId: string, entrada: EntradaSimulacao): Promise<Resultado> {
  await exigirPerfil()
  const r = simular(entrada, paramsSimulador(await lerParametros()))
  const supabase = await createClient()
  const { data: p } = await supabase.from('projetos').select('cliente_id').eq('id', projetoId).single()
  const { error } = await supabase.from('projetos').update({
    simulacao: { entrada, resultado: r, salva_em: new Date().toISOString() }, valor_financiamento: Math.round(r.financiavel * 100) / 100,
  }).eq('id', projetoId)
  if (error) return erro(error.message)
  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  await supabase.from('interacoes').insert({
    cliente_id: p?.cliente_id, projeto_id: projetoId, tipo: 'sistema',
    descricao: `Simulação ${entrada.sistema}: ${fmt(r.financiavel)} em ${r.prazoEfetivo} meses, 1ª parcela ${fmt(r.primeiraParcela)}, renda ${fmt(entrada.renda)}, taxa ${entrada.taxaAnualPct}% a.a.`,
  })
  recarregar(projetoId)
  return { ok: true, mensagem: 'Simulação salva no projeto e no histórico.' }
}

// ---------------------------------------------------------------- documentos
export async function atualizarDocumento(id: string, campos: { status?: string; validade?: string | null }): Promise<Resultado> {
  await exigirPerfil()
  const supabase = await createClient()
  const { data: d } = await supabase.from('documentos').select('projeto_id, tipo, validade, tipos_documento(validade_dias)').eq('id', id).single()
  if (!d) return { ok: false, mensagem: 'Documento não encontrado.' }
  const dias = (d as unknown as { tipos_documento: { validade_dias: number | null } | null }).tipos_documento?.validade_dias
  const upd: Record<string, unknown> = { ...campos }
  // Ao receber, preenche a validade padrão do tipo (certidões 30 dias, alvará 1 ano).
  if (campos.status && campos.status !== 'pendente' && !d.validade && campos.validade === undefined && dias) upd.validade = somarDias(hojeBrasil(), dias)
  const { error } = await supabase.from('documentos').update(upd).eq('id', id)
  if (error) return erro(error.message)
  if (d.projeto_id) recarregar(d.projeto_id)
  return { ok: true, mensagem: '' }
}

export async function enviarArquivo(fd: FormData): Promise<Resultado> {
  const perfil = await exigirPerfil()
  const id = texto(fd, 'id')!
  const arquivo = fd.get('arquivo')
  if (!(arquivo instanceof File) || arquivo.size === 0) return { ok: false, mensagem: 'Escolha um arquivo.' }
  if (arquivo.size > 20 * 1024 * 1024) return { ok: false, mensagem: 'Arquivo acima de 20 MB.' }
  const supabase = await createClient()
  const { data: d } = await supabase.from('documentos').select('projeto_id, status, validade, tipos_documento(validade_dias)').eq('id', id).single()
  if (!d) return { ok: false, mensagem: 'Documento não encontrado.' }
  const nomeSeguro = arquivo.name.normalize('NFD').replace(/[^\w.-]+/g, '_').slice(-80)
  const caminho = `${d.projeto_id}/${id}/${Date.now()}-${nomeSeguro}`
  const { error: eUp } = await supabase.storage.from('documentos').upload(caminho, arquivo, { contentType: arquivo.type || undefined })
  if (eUp) return erro(eUp.message)
  const dias = (d as unknown as { tipos_documento: { validade_dias: number | null } | null }).tipos_documento?.validade_dias
  const { error } = await supabase.from('documentos').update({
    storage_path: caminho, nome_arquivo: arquivo.name, tamanho_bytes: arquivo.size, enviado_por: perfil.id,
    ...(d.status === 'pendente' ? { status: 'recebido' } : {}),
    ...(!d.validade && dias ? { validade: somarDias(hojeBrasil(), dias) } : {}),
  }).eq('id', id)
  if (error) return erro(error.message)
  if (d.projeto_id) recarregar(d.projeto_id)
  return { ok: true, mensagem: 'Arquivo enviado.' }
}

export async function linkArquivo(id: string): Promise<string | null> {
  await exigirPerfil()
  const supabase = await createClient()
  const { data: d } = await supabase.from('documentos').select('storage_path').eq('id', id).single()
  if (!d?.storage_path) return null
  const { data } = await supabase.storage.from('documentos').createSignedUrl(d.storage_path, 300)
  return data?.signedUrl ?? null
}

export async function atualizarChecklist(projetoId: string): Promise<Resultado> {
  try {
    const n = await gerarChecklist(projetoId)
    return { ok: true, mensagem: n ? `${n} documento(s) adicionado(s).` : 'O checklist já está completo para os dados atuais.' }
  } catch (e) { return erro(e) }
}

// ---------------------------------------------------------------- honorários
export async function lancarHonorario(_prev: Resultado, fd: FormData): Promise<Resultado> {
  await exigirPerfil()
  const projetoId = texto(fd, 'projeto_id')!
  const total = numero(fd, 'valor_total')
  const n = Math.min(60, Math.max(1, inteiro(fd, 'parcelas') ?? 1))
  const primeiro = data(fd, 'vencimento') ?? hojeBrasil()
  if (!total || total <= 0) return { ok: false, mensagem: 'Informe o valor total.' }
  const centavos = Math.round(total * 100)
  const base = Math.floor(centavos / n)
  const linhas = Array.from({ length: n }, (_, k) => ({
    projeto_id: projetoId, servico: texto(fd, 'servico') ?? 'Outro', parcela: k + 1, total_parcelas: n,
    // a última parcela absorve os centavos da divisão
    valor: (k === n - 1 ? centavos - base * (n - 1) : base) / 100, vencimento: somarMeses(primeiro, k),
  }))
  const supabase = await createClient()
  const { error } = await supabase.from('honorarios').insert(linhas)
  if (error) return erro(error.message)
  recarregar(projetoId); revalidatePath('/financeiro')
  return { ok: true, mensagem: `${n} parcela(s) lançada(s).` }
}

export async function marcarRecebido(id: string, recebido: boolean): Promise<Resultado> {
  await exigirPerfil()
  const supabase = await createClient()
  const { data: h, error } = await supabase.from('honorarios').update({ recebido_em: recebido ? hojeBrasil() : null }).eq('id', id).select('projeto_id').single()
  if (error) return erro(error.message)
  recarregar(h.projeto_id); revalidatePath('/financeiro')
  return { ok: true, mensagem: '' }
}

export async function excluirHonorario(id: string): Promise<Resultado> {
  await exigirPerfil()
  const supabase = await createClient()
  const { data: h, error } = await supabase.from('honorarios').delete().eq('id', id).select('projeto_id').single()
  if (error) return erro(error.message)
  recarregar(h.projeto_id); revalidatePath('/financeiro')
  return { ok: true, mensagem: '' }
}
