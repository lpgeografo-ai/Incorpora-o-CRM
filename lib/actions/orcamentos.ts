'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil } from '@/lib/perfil'
import { lerParametros } from '@/lib/dados'
import { ehReforma, type Finalidade, type Linha } from '@/lib/dominio/constantes'
import {
  calcularOrcamento, cronogramaSugerido, intervaloVA, percentuaisPadrao, validarCronograma,
  type Adicional, type Area, type BdiComponentes, type Executor, type Faixa,
} from '@/lib/dominio/orcamento'
import { erro, type Resultado } from './form'

export type DadosEditor = {
  mes_ref_cub: string; tipologia: string; padrao: string; desonerado: boolean; cub_valor_m2: number
  executor: Executor; bdi_pct: number; bdi_componentes: BdiComponentes
  valor_terreno: number; valor_avaliacao: number | null
  prazo_meses: number; pct_pre_executado: number; descricao_pre_executado: string | null
  justificativas: string | null; observacoes: string | null
  areas: Area[]; percentuais: number[]; justificativasItens: (string | null)[]
  adicionais: Adicional[]; cronograma: number[]
}

async function faixas(supabase: Awaited<ReturnType<typeof createClient>>): Promise<Faixa[]> {
  const { data } = await supabase.from('servicos_pci').select('item, servico, incidencia_min_pct, incidencia_max_pct').order('item')
  return (data ?? []).map((s) => ({ item: s.item, servico: s.servico, min: Number(s.incidencia_min_pct), max: Number(s.incidencia_max_pct) }))
}

// Recalcula no servidor (não confia nos totais vindos da tela) e grava tudo de uma vez.
async function gravar(supabase: Awaited<ReturnType<typeof createClient>>, id: string, d: DadosEditor, p: { finalidade: Finalidade; linha_recurso: Linha }) {
  const [fx, par] = await Promise.all([faixas(supabase), lerParametros()])
  const r = calcularOrcamento({
    cubValorM2: d.cub_valor_m2, areas: d.areas, percentuais: d.percentuais, faixas: fx, bdiPct: d.bdi_pct, executor: d.executor,
    adicionais: d.adicionais, valorTerreno: d.valor_terreno, valorAvaliacao: d.valor_avaliacao, finalidade: p.finalidade, linha: p.linha_recurso,
    tetosBdi: { construtora: Number(par.bdi_max_construtora_pct), autonomo: Number(par.bdi_max_autonomo_pct) },
  })
  const { error } = await supabase.rpc('salvar_orcamento', {
    p_id: id,
    p_dados: {
      ...d, area_equivalente_m2: r.areaEquivalente, custo_servicos: r.custoServicos, valor_bdi: r.valorBdi, custo_com_bdi: r.custoComBdi,
      total_adicionais: r.totalAdicionais, custo_total_producao: r.custoTotalProducao, custo_m2: r.custoObraM2,
      prazo_meses: d.cronograma.length - 1,
      itens: fx.map((f, i) => ({ item: f.item, percentual: d.percentuais[i] ?? 0, valor: r.valoresItens[i] ?? 0, justificativa: d.justificativasItens[i] ?? null })),
      adicionais: d.adicionais.filter((a) => a.descricao.trim()),
      areas: d.areas.filter((a) => a.categoria.trim()),
    },
  })
  if (error) throw new Error(error.message)
  return r
}

