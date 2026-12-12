import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil } from '@/lib/perfil'
import { lerEquipe, nomePorId } from '@/lib/dados'
import { ETAPAS, ETAPA_ROTULO, type Etapa } from '@/lib/dominio/constantes'
import { situacaoDocumento } from '@/lib/dominio/checklist'
import { diasAte, fmtData, hojeBrasil, somarDias } from '@/lib/dominio/datas'
import { brl0, iniciais } from '@/lib/dominio/formato'
import type { Tarefa } from '@/lib/tipos'
import ListaTarefas, { Prazo } from '../../_components/crm/ListaTarefas'
import { Aviso, Card, Secao, Tag } from '../../_components/ui'

type P = { id: string; codigo: number; titulo: string | null; etapa: Etapa; responsavel_id: string | null; proximo_passo: string | null; proximo_passo_em: string | null; clientes: { nome: string } | null }

export default async function PainelPage() {
  const perfil = await exigirPerfil()
  const supabase = await createClient()
  const hoje = hojeBrasil()
  const [{ data: projetos }, { data: tarefas }, { data: docs }, { data: hon }, { data: cub }, servicos, equipe] = await Promise.all([
    supabase.from('projetos').select('id, codigo, titulo, etapa, responsavel_id, proximo_passo, proximo_passo_em, clientes(nome)'),
    supabase.from('tarefas').select('*').is('concluida_em', null).lte('vencimento', hoje).order('vencimento').limit(8),
    supabase.from('documentos').select('id, projeto_id, tipo, descricao, status, validade, tipos_documento(nome)').in('status', ['recebido', 'aprovado']).not('validade', 'is', null).lte('validade', somarDias(hoje, 7)),
    supabase.from('honorarios').select('valor, vencimento').is('recebido_em', null).lt('vencimento', hoje),
    supabase.from('cub_importacoes').select('executado_em, mes_ref, status, mensagem').order('executado_em', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('servicos_pci').select('item', { count: 'exact', head: true }),
    lerEquipe(),
  ])
  const ps = (projetos ?? []) as unknown as P[]
  const ativos = ps.filter((p) => !['concluido', 'cancelado'].includes(p.etapa))
  const semPasso = ativos.filter((p) => !p.proximo_passo || !p.proximo_passo_em || (diasAte(p.proximo_passo_em, hoje) ?? 0) < 0)
  const projetoPorId = Object.fromEntries(ps.map((p) => [p.id, p]))
  const vencendo = ((docs ?? []) as unknown as { id: string; projeto_id: string; descricao: string | null; status: string; validade: string; tipos_documento: { nome: string } | null }[])
    .filter((d) => projetoPorId[d.projeto_id] && projetoPorId[d.projeto_id].etapa !== 'cancelado')
  const atrasadoHon = (hon ?? []).reduce((s, h) => s + Number(h.valor), 0)
  const nomes = nomePorId(equipe)
  const nomeProj = (p: P) => `${p.clientes?.nome ?? ''} · ${p.titulo ?? `P-${p.codigo}`}`

  return (
    <>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-ink">Olá, {perfil.nome.split(' ')[0]}</h1>
        <p className="mt-0.5 text-sm text-ink-soft">O que precisa de atenção hoje, {fmtData(hoje)}</p>
      </div>
      {servicos.error || servicos.count !== 20 ? <Aviso tom="atencao">Dados de referência da PCI não encontrados: rode as migrações de <code>supabase/migrations/</code>.</Aviso> : null}
      {cub && cub.status === 'falha' && <Aviso tom="erro">Falha na última importação do CUB ({fmtData(cub.executado_em)}): {cub.mensagem}. <Link href="/cub" className="underline">Ver tabela CUB</Link></Aviso>}
      <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(10em,1fr))] gap-4">
        {([['Processos ativos', String(ativos.length), '/projetos', false], ['Tarefas atrasadas', String((tarefas ?? []).filter((t) => (diasAte(t.vencimento, hoje) ?? 0) < 0).length), '/tarefas', true],
          ['Documentos vencendo', String(vencendo.length), '/projetos', true], ['Honorários atrasados', brl0(atrasadoHon), '/financeiro?f=atrasados', true]] as const).map(([l, v, href, alerta]) => (
          <Link key={l} href={href}><Card className="h-full px-4 py-3 hover:shadow-md"><div className="text-[13px] text-ink-soft">{l}</div><div className={`text-2xl font-bold tracking-tight ${alerta && v !== '0' && v !== brl0(0) ? 'text-danger' : ''}`}>{v}</div></Card></Link>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Secao titulo="Próximo passo atrasado ou sem data" extra={semPasso.length}>
          {semPasso.length ? semPasso.map((p) => (
            <div key={p.id} className="flex gap-2.5 border-t border-line-soft py-2 text-[13.5px] first:border-0">
              {p.responsavel_id && <span title={nomes[p.responsavel_id]} className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-bold text-accent-strong">{iniciais(nomes[p.responsavel_id])}</span>}
              <div className="min-w-0">
                <Link href={`/projetos/${p.id}`} className="font-semibold text-accent">{nomeProj(p)}</Link> <span className="text-ink-soft">· {ETAPA_ROTULO[p.etapa]}</span>
                <div>{p.proximo_passo ? <>{p.proximo_passo} · <Prazo data={p.proximo_passo_em} hoje={hoje} /></> : <span className="font-semibold text-warn">Sem próximo passo definido</span>}</div>
              </div>
            </div>
          )) : <p className="text-[13px] text-ink-soft">Todos os processos têm próximo passo em dia.</p>}
        </Secao>
        <Secao titulo="Tarefas de hoje e atrasadas" extra={<Link href="/tarefas" className="text-accent">ver todas</Link>}>
          <ListaTarefas tarefas={(tarefas ?? []) as Tarefa[]} nomes={nomes} projetos={Object.fromEntries(ps.map((p) => [p.id, nomeProj(p)]))} />
        </Secao>
        <Secao titulo="Documentos vencendo ou vencidos">
          {vencendo.length ? vencendo.map((d) => {
            const s = situacaoDocumento(d.status, d.validade, diasAte(d.validade, hoje))
            const p = projetoPorId[d.projeto_id]
            return (
              <div key={d.id} className="flex items-start justify-between gap-2 border-t border-line-soft py-2 text-[13.5px] first:border-0">
                <div><b>{d.descricao ?? d.tipos_documento?.nome}</b><div><Link href={`/projetos/${d.projeto_id}?aba=documentos`} className="text-xs text-accent">{nomeProj(p)}</Link></div></div>
                <Tag tom={s.tom}>{s.texto}</Tag>
              </div>
            )
          }) : <p className="text-[13px] text-ink-soft">Nenhum documento perto do vencimento.</p>}
        </Secao>
        <Secao titulo="Funil">
          {ETAPAS.map(([k, l]) => {
            const n = ps.filter((p) => p.etapa === k).length
            return (
              <div key={k} className="mb-1.5 grid grid-cols-[9.5rem_minmax(0,1fr)_2rem] items-center gap-2.5 text-[13px]">
                <span>{l}</span><div className="h-2.5 rounded bg-line-soft"><div className="h-full rounded bg-accent" style={{ width: `${(n / Math.max(1, ps.length)) * 100}%` }} /></div><b className="text-right">{n}</b>
              </div>
            )
          })}
          <p className="mt-2 text-[13px] text-ink-soft">Cancelados: {ps.filter((p) => p.etapa === 'cancelado').length}</p>
        </Secao>
      </div>
    </>
  )
}
