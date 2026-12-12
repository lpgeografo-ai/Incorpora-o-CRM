import { NOME_APP } from '@/lib/versao'

// Marca provisória (monograma neutro). Trocar quando o produto tiver nome.
export function BrandSymbol({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-accent" />
      <path d="M8 22V13l8-5 8 5v9h-5v-6h-6v6z" fill="#fff" />
    </svg>
  )
}

export function BrandMark({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandSymbol />
      <div className="leading-tight">
        <div className={`text-[15px] font-bold ${dark ? 'text-white' : 'text-ink'}`}>{NOME_APP}</div>
        <div className={`text-[11px] ${dark ? 'text-sidebar-faint' : 'text-ink-soft'}`}>Financiamento Caixa · PF</div>
      </div>
    </div>
  )
}
