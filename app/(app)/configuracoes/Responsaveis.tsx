'use client'

import { useActionState, useRef, useTransition } from 'react'
import { alternarResponsavel, salvarResponsavel } from '@/lib/actions/configuracoes'
import type { Resultado } from '@/lib/actions/form'
import { Aviso, Button, Field, inputClass, td, th } from '../../_components/ui'

export type RT = { id: string; nome: string; conselho: string; registro: string; uf: string; email: string | null; telefone: string | null; ativo: boolean }

export default function Responsaveis({ lista }: { lista: RT[] }) {
  const form = useRef<HTMLFormElement>(null)
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(async (prev, fd) => { const r = await salvarResponsavel(prev, fd); if (r?.ok) form.current?.reset(); return r }, null)
  const [, iniciar] = useTransition()
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="overflow-x-auto">
        {lista.length === 0 ? <p className="text-[13px] text-ink-soft">Nenhum RT cadastrado.</p> : (
          <table className="w-full text-sm">
            <thead><tr><th className={th}>Nome</th><th className={th}>Registro</th><th className={th}>Contato</th><th className={th}>Ativo</th></tr></thead>
            <tbody>{lista.map((r) => (
              <tr key={r.id} className={r.ativo ? '' : 'opacity-50'}>
                <td className={td}>{r.nome}</td><td className={`${td} whitespace-nowrap`}>{r.conselho} {r.registro}/{r.uf}</td>
                <td className={td}>{[r.email, r.telefone].filter(Boolean).join(' · ') || '—'}</td>
                <td className={td}><input type="checkbox" defaultChecked={r.ativo} onChange={(e) => { const a = e.target.checked; iniciar(async () => { await alternarResponsavel(r.id, a) }) }} /></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <form ref={form} action={acao}>
        <Field label="Nome *"><input name="nome" required className={inputClass} /></Field>
        <div className="grid gap-x-3 sm:grid-cols-3">
          <Field label="Conselho"><select name="conselho" className={inputClass}><option>CREA</option><option>CAU</option><option>CFT</option></select></Field>
          <Field label="Registro *"><input name="registro" required className={inputClass} /></Field>
          <Field label="UF"><input name="uf" defaultValue="SP" maxLength={2} className={inputClass} /></Field>
        </div>
        <div className="grid gap-x-3 sm:grid-cols-3">
          <Field label="CPF"><input name="cpf" className={inputClass} /></Field>
          <Field label="E-mail"><input name="email" type="email" className={inputClass} /></Field>
          <Field label="Telefone"><input name="telefone" className={inputClass} /></Field>
        </div>
        {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
        <Button type="submit" disabled={salvando}>Adicionar RT</Button>
      </form>
    </div>
  )
}
