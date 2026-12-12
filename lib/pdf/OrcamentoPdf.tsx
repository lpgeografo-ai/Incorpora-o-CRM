import 'server-only'
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { brl, n2 } from '@/lib/dominio/formato'

export type DadosPdf = {
  titulo: string; cliente: string; finalidade: string; linha: string; municipio: string | null
  versao: number; status: string; emitidoEm: string
  cub: { rotulo: string; mes: string; valor: number; desonerado: boolean }
  areas: { categoria: string; real: number; coef: number }[]
  areaReal: number; areaEquivalente: number
  itens: { item: number; servico: string; pct: number; valor: number; faixa: string; justificativa: string | null }[]
  adicionais: { descricao: string; valor: number }[]
  totais: { custoServicos: number; bdiPct: number; valorBdi: number; adicionais: number; terreno: number; total: number; custoM2: number; avaliacao: number | null }
  executor: string
  cronograma: number[]; prePct: number; preDescricao: string | null
  justificativas: string | null; observacoes: string | null
}

const cor = { ink: '#1f2328', soft: '#646b73', line: '#d5d8dc', bg: '#f3f4f6', accent: '#3b4a5a' }
const s = StyleSheet.create({
  page: { padding: 32, paddingBottom: 44, fontSize: 9, fontFamily: 'Helvetica', color: cor.ink },
  h1: { fontSize: 15, fontFamily: 'Helvetica-Bold', marginBottom: 2 },
  sub: { color: cor.soft, marginBottom: 12 },
  h2: { fontSize: 10.5, fontFamily: 'Helvetica-Bold', marginTop: 12, marginBottom: 5, color: cor.accent },
  linha: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: cor.line, paddingVertical: 3 },
  cab: { flexDirection: 'row', backgroundColor: cor.bg, paddingVertical: 3, fontFamily: 'Helvetica-Bold', color: cor.soft },
  dir: { textAlign: 'right' },
  bold: { fontFamily: 'Helvetica-Bold' },
  caixa: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  kpi: { borderWidth: 0.5, borderColor: cor.line, borderRadius: 3, padding: 6, width: '24%' },
  kpiR: { color: cor.soft, fontSize: 7.5, marginBottom: 2 },
  kpiV: { fontSize: 11, fontFamily: 'Helvetica-Bold' },
  rodape: { position: 'absolute', bottom: 20, left: 32, right: 32, flexDirection: 'row', justifyContent: 'space-between', color: cor.soft, fontSize: 7.5 },
  nota: { color: cor.soft, fontSize: 8, marginTop: 3 },
})

const Kpi = ({ r, v }: { r: string; v: string }) => <View style={s.kpi}><Text style={s.kpiR}>{r}</Text><Text style={s.kpiV}>{v}</Text></View>

