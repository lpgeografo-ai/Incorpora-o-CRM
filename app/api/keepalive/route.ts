import { manterSupabaseAtivo } from '@/lib/supabase/keepalive'

export const dynamic = 'force-dynamic'

// Mantém o Supabase (plano gratuito) acordado. Disparado pelo cron da Vercel
// (vercel.json). Não expõe dado nenhum: só responde se o banco respondeu.
export async function GET() {
  const ok = await manterSupabaseAtivo()
  return Response.json({ ok }, { status: ok ? 200 : 503 })
}
