'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Aviso, Button, Field } from './ui'
import PasswordInput from './PasswordInput'

export default function DefinirSenhaForm({ textoBotao = 'Salvar nova senha', onSuccess }: { textoBotao?: string; onSuccess?: () => void }) {
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const [salvando, setSalvando] = useState(false)

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setOk(false)
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
    if (senha !== confirmacao) return setErro('As senhas não coincidem.')

    setSalvando(true)
    const { error } = await createClient().auth.updateUser({ password: senha })
    setSalvando(false)
    if (error) return setErro(error.message)

    setSenha('')
    setConfirmacao('')
    setOk(true)
    onSuccess?.()
  }

  return (
    <form onSubmit={salvar}>
      <Field label="Nova senha">
        <PasswordInput value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={8} autoComplete="new-password" />
      </Field>
      <Field label="Confirmar nova senha">
        <PasswordInput value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} required minLength={8} autoComplete="new-password" />
      </Field>
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {ok && <Aviso tom="ok">Senha atualizada.</Aviso>}
      <Button type="submit" disabled={salvando}>{salvando ? 'Salvando...' : textoBotao}</Button>
    </form>
  )
}
