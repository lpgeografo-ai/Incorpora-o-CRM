import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { lerParametros } from '@/lib/dados'
import type { DadosEditor } from '@/lib/actions/orcamentos'
import { FINALIDADES, LINHAS, type Finalidade, type Linha } from '@/lib/dominio/constantes'
import type { Adicional, Area } from '@/lib/dominio/orcamento'
import { PageHeader, Tag } from '../../../_components/ui'
import Editor, { type Coef, type CubLinha, type Curva } from './Editor'

type Cabecalho = {
  id: string; versao: number; status: string; atualizado_em: string; mes_ref_cub: string; tipologia: string; padrao: string; desonerado: boolean
  cub_valor_m2: number; executor: DadosEditor['executor'] | null; bdi_pct: number; bdi_componentes: DadosEditor['bdi_componentes']
  valor_terreno: number; valor_avaliacao: number | null; prazo_meses: number | null; pct_pre_executado: number; descricao_pre_executado: string | null
  justificativas: string | null; observacoes: string | null
}
type Linhas = {
  orcamento_areas: (Area & { id: string })[]
  orcamento_itens: { item: number; percentual: number; justificativa: string | null }[]
  orcamento_adicionais: (Adicional & { ordem: number })[]
  cronograma_etapas: { etapa: number; pct_acumulado: number }[]
  projetos: { id: string; codigo: number; titulo: string | null; finalidade: Finalidade; linha_recurso: Linha; antecipacao: boolean; valor_avaliacao: number | null; valor_imovel_proposto: number | null; clientes: { nome: string } | null }
}

export default async function OrcamentoPage({ params }: PageProps<'/orcamentos/[id]'>) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('orcamentos')
    .select('*, orcamento_areas(*), orcamento_itens(*), orcamento_adicionais(*), cronograma_etapas(*), projetos(id, codigo, titulo, finalidade, linha_recurso, antecipacao, valor_avaliacao, valor_imovel_proposto, clientes(nome))')
    .eq('id', id).maybeSingle()
  if (!data) notFound()
  const o = data as unknown as Cabecalho & Linhas
  const pj = o.projetos
  const [{ data: sv }, { data: cf }, { data: cubs }, { data: cv }, { data: versoes }, par] = await Promise.all([
    supabase.from('servicos_pci').select('item, servico, incidencia_min_pct, incidencia_max_pct').order('item'),
    supabase.from('coef_area_equivalente').select('categoria, coef_min, coef_max, coef_padrao').order('ordem'),
    supabase.from('cub_sp').select('mes_ref, tipo, padrao, desonerado, valor_m2').eq('desonerado', o.desonerado).order('mes_ref', { ascending: false }).limit(19 * 24),
    supabase.from('curvas_referencia').select('intervalo, velocidade, acumulado_pct'),
    supabase.from('orcamentos').select('id, versao, status').eq('projeto_id', pj.id).order('versao'),
    lerParametros(),
  ])
  const itens = [...o.orcamento_itens].sort((a, b) => a.item - b.item)
  const faixas = (sv ?? []).map((s) => ({ item: s.item, servico: s.servico, min: Number(s.incidencia_min_pct), max: Number(s.incidencia_max_pct) }))
  const inicial: DadosEditor = {
    mes_ref_cub: o.mes_ref_cub, tipologia: o.tipologia, padrao: o.padrao, desonerado: o.desonerado, cub_valor_m2: Number(o.cub_valor_m2),
    executor: o.executor ?? 'construtora', bdi_pct: Number(o.bdi_pct), bdi_componentes: o.bdi_componentes,
    valor_terreno: Number(o.valor_terreno), valor_avaliacao: o.valor_avaliacao == null ? null : Number(o.valor_avaliacao),
    prazo_meses: o.prazo_meses ?? 12, pct_pre_executado: Number(o.pct_pre_executado), descricao_pre_executado: o.descricao_pre_executado,
    justificativas: o.justificativas, observacoes: o.observacoes,
    areas: o.orcamento_areas.map((a) => ({ categoria: a.categoria, area_real_m2: Number(a.area_real_m2), coeficiente: Number(a.coeficiente) })),
    percentuais: faixas.map((f) => Number(itens.find((i) => i.item === f.item)?.percentual ?? 0)),
    justificativasItens: faixas.map((f) => itens.find((i) => i.item === f.item)?.justificativa ?? null),
    adicionais: [...o.orcamento_adicionais].sort((a, b) => a.ordem - b.ordem).map((a) => ({ descricao: a.descricao, valor: Number(a.valor) })),
    cronograma: [...o.cronograma_etapas].sort((a, b) => a.etapa - b.etapa).map((e) => Number(e.pct_acumulado)),
  }
  if (inicial.cronograma.length < 2) inicial.cronograma = [inicial.pct_pre_executado, 100]
  const titulo = pj.titulo ?? `Projeto P-${pj.codigo}`

  return (
    <>
      <div className="mb-1 text-[13px] text-ink-soft">
        <Link href="/orcamentos" className="text-accent">Orçamentos</Link> / <Link href={`/projetos/${pj.id}`} className="text-accent">{titulo}</Link> /
      </div>
      <PageHeader
        title={`Orçamento v${o.versao}`}
        subtitle={[pj.clientes?.nome, FINALIDADES[pj.finalidade], LINHAS[pj.linha_recurso]].filter(Boolean).join(' · ')}
        actions={<Tag tom={o.status === 'finalizado' ? 'ok' : o.status === 'rascunho' ? 'atencao' : 'neutro'}>{o.status === 'rascunho' ? 'Rascunho' : o.status === 'finalizado' ? 'Finalizado' : 'Substituído'}</Tag>}
      />
      <Editor
        key={`${o.id}-${o.atualizado_em}`}
        id={o.id} versao={o.versao} status={o.status}
        projeto={{ id: pj.id, titulo, cliente: pj.clientes?.nome ?? '', finalidade: pj.finalidade, linha: pj.linha_recurso, antecipacao: pj.antecipacao, va: Number(pj.valor_avaliacao ?? pj.valor_imovel_proposto ?? 0) }}
        inicial={inicial} faixas={faixas}
        coefs={(cf ?? []).map((c): Coef => ({ categoria: c.categoria, min: Number(c.coef_min), max: Number(c.coef_max), padrao: Number(c.coef_padrao) }))}
        cubs={(cubs ?? []).map((c): CubLinha => ({ ...c, valor_m2: Number(c.valor_m2) }))}
        curvas={(cv ?? []).map((c): Curva => ({ ...c, acumulado_pct: (c.acumulado_pct as number[]).map(Number) }))}
        tetos={{ construtora: Number(par.bdi_max_construtora_pct), autonomo: Number(par.bdi_max_autonomo_pct) }}
        versoes={versoes ?? []}
      />
    </>
  )
}
