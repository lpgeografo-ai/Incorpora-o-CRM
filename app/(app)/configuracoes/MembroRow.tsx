'use client'

import { useState, useTransition } from 'react'
import { alterarPapel } from '@/lib/actions/equipe'
import type { Role } from '@/lib/perfil'

type Membro = { id: string; nome: string; email: string; role: Role }

export default function MembroRow({ membro, euMesmo }: { membro: Membro; euMesmo: boolean }) {
  const [pendente, iniciar] = useTransition()
  const [erro, setErro] = useState<string | null>(null)

  function mudar(role: Role) {
    setErro(null)
    iniciar(async () => {
      try {
        await alterarPapel(membro.id, role)
      } catch (e) {
        setErro((e as Error).message)
      }
    })
  }

  return (
    <tr className="border-t border-line-soft">
      <td className="px-5 py-2.5 text-ink">{membro.nome}{euMesmo && <span className="ml-1.5 text-xs text-ink-soft">(você)</span>}</td>
      <td className="px-5 py-2.5 text-ink-soft">{membro.email}</td>
      <td className="px-5 py-2.5">
        <select
          value={membro.role}
          disabled={pendente || euMesmo}
          onChange={(e) => mudar(e.target.value as Role)}
          className="campo rounded-md border border-line bg-surface px-2 py-1 text-[13px] disabled:opacity-60"
        >
          <option value="colaborador">Colaborador</option>
          <option value="socio">Sócio</option>
        </select>
        {erro && <div className="mt-1 text-xs text-danger">{erro}</div>}
      </td>
    </tr>
  )
}
