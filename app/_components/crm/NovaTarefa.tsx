'use client'

import { useActionState, useRef } from 'react'
import { criarTarefa } from '@/lib/actions/tarefas'
import type { Resultado } from '@/lib/actions/form'
import { hojeBrasil, somarDias } from '@/lib/dominio/datas'
import { Aviso, Button, Field, inputClass } from '../ui'

export default function NovaTarefa({ projetoId, equipe, projetos }: {
  projetoId?: string; equipe: { id: string; nome: string }[]; projetos?: { id: string; nome: string }[]
}) {
  const form = useRef<HTMLFormElement>(null)
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(async (prev, fd) => {
    const r = await criarTarefa(prev, fd)
    if (r?.ok) form.current?.reset()
    return r
  }, null)
  return (
    <form ref={form} action={acao}>
      {projetoId && <input type="hidden" name="projeto_id" value={projetoId} />}
      <Field label="Tarefa *"><input name="titulo" required className={inputClass} /></Field>
      <div className="grid gap-x-3 sm:grid-cols-2">
        {projetos && (
          <Field label="Projeto">
            <select name="projeto_id" className={inputClass}><option value="">Sem projeto</option>{projetos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>
          </Field>
        )}
        <Field label="Vencimento"><input name="vencimento" type="date" defaultValue={somarDias(hojeBrasil(), 1)} className={inputClass} /></Field>
        <Field label="Responsável">
          <select name="responsavel_id" className={inputClass}>{equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>
        </Field>
      </div>
      {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
      <Button type="submit" disabled={salvando}>Adicionar</Button>
    </form>
  )
}
