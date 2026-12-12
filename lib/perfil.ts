import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type Role = 'socio' | 'colaborador'
export type Perfil = { id: string; nome: string; email: string; role: Role }

// Perfil do usuário logado (uma consulta por requisição, graças ao cache).
// Sem sessão ou sem perfil → volta para o login.
export const exigirPerfil = cache(async (): Promise<Perfil> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: perfil } = await supabase.from('perfis').select('id, nome, email, role').eq('id', user.id).maybeSingle()
  if (!perfil) redirect('/login')
  return perfil as Perfil
})

export async function exigirSocio(): Promise<Perfil> {
  const perfil = await exigirPerfil()
  if (perfil.role !== 'socio') redirect('/painel')
  return perfil
}
