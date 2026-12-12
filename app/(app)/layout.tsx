import { exigirPerfil } from '@/lib/perfil'
import { createClient } from '@/lib/supabase/server'
import { hojeBrasil } from '@/lib/dominio/datas'
import InactivityLogout from '../_components/InactivityLogout'
import Sidebar from './Sidebar'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const perfil = await exigirPerfil()
  const supabase = await createClient()
  const { count } = await supabase.from('tarefas').select('id', { count: 'exact', head: true }).is('concluida_em', null).lt('vencimento', hojeBrasil())

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      <InactivityLogout timeoutMinutes={60} />
      <Sidebar nome={perfil.nome} role={perfil.role} atrasadas={count ?? 0} />
      <main className="h-screen min-w-0 flex-1 overflow-y-auto p-4 md:px-8 md:py-7">{children}</main>
    </div>
  )
}
