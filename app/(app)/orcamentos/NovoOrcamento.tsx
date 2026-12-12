'use client'

import { useState, useTransition } from 'react'
import { novaVersao } from '@/lib/actions/orcamentos'
import { Button, inputClass } from '../../_components/ui'

export default function NovoOrcamento({ projetos }: { projetos: { id: string; nome: string }[] }) {
  const [id, setId] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Projeto" value={id} onChange={(e) => setId(e.target.value)} className={`${inputClass} w-auto max-w-72`}>
        <option value="">Escolha o projeto…</option>
        {projetos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </select>
      <Button disabled={!id || pendente} onClick={() => iniciar(async () => { const r = await novaVersao(id); if (r && !r.ok) setMsg(r.mensagem) })}>{pendente ? 'Criando...' : '+ Novo orçamento'}</Button>
      {msg && <span className="w-full text-[13px] text-danger">{msg}</span>}
    </div>
  )
}
