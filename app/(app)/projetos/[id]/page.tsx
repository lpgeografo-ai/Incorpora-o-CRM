import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { lerEquipe, lerParametros, nomePorId } from '@/lib/dados'
import { ETAPA_ROTULO, FINALIDADES, LINHAS } from '@/lib/dominio/constantes'
import { brl0 } from '@/lib/dominio/formato'
import { idadeAnos, hojeBrasil, diasAte } from '@/lib/dominio/datas'
import { resumoPreAnalise } from '@/lib/dominio/preAnalise'
import type { Cliente, Documento, Honorario, Interacao, Projeto, Tarefa, TipoDocumento } from '@/lib/tipos'
import Historico from '../../../_components/crm/Historico'
import ListaTarefas from '../../../_components/crm/ListaTarefas'
import NovaTarefa from '../../../_components/crm/NovaTarefa'
import { PageHeader, Secao, Tag } from '../../../_components/ui'
import ResumoForm from './ResumoForm'
import PreAnaliseForm from './PreAnaliseForm'
import Simulador from './Simulador'
import Documentos from './Documentos'
import Honorarios from './Honorarios'
import Tecnico from './Tecnico'

const ABAS = [['resumo', 'Resumo'], ['pre', 'Pré-análise'], ['simulacao', 'Simulação'], ['tecnico', 'Orçamento e técnica'], ['documentos', 'Documentos'], ['tarefas', 'Tarefas'], ['honorarios', 'Honorários'], ['historico', 'Histórico']] as const

