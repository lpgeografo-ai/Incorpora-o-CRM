'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { excluirCliente } from '@/lib/actions/clientes'
import { Button } from '../../../_components/ui'

export default function ExcluirCliente({ id }: { id: string }) {
  const [confirmar, setConfirmar] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()
  const router = useRouter()

  if (!confirmar) return <Button variant="danger" onClick={() => setConfirmar(true)}>Excluir</Button>
  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] text-danger">{erro ?? 'Excluir este cliente?'}</span>
      <Button variant="danger" disabled={pendente} onClick={() => iniciar(async () => {
        const r = await excluirCliente(id)
        if (r?.ok) router.push('/clientes')
        else setErro(r?.mensagem ?? 'Não foi possível excluir.')
      })}>Sim, excluir</Button>
      <Button variant="outline" onClick={() => { setConfirmar(false); setErro(null) }}>Cancelar</Button>
    </div>
  )
}
