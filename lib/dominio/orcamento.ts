import type { Finalidade, Linha } from './constantes'
import { ehReforma } from './constantes'

// Cálculo do orçamento (Fase 3). Fontes: NBR 12721 (área equivalente), PCI jun/2025 (20 serviços e
// faixas), PRM mar/2026 (só máximo), cartilha v12 (BDI, viabilidade, cronograma, itens só SBPE).

export type Faixa = { item: number; servico: string; min: number; max: number }
export type Area = { categoria: string; area_real_m2: number; coeficiente: number }
export type Adicional = { descricao: string; valor: number }
export type Executor = 'construtora' | 'autonomo'
export type Aviso = { tom: 'erro' | 'atencao' | 'ok' | 'info'; texto: string }
export type BdiComponentes = { ac: number; al: number; sr: number; df: number; l: number; i: number }

export const BDI_PADRAO: BdiComponentes = { ac: 3, al: 0, sr: 1.5, df: 1, l: 4.5, i: 6.15 }
export const ROTULOS_BDI: Record<keyof BdiComponentes, string> = {
  ac: 'Administração central', al: 'Administração local', sr: 'Seguro, risco e garantia',
  df: 'Despesas financeiras', l: 'Lucro', i: 'Tributos (PIS, COFINS, ISS)',
}

const r2 = (v: number) => Math.round(v * 100) / 100

export const areaEquivalente = (areas: Area[]) => r2(areas.reduce((s, a) => s + r2(a.area_real_m2 * a.coeficiente), 0))
export const areaReal = (areas: Area[]) => r2(areas.reduce((s, a) => s + a.area_real_m2, 0))

// Ponto médio de cada faixa, ajustado para somar exatamente 100 (diferença vai no maior item).
export function percentuaisPadrao(faixas: Faixa[]): number[] {
  const meio = faixas.map((f) => (f.min + f.max) / 2)
  const soma = meio.reduce((a, b) => a + b, 0)
  const p = meio.map((m) => r2((m / soma) * 100))
  const maior = p.indexOf(Math.max(...p))
  p[maior] = r2(p[maior] + 100 - p.reduce((a, b) => a + b, 0))
  return p
}

// BDI pela fórmula usual (TCU): ((1+AC+AL+SR) × (1+DF) × (1+L)) ÷ (1−I) − 1, tudo em %.
export function bdiPorComponentes(c: BdiComponentes): number {
  const g = (v: number) => (Number(v) || 0) / 100
  return r2((((1 + g(c.ac) + g(c.al) + g(c.sr)) * (1 + g(c.df)) * (1 + g(c.l))) / (1 - g(c.i)) - 1) * 100)
}

export const bdiMaximo = (e: Executor, tetos = { construtora: 18, autonomo: 6 }) => (e === 'autonomo' ? tetos.autonomo : tetos.construtora)

// Itens que a cartilha só aceita financiar com SBPE (item 2.7.2).
export const SO_SBPE = /piscina|elevador|quiosque|churrasq|ofur[oô]|pergolad|parquinho|paisag|automa|telhado verde|vegetad|fechadura|c[aâ]mera|alarme|cerca el|port[aã]o autom|ar.condicionado/i

export type EntradaOrcamento = {
  cubValorM2: number; areas: Area[]; percentuais: number[]; faixas: Faixa[]
  bdiPct: number; executor: Executor; adicionais: Adicional[]; valorTerreno: number; valorAvaliacao: number | null
  finalidade: Finalidade; linha: Linha; tetosBdi?: { construtora: number; autonomo: number }
}

export type ResultadoOrcamento = {
  areaEquivalente: number; areaReal: number; custoServicos: number; valoresItens: number[]
  somaPercentuais: number; valorBdi: number; custoComBdi: number; totalAdicionais: number
  custoTotalProducao: number; custoObraM2: number; foraDaFaixa: number[]; avisos: Aviso[]
}

