'use client'

import { useActionState, useRef, useTransition } from 'react'
import { excluirHonorario, lancarHonorario, marcarRecebido } from '@/lib/actions/projetos'
import type { Resultado } from '@/lib/actions/form'
import { SERVICOS_HONORARIO } from '@/lib/dominio/constantes'
import { diasAte, fmtData, hojeBrasil, somarDias } from '@/lib/dominio/datas'
import { brl, brl0 } from '@/lib/dominio/formato'
import type { Honorario } from '@/lib/tipos'
import { Aviso, Button, Card, Field, Secao, Tag, inputClass, td, th } from '../../../_components/ui'

export function TabelaHonorarios({ itens, hoje, clientes }: { itens: (Honorario & { cliente?: string })[]; hoje: string; clientes?: boolean }) {
  const [pendente, iniciar] = useTransition()
  if (!itens.length) return <p className="p-4 text-[13px] text-ink-soft">Nenhum lançamento.</p>
  return (
    <table className={`w-full text-sm ${pendente ? 'opacity-70' : ''}`}>
      <thead><tr>{clientes && <th className={th}>Cliente</th>}<th className={th}>Serviço</th><th className={th}>Parc.</th><th className={th}>Vencimento</th><th className={`${th} text-right`}>Valor</th><th className={th}>Recebido</th><th className={th}></th></tr></thead>
      <tbody>
        {itens.map((h) => {
          const atraso = !h.recebido_em ? diasAte(h.vencimento, hoje) : null
          return (
            <tr key={h.id}>
              {clientes && <td className={td}><a href={`/projetos/${h.projeto_id}?aba=honorarios`} className="text-accent">{h.cliente}</a></td>}
              <td className={td}>{h.servico}</td>
              <td className={td}>{h.parcela}/{h.total_parcelas}</td>
              <td className={`${td} whitespace-nowrap`}>{fmtData(h.vencimento)} {atraso !== null && atraso < 0 && <Tag tom="erro">{-atraso} d</Tag>}</td>
              <td className={`${td} text-right tabular-nums`}>{brl(h.valor)}</td>
              <td className={td}><input type="checkbox" aria-label="Recebido" checked={!!h.recebido_em} onChange={(e) => { const v = e.target.checked; iniciar(async () => { await marcarRecebido(h.id, v) }) }} /> {h.recebido_em && <span className="text-xs text-ink-soft">{fmtData(h.recebido_em)}</span>}</td>
              <td className={td}><button aria-label="Excluir" className="text-lg leading-none text-ink-soft hover:text-danger" onClick={() => iniciar(async () => { await excluirHonorario(h.id) })}>×</button></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export default function Honorarios({ projetoId, itens, hoje }: { projetoId: string; itens: Honorario[]; hoje: string }) {
  const form = useRef<HTMLFormElement>(null)
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(async (prev, fd) => {
    const r = await lancarHonorario(prev, fd); if (r?.ok) form.current?.reset(); return r
  }, null)
  const total = itens.reduce((s, h) => s + Number(h.valor), 0)
  const recebido = itens.filter((h) => h.recebido_em).reduce((s, h) => s + Number(h.valor), 0)
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(10em,1fr))] gap-4">
        {[['Contratado', total], ['Recebido', recebido], ['A receber', total - recebido]].map(([l, v]) => (
          <Card key={l as string} className="px-4 py-3"><div className="text-[13px] text-ink-soft">{l}</div><div className="text-2xl font-bold tracking-tight">{brl0(v as number)}</div></Card>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="overflow-x-auto"><TabelaHonorarios itens={itens} hoje={hoje} /></Card>
        <Secao titulo="Lançar honorário">
          <form ref={form} action={acao}>
            <input type="hidden" name="projeto_id" value={projetoId} />
            <Field label="Serviço"><select name="servico" className={inputClass}>{SERVICOS_HONORARIO.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <div className="grid gap-x-3 sm:grid-cols-3">
              <Field label="Valor total (R$)"><input name="valor_total" required inputMode="decimal" className={inputClass} /></Field>
              <Field label="Parcelas"><input name="parcelas" type="number" min={1} max={60} defaultValue={1} className={inputClass} /></Field>
              <Field label="1º vencimento"><input name="vencimento" type="date" defaultValue={somarDias(hojeBrasil(), 10)} className={inputClass} /></Field>
            </div>
            {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
            <Button type="submit" disabled={salvando}>Lançar</Button>
          </form>
        </Secao>
      </div>
    </div>
  )
}
