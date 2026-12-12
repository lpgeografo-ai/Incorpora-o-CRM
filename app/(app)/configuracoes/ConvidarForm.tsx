'use client'

import { useActionState } from 'react'
import { convidarMembro, type EstadoForm } from '@/lib/actions/equipe'
import { Aviso, Button, Field, inputClass } from '../../_components/ui'

export default function ConvidarForm() {
  const [estado, enviar, enviando] = useActionState<EstadoForm, FormData>(convidarMembro, null)

  return (
    <form action={enviar} key={estado?.ok ? estado.mensagem : 'form'}>
      <div className="grid gap-x-3.5 sm:grid-cols-2">
        <Field label="Nome"><input name="nome" required className={inputClass} /></Field>
        <Field label="E-mail"><input name="email" type="email" required className={inputClass} /></Field>
        <Field label="Papel">
          <select name="role" defaultValue="colaborador" className={inputClass}>
            <option value="colaborador">Colaborador</option>
            <option value="socio">Sócio</option>
          </select>
        </Field>
      </div>
      {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
      <Button type="submit" disabled={enviando}>{enviando ? 'Enviando...' : 'Enviar convite'}</Button>
    </form>
  )
}
