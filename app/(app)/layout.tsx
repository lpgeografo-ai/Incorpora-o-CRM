import { exigirPerfil } from '@/lib/perfil'
import InactivityLogout from '../_components/InactivityLogout'
import Sidebar from './Sidebar'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const perfil = await exigirPerfil()

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      <InactivityLogout timeoutMinutes={60} />
      <Sidebar nome={perfil.nome} role={perfil.role} />
      <main className="h-screen min-w-0 flex-1 overflow-y-auto p-4 md:px-8 md:py-7">{children}</main>
    </div>
  )
}
