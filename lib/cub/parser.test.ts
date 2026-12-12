import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { lerPagina, lerPlanilha, rotuloParaTipo, ultimoMes, ORDEM_PADRAO } from './parser'

// Trecho do HTML real (estrutura reportada na pesquisa de 12/12/2026).
const HTML = `<div><h3><strong>Novembro 2026 - R$/m²</strong></h3>
<p class="uk-margin-remove">Sem desoneração  .  R8-N</p><h3 class="uk-margin-remove uk-text-extra-bold">2.247,41</h3><small class="via-variacao-positiva-cub">0,08%</small>
<p class="uk-margin-remove">Com desoneração  .  R8-N</p><h3 class="uk-margin-remove uk-text-extra-bold">2.172,32</h3>
<a class="uk-button" href="https://sindusconsp.com.br/wp-content/uploads/2026/12/Cub-Serie-Historica-Novembro-26.xlsx">Download da série histórica</a></div>`

async function planilhaFake(comCabecalho: boolean) {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('CUB')
  ws.getCell('A1').value = 'ESCOLHA O PADRÃO E O ANO'
  ws.getCell('A54').value = 'GLOBAL'
  const linha = (r: number, mes: Date, base: number) => {
    ws.getCell(r, 1).value = mes
    ORDEM_PADRAO.forEach((_, i) => { ws.getCell(r, i + 2).value = base + i + 0.4000000001 })
  }
  linha(55, new Date(Date.UTC(2026, 9, 1)), 2000)
  linha(56, new Date(Date.UTC(2026, 10, 1)), 2100)
  ws.getCell(57, 1).value = new Date(Date.UTC(2026, 11, 1)); ws.getCell(57, 2).value = 0; ws.getCell(57, 3).value = '-'
  ws.getCell('A303').value = 'MDO'
  if (comCabecalho) ORDEM_PADRAO.forEach((r, i) => { ws.getCell(304, i + 2).value = r })
  ws.getCell(305, 1).value = new Date(Date.UTC(2026, 10, 1)); ws.getCell(305, 2).value = 999
  return wb.xlsx.writeBuffer()
}

describe('CUB: página do Sinduscon', () => {
  it('lê mês, R8-N com e sem desoneração e o link da planilha', () => {
    const c = lerPagina(HTML)
    expect(c).toEqual({
      mesRef: '2026-11-01', r8nSemDesoneracao: 2247.41, r8nComDesoneracao: 2172.32,
      linkPlanilha: 'https://sindusconsp.com.br/wp-content/uploads/2026/12/Cub-Serie-Historica-Novembro-26.xlsx',
    })
  })
  it('aceita março com acento e link relativo', () => {
    const c = lerPagina('<h3>Março 2027 - R$/m²</h3><a href="/wp-content/uploads/2027/04/Cub-Serie-Historica-Marco-27.xlsx">x</a>')
    expect(c.mesRef).toBe('2027-03-01')
    expect(c.linkPlanilha).toBe('https://sindusconsp.com.br/wp-content/uploads/2027/04/Cub-Serie-Historica-Marco-27.xlsx')
  })
})

describe('CUB: planilha da série histórica', () => {
  it('converte rótulos', () => {
    expect(rotuloParaTipo('PP-4B')).toEqual({ tipo: 'PP4', padrao: 'baixo' })
    expect(rotuloParaTipo('CSL-16A')).toEqual({ tipo: 'CSL16', padrao: 'alto' })
    expect(rotuloParaTipo('GI')).toEqual({ tipo: 'GI', padrao: 'unico' })
    expect(rotuloParaTipo('INCC')).toBeNull()
  })
  for (const cab of [true, false]) {
    it(`lê só o bloco GLOBAL ${cab ? 'usando o cabeçalho' : 'na ordem padrão'}`, async () => {
      const v = await lerPlanilha(await planilhaFake(cab) as ArrayBuffer)
      expect(v.length).toBe(38) // 2 meses × 19 tipos; dez/26 zerado e bloco MDO ignorados
      expect(ultimoMes(v)).toBe('2026-11-01')
      expect(v.find((x) => x.mesRef === '2026-11-01' && x.tipo === 'R8' && x.padrao === 'normal')?.valor).toBe(2106.4)
      expect(v.find((x) => x.tipo === 'R1' && x.padrao === 'baixo' && x.mesRef === '2026-10-01')?.valor).toBe(2000.4)
      expect(v.some((x) => x.valor === 999)).toBe(false)
    })
  }
})
