'use client'

import { useActionState, useState, useTransition } from 'react'
import { importarCubAgora, salvarValorCub } from '@/lib/actions/cub'
import type { Resultado } from '@/lib/actions/form'
import { Aviso, Button, Field, inputClass } from '../../_components/ui'

export function BotaoImportar() {
  const [msg, setMsg] = useState<Resultado>(null)
  const [pendente, iniciar] = useTransition()
  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="outline" disabled={pendente} onClick={() => iniciar(async () => setMsg(await importarCubAgora()))}>{pendente ? 'Importando...' : 'Importar agora'}</Button>
      {msg && <span className={`text-xs ${msg.ok ? 'text-ok' : 'text-danger'}`}>{msg.mensagem}</span>}
    </div>
  )
}

const TIPOS = ['R1', 'PP4', 'R8', 'R16', 'PIS', 'RP1Q', 'CAL8', 'CSL8', 'CSL16', 'CAL16', 'GI']

export function FormValorCub() {
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(salvarValorCub, null)
  return (
    <form action={acao}>
      <div className="grid gap-x-3 sm:grid-cols-3">
        <Field label="Mês"><input name="mes" type="month" required className={inputClass} /></Field>
        <Field label="Tipo"><select name="tipo" className={inputClass}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Padrão"><select name="padrao" defaultValue="normal" className={inputClass}><option value="baixo">Baixo</option><option value="normal">Normal</option><option value="alto">Alto</option><option value="unico">Único</option></select></Field>
        <Field label="Valor (R$/m²)"><input name="valor" inputMode="decimal" required className={inputClass} /></Field>
      </div>
      <label className="mb-3 flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="desonerado" /> Com desoneração</label>
      {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
      <Button type="submit" disabled={salvando}>Salvar valor</Button>
    </form>
  )
}
