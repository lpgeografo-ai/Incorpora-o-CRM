import { describe, expect, it } from 'vitest'
import ref from '../../docs/caixa/pci-referencias.json'
import { bdiPorComponentes, BDI_PADRAO, calcularOrcamento, cronogramaSugerido, intervaloVA, percentuaisPadrao, validarCronograma, type Faixa } from './orcamento'
import { itensTecnicos, resumoTecnico } from './checklistTecnico'

const FAIXAS: Faixa[] = ref.etapas_incidencia.map((e) => ({ item: e.item, servico: e.servico, min: e.incidencia_min_pct, max: e.incidencia_max_pct }))
const NORMAL2 = ref.curvas_acumuladas_pct_por_etapa_1_a_24[1].normal

const base = {
  cubValorM2: 2701.42, faixas: FAIXAS, percentuais: percentuaisPadrao(FAIXAS), bdiPct: 15, executor: 'construtora' as const,
  areas: [{ categoria: 'Área privativa', area_real_m2: 120, coeficiente: 1 }, { categoria: 'Varandas', area_real_m2: 14, coeficiente: 0.88 }],
  adicionais: [{ descricao: 'Muro de divisa', valor: 18500 }], valorTerreno: 160000, valorAvaliacao: 650000,
  finalidade: 'construcao_terreno_proprio' as const, linha: 'sbpe' as const,
}

describe('orçamento', () => {
  it('percentuais padrão somam 100 e ficam dentro das faixas', () => {
    const p = percentuaisPadrao(FAIXAS)
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 6)
    p.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(FAIXAS[i].min - 0.5); expect(v).toBeLessThanOrEqual(FAIXAS[i].max) })
  })
  it('área equivalente × CUB + BDI + adicionais + terreno', () => {
    const r = calcularOrcamento(base)
    expect(r.areaEquivalente).toBe(132.32)
    expect(r.custoServicos).toBe(357451.89)
    expect(r.valorBdi).toBe(53617.78)
    expect(r.custoTotalProducao).toBe(357451.89 + 53617.78 + 18500 + 160000)
    expect(r.valoresItens.reduce((a, b) => a + b, 0)).toBeCloseTo(r.custoServicos, 0)
    expect(r.avisos.filter((a) => a.tom === 'erro')).toEqual([])
  })
  it('acusa BDI acima do teto, inviabilidade, soma ≠ 100 e item só SBPE', () => {
    const p = [...base.percentuais]; p[0] += 1
    const r = calcularOrcamento({ ...base, percentuais: p, bdiPct: 8, executor: 'autonomo', valorAvaliacao: 300000, linha: 'mcmv', adicionais: [{ descricao: 'Piscina', valor: 30000 }] })
    const t = r.avisos.map((a) => a.texto).join(' | ')
    expect(t).toContain('autônomo (6%)'); expect(t).toContain('Inviável'); expect(t).toContain('deve ser 100%'); expect(t).toContain('"Piscina"')
  })
  it('reforma valida só o máximo', () => {
    const p = [...base.percentuais]; p[1] = 0; p[2] += base.percentuais[1] // infraestrutura abaixo do mínimo
    expect(calcularOrcamento({ ...base, percentuais: p }).foraDaFaixa).toContain(1)
    expect(calcularOrcamento({ ...base, percentuais: p, finalidade: 'reforma' }).foraDaFaixa).not.toContain(1)
  })
  it('BDI pelos componentes (exemplo dentro do teto de 18%)', () => {
    expect(bdiPorComponentes(BDI_PADRAO)).toBe(17.52)
    expect(bdiPorComponentes({ ac: 0, al: 0, sr: 0, df: 0, l: 0, i: 0 })).toBe(0)
  })
})

describe('cronograma', () => {
  it('faixa de VA', () => { expect(intervaloVA(264000)).toBe(1); expect(intervaloVA(420000)).toBe(2); expect(intervaloVA(500000)).toBe(3) })
  it('sugestão pela curva Normal cumpre as regras para vários prazos', () => {
    for (const n of [4, 6, 10, 12, 18, 24]) {
      const c = cronogramaSugerido(NORMAL2, n)
      expect(c.length).toBe(n + 1); expect(c[n]).toBe(100)
      expect(validarCronograma(c, { finalidade: 'construcao_terreno_proprio', linha: 'sbpe', antecipacao: false })).toEqual([])
    }
  })
  it('reforma com garantia reserva 20% para a última etapa', () => {
    const c = cronogramaSugerido(NORMAL2, 5, 0, 20)
    expect(c[4]).toBeLessThanOrEqual(80)
    expect(validarCronograma(c, { finalidade: 'reforma_garantia', linha: 'sbpe', antecipacao: true })).toEqual([])
  })
  it('respeita o pré-executado', () => {
    const c = cronogramaSugerido(NORMAL2, 8, 30)
    expect(c[0]).toBe(30); expect(c[1]).toBeGreaterThan(30)
  })
  it('acusa última etapa < 5%, queda e prazo de reforma', () => {
    const t = validarCronograma([0, 50, 40, 98, 100], { finalidade: 'construcao_terreno_proprio', linha: 'sbpe', antecipacao: false }).map((a) => a.texto).join()
    expect(t).toContain('não pode diminuir'); expect(t).toContain('pelo menos 5%')
    expect(validarCronograma([0, 10, 20, 30, 40, 50, 60, 100], { finalidade: 'reforma', linha: 'fgts', antecipacao: false }).map((a) => a.texto).join()).toContain('6 meses')
    expect(validarCronograma([0, 50, 85, 100], { finalidade: 'reforma_garantia', linha: 'sbpe', antecipacao: true }).map((a) => a.texto).join()).toContain('20%')
  })
})

describe('checklist técnico', () => {
  it('itens extras só fora do SBPE', () => {
    expect(itensTecnicos('mcmv').length - itensTecnicos('sbpe').length).toBe(3)
    expect(resumoTecnico('sbpe', { nivel: 'sim', teto: 'nao', desnivel: 'na' })).toMatchObject({ ok: 2, nao: 1 })
  })
})
