import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ETAPA_ROTULO, type Etapa } from '@/lib/dominio/constantes'
import { brl0 } from '@/lib/dominio/formato'
import { Card, EmptyState, LinkButton, PageHeader, Tag, inputClass, td, th } from '../../_components/ui'

type Linha = {
  id: string; nome: string; telefone: string | null; municipio: string | null; origem: string | null
  renda_mensal: number | null; conjuge_nome: string | null; conjuge_renda_mensal: number | null
  projetos: { id: string; etapa: Etapa }[]
}

export default async function ClientesPage({ searchParams }: PageProps<'/clientes'>) {
  const q = String((await searchParams).q ?? '').trim()
  const supabase = await createClient()
  let consulta = supabase
    .from('clientes')
    .select('id, nome, telefone, municipio, origem, renda_mensal, conjuge_nome, conjuge_renda_mensal, projetos(id, etapa)')
    .order('nome')
  if (q) consulta = consulta.or(`nome.ilike.%${q.replace(/[%,()]/g, '')}%,cpf.ilike.%${q.replace(/\D/g, '') || '§'}%`)
  const { data, error } = await consulta
  const clientes = (data ?? []) as unknown as Linha[]

  return (
    <>
      <PageHeader title="Clientes" subtitle={`${clientes.length} pessoa(s) física(s)`} actions={<LinkButton href="/clientes/novo">+ Novo cliente</LinkButton>} />
      <form className="mb-4 flex max-w-md gap-2">
        <input name="q" defaultValue={q} placeholder="Buscar por nome ou CPF" className={inputClass} />
      </form>
      {error && <p className="mb-3 text-sm text-danger">{error.message}</p>}
      <Card className="overflow-x-auto">
        {clientes.length === 0 ? <EmptyState>{q ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda.'}</EmptyState> : (
          <table className="w-full text-sm">
            <thead><tr><th className={th}>Nome</th><th className={th}>Telefone</th><th className={th}>Município</th><th className={`${th} text-right`}>Renda familiar</th><th className={th}>Processos</th><th className={th}>Origem</th></tr></thead>
            <tbody>
              {clientes.map((c) => (
                <tr key={c.id} className="hover:bg-accent-soft/40">
                  <td className={td}>
                    <Link href={`/clientes/${c.id}`} className="font-semibold text-ink hover:text-accent">{c.nome}</Link>
                    {c.conjuge_nome && <div className="text-xs text-ink-soft">+ {c.conjuge_nome}</div>}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{c.telefone ?? '—'}</td>
                  <td className={td}>{c.municipio ?? '—'}</td>
                  <td className={`${td} text-right tabular-nums whitespace-nowrap`}>{brl0((c.renda_mensal ?? 0) + (c.conjuge_renda_mensal ?? 0))}</td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-1">
                      {c.projetos.length ? c.projetos.map((p) => <Tag key={p.id} tom={p.etapa === 'cancelado' ? 'neutro' : 'info'}>{ETAPA_ROTULO[p.etapa]}</Tag>) : <span className="text-ink-soft">—</span>}
                    </div>
                  </td>
                  <td className={td}>{c.origem ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}
