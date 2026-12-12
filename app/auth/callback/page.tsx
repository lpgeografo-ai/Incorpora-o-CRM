'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AuthShell from '../../_components/AuthShell'
import { Aviso } from '../../_components/ui'

// Retorno dos links de e-mail (convite e recuperação de senha). Roda no
// navegador de propósito: alguns formatos de link do Supabase trazem a sessão
// depois do "#", que o servidor nunca vê (herdado do eco-crm).
export default function AuthCallbackPage() {
  const router = useRouter()
  const [erro, setErro] = useState('')

  useEffect(() => {
    async function processar() {
      const supabase = createClient()
      const code = new URLSearchParams(window.location.search).get('code')
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (error) return setErro('Esse link expirou ou já foi usado. Peça um novo.')
      }
      // dá um instante para a biblioteca ler o formato antigo (depois do #)
      await new Promise((r) => setTimeout(r, 400))
      const { data: { user } } = await supabase.auth.getUser()
      if (user) router.replace('/definir-senha')
      else setErro('Não consegui confirmar o acesso. O link pode ter expirado ou já ter sido usado.')
    }
    processar()
  }, [router])

  return (
    <AuthShell>
      {erro ? (
        <>
          <Aviso tom="erro">{erro}</Aviso>
          <a href="/login" className="text-[12.5px] text-ink-soft underline">Voltar para o login</a>
        </>
      ) : (
        <p className="text-[13px] text-ink-soft">Confirmando acesso...</p>
      )}
    </AuthShell>
  )
}
