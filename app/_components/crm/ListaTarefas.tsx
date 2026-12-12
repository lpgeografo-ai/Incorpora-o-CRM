'use client'

import Link from 'next/link'
import { useOptimistic, useTransition } from 'react'
import { alternarTarefa } from '@/lib/actions/tarefas'
import { diasAte, fmtDiaMes } from '@/lib/dominio/datas'
import type { Tarefa } from '@/lib/tipos'
import { Tag } from '../ui'

export function Prazo({ data, hoje }: { data: string | null; hoje?: string }) {
  const d = diasAte(data, hoje)
  if (d === null) return <span className="text-ink-soft">sem data</span>
  if (d < 0) return <span className="font-semibold text-danger">{-d} d atrasado</span>
  if (d === 0) return <span className="font-semibold text-warn">hoje</span>
  return <span className="text-ink-soft">{fmtDiaMes(data)}</span>
}

export default function ListaTarefas({ tarefas, nomes, projetos }: { tarefas: Tarefa[]; nomes: Record<string, string>; projetos?: Record<string, string> }) {
  const [lista, marcar] = useOptimistic(tarefas, (atual, { id, feita }: { id: string; feita: boolean }) =>
    atual.map((t) => (t.id === id ? { ...t, concluida_em: feita ? new Date().toISOString() : null } : t)))
  const [, iniciar] = useTransition()

  if (!lista.length) return <p className="text-[13px] text-ink-soft">Nenhuma tarefa.</p>
  return (
    <ul>
      {lista.map((t) => {
        const feita = !!t.concluida_em
        return (
          <li key={t.id} className="flex items-start gap-2.5 border-t border-line-soft py-2 first:border-0">
            <input
              type="checkbox" checked={feita} aria-label="Concluir" className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]"
              onChange={(e) => { const f = e.target.checked; iniciar(async () => { marcar({ id: t.id, feita: f }); await alternarTarefa(t.id, f) }) }}
            />
            <div className={`min-w-0 flex-1 text-[13.5px] ${feita ? 'text-ink-soft line-through' : 'text-ink'}`}>
              {t.titulo} {t.automatica && <Tag>auto</Tag>}
              <div className="text-xs text-ink-soft">
                {t.projeto_id && projetos?.[t.projeto_id] && <><Link href={`/projetos/${t.projeto_id}`} className="text-accent">{projetos[t.projeto_id]}</Link> · </>}
                {t.responsavel_id ? nomes[t.responsavel_id] ?? '' : ''}
              </div>
            </div>
            <div className="text-[13px] whitespace-nowrap">{feita ? <span className="text-ink-soft">feita</span> : <Prazo data={t.vencimento} />}</div>
          </li>
        )
      })}
    </ul>
  )
}
