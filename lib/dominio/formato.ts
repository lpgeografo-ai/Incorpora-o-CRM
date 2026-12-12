export const brl = (v: number | null | undefined) =>
  (v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const brl0 = (v: number | null | undefined) =>
  (v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
export const n2 = (v: number | null | undefined) =>
  (v ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Aceita "1.234,56", "1234,56", "1234.56" e "R$ 1.234,56". Vazio → null.
export function numeroBR(v: unknown): number | null {
  const t = String(v ?? '').replace(/[R$\s]/g, '').trim()
  if (!t) return null
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t)
  return Number.isFinite(n) ? n : null
}

export const iniciais = (nome: string | null | undefined) =>
  String(nome || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

export const soDigitos = (v: unknown) => String(v ?? '').replace(/\D/g, '')
export const fmtCpf = (v: string | null | undefined) => {
  const d = soDigitos(v)
  return d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : (v ?? '')
}
