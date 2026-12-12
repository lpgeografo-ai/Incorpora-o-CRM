import ExcelJS from 'exceljs'

// Leitura da publicação do CUB-SP do Sinduscon-SP (pesquisa de 12/12/2026, ver ESPECIFICACAO.md §3.1):
// - página /servicos/cub/: card do mês ("Novembro 2026 - R$/m²") com R8-N com e sem desoneração
//   e botão "Download da série histórica" → planilha .xlsx;
// - planilha: aba "CUB", bloco GLOBAL com uma linha por mês (data na coluna A) e os 19 tipos
//   SEM desoneração nas colunas seguintes, na ordem do cabeçalho dos demais blocos.

export type Padrao = 'baixo' | 'normal' | 'alto' | 'unico'
export type ValorCub = { mesRef: string; tipo: string; padrao: Padrao; valor: number }

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
const numBR = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'))

// Ordem dos tipos no bloco GLOBAL quando não há cabeçalho próprio.
export const ORDEM_PADRAO = ['R1-B', 'PP-4B', 'R8-B', 'PIS', 'R1-N', 'PP-4N', 'R8-N', 'R16-N', 'R1-A', 'R8-A', 'R16-A',
  'CAL-8N', 'CSL-8N', 'CSL-16N', 'CAL-8A', 'CSL-8A', 'CSL-16A', 'RP1Q', 'GI']

// "PP-4B" → { tipo: 'PP4', padrao: 'baixo' }; "PIS" → { tipo: 'PIS', padrao: 'unico' }
export function rotuloParaTipo(rotulo: string): { tipo: string; padrao: Padrao } | null {
  const r = rotulo.toUpperCase().replace(/[\s-]/g, '')
  if (['PIS', 'RP1Q', 'GI'].includes(r)) return { tipo: r, padrao: 'unico' }
  const m = r.match(/^(R1|PP4|R8|R16|CAL8|CSL8|CSL16|CAL16)([BNA])$/)
  if (!m) return null
  return { tipo: m[1], padrao: ({ B: 'baixo', N: 'normal', A: 'alto' } as const)[m[2] as 'B' | 'N' | 'A'] }
}

export type CardPagina = { mesRef: string | null; r8nSemDesoneracao: number | null; r8nComDesoneracao: number | null; linkPlanilha: string | null }

export function lerPagina(html: string, base = 'https://sindusconsp.com.br'): CardPagina {
  const href = html.match(/href="([^"]*Cub-Serie-Historica[^"]*\.xlsx)"/i)?.[1]
    ?? html.match(/href="([^"]*cub[^"]*\.xlsx)"/i)?.[1] ?? null
  const texto = semAcento(html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')).replace(/\s+/g, ' ')
  const mes = texto.match(/\b([A-Za-z]+)\s+(\d{4})\s*-\s*R\$\s*\/\s*m/i)
  const idx = mes ? MESES.indexOf(mes[1].toLowerCase()) : -1
  const valor = (rot: RegExp) => { const m = texto.match(rot); return m ? numBR(m[1]) : null }
  return {
    mesRef: idx >= 0 ? `${mes![2]}-${String(idx + 1).padStart(2, '0')}-01` : null,
    r8nSemDesoneracao: valor(/Sem desoneracao\s*[.·]\s*R8-?N\s+([\d.]+,\d{2})/i),
    r8nComDesoneracao: valor(/Com desoneracao\s*[.·]\s*R8-?N\s+([\d.]+,\d{2})/i),
    linkPlanilha: href ? new URL(href, base).toString() : null,
  }
}

function comoData(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) return `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, '0')}-01`
  return null
}
function comoNumero(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'object' && v && 'result' in v ? Number((v as { result: unknown }).result) : NaN
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}

// Lê o bloco GLOBAL da aba "CUB" (valores sem desoneração).
export async function lerPlanilha(buffer: ArrayBuffer | Buffer): Promise<ValorCub[]> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buffer as ArrayBuffer)
  const ws = wb.worksheets.find((w) => w.name.trim().toUpperCase() === 'CUB') ?? wb.worksheets[0]
  if (!ws) throw new Error('Planilha sem abas.')

  // 1) cabeçalho: primeira linha com R1-B e GI mapeia coluna → tipo
  let colunas: Map<number, { tipo: string; padrao: Padrao }> | null = null
  ws.eachRow((row) => {
    if (colunas) return
    const mapa = new Map<number, { tipo: string; padrao: Padrao }>()
    row.eachCell((cell, col) => { const t = typeof cell.value === 'string' ? rotuloParaTipo(cell.value) : null; if (t) mapa.set(col, t) })
    if (mapa.size >= 15) colunas = mapa
  })
  const mapa: Map<number, { tipo: string; padrao: Padrao }> = colunas ?? new Map(ORDEM_PADRAO.map((r, i) => [i + 2, rotuloParaTipo(r)!]))

  // 2) bloco GLOBAL: do marcador até o próximo marcador de texto na coluna A
  const valores: ValorCub[] = []
  let dentro = false
  ws.eachRow((row) => {
    const a = row.getCell(1).value
    if (typeof a === 'string') {
      const t = a.trim().toUpperCase()
      if (t.startsWith('GLOBAL')) { dentro = true; return }
      if (dentro && t) dentro = false
      return
    }
    if (!dentro) return
    const mesRef = comoData(a)
    if (!mesRef) return
    for (const [col, t] of mapa) {
      const v = comoNumero(row.getCell(col).value)
      if (v) valores.push({ mesRef, ...t, valor: v })
    }
  })
  if (!valores.length) throw new Error('Bloco GLOBAL do CUB não encontrado na planilha.')
  return valores
}

export const ultimoMes = (v: ValorCub[]) => v.reduce((m, x) => (x.mesRef > m ? x.mesRef : m), '')