export async function novaVersao(projetoId: string): Promise<Resultado> {
  const perfil = await exigirPerfil()
  const supabase = await createClient()
  const { data: p } = await supabase.from('projetos')
    .select('id, finalidade, linha_recurso, tipologia, padrao, area_construida_total_m2, valor_terreno, valor_avaliacao, valor_imovel_proposto')
    .eq('id', projetoId).single()
  if (!p) return { ok: false, mensagem: 'Projeto não encontrado.' }
  const { data: ult } = await supabase.from('orcamentos').select('*, orcamento_areas(*), orcamento_itens(*), orcamento_adicionais(*), cronograma_etapas(*)')
    .eq('projeto_id', projetoId).order('versao', { ascending: false }).limit(1).maybeSingle()

  let dados: DadosEditor
  if (ult) {
    type Filhos = { orcamento_areas: Area[]; orcamento_itens: { item: number; percentual: number; justificativa: string | null }[]; orcamento_adicionais: (Adicional & { ordem: number })[]; cronograma_etapas: { etapa: number; pct_acumulado: number }[] }
    const u = ult as typeof ult & Filhos
    const itens: Filhos['orcamento_itens'] = [...u.orcamento_itens].sort((a, b) => a.item - b.item)
    dados = {
      mes_ref_cub: u.mes_ref_cub, tipologia: u.tipologia, padrao: u.padrao, desonerado: u.desonerado, cub_valor_m2: Number(u.cub_valor_m2),
      executor: u.executor, bdi_pct: Number(u.bdi_pct), bdi_componentes: u.bdi_componentes, valor_terreno: Number(u.valor_terreno),
      valor_avaliacao: u.valor_avaliacao == null ? null : Number(u.valor_avaliacao), prazo_meses: u.prazo_meses ?? 12,
      pct_pre_executado: Number(u.pct_pre_executado), descricao_pre_executado: u.descricao_pre_executado, justificativas: u.justificativas, observacoes: u.observacoes,
      areas: u.orcamento_areas.map((a: Area) => ({ categoria: a.categoria, area_real_m2: Number(a.area_real_m2), coeficiente: Number(a.coeficiente) })),
      percentuais: itens.map((i) => Number(i.percentual)), justificativasItens: itens.map((i) => i.justificativa),
      adicionais: [...(u.orcamento_adicionais as Filhos['orcamento_adicionais'])].sort((a, b) => a.ordem - b.ordem).map((a) => ({ descricao: a.descricao, valor: Number(a.valor) })),
      cronograma: [...(u.cronograma_etapas as Filhos['cronograma_etapas'])].sort((a, b) => a.etapa - b.etapa).map((e) => Number(e.pct_acumulado)),
    }
  } else {
    const par = await lerParametros()
    const tipologia = p.tipologia ?? 'R1'
    const padrao = p.padrao ?? 'normal'
    const { data: cub } = await supabase.from('cub_sp').select('mes_ref, valor_m2').eq('tipo', tipologia).eq('padrao', padrao)
      .eq('desonerado', par.cub_desonerado_padrao).order('mes_ref', { ascending: false }).limit(1).maybeSingle()
    if (!cub) return { ok: false, mensagem: `Não há CUB ${tipologia}-${padrao} cadastrado. Importe a tabela CUB-SP primeiro.` }
    const fx = await faixas(supabase)
    const va = Number(p.valor_avaliacao ?? p.valor_imovel_proposto ?? 0)
    const { data: curva } = await supabase.from('curvas_referencia').select('acumulado_pct').eq('intervalo', intervaloVA(va)).eq('velocidade', 'normal').maybeSingle()
    const prazo = ehReforma(p.finalidade as Finalidade) ? 6 : 12
    dados = {
      mes_ref_cub: cub.mes_ref, tipologia, padrao, desonerado: par.cub_desonerado_padrao, cub_valor_m2: Number(cub.valor_m2),
      executor: 'construtora', bdi_pct: Number(par.bdi_padrao_pct), bdi_componentes: { ac: 3, al: 0, sr: 1.5, df: 1, l: 4.5, i: 6.15 },
      valor_terreno: Number(p.valor_terreno ?? 0), valor_avaliacao: va || null, prazo_meses: prazo, pct_pre_executado: 0,
      descricao_pre_executado: null, justificativas: null, observacoes: null,
      areas: [{ categoria: 'Área privativa (padrão do CUB)', area_real_m2: Number(p.area_construida_total_m2 ?? 0), coeficiente: 1 }],
      percentuais: percentuaisPadrao(fx), justificativasItens: fx.map(() => null), adicionais: [],
      cronograma: cronogramaSugerido((curva?.acumulado_pct ?? []).map(Number), prazo, 0, p.finalidade === 'reforma_garantia' ? 20 : 5),
    }
  }

  const { data: novo, error } = await supabase.from('orcamentos').insert({
    projeto_id: projetoId, versao: (ult?.versao ?? 0) + 1, mes_ref_cub: dados.mes_ref_cub, tipologia: dados.tipologia, padrao: dados.padrao,
    desonerado: dados.desonerado, cub_valor_m2: dados.cub_valor_m2, criado_por: perfil.id,
  }).select('id').single()
  if (error) return erro(error.message)
  try { await gravar(supabase, novo.id, dados, p as { finalidade: Finalidade; linha_recurso: Linha }) } catch (e) { return erro(e) }
  revalidatePath('/orcamentos'); revalidatePath(`/projetos/${projetoId}`)
  redirect(`/orcamentos/${novo.id}`)
}