export default async function ProjetoPage({ params, searchParams }: PageProps<'/projetos/[id]'>) {
  const { id } = await params
  const abaParam = String((await searchParams).aba ?? 'resumo')
  const aba = ABAS.some(([k]) => k === abaParam) ? abaParam : 'resumo'
  const supabase = await createClient()
  const [{ data: projeto }, { data: docs }, equipe, parametros, { data: rts }] = await Promise.all([
    supabase.from('projetos').select('*, clientes(*)').eq('id', id).maybeSingle(),
    supabase.from('documentos').select('*').eq('projeto_id', id),
    lerEquipe(),
    lerParametros(),
    supabase.from('responsaveis_tecnicos').select('id, nome, conselho, registro').eq('ativo', true).order('nome'),
  ])
  if (!projeto) notFound()
  const { clientes, ...resto } = projeto as Projeto & { clientes: Cliente }
  const p = resto as Projeto
  const c = clientes
  const documentos = (docs ?? []) as Documento[]
  const entregues = documentos.filter((d) => d.status !== 'pendente').length
  const nomes = nomePorId(equipe)
  const pre = resumoPreAnalise(p.pre_analise ?? {})
  const titulo = p.titulo ?? `Projeto P-${p.codigo}`

  return (
    <>
      <div className="mb-1 text-[13px] text-ink-soft">
        <Link href="/projetos" className="text-accent">Projetos</Link> / <Link href={`/clientes/${c.id}`} className="text-accent">{c.nome}</Link> /
      </div>
      <PageHeader
        title={titulo}
        subtitle={[FINALIDADES[p.finalidade], LINHAS[p.linha_recurso], c.municipio, p.valor_imovel_proposto ? `VA ${brl0(p.valor_imovel_proposto)}` : null].filter(Boolean).join(' · ')}
        actions={<div className="flex flex-wrap gap-1.5">
          <Tag tom={p.etapa === 'cancelado' ? 'neutro' : 'info'}>{ETAPA_ROTULO[p.etapa]}</Tag>
          {documentos.length > 0 && <Tag tom={entregues === documentos.length ? 'ok' : 'atencao'}>Docs {entregues}/{documentos.length}</Tag>}
          {pre.nao > 0 && <Tag tom="erro">Pré-análise: {pre.nao} pendência(s)</Tag>}
        </div>}
      />
      <nav className="mb-4 flex flex-wrap gap-1.5">
        {ABAS.map(([k, l]) => (
          <Link key={k} href={`/projetos/${id}?aba=${k}`} scroll={false}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] ${aba === k ? 'border-accent bg-accent font-semibold text-white' : 'border-line bg-surface text-ink hover:bg-bg'}`}>{l}</Link>
        ))}
      </nav>

      {aba === 'resumo' && <ResumoForm p={p} equipe={equipe.map((e) => ({ id: e.id, nome: e.nome }))} rts={(rts ?? []).map((r) => ({ id: r.id, nome: `${r.nome} (${r.conselho} ${r.registro})` }))} />}
      {aba === 'pre' && <PreAnaliseForm p={p} />}
      {aba === 'simulacao' && (
        <Simulador
          projetoId={p.id}
          linha={p.linha_recurso}
          salva={p.simulacao as never}
          padrao={{
            renda: (c.renda_mensal ?? 0) + (c.conjuge_renda_mensal ?? 0),
            idade: Math.max(idadeAnos(c.data_nascimento), idadeAnos(c.conjuge_nascimento)),
            valorImovel: p.valor_imovel_proposto ?? 0,
            recursosProprios: 0,
            fgts: (c.fgts_saldo ?? 0) + (c.conjuge_fgts_saldo ?? 0),
            sistema: 'SAC',
            prazoMeses: parametros.prazo_amortizacao_max_meses,
            prazoObraMeses: p.finalidade === 'reforma' || p.finalidade === 'reforma_garantia' ? 6 : 12,
            taxaAnualPct: Number({ sbpe: parametros.taxa_sbpe_aa, fgts: parametros.taxa_fgts_aa, mcmv: parametros.taxa_mcmv_aa }[p.linha_recurso] ?? 0),
          }}
          parametros={{
            comprometimentoPct: Number(parametros.comprometimento_renda_pct), cotaMaxPct: Number(parametros.cota_max_pct),
            prazoMinMeses: parametros.prazo_amortizacao_min_meses, prazoMaxMeses: parametros.prazo_amortizacao_max_meses,
            idadeMaisPrazosMaxMeses: parametros.idade_mais_prazos_max_meses,
          }}
        />
      )}
      {aba === 'tecnico' && <AbaTecnico projetoId={p.id} linha={p.linha_recurso} respostas={p.checklist_tecnico ?? {}} />}
      {aba === 'documentos' && <AbaDocumentos projetoId={p.id} documentos={documentos} />}
      {aba === 'tarefas' && <AbaTarefas projetoId={p.id} nomes={nomes} equipe={equipe.map((e) => ({ id: e.id, nome: e.nome }))} />}
      {aba === 'honorarios' && <AbaHonorarios projetoId={p.id} />}
      {aba === 'historico' && <AbaHistorico projetoId={p.id} clienteId={c.id} nomes={nomes} />}
    </>
  )
}

async function AbaTecnico({ projetoId, linha, respostas }: { projetoId: string; linha: Projeto['linha_recurso']; respostas: Record<string, string> }) {
  const supabase = await createClient()
  const { data } = await supabase.from('orcamentos').select('id, versao, status, custo_total_producao, prazo_meses').eq('projeto_id', projetoId).order('versao', { ascending: false })
  return <Tecnico projetoId={projetoId} linha={linha} respostas={respostas} versoes={data ?? []} />
}

async function AbaDocumentos({ projetoId, documentos }: { projetoId: string; documentos: Documento[] }) {
  const supabase = await createClient()
  const { data: tipos } = await supabase.from('tipos_documento').select('codigo, nome, grupo, validade_dias, ordem')
  const hoje = hojeBrasil()
  return <Documentos projetoId={projetoId} documentos={documentos} tipos={(tipos ?? []) as TipoDocumento[]} diasPara={Object.fromEntries(documentos.map((d) => [d.id, diasAte(d.validade, hoje)]))} />
}

async function AbaTarefas({ projetoId, nomes, equipe }: { projetoId: string; nomes: Record<string, string>; equipe: { id: string; nome: string }[] }) {
  const supabase = await createClient()
  const { data } = await supabase.from('tarefas').select('*').eq('projeto_id', projetoId).order('concluida_em', { nullsFirst: true }).order('vencimento')
  const ts = (data ?? []) as Tarefa[]
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Secao titulo="Tarefas do projeto" extra={`${ts.filter((t) => !t.concluida_em).length} abertas`}><ListaTarefas tarefas={ts} nomes={nomes} /></Secao>
      <Secao titulo="Nova tarefa">
        <NovaTarefa projetoId={projetoId} equipe={equipe} />
        <p className="mt-2 text-[13px] text-ink-soft">Automáticas por etapa: pré-análise (Simulação), lista de documentos, cobrança da Caixa, ART/alvará/assinatura (Contrato), adesivo, CNO e uma PLS por mês (Em obra), habite-se, CND e averbação (Concluído).</p>
      </Secao>
    </div>
  )
}

async function AbaHonorarios({ projetoId }: { projetoId: string }) {
  const supabase = await createClient()
  const { data } = await supabase.from('honorarios').select('*').eq('projeto_id', projetoId).order('vencimento')
  return <Honorarios projetoId={projetoId} itens={(data ?? []) as Honorario[]} hoje={hojeBrasil()} />
}

async function AbaHistorico({ projetoId, clienteId, nomes }: { projetoId: string; clienteId: string; nomes: Record<string, string> }) {
  const supabase = await createClient()
  const { data } = await supabase.from('interacoes').select('*').eq('projeto_id', projetoId).order('ocorrida_em', { ascending: false }).limit(200)
  return (
    <Secao titulo="Histórico do projeto">
      <Historico clienteId={clienteId} projetoId={projetoId} itens={((data ?? []) as Interacao[]).map((i) => ({
        id: i.id, tipo: i.tipo, descricao: i.descricao, ocorrida_em: i.ocorrida_em, autor: i.autor_id ? nomes[i.autor_id] ?? null : null, projeto: null,
      }))} />
    </Secao>
  )
}
