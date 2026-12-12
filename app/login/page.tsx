'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AuthShell from '../_components/AuthShell'
import PasswordInput from '../_components/PasswordInput'
import { Aviso, Button, Field, inputClass } from '../_components/ui'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const router = useRouter()

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setCarregando(true)

    const supabase = createClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha })

    if (error || !data.user) {
      // Só credencial inválida vira "e-mail ou senha incorretos"; o resto
      // (Supabase pausado, chave errada, rede) mostra a causa real.
      if (!error || error.code === 'invalid_credentials') setErro('E-mail ou senha incorretos.')
      else if (error.code === 'email_not_confirmed') setErro('E-mail ainda não confirmado. Verifique sua caixa de entrada.')
      else setErro(`Não foi possível entrar (${error.code ?? error.status ?? 'erro'}): ${error.message}`)
      setCarregando(false)
      return
    }

    const { data: perfil } = await supabase.from('perfis').select('role').eq('id', data.user.id).maybeSingle()
    if (!perfil) {
      await supabase.auth.signOut()
      setErro('Usuário sem perfil no escritório. Peça a um sócio para convidar você.')
      setCarregando(false)
      return
    }

    router.push('/painel')
    router.refresh()
  }

  return (
    <AuthShell>
      <form onSubmit={entrar}>
        <Field label="E-mail">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus autoComplete="email" className={inputClass} />
        </Field>
        <Field label="Senha">
          <PasswordInput value={senha} onChange={(e) => setSenha(e.target.value)} required autoComplete="current-password" />
        </Field>
        {erro && <Aviso tom="erro">{erro}</Aviso>}
        <Button type="submit" disabled={carregando} className="mt-1 w-full">{carregando ? 'Entrando...' : 'Entrar'}</Button>
        <Link href="/recuperar-senha" className="mt-5 block text-center text-[12.5px] text-ink-soft hover:text-ink">
          Esqueci minha senha
        </Link>
      </form>
    </AuthShell>
  )
}
