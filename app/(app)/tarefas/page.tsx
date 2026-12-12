import { createClient } from '@/lib/supabase/server'
import { lerEquipe, nomePorId } from '@/lib/dados'
import { diasAte, hojeBrasil } from '@/lib/dominio/datas'
import type { Tarefa } from '@/lib/tipos'
import ListaTarefas from '../../_components/crm/ListaTarefas'
import NovaTarefa from '../../_components/crm/NovaTarefa'
import { PageHeader, Secao } from '../../_components/ui'

export default async function TarefasPage() {
  const supabase = await createClient()
  const [{ data }, { data: projetos }, equipe] = await Promise.all([
    supabase.from('tarefas').select('*').is('concluida_em', null).order('vencimento', { nullsFirst: false }),
    supabase.from('projetos').select('id, codigo, titulo, etapa, clientes(nome)').not('etapa', 'in', '(concluido,cancelado)'),
    lerEquipe(),
  ])
  const tarefas = (data ?? []) as Tarefa[]
  const hoje = hojeBrasil()
  const ps = ((projetos ?? []) as unknown as { id: string; codigo: number; titulo: string | null; clientes: { nome: string } | null }[])
  const nomeProjeto = Object.fromEntries(ps.map((p) => [p.id, `${p.clientes?.nome ?? ''} · ${p.titulo ?? `P-${p.codigo}`}`]))
  const grupos: [string, (d: number | null) => boolean][] = [
    ['Atrasadas', (d) => d !== null && d < 0], ['Hoje', (d) => d === 0], ['Próximos 7 dias', (d) => d !== null && d > 0 && d <= 7],
    ['Depois', (d) => d !== null && d > 7], ['Sem data', (d) => d === null],
  ]
  const atrasadas = tarefas.filter((t) => (diasAte(t.vencimento, hoje) ?? 0) < 0).length

  return (
    <>
      <PageHeader title="Tarefas" subtitle={`${tarefas.length} abertas, ${atrasadas} atrasadas`} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid gap-4">
          {grupos.map(([nome, f]) => {
            const ts = tarefas.filter((t) => f(diasAte(t.vencimento, hoje)))
            return ts.length ? <Secao key={nome} titulo={nome} extra={ts.length}><ListaTarefas tarefas={ts} nomes={nomePorId(equipe)} projetos={nomeProjeto} /></Secao> : null
          })}
          {!tarefas.length && <Secao titulo="Tudo em dia"><p className="text-[13px] text-ink-soft">Nenhuma tarefa aberta.</p></Secao>}
        </div>
        <Secao titulo="Nova tarefa">
          <NovaTarefa equipe={equipe.map((e) => ({ id: e.id, nome: e.nome }))} projetos={ps.map((p) => ({ id: p.id, nome: nomeProjeto[p.id] }))} />
        </Secao>
      </div>
    </>
  )
}
