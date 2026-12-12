import 'server-only'
import { createAdminClient } from './admin'

// Consulta leve para o Supabase (plano gratuito) não pausar por inatividade.
export async function manterSupabaseAtivo() {
  const { error } = await createAdminClient().from('perfis').select('id', { count: 'exact', head: true })
  return !error
}
