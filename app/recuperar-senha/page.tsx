'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AuthShell from '../_components/AuthShell'
import { Aviso, Button, Field, inputClass } from '../_components/ui'

export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/auth/callback`,
    })
    setEnviando(false)
    if (error) return setErro(error.message)
    setEnviado(true)
  }

  return (
    <AuthShell>
      {enviado ? (
        <p className="text-[13px] text-ink">Se esse e-mail estiver cadastrado, você vai receber um link para redefinir a senha em instantes.</p>
      ) : (
        <form onSubmit={enviar}>
          <p className="mb-4 text-[12.5px] text-ink-soft">Informe o e-mail da sua conta para receber um link de redefinição de senha.</p>
          <Field label="E-mail">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus className={inputClass} />
          </Field>
          {erro && <Aviso tom="erro">{erro}</Aviso>}
          <Button type="submit" disabled={enviando} className="mt-1 w-full">{enviando ? 'Enviando...' : 'Enviar link'}</Button>
        </form>
      )}
      <Link href="/login" className="mt-5 flex items-center gap-1.5 text-[12.5px] text-ink-soft hover:text-ink">
        <ArrowLeft size={13} /> Voltar ao login
      </Link>
    </AuthShell>
  )
}
