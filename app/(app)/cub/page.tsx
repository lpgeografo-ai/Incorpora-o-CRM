import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil } from '@/lib/perfil'
import { fmtData } from '@/lib/dominio/datas'
import { n2 } from '@/lib/dominio/formato'
import { Aviso, Card, EmptyState, PageHeader, Secao, Tag, td, th } from '../../_components/ui'
import { BotaoImportar, FormValorCub } from './CubAcoes'

const NOMES: Record<string, string> = {
  R1: 'Residência unifamiliar', PP4: 'Prédio popular', R8: 'Residência multifamiliar', R16: 'Residência multifamiliar',
  PIS: 'Projeto de interesse social', RP1Q: 'Residência popular', CAL8: 'Comercial andares livres', CSL8: 'Comercial salas e lojas',
  CSL16: 'Comercial salas e lojas', CAL16: 'Comercial andares livres', GI: 'Galpão industrial',
}
const ORDEM = ['R1', 'PP4', 'R8', 'R16', 'PIS', 'RP1Q', 'CAL8', 'CSL8', 'CSL16', 'CAL16', 'GI']
const mesNome = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export default async function CubPage({ searchParams }: PageProps<'/cub'>) {
  const sp = await searchParams
  const perfil = await exigirPerfil()
  const desonerado = sp.des === '1'
  const supabase = await createClient()
  const [{ data: meses }, { data: ultima }] = await Promise.all([
    supabase.from('cub_sp').select('mes_ref').eq('desonerado', desonerado).order('mes_ref', { ascending: false }).limit(2000),
    supabase.from('cub_importacoes').select('*').order('executado_em', { ascending: false }).limit(1).maybeSingle(),
  ])
  const lista = [...new Set((meses ?? []).map((m) => m.mes_ref as string))]
  const mes = typeof sp.mes === 'string' && lista.includes(sp.mes) ? sp.mes : lista[0]
  const { data: valores } = mes
    ? await supabase.from('cub_sp').select('tipo, padrao, valor_m2, origem').eq('mes_ref', mes).eq('desonerado', desonerado)
    : { data: [] }
  const v = (tipo: string, padrao: string) => (valores ?? []).find((x) => x.tipo === tipo && x.padrao === padrao)
  const tipos = ORDEM.filter((t) => (valores ?? []).some((x) => x.tipo === t))
  const href = (m: string | undefined, d: boolean) => `/cub?${new URLSearchParams({ ...(m ? { mes: m } : {}), ...(d ? { des: '1' } : {}) })}`

  return (
    <>
      <PageHeader
        title="Tabela CUB-SP"
        subtitle={mes ? `Referência ${mesNome(mes)} · R$/m² · Sinduscon-SP` : 'Sinduscon-SP · R$/m²'}
        actions={perfil.role === 'socio' ? <BotaoImportar /> : undefined}
      />
      {ultima && (
        <Aviso tom={ultima.status === 'falha' ? 'erro' : 'info'}>
          Última importação automática em {fmtData(ultima.executado_em)}: {ultima.mensagem}
        </Aviso>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {([[false, 'Sem desoneração (padrão do escritório)'], [true, 'Com desoneração']] as const).map(([d, l]) => (
          <Link key={l} href={href(undefined, d)} className={`rounded-full border px-3.5 py-1.5 text-[13px] ${desonerado === d ? 'border-accent bg-accent font-semibold text-white' : 'border-line bg-surface'}`}>{l}</Link>
        ))}
        {lista.length > 0 && (
          <form className="ml-auto flex items-center gap-2 text-[13px]">
            {desonerado && <input type="hidden" name="des" value="1" />}
            <label htmlFor="mes" className="text-ink-soft">Mês</label>
            <select id="mes" name="mes" defaultValue={mes} className="campo rounded-md border border-line bg-surface px-2 py-1">
              {lista.slice(0, 60).map((m) => <option key={m} value={m}>{mesNome(m)}</option>)}
            </select>
            <button className="rounded-md border border-line bg-surface px-2.5 py-1">Ver</button>
          </form>
        )}
      </div>
      <Card className="mb-4 overflow-x-auto">
        {!tipos.length ? <EmptyState>{desonerado ? 'Nenhum valor com desoneração cadastrado (o escritório orça sem desoneração).' : 'Nenhum valor ainda. A importação automática roda nos primeiros dias de cada mês; um sócio pode importar agora.'}</EmptyState> : (
          <table className="w-full text-sm">
            <thead><tr><th className={th}>Tipo</th><th className={`${th} text-right`}>Baixo</th><th className={`${th} text-right`}>Normal</th><th className={`${th} text-right`}>Alto</th><th className={`${th} text-right`}>Único</th></tr></thead>
            <tbody>{tipos.map((t) => (
              <tr key={t}>
                <td className={td}><b>{t}</b> <span className="text-xs text-ink-soft">{NOMES[t]}</span></td>
                {(['baixo', 'normal', 'alto', 'unico'] as const).map((p) => { const x = v(t, p); return (
                  <td key={p} className={`${td} text-right tabular-nums`}>{x ? <>{n2(Number(x.valor_m2))}{x.origem === 'manual' && <> <Tag tom="neutro">manual</Tag></>}</> : <span className="text-ink-soft">—</span>}</td>
                ) })}
              </tr>
            ))}</tbody>
          </table>
        )}
      </Card>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Secao titulo="Atualização automática">
          <p className="text-[13px] text-ink-soft">Nos dias 1 a 12 de cada mês, o sistema baixa a planilha da série histórica do Sinduscon-SP (19 tipos, sem desoneração), confere o R8-N com o valor publicado na página e grava os meses novos. Valores já cadastrados não são sobrescritos. Na primeira execução entra a série inteira, desde 2007.</p>
        </Secao>
        <Secao titulo="Cadastro manual"><FormValorCub /></Secao>
      </div>
    </>
  )
}
