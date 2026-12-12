import { createElement, type ReactElement } from 'react'
import { renderToBuffer, type DocumentProps } from '@react-pdf/renderer'
import { createClient } from '@/lib/supabase/server'
import { FINALIDADES, LINHAS, ehReforma, type Finalidade, type Linha } from '@/lib/dominio/constantes'
import { fmtData, hojeBrasil } from '@/lib/dominio/datas'
import { n2 } from '@/lib/dominio/formato'
import OrcamentoPdf, { type DadosPdf } from '@/lib/pdf/OrcamentoPdf'

export async function GET(_req: Request, ctx: RouteContext<'/orcamentos/[id]/pdf'>) {
  const { id } = await ctx.params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Não autorizado', { status: 401 })
  const { data } = await supabase.from('orcamentos')
    .select('*, orcamento_areas(*), orcamento_itens(*), orcamento_adicionais(*), cronograma_etapas(*), projetos(codigo, titulo, finalidade, linha_recurso, clientes(nome, municipio))')
    .eq('id', id).maybeSingle()
  if (!data) return new Response('Orçamento não encontrado', { status: 404 })
  const { data: sv } = await supabase.from('servicos_pci').select('item, servico, incidencia_min_pct, incidencia_max_pct').order('item')

  const o = data as Record<string, unknown> & {
    versao: number; status: string; mes_ref_cub: string; tipologia: string; padrao: string; desonerado: boolean; executor: string
    orcamento_areas: { categoria: string; area_real_m2: number; coeficiente: number }[]
    orcamento_itens: { item: number; percentual: number; valor: number; justificativa: string | null }[]
    orcamento_adicionais: { descricao: string; valor: number; ordem: number }[]
    cronograma_etapas: { etapa: number; pct_acumulado: number }[]
    projetos: { codigo: number; titulo: string | null; finalidade: Finalidade; linha_recurso: Linha; clientes: { nome: string; municipio: string | null } | null }
  }
  const pj = o.projetos
  const num = (k: string) => Number(o[k] ?? 0)
  const reforma = ehReforma(pj.finalidade)
  const d: DadosPdf = {
    titulo: pj.titulo ?? `Projeto P-${pj.codigo}`, cliente: pj.clientes?.nome ?? '', municipio: pj.clientes?.municipio ?? null,
    finalidade: FINALIDADES[pj.finalidade], linha: LINHAS[pj.linha_recurso], versao: o.versao, status: o.status, emitidoEm: fmtData(hojeBrasil()),
    cub: { rotulo: `${o.tipologia}-${o.padrao}`, mes: new Date(`${o.mes_ref_cub}T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }), valor: num('cub_valor_m2'), desonerado: o.desonerado },
    areas: o.orcamento_areas.map((a) => ({ categoria: a.categoria, real: Number(a.area_real_m2), coef: Number(a.coeficiente) })),
    areaReal: o.orcamento_areas.reduce((s, a) => s + Number(a.area_real_m2), 0), areaEquivalente: num('area_equivalente_m2'),
    itens: (sv ?? []).map((f) => {
      const it = o.orcamento_itens.find((i) => i.item === f.item)
      return { item: f.item, servico: f.servico, pct: Number(it?.percentual ?? 0), valor: Number(it?.valor ?? 0), justificativa: it?.justificativa ?? null,
        faixa: reforma ? `até ${n2(Number(f.incidencia_max_pct))}` : `${n2(Number(f.incidencia_min_pct))}–${n2(Number(f.incidencia_max_pct))}` }
    }),
    adicionais: [...o.orcamento_adicionais].sort((a, b) => a.ordem - b.ordem).map((a) => ({ descricao: a.descricao, valor: Number(a.valor) })),
    totais: { custoServicos: num('custo_servicos'), bdiPct: num('bdi_pct'), valorBdi: num('valor_bdi'), adicionais: num('total_adicionais'), terreno: num('valor_terreno'),
      total: num('custo_total_producao'), custoM2: num('custo_m2'), avaliacao: o.valor_avaliacao == null ? null : num('valor_avaliacao') },
    executor: o.executor === 'autonomo' ? 'autônomo' : 'construtora',
    cronograma: [...o.cronograma_etapas].sort((a, b) => a.etapa - b.etapa).map((e) => Number(e.pct_acumulado)),
    prePct: num('pct_pre_executado'), preDescricao: (o.descricao_pre_executado as string | null) ?? null,
    justificativas: (o.justificativas as string | null) ?? null, observacoes: (o.observacoes as string | null) ?? null,
  }
  const pdf = await renderToBuffer(createElement(OrcamentoPdf, { d }) as unknown as ReactElement<DocumentProps>)
  const nome = `orcamento-P${pj.codigo}-v${o.versao}.pdf`
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${nome}"`, 'Cache-Control': 'private, no-store' } })
}
