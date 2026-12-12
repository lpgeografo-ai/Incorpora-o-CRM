import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { diasAte, hojeBrasil } from '@/lib/dominio/datas'
import { brl0 } from '@/lib/dominio/formato'
import type { Honorario } from '@/lib/tipos'
import { Card, PageHeader } from '../../_components/ui'
import { TabelaHonorarios } from '../projetos/[id]/Honorarios'

const FILTROS = [['abertos', 'A receber'], ['atrasados', 'Atrasados'], ['recebidos', 'Recebidos'], ['todos', 'Todos']] as const

export default async function FinanceiroPage({ searchParams }: PageProps<'/financeiro'>) {
  const f = String((await searchParams).f ?? 'abertos')
  const supabase = await createClient()
  const { data } = await supabase.from('honorarios').select('*, projetos(clientes(nome))').order('vencimento')
  const hoje = hojeBrasil()
  const todos = ((data ?? []) as unknown as (Honorario & { projetos: { clientes: { nome: string } | null } | null })[])
    .map(({ projetos, ...h }) => ({ ...h, valor: Number(h.valor), cliente: projetos?.clientes?.nome ?? '—' }))
  const abertos = todos.filter((h) => !h.recebido_em)
  const atrasados = abertos.filter((h) => (diasAte(h.vencimento, hoje) ?? 0) < 0)
  const em30 = abertos.filter((h) => { const d = diasAte(h.vencimento, hoje) ?? -1; return d >= 0 && d <= 30 })
  const recebidosMes = todos.filter((h) => h.recebido_em?.slice(0, 7) === hoje.slice(0, 7))
  const soma = (l: { valor: number }[]) => brl0(l.reduce((s, h) => s + h.valor, 0))
  const lista = { abertos, atrasados, recebidos: todos.filter((h) => h.recebido_em), todos }[f as 'abertos'] ?? abertos

  return (
    <>
      <PageHeader title="Financeiro" subtitle="Honorários do escritório por processo" />
      <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(10em,1fr))] gap-4">
        {([['Atrasado', soma(atrasados), atrasados.length > 0], ['Vence em 30 dias', soma(em30), false], ['Recebido no mês', soma(recebidosMes), false], ['Total a receber', soma(abertos), false]] as const).map(([l, v, alerta]) => (
          <Card key={l} className="px-4 py-3"><div className="text-[13px] text-ink-soft">{l}</div><div className={`text-2xl font-bold tracking-tight ${alerta ? 'text-danger' : ''}`}>{v}</div></Card>
        ))}
      </div>
      <nav className="mb-4 flex flex-wrap gap-1.5">
        {FILTROS.map(([k, l]) => <Link key={k} href={`/financeiro?f=${k}`} className={`rounded-full border px-3.5 py-1.5 text-[13px] ${f === k ? 'border-accent bg-accent font-semibold text-white' : 'border-line bg-surface'}`}>{l}</Link>)}
      </nav>
      <Card className="overflow-x-auto"><TabelaHonorarios itens={lista} hoje={hoje} clientes /></Card>
      <p className="mt-2 text-[13px] text-ink-soft">Os honorários são lançados na aba “Honorários” de cada projeto.</p>
    </>
  )
}
