import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { lerEquipe, lerParametros, nomePorId } from '@/lib/dados'
import { ESTADO_CIVIL, ETAPA_ROTULO, FINALIDADES } from '@/lib/dominio/constantes'
import { idadeAnos } from '@/lib/dominio/datas'
import { brl0 } from '@/lib/dominio/formato'
import type { Cliente, Interacao, Projeto, Tarefa } from '@/lib/tipos'
import ClienteForm from '../../../_components/crm/ClienteForm'
import Historico from '../../../_components/crm/Historico'
import ListaTarefas from '../../../_components/crm/ListaTarefas'
import ExcluirCliente from './ExcluirCliente'
import { LinkButton, PageHeader, Secao, Tag } from '../../../_components/ui'

export default async function ClientePage({ params }: PageProps<'/clientes/[id]'>) {
  const { id } = await params
  const supabase = await createClient()
  const [{ data: cliente }, { data: projetos }, { data: interacoes }, equipe, p] = await Promise.all([
    supabase.from('clientes').select('*').eq('id', id).maybeSingle(),
    supabase.from('projetos').select('id, codigo, titulo, etapa, finalidade, valor_imovel_proposto').eq('cliente_id', id).order('criado_em'),
    supabase.from('interacoes').select('*').eq('cliente_id', id).order('ocorrida_em', { ascending: false }).limit(100),
    lerEquipe(),
    lerParametros(),
  ])
  if (!cliente) notFound()
  const c = cliente as Cliente
  const ps = (projetos ?? []) as Pick<Projeto, 'id' | 'codigo' | 'titulo' | 'etapa' | 'finalidade' | 'valor_imovel_proposto'>[]
  const { data: tarefas } = ps.length
    ? await supabase.from('tarefas').select('*').in('projeto_id', ps.map((x) => x.id)).is('concluida_em', null).order('vencimento')
    : { data: [] }
  const nomes = nomePorId(equipe)
  const tituloProjeto = Object.fromEntries(ps.map((x) => [x.id, x.titulo ?? `P-${x.codigo}`]))

  const sub = [c.estado_civil && ESTADO_CIVIL[c.estado_civil], c.municipio, c.data_nascimento && `${idadeAnos(c.data_nascimento)} anos`, c.origem && `via ${c.origem}`].filter(Boolean).join(' · ')

  return (
    <>
      <div className="mb-1 text-[13px] text-ink-soft"><Link href="/clientes" className="text-accent">Clientes</Link> /</div>
      <PageHeader title={c.nome} subtitle={sub || undefined} actions={<><LinkButton href={`/projetos/novo?cliente=${c.id}`} variant="outline">+ Novo projeto</LinkButton><ExcluirCliente id={c.id} /></>} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ClienteForm cliente={c} comprometimentoPct={Number(p.comprometimento_renda_pct)} />
        <div className="grid gap-4">
          <Secao titulo="Projetos">
            {ps.length === 0 ? <p className="text-[13px] text-ink-soft">Nenhum projeto ainda.</p> : ps.map((x) => (
              <div key={x.id} className="flex items-start justify-between gap-2 border-t border-line-soft py-2 first:border-0">
                <div>
                  <Link href={`/projetos/${x.id}`} className="font-semibold text-accent">{x.titulo ?? `P-${x.codigo}`}</Link>
                  <div className="text-xs text-ink-soft">{FINALIDADES[x.finalidade]} · VA {brl0(x.valor_imovel_proposto)}</div>
                </div>
                <Tag tom={x.etapa === 'cancelado' ? 'neutro' : 'info'}>{ETAPA_ROTULO[x.etapa]}</Tag>
              </div>
            ))}
          </Secao>
          <Secao titulo="Tarefas abertas">
            <ListaTarefas tarefas={(tarefas ?? []) as Tarefa[]} nomes={nomes} projetos={tituloProjeto} />
          </Secao>
          <Secao titulo="Histórico">
            <Historico
              clienteId={c.id}
              projetoId={null}
              itens={((interacoes ?? []) as Interacao[]).map((i) => ({
                id: i.id, tipo: i.tipo, descricao: i.descricao, ocorrida_em: i.ocorrida_em,
                autor: i.autor_id ? nomes[i.autor_id] ?? null : null, projeto: i.projeto_id ? tituloProjeto[i.projeto_id] ?? null : null,
              }))}
            />
          </Secao>
        </div>
      </div>
    </>
  )
}
