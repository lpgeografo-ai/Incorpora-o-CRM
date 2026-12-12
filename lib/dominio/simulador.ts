// Simulador de financiamento (SAC ou Price). Fontes: cartilha v12, itens 2.3 e 2.5.
// Não inclui seguros MIP/DFI, tarifa de administração nem TR.

export type ParametrosSimulador = {
  comprometimentoPct: number      // parcela máxima / renda
  cotaMaxPct: number              // % máximo financiado do valor do imóvel
  prazoMinMeses: number           // 60 (v12)
  prazoMaxMeses: number           // 420
  idadeMaisPrazosMaxMeses: number // 966 = 80 anos e 6 meses
}

export type EntradaSimulacao = {
  renda: number
  idade: number           // anos completos do proponente mais velho
  valorImovel: number
  recursosProprios: number
  fgts: number
  sistema: 'SAC' | 'PRICE'
  prazoMeses: number      // amortização pedida
  prazoObraMeses: number
  taxaAnualPct: number
}

export type ResultadoSimulacao = {
  taxaMensal: number
  prazoMaxPorIdade: number
  prazoEfetivo: number
  parcelaMaxima: number
  limiteRenda: number
  limiteCota: number
  necessidade: number
  financiavel: number
  limitante: 'necessidade' | 'renda' | 'cota'
  primeiraParcela: number
  ultimaParcela: number
  jurosAmortizacao: number
  entradaNecessaria: number
  faltaEntrada: number
  comprometimentoPct: number
  encargoMedioObra: number
  avisos: string[]
}

export function simular(e: EntradaSimulacao, p: ParametrosSimulador): ResultadoSimulacao {
  const avisos: string[] = []
  const i = Math.pow(1 + e.taxaAnualPct / 100, 1 / 12) - 1
  const prazoMaxPorIdade = Math.floor(p.idadeMaisPrazosMaxMeses - e.idade * 12 - e.prazoObraMeses)
  const teto = Math.max(0, Math.min(p.prazoMaxMeses, prazoMaxPorIdade))
  if (teto < p.prazoMinMeses) avisos.push(`Pela idade, o prazo possível (${teto} meses) fica abaixo do mínimo de ${p.prazoMinMeses}.`)
  if (e.prazoMeses > teto) avisos.push(`Amortização limitada a ${teto} meses: idade + obra + amortização não pode passar de 80 anos e 6 meses.`)
  const n = Math.max(1, Math.min(e.prazoMeses, teto))

  const parcelaMaxima = e.renda * p.comprometimentoPct / 100
  const limiteRenda = i === 0 ? parcelaMaxima * n
    : e.sistema === 'PRICE' ? parcelaMaxima * (1 - Math.pow(1 + i, -n)) / i
    : parcelaMaxima / (1 / n + i)
  const limiteCota = e.valorImovel * p.cotaMaxPct / 100
  const necessidade = Math.max(0, e.valorImovel - e.recursosProprios - e.fgts)
  const financiavel = Math.max(0, Math.min(necessidade, limiteRenda, limiteCota))
  const limitante = financiavel === necessidade ? 'necessidade' : financiavel === limiteCota ? 'cota' : 'renda'

  const price = i === 0 ? financiavel / n : financiavel * i / (1 - Math.pow(1 + i, -n))
  const primeiraParcela = e.sistema === 'PRICE' ? price : financiavel / n + financiavel * i
  const ultimaParcela = e.sistema === 'PRICE' ? price : (financiavel / n) * (1 + i)
  const jurosAmortizacao = e.sistema === 'PRICE' ? price * n - financiavel : financiavel * i * (n + 1) / 2
  const entradaNecessaria = Math.max(0, e.valorImovel - financiavel - e.fgts)

  return {
    taxaMensal: i, prazoMaxPorIdade, prazoEfetivo: n, parcelaMaxima, limiteRenda, limiteCota, necessidade,
    financiavel, limitante, primeiraParcela, ultimaParcela, jurosAmortizacao, entradaNecessaria,
    faltaEntrada: Math.max(0, entradaNecessaria - e.recursosProprios),
    comprometimentoPct: e.renda ? (primeiraParcela / e.renda) * 100 : 0,
    // Na obra paga-se juros sobre o liberado; em média ~metade do financiado.
    encargoMedioObra: financiavel * 0.5 * i,
    avisos,
  }
}
