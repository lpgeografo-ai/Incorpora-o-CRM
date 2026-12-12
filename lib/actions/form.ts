import { numeroBR, soDigitos } from '@/lib/dominio/formato'

// Leitura tipada de FormData. Campo vazio vira null (o banco guarda NULL, não "").
export const texto = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? '').trim()
  return v === '' ? null : v
}
export const numero = (fd: FormData, k: string) => numeroBR(fd.get(k))
export const inteiro = (fd: FormData, k: string) => {
  const n = numeroBR(fd.get(k))
  return n === null ? null : Math.trunc(n)
}
export const data = (fd: FormData, k: string) => {
  const v = texto(fd, k)
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
}
export const booleano = (fd: FormData, k: string) => fd.get(k) === 'on' || fd.get(k) === 'true'
export const cpf = (fd: FormData, k: string) => {
  const d = soDigitos(fd.get(k))
  return d.length === 11 ? d : null
}

export type Resultado = { ok: boolean; mensagem: string } | null

export function erro(e: unknown): Resultado {
  const msg = e instanceof Error ? e.message : String(e)
  if (msg.includes('clientes_cpf_key')) return { ok: false, mensagem: 'Já existe um cliente com este CPF.' }
  return { ok: false, mensagem: msg }
}
