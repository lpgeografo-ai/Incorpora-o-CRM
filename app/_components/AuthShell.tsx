import type { ReactNode } from 'react'
import { Card } from './ui'
import { BrandMark } from './BrandMark'
import { VERSAO_APP } from '@/lib/versao'

// Moldura das telas sem login (login, recuperar/definir senha).
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-4">
      <Card className="w-full max-w-[380px]">
        <div className="p-8">
          <div className="mb-7"><BrandMark /></div>
          {children}
        </div>
      </Card>
      <div className="mt-3.5 text-[11px] text-ink-soft">{VERSAO_APP}</div>
    </div>
  )
}