export default function OrcamentoPdf({ d }: { d: DadosPdf }) {
  const obra = d.totais.custoServicos + d.totais.valorBdi + d.totais.adicionais
  return (
    <Document title={`Orçamento v${d.versao} - ${d.titulo}`} author="incorpora-o-CRM">
      <Page size="A4" style={s.page}>
        <Text style={s.h1}>Orçamento de obra · v{d.versao}{d.status === 'rascunho' ? ' (rascunho)' : ''}</Text>
        <Text style={s.sub}>{[d.titulo, d.cliente, d.municipio, d.finalidade, d.linha].filter(Boolean).join(' · ')}</Text>
        <View style={s.caixa}>
          <Kpi r="Custo total de produção" v={brl(d.totais.total)} />
          <Kpi r="Valor da obra (com BDI)" v={brl(obra)} />
          <Kpi r="Área equivalente" v={`${n2(d.areaEquivalente)} m²`} />
          <Kpi r="Custo de obra por m²" v={brl(d.totais.custoM2)} />
        </View>

        <Text style={s.h2}>Custo pelo CUB-SP (NBR 12721)</Text>
        <Text>CUB {d.cub.rotulo} de {d.cub.mes}: {brl(d.cub.valor)}/m² · {d.cub.desonerado ? 'com' : 'sem'} desoneração · executor: {d.executor}</Text>
        <View style={[s.cab, { marginTop: 5 }]}><Text style={{ width: '55%' }}>Área</Text><Text style={[s.dir, { width: '15%' }]}>Real (m²)</Text><Text style={[s.dir, { width: '15%' }]}>Coef.</Text><Text style={[s.dir, { width: '15%' }]}>Equiv. (m²)</Text></View>
        {d.areas.map((a, i) => <View key={i} style={s.linha}><Text style={{ width: '55%' }}>{a.categoria}</Text><Text style={[s.dir, { width: '15%' }]}>{n2(a.real)}</Text><Text style={[s.dir, { width: '15%' }]}>{n2(a.coef)}</Text><Text style={[s.dir, { width: '15%' }]}>{n2(a.real * a.coef)}</Text></View>)}
        <View style={[s.linha, s.bold]}><Text style={{ width: '55%' }}>Total</Text><Text style={[s.dir, { width: '15%' }]}>{n2(d.areaReal)}</Text><Text style={{ width: '15%' }} /><Text style={[s.dir, { width: '15%' }]}>{n2(d.areaEquivalente)}</Text></View>

        <Text style={s.h2}>Resumo</Text>
        {([
          ['Custo dos 20 serviços (área equivalente × CUB)', d.totais.custoServicos],
          [`BDI (${n2(d.totais.bdiPct)}%)`, d.totais.valorBdi],
          ['Serviços adicionais (fora do CUB)', d.totais.adicionais],
          ['Terreno', d.totais.terreno],
        ] as const).map(([r, v]) => <View key={r} style={s.linha}><Text style={{ width: '75%' }}>{r}</Text><Text style={[s.dir, { width: '25%' }]}>{brl(v)}</Text></View>)}
        <View style={[s.linha, s.bold]}><Text style={{ width: '75%' }}>Custo total de produção</Text><Text style={[s.dir, { width: '25%' }]}>{brl(d.totais.total)}</Text></View>
        {d.totais.avaliacao != null && <View style={s.linha}><Text style={{ width: '75%' }}>Valor de avaliação estimado</Text><Text style={[s.dir, { width: '25%' }]}>{brl(d.totais.avaliacao)}</Text></View>}
        {d.adicionais.length > 0 && <>
          <Text style={[s.bold, { marginTop: 8, marginBottom: 3 }]}>Serviços adicionais</Text>
          {d.adicionais.map((a, i) => <View key={i} style={s.linha}><Text style={{ width: '75%' }}>{a.descricao}</Text><Text style={[s.dir, { width: '25%' }]}>{brl(a.valor)}</Text></View>)}
        </>}

        <Text style={s.h2} break>Distribuição pelos 20 serviços</Text>
        <View style={s.cab}><Text style={{ width: '6%' }}>#</Text><Text style={{ width: '50%' }}>Serviço</Text><Text style={[s.dir, { width: '16%' }]}>Referência</Text><Text style={[s.dir, { width: '10%' }]}>%</Text><Text style={[s.dir, { width: '18%' }]}>Valor</Text></View>
        {d.itens.map((i) => (
          <View key={i.item} style={s.linha} wrap={false}>
            <Text style={{ width: '6%' }}>{i.item}</Text>
            <View style={{ width: '50%' }}><Text>{i.servico}</Text>{i.justificativa && <Text style={s.nota}>Justificativa: {i.justificativa}</Text>}</View>
            <Text style={[s.dir, { width: '16%', color: cor.soft }]}>{i.faixa}</Text><Text style={[s.dir, { width: '10%' }]}>{n2(i.pct)}</Text><Text style={[s.dir, { width: '18%' }]}>{brl(i.valor)}</Text>
          </View>
        ))}
        <View style={[s.linha, s.bold]}><Text style={{ width: '72%' }}>Total</Text><Text style={[s.dir, { width: '10%' }]}>{n2(d.itens.reduce((a, i) => a + i.pct, 0))}</Text><Text style={[s.dir, { width: '18%' }]}>{brl(d.totais.custoServicos)}</Text></View>
        {d.justificativas && <><Text style={[s.bold, { marginTop: 8 }]}>Justificativas</Text><Text>{d.justificativas}</Text></>}

        <Text style={s.h2} wrap={false}>Cronograma físico-financeiro ({d.cronograma.length - 1} meses)</Text>
        {d.prePct > 0 && <Text style={{ marginBottom: 4 }}>Pré-executado: {n2(d.prePct)}%{d.preDescricao ? ` (${d.preDescricao})` : ''}</Text>}
        <View style={s.cab}><Text style={{ width: '20%' }}>Etapa</Text><Text style={[s.dir, { width: '25%' }]}>% da etapa</Text><Text style={[s.dir, { width: '25%' }]}>% acumulado</Text><Text style={[s.dir, { width: '30%' }]}>Valor da etapa (obra)</Text></View>
        {d.cronograma.map((v, i) => i === 0 ? null : (
          <View key={i} style={s.linha} wrap={false}>
            <Text style={{ width: '20%' }}>{i}</Text><Text style={[s.dir, { width: '25%' }]}>{n2(v - d.cronograma[i - 1])}</Text><Text style={[s.dir, { width: '25%' }]}>{n2(v)}</Text><Text style={[s.dir, { width: '30%' }]}>{brl(((v - d.cronograma[i - 1]) / 100) * obra)}</Text>
          </View>
        ))}
        {d.observacoes && <><Text style={s.h2}>Observações</Text><Text>{d.observacoes}</Text></>}
        <Text style={[s.nota, { marginTop: 14 }]}>Estimativa paramétrica pelo CUB-SP (NBR 12721), distribuída nos 20 serviços do modelo PCI/PRM da Caixa. Não substitui a PCI/PRM assinada pelo responsável técnico.</Text>

        <View style={s.rodape} fixed>
          <Text>Emitido em {d.emitidoEm}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
