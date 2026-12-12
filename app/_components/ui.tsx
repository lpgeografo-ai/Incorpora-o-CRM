import type { ReactNode } from 'react'
import Link from 'next/link'

// Kit básico de UI (adaptado do Nivo e do eco-crm), só com tokens do tema.

export const inputClass =
  'campo w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-soft/60'
// Seletor compacto ao lado de um texto (sem w-full, que esticaria o campo).
export const selectCurto = 'campo w-44 shrink-0 rounded-md border border-line bg-surface px-2 py-1 text-[13px] text-ink'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${className}`}>{children}</div>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="mb-3.5 block">
      <span className="mb-1 block text-xs font-semibold text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-soft">{hint}</span>}
    </label>
  )
}

type Variante = 'primary' | 'outline' | 'danger'

const VARIANTE: Record<Variante, string> = {
  primary: 'bg-accent text-white hover:bg-accent-strong',
  outline: 'border border-line bg-surface text-ink hover:bg-bg',
  danger: 'bg-danger-soft text-danger hover:brightness-95',
}
const botaoBase =
  'inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60'

export function Button({
  children, type = 'button', variant = 'primary', disabled, onClick, className = '',
}: {
  children: ReactNode
  type?: 'button' | 'submit'
  variant?: Variante
  disabled?: boolean
  onClick?: () => void
  className?: string
}) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${botaoBase} ${VARIANTE[variant]} ${className}`}>
      {children}
    </button>
  )
}

export function LinkButton({ href, children, variant = 'primary' }: { href: string; children: ReactNode; variant?: Variante }) {
  return <Link href={href} className={`${botaoBase} ${VARIANTE[variant]}`}>{children}</Link>
}

type Tom = 'info' | 'ok' | 'atencao' | 'erro'
const TOM: Record<Tom, string> = {
  info: 'bg-accent-soft text-accent-strong',
  ok: 'bg-ok-soft text-ok',
  atencao: 'bg-warn-soft text-warn',
  erro: 'bg-danger-soft text-danger',
}

export function Aviso({ tom = 'info', children }: { tom?: Tom; children: ReactNode }) {
  return <div className={`mb-3.5 rounded-md px-3 py-2 text-[13px] ${TOM[tom]}`}>{children}</div>
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="px-6 py-10 text-center text-sm text-ink-soft">{children}</div>
}

type TomTag = 'info' | 'ok' | 'atencao' | 'erro' | 'neutro'
const TAG: Record<TomTag, string> = {
  info: 'bg-accent-soft text-accent-strong',
  ok: 'bg-ok-soft text-ok',
  atencao: 'bg-warn-soft text-warn',
  erro: 'bg-danger-soft text-danger',
  neutro: 'bg-line-soft text-ink-soft',
}
export function Tag({ tom = 'info', children }: { tom?: TomTag; children: ReactNode }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TAG[tom]}`}>{children}</span>
}

export const th = 'bg-bg px-3 py-2 text-left text-xs font-semibold whitespace-nowrap text-ink-soft'
export const td = 'border-t border-line-soft px-3 py-2.5 align-middle'

export function Secao({ titulo, extra, children, className = '' }: { titulo: string; extra?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={`p-5 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-ink">{titulo}</h2>
        {extra && <div className="text-xs text-ink-soft">{extra}</div>}
      </div>
      {children}
    </Card>
  )
}

export function Grade({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
}
