'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AuthShell from '../_components/AuthShell'
import DefinirSenhaForm from '../_components/DefinirSenhaForm'
import { Aviso } from '../_components/ui'

// Destino do convite e da recuperação de senha (via /auth/callback).
export default function DefinirSenhaPage() {
  const router = useRouter()
  const [email, setEmail] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))
  }, [])

  return (
    <AuthShell>
      <h1 className="mb-3.5 text-sm font-semibold text-ink">Defina sua senha</h1>
      {email === undefined && <p className="text-[13px] text-ink-soft">Verificando...</p>}
      {email === null && (
        <Aviso tom="erro">
          Sessão não encontrada. Abra de novo o link do e-mail ou peça um novo em{' '}
          <a href="/recuperar-senha" className="underline">Esqueci minha senha</a>.
        </Aviso>
      )}
      {email && (
        <>
          <Aviso>Conta: <b>{email}</b>. Confira se é a sua antes de continuar.</Aviso>
          <DefinirSenhaForm
            textoBotao="Salvar e entrar"
            onSuccess={() => {
              router.push('/painel')
              router.refresh()
            }}
          />
        </>
      )}
    </AuthShell>
  )
}
