// Datas no horário de Brasília, como "AAAA-MM-DD" (evita o bug do UTC depois das 21h).
export const FUSO = 'America/Sao_Paulo'

export function hojeBrasil(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora)
}

const utc = (iso: string) => { const [a, m, d] = iso.split('-').map(Number); return Date.UTC(a, m - 1, d) }

export function somarDias(iso: string, dias: number): string {
  return new Date(utc(iso) + dias * 864e5).toISOString().slice(0, 10)
}

// Soma meses mantendo o dia; se o mês não tem o dia (31/02), usa o último dia.
export function somarMeses(iso: string, meses: number): string {
  const [a, m, d] = iso.split('-').map(Number)
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1))
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate()
  alvo.setUTCDate(Math.min(d, ultimo))
  return alvo.toISOString().slice(0, 10)
}

// Dias de hoje até a data (negativo = já passou).
export function diasAte(iso: string | null | undefined, hoje = hojeBrasil()): number | null {
  if (!iso) return null
  return Math.round((utc(iso.slice(0, 10)) - utc(hoje)) / 864e5)
}

export const fmtData = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—')
export const fmtDiaMes = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '—')

export function idadeAnos(nascimento: string | null | undefined, hoje = hojeBrasil()): number {
  if (!nascimento) return 0
  const [an, mn, dn] = nascimento.split('-').map(Number)
  const [ah, mh, dh] = hoje.split('-').map(Number)
  return ah - an - (mh < mn || (mh === mn && dh < dn) ? 1 : 0)
}
