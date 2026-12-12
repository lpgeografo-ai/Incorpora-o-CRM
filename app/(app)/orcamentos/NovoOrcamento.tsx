'use client'

import { useState, useTransition } from 'react'
import { novaVersao } from '@/lib/actions/orcamentos'
import { Button } from '../../_components/ui'

export default function NovoOrcamento({ projetos }: { projetos: { id: string; nome: string }[] }) {
  const [id, setId] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Projeto" value={id} onChange={(e) => setId(e.target.value)} className="campo w-72 max-w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink">
        <option value="">Escolha o projeto…</option>
        {projetos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </select>
      <Button disabled={!id || pendente} onClick={() => iniciar(async () => { const r = await novaVersao(id); if (r && !r.ok) setMsg(r.mensagem) })}>{pendente ? 'Criando...' : '+ Novo orçamento'}</Button>
      {msg && <span className="w-full text-[13px] text-danger">{msg}</span>}
    </div>
  )
}
