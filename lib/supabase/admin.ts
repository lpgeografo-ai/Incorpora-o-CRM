import 'server-only'
import { createClient } from '@supabase/supabase-js'

// Chave de serviço: ignora o RLS. Só em Server Actions / Route Handlers.
// O import 'server-only' quebra o build se alguém importar isto num Client Component.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}