export function calcularOrcamento(e: EntradaOrcamento): ResultadoOrcamento {
  const aeq = areaEquivalente(e.areas)
  const custo = r2(aeq * e.cubValorM2)
  const valoresItens = e.percentuais.map((p) => r2((custo * p) / 100))
  const soma = r2(e.percentuais.reduce((a, b) => a + b, 0))
  const valorBdi = r2((custo * e.bdiPct) / 100)
  const comBdi = r2(custo + valorBdi)
  const adic = r2(e.adicionais.reduce((s, a) => s + (Number(a.valor) || 0), 0))
  const total = r2(comBdi + adic + e.valorTerreno)
  const real = areaReal(e.areas)
  const reforma = ehReforma(e.finalidade)

  // PCI: mínimo e máximo; PRM (reforma): só o máximo.
  const fora = e.faixas.map((f, i) => i).filter((i) => {
    const p = e.percentuais[i] ?? 0
    return p > e.faixas[i].max + 1e-9 || (!reforma && p < e.faixas[i].min - 1e-9)
  })

  const avisos: Aviso[] = []
  if (!aeq) avisos.push({ tom: 'erro', texto: 'Informe as áreas do projeto.' })
  if (Math.abs(soma - 100) > 0.005) avisos.push({ tom: 'erro', texto: `A soma dos 20 serviços é ${soma.toFixed(2).replace('.', ',')}% (deve ser 100%).` })
  if (fora.length) avisos.push({ tom: 'atencao', texto: `${fora.length} serviço(s) ${reforma ? 'acima do máximo de incidência da PRM' : 'fora da faixa de incidência da PCI'}: exigem justificativa.` })
  const max = bdiMaximo(e.executor, e.tetosBdi)
  if (e.bdiPct > max + 1e-9) avisos.push({ tom: 'erro', texto: `BDI de ${e.bdiPct.toFixed(2).replace('.', ',')}% acima do aceito pela Caixa para ${e.executor === 'autonomo' ? 'profissional autônomo' : 'construtora'} (${max}%).` })
  if (e.valorAvaliacao) {
    if (total > e.valorAvaliacao) avisos.push({ tom: 'erro', texto: 'Inviável: custo total de produção maior que o valor de avaliação.' })
    else avisos.push({ tom: 'info', texto: `Custo total = ${((total / e.valorAvaliacao) * 100).toFixed(2).replace('.', ',')}% do valor de avaliação.` })
  }
  if (e.linha !== 'sbpe') e.adicionais.filter((a) => a.valor > 0 && SO_SBPE.test(a.descricao))
    .forEach((a) => avisos.push({ tom: 'erro', texto: `"${a.descricao}" só é financiável com SBPE.` }))
  if (reforma) avisos.push({ tom: 'info', texto: 'Reforma usa a PRM: valida só o máximo de incidência de cada serviço.' })

  return {
    areaEquivalente: aeq, areaReal: real, custoServicos: custo, valoresItens, somaPercentuais: soma, valorBdi, custoComBdi: comBdi,
    totalAdicionais: adic, custoTotalProducao: total, custoObraM2: real ? r2((comBdi + adic) / real) : 0, foraDaFaixa: fora, avisos,
  }
}

// ------------------------------------------------------------------ cronograma
export type Curvas = { lenta: number[]; normal: number[]; rapida: number[] } // % acumulado nas etapas 1..24

// Faixa de VA das curvas de referência (aba Curvas_padrão da PCI).
export const intervaloVA = (va: number) => (va <= 264000 ? 1 : va < 500000 ? 2 : 3)

// Curva Normal reamostrada para o prazo escolhido, partindo do pré-executado e terminando em 100%.
// As etapas anteriores ficam limitadas a (100 − mínimo da última etapa): 5% ou 20% na Reforma com Garantia.
export function cronogramaSugerido(normal: number[], prazo: number, pre = 0, minUltima = 5): number[] {
  const fim = normal.findIndex((v) => v >= 100)
  const ref = [0, ...normal.slice(0, fim < 0 ? normal.length : fim + 1)]
  const L = ref.length - 1
  return Array.from({ length: prazo + 1 }, (_, i) => {
    if (i === 0) return pre
    const t = (i * L) / prazo, k = Math.floor(t), f = t - k
    const v = k >= L ? 100 : ref[k] + (ref[k + 1] - ref[k]) * f
    const valor = r2(Math.max(pre, pre + ((100 - pre) * v) / 100))
    return i === prazo ? 100 : Math.min(valor, 100 - minUltima)
  })
}

export function validarCronograma(acum: number[], c: { finalidade: Finalidade; linha: Linha; antecipacao: boolean }): Aviso[] {
  const av: Aviso[] = []
  const n = acum.length - 1
  const reforma = ehReforma(c.finalidade)
  if (reforma) {
    if (n > 6) av.push({ tom: 'erro', texto: 'Reforma: prazo de obra de no máximo 6 meses (9 só com repactuação).' })
    if (n < (c.linha === 'sbpe' ? 1 : 2)) av.push({ tom: 'erro', texto: 'Prazo de obra abaixo do mínimo.' })
  } else {
    if (n > 24) av.push({ tom: 'erro', texto: 'Prazo de obra acima de 24 meses.' })
    if (n < (c.antecipacao ? 3 : 2)) av.push({ tom: 'erro', texto: `Prazo mínimo de ${c.antecipacao ? 3 : 2} meses${c.antecipacao ? ' com antecipação' : ''}.` })
  }
  if (n >= 1) {
    if (Math.abs(acum[n] - 100) > 0.005) av.push({ tom: 'erro', texto: 'O cronograma precisa terminar em 100%.' })
    if (acum.some((v, i) => i > 0 && v < acum[i - 1] - 1e-9)) av.push({ tom: 'erro', texto: 'O % acumulado não pode diminuir de uma etapa para a outra.' })
    const minUlt = c.finalidade === 'reforma_garantia' ? 20 : 5
    const ult = r2(acum[n] - acum[n - 1])
    if (ult < minUlt - 1e-9) av.push({ tom: 'erro', texto: `A última etapa tem ${ult.toFixed(2).replace('.', ',')}%; a Caixa exige pelo menos ${minUlt}%.` })
  }
  return av
}
