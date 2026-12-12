import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil } from '@/lib/perfil'
import { lerEquipe } from '@/lib/dados'
import { PageHeader } from '../../../_components/ui'
import NovoProjetoForm from './NovoProjetoForm'

export default async function NovoProjetoPage({ searchParams }: PageProps<'/projetos/novo'>) {
  const clienteSel = String((await searchParams).cliente ?? '')
  const perfil = await exigirPerfil()
  const supabase = await createClient()
  const [{ data: clientes }, equipe] = await Promise.all([supabase.from('clientes').select('id, nome').order('nome'), lerEquipe()])
  return (
    <>
      <div className="mb-1 text-[13px] text-ink-soft"><Link href="/projetos" className="text-accent">Projetos</Link> /</div>
      <PageHeader title="Novo projeto" subtitle="Um projeto é um processo de financiamento de um cliente." />
      <div className="max-w-3xl">
        {(clientes ?? []).length === 0
          ? <p className="text-sm">Cadastre um cliente primeiro: <Link href="/clientes/novo" className="text-accent">novo cliente</Link>.</p>
          : <NovoProjetoForm clientes={clientes ?? []} equipe={equipe.map((e) => ({ id: e.id, nome: e.nome }))} clienteSel={clienteSel} eu={perfil.id} />}
      </div>
    </>
  )
}
