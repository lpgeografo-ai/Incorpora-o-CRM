import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { brl } from '@/lib/dominio/formato'
import { fmtData } from '@/lib/dominio/datas'
import { Card, EmptyState, PageHeader, Tag, td, th } from '../../_components/ui'
import NovoOrcamento from './NovoOrcamento'

type Linha = {
  id: string; versao: number; status: string; custo_total_producao: number; mes_ref_cub: string; tipologia: string; padrao: string; atualizado_em: string
  projetos: { id: string; codigo: number; titulo: string | null; clientes: { nome: string } | null } | null
}

export default async function OrcamentosPage() {
  const supabase = await createClient()
  const [{ data }, { data: projetos }] = await Promise.all([
    supabase.from('orcamentos').select('id, versao, status, custo_total_producao, mes_ref_cub, tipologia, padrao, atualizado_em, projetos(id, codigo, titulo, clientes(nome))').order('atualizado_em', { ascending: false }),
    supabase.from('projetos').select('id, codigo, titulo, clientes(nome)').neq('etapa', 'cancelado').order('codigo', { ascending: false }),
  ])
  // Uma linha por projeto: a versão mais recente, com a contagem de versões.
  const porProjeto = new Map<string, { ult: Linha; n: number; final?: Linha }>()
  for (const o of (data ?? []) as unknown as Linha[]) {
    const k = o.projetos?.id ?? o.id
    const g = porProjeto.get(k)
    if (!g) porProjeto.set(k, { ult: o, n: 1, final: o.status === 'finalizado' ? o : undefined })
    else { g.n++; if (o.versao > g.ult.versao) g.ult = o; if (o.status === 'finalizado') g.final = o }
  }
  const linhas = [...porProjeto.values()]
  const opcoes = ((projetos ?? []) as unknown as { id: string; codigo: number; titulo: string | null; clientes: { nome: string } | null }[])
    .map((p) => ({ id: p.id, nome: `${p.titulo ?? `P-${p.codigo}`}${p.clientes ? ` · ${p.clientes.nome}` : ''}` }))

  return (
    <>
      <PageHeader title="Orçamentos" subtitle="CUB × área equivalente, 20 serviços da PCI/PRM e cronograma físico-financeiro" actions={<NovoOrcamento projetos={opcoes} />} />
      <Card className="overflow-x-auto">
        {linhas.length === 0 ? <EmptyState>Nenhum orçamento ainda. Escolha um projeto em “Novo orçamento”.</EmptyState> : (
          <table className="w-full text-sm">
            <thead><tr><th className={th}>Projeto</th><th className={th}>Cliente</th><th className={th}>Versão</th><th className={th}>CUB</th><th className={`${th} text-right`}>Custo total</th><th className={th}>Atualizado</th></tr></thead>
            <tbody>
              {linhas.map(({ ult, n, final }) => (
                <tr key={ult.id}>
                  <td className={td}><Link href={`/orcamentos/${ult.id}`} className="font-semibold text-accent">{ult.projetos?.titulo ?? `P-${ult.projetos?.codigo}`}</Link></td>
                  <td className={td}>{ult.projetos?.clientes?.nome ?? '—'}</td>
                  <td className={td}>
                    v{ult.versao} <Tag tom={ult.status === 'finalizado' ? 'ok' : ult.status === 'rascunho' ? 'atencao' : 'neutro'}>{ult.status}</Tag>
                    {n > 1 && <span className="ml-1 text-xs text-ink-soft">({n} versões{final && final.id !== ult.id ? `, v${final.versao} finalizada` : ''})</span>}
                  </td>
                  <td className={td}>{ult.tipologia}-{ult.padrao} · {fmtMes(ult.mes_ref_cub)}</td>
                  <td className={`${td} text-right tabular-nums`}>{brl(Number(ult.custo_total_producao))}</td>
                  <td className={td}>{fmtData(ult.atualizado_em.slice(0, 10))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}

const fmtMes = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { month: '2-digit', year: 'numeric', timeZone: 'UTC' })
