'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Role } from '@/lib/perfil'

export type EstadoForm = { ok: boolean; mensagem: string } | null

async function checarSocio() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado.')
  const { data: perfil } = await supabase.from('perfis').select('role').eq('id', user.id).maybeSingle()
  if (perfil?.role !== 'socio') throw new Error('Só sócios podem gerenciar a equipe.')
  return user
}

const papel = (v: FormDataEntryValue | null): Role => (v === 'socio' ? 'socio' : 'colaborador')

// Convite por e-mail (padrão do eco-crm): o Supabase manda o link, que cai em
// /auth/callback → /definir-senha.
export async function convidarMembro(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  try {
    await checarSocio()
    const nome = String(form.get('nome') ?? '').trim()
    const email = String(form.get('email') ?? '').trim().toLowerCase()
    if (!nome || !email) return { ok: false, mensagem: 'Informe nome e e-mail.' }

    const admin = createAdminClient()
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    })
    if (error || !data.user) return { ok: false, mensagem: error?.message ?? 'Falha ao convidar.' }

    const { error: erroPerfil } = await admin.from('perfis').insert({ id: data.user.id, nome, email, role: papel(form.get('role')) })
    if (erroPerfil) {
      await admin.auth.admin.deleteUser(data.user.id)
      return { ok: false, mensagem: erroPerfil.message }
    }

    revalidatePath('/configuracoes')
    return { ok: true, mensagem: `Convite enviado para ${email}.` }
  } catch (e) {
    return { ok: false, mensagem: (e as Error).message }
  }
}

export async function alterarPapel(id: string, role: Role) {
  const user = await checarSocio()
  if (id === user.id && role !== 'socio') throw new Error('Você não pode tirar o seu próprio papel de sócio.')
  const { error } = await createAdminClient().from('perfis').update({ role: papel(role) }).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/configuracoes')
}
