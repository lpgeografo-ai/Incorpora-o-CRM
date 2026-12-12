'use client'

import Link from 'next/link'
import { useMemo, useState, useTransition } from 'react'
import { mudarEtapa } from '@/lib/actions/projetos'
import { ETAPAS, ETAPA_ROTULO, type Etapa } from '@/lib/dominio/constantes'
import { diasAte, fmtData } from '@/lib/dominio/datas'
import { brl0, iniciais } from '@/lib/dominio/formato'
import { Prazo } from '../../_components/crm/ListaTarefas'
import { Aviso, Button, Card, inputClass, td, th } from '../../_components/ui'

const filtro = 'campo rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink'

export type CartaoProjeto = {
  id: string; codigo: number; titulo: string | null; etapa: Etapa; etapa_alterada_em: string; motivo_cancelamento: string | null
  responsavel_id: string | null; valor_imovel_proposto: number | null; proximo_passo: string | null; proximo_passo_em: string | null
  cliente: string; municipio: string | null
}

export default function Funil({ projetos, equipe, filtrosIniciais }: {
  projetos: CartaoProjeto[]; equipe: { id: string; nome: string }[]; filtrosIniciais: { q: string; resp: string; cidade: string }
}) {
  const [f, setF] = useState(filtrosIniciais)
  const [cancelados, setCancelados] = useState(false)
  const [aviso, setAviso] = useState<{ ok: boolean; mensagem: string } | null>(null)
  const [pendente, iniciar] = useTransition()
  const nomes = Object.fromEntries(equipe.map((e) => [e.id, e.nome]))
  const cidades = useMemo(() => [...new Set(projetos.map((p) => p.municipio).filter(Boolean))].sort() as string[], [projetos])
  const q = f.q.toLowerCase()
  const filtra = (p: CartaoProjeto) => (!f.resp || p.responsavel_id === f.resp) && (!f.cidade || p.municipio === f.cidade)
    && (!q || `${p.cliente} ${p.titulo ?? ''}`.toLowerCase().includes(q))
  const lista = projetos.filter(filtra)
  const canc = lista.filter((p) => p.etapa === 'cancelado')

  function mover(id: string, etapa: string) {
    setAviso(null)
    iniciar(async () => setAviso(await mudarEtapa(id, etapa)))
  }

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Buscar cliente ou projeto" className={`${filtro} min-w-[200px]`} />
        <select value={f.resp} onChange={(e) => setF({ ...f, resp: e.target.value })} className={filtro}>
          <option value="">Todos os responsáveis</option>
          {equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
        <select value={f.cidade} onChange={(e) => setF({ ...f, cidade: e.target.value })} className={filtro}>
          <option value="">Todas as cidades</option>
          {cidades.map((c) => <option key={c}>{c}</option>)}
        </select>
        <Button variant="outline" onClick={() => setCancelados(!cancelados)}>{cancelados ? 'Ocultar' : 'Ver'} cancelados ({canc.length})</Button>
        {pendente && <span className="text-[13px] text-ink-soft">Atualizando...</span>}
      </div>
      {aviso?.mensagem && <Aviso tom={aviso.ok ? 'info' : 'erro'}>{aviso.mensagem}</Aviso>}

      <div className="grid snap-x auto-cols-[minmax(240px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-3">
        {ETAPAS.map(([k, rotulo]) => {
          const ps = lista.filter((p) => p.etapa === k)
          return (
            <div key={k} className="min-h-[220px] snap-start rounded-xl bg-line/45 p-2.5">
              <h3 className="mx-1 mb-2.5 flex justify-between text-[13px] font-semibold">{rotulo}<span className="font-medium text-ink-soft">{ps.length}</span></h3>
              {ps.map((p) => <Cartao key={p.id} p={p} responsavel={p.responsavel_id ? nomes[p.responsavel_id] : undefined} onMover={mover} />)}
            </div>
          )
        })}
      </div>

      {cancelados && (
        <Card className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr><th className={th}>Cliente</th><th className={th}>Projeto</th><th className={th}>Motivo</th><th className={th}>Desde</th></tr></thead>
            <tbody>{canc.length ? canc.map((p) => (
              <tr key={p.id}><td className={td}><Link href={`/projetos/${p.id}`} className="font-semibold text-accent">{p.cliente}</Link></td>
                <td className={td}>{p.titulo ?? `P-${p.codigo}`}</td><td className={td}>{p.motivo_cancelamento ?? '—'}</td><td className={td}>{fmtData(p.etapa_alterada_em)}</td></tr>
            )) : <tr><td colSpan={4} className={`${td} text-ink-soft`}>Nenhum.</td></tr>}</tbody>
          </table>
        </Card>
      )}
    </>
  )
}

function Cartao({ p, responsavel, onMover }: { p: CartaoProjeto; responsavel?: string; onMover: (id: string, etapa: string) => void }) {
  const parado = -(diasAte(p.etapa_alterada_em.slice(0, 10)) ?? 0)
  return (
    <div className="mb-2 rounded-lg border border-line bg-surface p-3 text-[13px]">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Link href={`/projetos/${p.id}`} className="block text-sm font-bold text-ink hover:text-accent">{p.cliente}</Link>
          <span className="text-ink-soft">{p.titulo ?? `P-${p.codigo}`}</span>
        </div>
        {responsavel && <span title={responsavel} className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-bold text-accent-strong">{iniciais(responsavel)}</span>}
      </div>
      <div className="text-ink-soft">VA {p.valor_imovel_proposto ? brl0(p.valor_imovel_proposto) : '—'} · <span className={parado > 15 ? 'font-semibold text-warn' : ''}>{parado} d na etapa</span></div>
      <div className="mt-1.5 rounded-md bg-bg px-2 py-1 text-xs">
        {p.proximo_passo ? <>→ {p.proximo_passo} · <Prazo data={p.proximo_passo_em} /></> : <span className="font-semibold text-warn">Sem próximo passo</span>}
      </div>
      <select aria-label="Etapa" value={p.etapa} onChange={(e) => onMover(p.id, e.target.value)} className={`${inputClass} mt-2 py-1 text-[13px]`}>
        {[...ETAPAS.map(([k]) => k), 'cancelado' as const].map((k) => <option key={k} value={k}>{ETAPA_ROTULO[k]}</option>)}
      </select>
    </div>
  )
}
