'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, Users, HardHat, Calculator, Table2, Settings, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { BrandMark, BrandSymbol } from '../_components/BrandMark'
import { VERSAO_APP } from '@/lib/versao'
import type { Role } from '@/lib/perfil'

const NAV = [
  { href: '/painel', label: 'Painel', icon: LayoutDashboard },
  { href: '/clientes', label: 'Clientes', icon: Users },
  { href: '/projetos', label: 'Projetos', icon: HardHat },
  { href: '/orcamentos', label: 'Orçamentos', icon: Calculator },
  { href: '/cub', label: 'Tabela CUB-SP', icon: Table2 },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
]

const ROTULO_PAPEL: Record<Role, string> = { socio: 'Sócio', colaborador: 'Colaborador' }

export default function Sidebar({ nome, role }: { nome: string; role: Role }) {
  const pathname = usePathname()
  const router = useRouter()

  async function sair() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="flex w-16 flex-shrink-0 flex-col bg-sidebar text-white md:w-56">
      <div className="hidden px-5 pt-6 pb-6 md:block"><BrandMark dark /></div>
      <div className="flex justify-center pt-5 pb-5 md:hidden"><BrandSymbol size={28} /></div>

      <nav className="flex flex-col gap-0.5 px-2 md:px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const ativo = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              title={label}
              className={`flex items-center justify-center gap-2.5 rounded-md px-2 py-2.5 text-sm transition md:justify-start md:px-3 ${
                ativo ? 'bg-white/10 font-semibold text-white' : 'text-sidebar-text hover:bg-white/5'
              }`}
            >
              <Icon size={18} />
              <span className="hidden md:inline">{label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-2 border-t border-white/10 px-2 py-4 md:items-stretch md:px-5">
        <div className="hidden truncate text-[13px] font-medium md:block">{nome}</div>
        <div className="hidden text-[11px] text-sidebar-faint md:block">{ROTULO_PAPEL[role]}</div>
        <button onClick={sair} title="Sair" className="flex items-center gap-1.5 text-[12px] text-sidebar-text hover:text-white">
          <LogOut size={16} /> <span className="hidden md:inline">Sair</span>
        </button>
        <div className="hidden text-[10px] text-sidebar-faint md:block">{VERSAO_APP}</div>
      </div>
    </aside>
  )
}
