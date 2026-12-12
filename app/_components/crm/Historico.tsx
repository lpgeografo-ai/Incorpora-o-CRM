'use client'

import { useActionState, useRef } from 'react'
import { registrarInteracao } from '@/lib/actions/clientes'
import type { Resultado } from '@/lib/actions/form'
import { TIPOS_INTERACAO } from '@/lib/dominio/constantes'
import { fmtData } from '@/lib/dominio/datas'
import { Aviso, Button, inputClass } from '../ui'

export type ItemHistorico = { id: string; tipo: string; descricao: string; ocorrida_em: string; autor: string | null; projeto: string | null }

const ROTULO: Record<string, string> = { ...TIPOS_INTERACAO, etapa: 'Mudança de etapa', sistema: 'Sistema' }

export default function Historico({ itens, clienteId, projetoId }: { itens: ItemHistorico[]; clienteId: string | null; projetoId: string | null }) {
  const form = useRef<HTMLFormElement>(null)
  const [estado, acao, enviando] = useActionState<Resultado, FormData>(async (prev, fd) => {
    const r = await registrarInteracao(prev, fd)
    if (r?.ok) form.current?.reset()
    return r
  }, null)

  return (
    <div>
      <form ref={form} action={acao} className="mb-4 grid grid-cols-[8.5rem_minmax(0,1fr)_auto] gap-2">
        {clienteId && <input type="hidden" name="cliente_id" value={clienteId} />}
        {projetoId && <input type="hidden" name="projeto_id" value={projetoId} />}
        <select name="tipo" aria-label="Tipo" className={inputClass}>
          {Object.entries(TIPOS_INTERACAO).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <input name="descricao" required placeholder="Registrar contato ou anotação" className={inputClass} />
        <Button type="submit" disabled={enviando}>Registrar</Button>
      </form>
      {estado && !estado.ok && <Aviso tom="erro">{estado.mensagem}</Aviso>}
      {itens.length === 0 ? <p className="text-[13px] text-ink-soft">Sem registros.</p> : (
        <ol className="ml-1.5 border-l-2 border-line pl-4">
          {itens.map((i) => (
            <li key={i.id} className="relative pb-3 text-[13px]">
              <span className={`absolute top-1.5 -left-[23px] h-2.5 w-2.5 rounded-full border-2 border-accent ${i.tipo === 'etapa' ? 'bg-accent' : 'bg-surface'}`} />
              <b>{ROTULO[i.tipo] ?? 'Nota'}</b>
              <span className="text-ink-soft"> · {fmtData(i.ocorrida_em)}{i.autor ? ` · ${i.autor}` : ''}{i.projeto ? ` · ${i.projeto}` : ''}</span>
              <div className="text-ink">{i.descricao}</div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