export async function salvarOrcamento(id: string, d: DadosEditor): Promise<Resultado> {
  await exigirPerfil()
  const supabase = await createClient()
  const { data: o } = await supabase.from('orcamentos').select('projeto_id, projetos(finalidade, linha_recurso)').eq('id', id).single()
  if (!o) return { ok: false, mensagem: 'Orçamento não encontrado.' }
  try {
    await gravar(supabase, id, d, (o as unknown as { projetos: { finalidade: Finalidade; linha_recurso: Linha } }).projetos)
  } catch (e) { return erro(e) }
  revalidatePath(`/orcamentos/${id}`); revalidatePath('/orcamentos')
  return { ok: true, mensagem: 'Orçamento salvo.' }
}

// Finaliza a versão: só sem erros e com justificativa para serviços fora da faixa.
export async function finalizarOrcamento(id: string, d: DadosEditor): Promise<Resultado> {
  const r0 = await salvarOrcamento(id, d)
  if (!r0?.ok) return r0
  const supabase = await createClient()
  const { data: o } = await supabase.from('orcamentos').select('projeto_id, projetos(finalidade, linha_recurso, antecipacao)').eq('id', id).single()
  const pj = (o as unknown as { projetos: { finalidade: Finalidade; linha_recurso: Linha; antecipacao: boolean } }).projetos
  const [fx, par] = await Promise.all([faixas(supabase), lerParametros()])
  const r = calcularOrcamento({
    cubValorM2: d.cub_valor_m2, areas: d.areas, percentuais: d.percentuais, faixas: fx, bdiPct: d.bdi_pct, executor: d.executor,
    adicionais: d.adicionais, valorTerreno: d.valor_terreno, valorAvaliacao: d.valor_avaliacao, finalidade: pj.finalidade, linha: pj.linha_recurso,
    tetosBdi: { construtora: Number(par.bdi_max_construtora_pct), autonomo: Number(par.bdi_max_autonomo_pct) },
  })
  const erros = [...r.avisos, ...validarCronograma(d.cronograma, { finalidade: pj.finalidade, linha: pj.linha_recurso, antecipacao: pj.antecipacao })].filter((a) => a.tom === 'erro')
  if (erros.length) return { ok: false, mensagem: `Corrija antes de finalizar: ${erros.map((e) => e.texto).join(' ')}` }
  const semJust = r.foraDaFaixa.filter((i) => !d.justificativasItens[i]?.trim() && !d.justificativas?.trim())
  if (semJust.length) return { ok: false, mensagem: 'Escreva a justificativa dos serviços fora da faixa de incidência.' }

  await supabase.from('orcamentos').update({ status: 'substituido' }).eq('projeto_id', o!.projeto_id).eq('status', 'finalizado')
  const { error } = await supabase.from('orcamentos').update({ status: 'finalizado', finalizado_em: new Date().toISOString() }).eq('id', id)
  if (error) return erro(error.message)
  await supabase.from('projetos').update({ valor_avaliacao: d.valor_avaliacao }).eq('id', o!.projeto_id)
  revalidatePath(`/orcamentos/${id}`); revalidatePath('/orcamentos'); revalidatePath(`/projetos/${o!.projeto_id}`)
  return { ok: true, mensagem: 'Versão finalizada. Para alterar, crie uma nova versão.' }
}

export async function excluirRascunho(id: string): Promise<Resultado> {
  await exigirPerfil()
  const supabase = await createClient()
  const { error } = await supabase.from('orcamentos').delete().eq('id', id).eq('status', 'rascunho')
  if (error) return erro(error.message)
  revalidatePath('/orcamentos')
  return { ok: true, mensagem: 'Rascunho excluído.' }
}
