import { createClient } from '@/lib/supabase/server'
import { lerEquipe } from '@/lib/dados'
import type { Etapa } from '@/lib/dominio/constantes'
import { LinkButton, PageHeader } from '../../_components/ui'
import Funil, { type CartaoProjeto } from './Funil'

export default async function ProjetosPage({ searchParams }: PageProps<'/projetos'>) {
  const sp = await searchParams
  const supabase = await createClient()
  const [{ data }, equipe] = await Promise.all([
    supabase.from('projetos')
      .select('id, codigo, titulo, etapa, etapa_alterada_em, motivo_cancelamento, responsavel_id, valor_imovel_proposto, proximo_passo, proximo_passo_em, clientes(nome, municipio)')
      .order('etapa_alterada_em'),
    lerEquipe(),
  ])
  const projetos: CartaoProjeto[] = ((data ?? []) as unknown as (Omit<CartaoProjeto, 'cliente' | 'municipio'> & { clientes: { nome: string; municipio: string | null } | null })[])
    .map(({ clientes, ...p }) => ({ ...p, etapa: p.etapa as Etapa, cliente: clientes?.nome ?? '—', municipio: clientes?.municipio ?? null }))

  return (
    <>
      <PageHeader title="Projetos" subtitle="Funil do financiamento. Mudar a etapa cria as tarefas e o checklist da etapa." actions={<LinkButton href="/projetos/novo">+ Novo projeto</LinkButton>} />
      <Funil
        projetos={projetos}
        equipe={equipe.map((e) => ({ id: e.id, nome: e.nome }))}
        filtrosIniciais={{ q: String(sp.q ?? ''), resp: String(sp.resp ?? ''), cidade: String(sp.cidade ?? '') }}
      />
    </>
  )
}
