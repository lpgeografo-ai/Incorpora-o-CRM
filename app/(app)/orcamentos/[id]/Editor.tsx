'use client'

import Link from 'next/link'
import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { excluirRascunho, finalizarOrcamento, novaVersao, salvarOrcamento, type DadosEditor } from '@/lib/actions/orcamentos'
import type { Resultado } from '@/lib/actions/form'
import type { Finalidade, Linha } from '@/lib/dominio/constantes'
import { brl, n2, numeroBR } from '@/lib/dominio/formato'
import {
  BDI_PADRAO, ROTULOS_BDI, bdiMaximo, bdiPorComponentes, calcularOrcamento, cronogramaSugerido, intervaloVA, percentuaisPadrao, validarCronograma,
  type Aviso as AvisoT, type BdiComponentes, type Faixa,
} from '@/lib/dominio/orcamento'
import { Aviso, Button, Card, Field, Secao, inputClass, td, th } from '../../../_components/ui'

export type Coef = { categoria: string; min: number; max: number; padrao: number }
export type CubLinha = { mes_ref: string; tipo: string; padrao: string; desonerado: boolean; valor_m2: number }
export type Curva = { intervalo: number; velocidade: 'lenta' | 'normal' | 'rapida'; acumulado_pct: number[] }

const TIPOLOGIAS = ['R1', 'PP4', 'R8', 'R16', 'PIS', 'RP1Q']
const mesNome = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const TOM: Record<AvisoT['tom'], 'erro' | 'atencao' | 'ok' | 'info'> = { erro: 'erro', atencao: 'atencao', ok: 'ok', info: 'info' }

function Num({ valor, onChange, disabled, className = inputClass, ...rest }: { valor: number; onChange: (v: number) => void; disabled?: boolean; className?: string; 'aria-label'?: string }) {
  const [rascunho, setRascunho] = useState<string | null>(null) // texto só enquanto o campo está em foco
  const confirmar = () => { if (rascunho != null) onChange(numeroBR(rascunho) ?? 0); setRascunho(null) }
  return <input {...rest} inputMode="decimal" disabled={disabled} value={rascunho ?? n2(valor)} className={className}
    onFocus={() => setRascunho(n2(valor))} onChange={(e) => setRascunho(e.target.value)} onBlur={confirmar} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
}

export default function Editor(props: {
  id: string; versao: number; status: string; projeto: { id: string; titulo: string; cliente: string; finalidade: Finalidade; linha: Linha; antecipacao: boolean; va: number }
  inicial: DadosEditor; faixas: Faixa[]; coefs: Coef[]; cubs: CubLinha[]; curvas: Curva[]; tetos: { construtora: number; autonomo: number }
  versoes: { id: string; versao: number; status: string }[]
}) {
  const { faixas, coefs, cubs, curvas, tetos, projeto } = props
  const editavel = props.status === 'rascunho'
  const router = useRouter()
  const [d, setD] = useState<DadosEditor>(props.inicial)
  const [aba, setAba] = useState<'custo' | 'servicos' | 'cronograma'>('custo')
  const [msg, setMsg] = useState<Resultado>(null)
  const [pendente, iniciar] = useTransition()
  const [sujo, setSujo] = useState(false)
  const set = (p: Partial<DadosEditor>) => { setD((x) => ({ ...x, ...p })); setSujo(true); setMsg(null) }

  const r = useMemo(() => calcularOrcamento({
    cubValorM2: d.cub_valor_m2, areas: d.areas, percentuais: d.percentuais, faixas, bdiPct: d.bdi_pct, executor: d.executor,
    adicionais: d.adicionais, valorTerreno: d.valor_terreno, valorAvaliacao: d.valor_avaliacao, finalidade: projeto.finalidade, linha: projeto.linha, tetosBdi: tetos,
  }), [d, faixas, projeto, tetos])
  const avCrono = validarCronograma(d.cronograma, { finalidade: projeto.finalidade, linha: projeto.linha, antecipacao: projeto.antecipacao })
  const avisos = [...r.avisos, ...avCrono]
  const erros = avisos.filter((a) => a.tom === 'erro').length

  // CUB escolhido: mês × tipologia × padrão × desoneração
  const opcoes = cubs.filter((c) => c.desonerado === d.desonerado)
  const meses = [...new Set(opcoes.map((c) => c.mes_ref))].sort().reverse()
  const acharCub = (mes: string, tipo: string, padrao: string) => opcoes.find((c) => c.mes_ref === mes && c.tipo === tipo && c.padrao === padrao)?.valor_m2 ?? 0
  const mudarCub = (p: Partial<Pick<DadosEditor, 'mes_ref_cub' | 'tipologia' | 'padrao'>>) => {
    const n = { mes_ref_cub: d.mes_ref_cub, tipologia: d.tipologia, padrao: d.padrao, ...p }
    set({ ...n, cub_valor_m2: Number(acharCub(n.mes_ref_cub, n.tipologia, n.padrao)) })
  }
  const intervalo = intervaloVA(d.valor_avaliacao ?? projeto.va)
  const curva = (v: Curva['velocidade']) => curvas.find((c) => c.intervalo === intervalo && c.velocidade === v)?.acumulado_pct ?? []
  const minUlt = projeto.finalidade === 'reforma_garantia' ? 20 : 5

  const salvar = () => iniciar(async () => { const x = await salvarOrcamento(props.id, d); setMsg(x); if (x?.ok) { setSujo(false); router.refresh() } })
  const finalizar = () => iniciar(async () => { const x = await finalizarOrcamento(props.id, d); setMsg(x); if (x?.ok) { setSujo(false); router.refresh() } })

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {(['custo', 'servicos', 'cronograma'] as const).map((k, i) => (
          <button key={k} onClick={() => setAba(k)} className={`rounded-full border px-3.5 py-1.5 text-[13px] ${aba === k ? 'border-accent bg-accent font-semibold text-white' : 'border-line bg-surface'}`}>
            {i + 1}. {{ custo: 'Custo pelo CUB', servicos: `20 serviços da ${projeto.finalidade.startsWith('reforma') ? 'PRM' : 'PCI'}`, cronograma: 'Cronograma' }[k]}
          </button>
        ))}
        <span className="ml-auto text-[13px] text-ink-soft">Versões: {props.versoes.map((v) => (
          <Link key={v.id} href={`/orcamentos/${v.id}`} className={`ml-1.5 ${v.id === props.id ? 'font-bold text-ink' : 'text-accent'}`}>v{v.versao}{v.status === 'finalizado' ? '✓' : ''}</Link>
        ))}</span>
      </div>
      {!editavel && <Aviso tom="info">Versão {props.status === 'finalizado' ? 'finalizada' : 'substituída'}: somente leitura. Crie uma nova versão para alterar.</Aviso>}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <fieldset disabled={!editavel || pendente} className="min-w-0">
          {aba === 'custo' && <>
            <Secao titulo="CUB de referência" className="mb-4">
              <div className="grid gap-x-3 sm:grid-cols-4">
                <Field label="Mês"><select value={d.mes_ref_cub} onChange={(e) => mudarCub({ mes_ref_cub: e.target.value })} className={inputClass}>{(meses.includes(d.mes_ref_cub) ? meses : [d.mes_ref_cub, ...meses]).map((m) => <option key={m} value={m}>{mesNome(m)}</option>)}</select></Field>
                <Field label="Tipologia"><select value={d.tipologia} onChange={(e) => mudarCub({ tipologia: e.target.value })} className={inputClass}>{TIPOLOGIAS.map((t) => <option key={t}>{t}</option>)}</select></Field>
                <Field label="Padrão"><select value={d.padrao} onChange={(e) => mudarCub({ padrao: e.target.value })} className={inputClass}>{['baixo', 'normal', 'alto', 'unico'].map((p) => <option key={p} value={p}>{p === 'unico' ? 'Único' : p[0].toUpperCase() + p.slice(1)}</option>)}</select></Field>
                <Field label="CUB (R$/m²)"><input disabled value={d.cub_valor_m2 ? n2(d.cub_valor_m2) : 'sem CUB'} className={inputClass} /></Field>
              </div>
              <p className="text-[13px] text-ink-soft">{d.desonerado ? 'Com desoneração.' : 'Sem desoneração (padrão do escritório).'} O valor fica congelado nesta versão.</p>
            </Secao>
            <Card className="mb-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr><th className={th}>Área (NBR 12721)</th><th className={`${th} text-right`}>Real (m²)</th><th className={`${th} text-right`}>Coeficiente</th><th className={`${th} text-right`}>Equivalente</th><th className={th}></th></tr></thead>
                <tbody>
                  {d.areas.map((a, i) => {
                    const c = coefs.find((x) => x.categoria === a.categoria)
                    const fora = c && (a.coeficiente < c.min || a.coeficiente > c.max)
                    return (
                      <tr key={i}>
                        <td className={td}>
                          <select value={a.categoria} className={inputClass} onChange={(e) => { const n = coefs.find((x) => x.categoria === e.target.value); set({ areas: d.areas.map((y, j) => j === i ? { ...y, categoria: e.target.value, coeficiente: n?.padrao ?? y.coeficiente } : y) }) }}>
                            {!c && <option>{a.categoria}</option>}{coefs.map((x) => <option key={x.categoria}>{x.categoria}</option>)}
                          </select>
                        </td>
                        <td className={`${td} w-32`}><Num aria-label="Área real" valor={a.area_real_m2} className={`${inputClass} text-right`} onChange={(v) => set({ areas: d.areas.map((y, j) => j === i ? { ...y, area_real_m2: Math.max(0, v) } : y) })} /></td>
                        <td className={`${td} w-32`}>
                          <Num aria-label="Coeficiente" valor={a.coeficiente} className={`${inputClass} text-right`} onChange={(v) => set({ areas: d.areas.map((y, j) => j === i ? { ...y, coeficiente: Math.max(0, v) } : y) })} />
                          {c && <div className={`text-right text-[11px] ${fora ? 'text-warn' : 'text-ink-soft'}`}>{c.min === c.max ? n2(c.min) : `${n2(c.min)} a ${n2(c.max)}`}</div>}
                        </td>
                        <td className={`${td} text-right tabular-nums`}>{n2(a.area_real_m2 * a.coeficiente)}</td>
                        <td className={td}><button aria-label="Remover" className="text-lg text-ink-soft hover:text-danger" onClick={() => set({ areas: d.areas.filter((_, j) => j !== i) })}>×</button></td>
                      </tr>
                    )
                  })}
                  <tr><td colSpan={5} className={td}><Button variant="outline" onClick={() => set({ areas: [...d.areas, { categoria: coefs[1]?.categoria ?? 'Outra', area_real_m2: 0, coeficiente: coefs[1]?.padrao ?? 1 }] })}>+ Área</Button></td></tr>
                </tbody>
              </table>
            </Card>
            <Secao titulo="Fora do CUB" className="mb-4">
              <p className="-mt-1 mb-3 text-[13px] text-ink-soft">O CUB não inclui terreno, fundações especiais, elevadores, projetos, BDI etc. (NBR 12721).</p>
              <div className="grid gap-x-3 sm:grid-cols-4">
                <Field label="Quem executa"><select value={d.executor} onChange={(e) => set({ executor: e.target.value as DadosEditor['executor'] })} className={inputClass}><option value="construtora">Construtora (até {tetos.construtora}%)</option><option value="autonomo">Autônomo (até {tetos.autonomo}%)</option></select></Field>
                <Field label="BDI (%)"><Num valor={d.bdi_pct} onChange={(v) => set({ bdi_pct: v })} /></Field>
                <Field label="Valor do terreno (R$)"><Num valor={d.valor_terreno} onChange={(v) => set({ valor_terreno: v })} /></Field>
                <Field label="Valor de avaliação (R$)"><Num valor={d.valor_avaliacao ?? 0} onChange={(v) => set({ valor_avaliacao: v || null })} /></Field>
              </div>
              <details className="mb-3">
                <summary className="cursor-pointer text-[13px] font-semibold text-accent">Calcular o BDI pelos componentes</summary>
                <div className="mt-3 grid gap-x-3 sm:grid-cols-3">
                  {(Object.keys(ROTULOS_BDI) as (keyof BdiComponentes)[]).map((k) => (
                    <Field key={k} label={`${ROTULOS_BDI[k]} (%)`}><Num valor={d.bdi_componentes?.[k] ?? BDI_PADRAO[k]} onChange={(v) => set({ bdi_componentes: { ...BDI_PADRAO, ...d.bdi_componentes, [k]: v } })} /></Field>
                  ))}
                </div>
                {(() => { const b = bdiPorComponentes({ ...BDI_PADRAO, ...d.bdi_componentes }); const max = bdiMaximo(d.executor, tetos); return (
                  <div className="flex flex-wrap items-center gap-3 text-sm">BDI calculado: <b className={b > max ? 'text-danger' : 'text-ok'}>{n2(b)}%</b><span className="text-ink-soft">(teto {max}%)</span><Button variant="outline" onClick={() => set({ bdi_pct: b })}>Usar este BDI</Button></div>
                ) })()}
                <p className="mt-1 text-[12px] text-ink-soft">((1+AC+AL+SRG) × (1+DF) × (1+L)) ÷ (1 − tributos) − 1</p>
              </details>
              <h3 className="mb-2 text-[13px] font-semibold">Serviços adicionais (item 20 da PCI)</h3>
              {d.adicionais.map((a, i) => (
                <div key={i} className="mb-2 grid grid-cols-[minmax(0,1fr)_9rem_auto] gap-2">
                  <input aria-label="Descrição" value={a.descricao} onChange={(e) => set({ adicionais: d.adicionais.map((y, j) => j === i ? { ...y, descricao: e.target.value } : y) })} className={inputClass} />
                  <Num aria-label="Valor" valor={a.valor} className={`${inputClass} text-right`} onChange={(v) => set({ adicionais: d.adicionais.map((y, j) => j === i ? { ...y, valor: v } : y) })} />
                  <button aria-label="Remover" className="text-lg text-ink-soft hover:text-danger" onClick={() => set({ adicionais: d.adicionais.filter((_, j) => j !== i) })}>×</button>
                </div>
              ))}
              <Button variant="outline" onClick={() => set({ adicionais: [...d.adicionais, { descricao: '', valor: 0 }] })}>+ Serviço adicional</Button>
              <p className="mt-2 text-[12px] text-ink-soft">Costumam ser esquecidos: fundações especiais, aterro e contenções, equipamentos (aquecedor, bombas), muros e calçadas, paisagismo, piscina.</p>
            </Secao>
          </>}

          {aba === 'servicos' && <>
            <Card className="mb-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr><th className={th}>#</th><th className={th}>Serviço</th><th className={th}>{projeto.finalidade.startsWith('reforma') ? 'Máximo (PRM)' : 'Faixa da PCI'}</th><th className={`${th} text-right`}>%</th><th className={`${th} text-right`}>Valor</th></tr></thead>
                <tbody>
                  {faixas.map((f, i) => {
                    const p = d.percentuais[i] ?? 0, fora = r.foraDaFaixa.includes(i), esc = (v: number) => Math.min(100, (v / 18) * 100)
                    return (
                      <tr key={f.item} className="align-top">
                        <td className={`${td} text-ink-soft`}>{f.item}</td>
                        <td className={td}>{f.servico}
                          {fora && <input placeholder="Justificativa (obrigatória fora da faixa)" value={d.justificativasItens[i] ?? ''} onChange={(e) => set({ justificativasItens: d.justificativasItens.map((y, j) => j === i ? e.target.value : y) })} className={`${inputClass} mt-1.5 border-warn py-1 text-[13px]`} />}
                        </td>
                        <td className={`${td} min-w-[130px]`}>
                          <div className="relative h-3.5 rounded bg-line-soft">
                            <div className="absolute inset-y-0 border-x border-ok bg-ok/25" style={{ left: `${esc(f.min)}%`, width: `${esc(f.max) - esc(f.min)}%` }} />
                            <div className={`absolute -inset-y-0.5 w-[3px] rounded ${fora ? 'bg-danger' : 'bg-accent'}`} style={{ left: `calc(${esc(p)}% - 1px)` }} />
                          </div>
                          <div className="text-[11px] text-ink-soft">{n2(f.min)} a {n2(f.max)}%</div>
                        </td>
                        <td className={`${td} w-24`}><Num aria-label={`% ${f.servico}`} valor={p} className={`${inputClass} py-1 text-right`} onChange={(v) => set({ percentuais: d.percentuais.map((y, j) => j === i ? Math.max(0, Math.min(100, v)) : y) })} /></td>
                        <td className={`${td} text-right tabular-nums whitespace-nowrap`}>{brl(r.valoresItens[i])}</td>
                      </tr>
                    )
                  })}
                  <tr><td className={td}></td><td className={td}><b>Total</b> <Button variant="outline" className="ml-2" onClick={() => set({ percentuais: percentuaisPadrao(faixas) })}>Distribuição padrão</Button></td><td className={td}></td>
                    <td className={`${td} text-right font-bold ${Math.abs(r.somaPercentuais - 100) > 0.005 ? 'text-danger' : ''}`}>{n2(r.somaPercentuais)}%</td><td className={`${td} text-right font-bold`}>{brl(r.valoresItens.reduce((a, b) => a + b, 0))}</td></tr>
                </tbody>
              </table>
            </Card>
            <Secao titulo="Justificativas gerais e observações">
              <Field label="Justificativa para itens fora das incidências"><textarea rows={3} value={d.justificativas ?? ''} onChange={(e) => set({ justificativas: e.target.value })} className={inputClass} /></Field>
              <Field label="Observações"><textarea rows={2} value={d.observacoes ?? ''} onChange={(e) => set({ observacoes: e.target.value })} className={inputClass} /></Field>
            </Secao>
          </>}

          {aba === 'cronograma' && <>
            <Secao titulo="Prazo e curva de referência" className="mb-4">
              <div className="grid gap-x-3 sm:grid-cols-3">
                <Field label="Prazo (meses)">
                  <select value={d.cronograma.length - 1} className={inputClass} onChange={(e) => { const n = Number(e.target.value); set({ prazo_meses: n, cronograma: cronogramaSugerido(curva('normal'), n, d.pct_pre_executado, minUlt) }) }}>
                    {Array.from({ length: projeto.finalidade.startsWith('reforma') ? 9 : 24 }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
                  </select>
                </Field>
                <Field label="% pré-executado (etapa 0)"><Num valor={d.pct_pre_executado} onChange={(v) => set({ pct_pre_executado: v, cronograma: cronogramaSugerido(curva('normal'), d.cronograma.length - 1, v, minUlt) })} /></Field>
                <Field label="Faixa de valor do imóvel"><input disabled value={['VA ≤ R$ 264 mil', 'R$ 264 mil < VA < R$ 500 mil', 'VA ≥ R$ 500 mil'][intervalo - 1]} className={inputClass} /></Field>
              </div>
              {d.pct_pre_executado > 0 && <Field label="Descrição das obras pré-existentes"><input value={d.descricao_pre_executado ?? ''} onChange={(e) => set({ descricao_pre_executado: e.target.value })} className={inputClass} /></Field>}
              <Button variant="outline" onClick={() => set({ cronograma: cronogramaSugerido(curva('normal'), d.cronograma.length - 1, d.pct_pre_executado, minUlt) })}>Sugerir pela curva Normal</Button>
              <Grafico proposta={d.cronograma} refs={(['lenta', 'normal', 'rapida'] as const).map((v) => cronogramaSugerido(curva(v), d.cronograma.length - 1, d.pct_pre_executado, 0))} />
            </Secao>
            <Secao titulo="% acumulado por etapa (mês)">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
                {d.cronograma.map((v, i) => (
                  <label key={i} className="text-xs font-semibold text-ink-soft">{i ? `Etapa ${i}` : 'Pré-exec.'}
                    <Num valor={v} disabled={i === 0} className={`${inputClass} mt-1 py-1 text-right`} onChange={(x) => set({ cronograma: d.cronograma.map((y, j) => j === i ? Math.max(0, Math.min(100, x)) : y) })} />
                    {i > 0 && <span className="block text-right font-normal">+{n2(v - d.cronograma[i - 1])}</span>}
                  </label>
                ))}
              </div>
            </Secao>
          </>}
        </fieldset>

        <Card className="sticky top-3 p-5">
          <h2 className="mb-3 text-[15px] font-semibold">Resumo · v{props.versao}</h2>
          <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 text-sm">
            <dt className="text-ink-soft">CUB {d.tipologia}-{d.padrao[0].toUpperCase()} · {mesNome(d.mes_ref_cub)}</dt><dd className="text-right font-semibold tabular-nums">{brl(d.cub_valor_m2)}/m²</dd>
            <dt className="text-ink-soft">Área real / equivalente</dt><dd className="text-right font-semibold tabular-nums">{n2(r.areaReal)} / {n2(r.areaEquivalente)} m²</dd>
            <dt className="text-ink-soft">Custo dos serviços</dt><dd className="text-right font-semibold tabular-nums">{brl(r.custoServicos)}</dd>
            <dt className="text-ink-soft">BDI {n2(d.bdi_pct)}%</dt><dd className="text-right font-semibold tabular-nums">{brl(r.valorBdi)}</dd>
            <dt className="text-ink-soft">Serviços adicionais</dt><dd className="text-right font-semibold tabular-nums">{brl(r.totalAdicionais)}</dd>
            <dt className="text-ink-soft">Terreno</dt><dd className="text-right font-semibold tabular-nums">{brl(d.valor_terreno)}</dd>
            <dt className="border-t border-line pt-1.5 text-ink-soft">Custo total de produção</dt><dd className="border-t border-line pt-1.5 text-right text-lg font-bold tabular-nums">{brl(r.custoTotalProducao)}</dd>
            <dt className="text-ink-soft">Custo de obra por m² (área real)</dt><dd className="text-right font-semibold tabular-nums">{brl(r.custoObraM2)}</dd>
          </dl>
          <div className="mt-4">
            {!erros && !avisos.some((a) => a.tom === 'atencao') && <Aviso tom="ok">Orçamento e cronograma dentro das regras da Caixa.</Aviso>}
            {[...avisos].sort((a, b) => ['erro', 'atencao', 'ok', 'info'].indexOf(a.tom) - ['erro', 'atencao', 'ok', 'info'].indexOf(b.tom)).map((a, i) => <Aviso key={i} tom={TOM[a.tom]}>{a.texto}</Aviso>)}
            {msg && <Aviso tom={msg.ok ? 'ok' : 'erro'}>{msg.mensagem}</Aviso>}
          </div>
          <div className="flex flex-wrap gap-2">
            {editavel ? <>
              <Button disabled={pendente} onClick={salvar}>{pendente ? 'Salvando...' : sujo ? 'Salvar*' : 'Salvar'}</Button>
              <Button variant="outline" disabled={pendente} onClick={finalizar}>Finalizar versão</Button>
              <Button variant="danger" disabled={pendente} onClick={() => iniciar(async () => { const x = await excluirRascunho(props.id); if (x?.ok) router.push('/orcamentos'); else setMsg(x) })}>Excluir</Button>
            </> : <Button disabled={pendente} onClick={() => iniciar(async () => { const x = await novaVersao(projeto.id); if (x) setMsg(x) })}>Nova versão a partir desta</Button>}
            <a href={`/orcamentos/${props.id}/pdf`} target="_blank" className="inline-flex items-center rounded-lg border border-line bg-surface px-4 py-2 text-[13px] font-semibold">PDF</a>
          </div>
          {sujo && <p className="mt-2 text-[12px] text-warn">Há alterações não salvas.</p>}
        </Card>
      </div>
    </>
  )
}

// Curvas de referência reamostradas para o mesmo prazo da proposta, para comparar mês a mês.
function Grafico({ proposta, refs: [lenta, normal, rapida] }: { proposta: number[]; refs: number[][] }) {
  const W = 640, H = 260, L = 38, R = 12, T = 10, B = 26
  const M = Math.max(proposta.length - 1, 1)
  const x = (i: number) => L + (i / M) * (W - L - R), y = (v: number) => T + (1 - v / 100) * (H - T - B)
  const linha = (a: number[], cor: string, w: number, tracejado?: boolean) => <polyline fill="none" stroke={cor} strokeWidth={w} strokeDasharray={tracejado ? '5 4' : undefined} points={a.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
  return (
    <div className="mt-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Curva do cronograma comparada às curvas de referência da Caixa">
        {[0, 25, 50, 75, 100].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--color-line-soft)" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-ink-soft)">{v}%</text></g>)}
        {Array.from({ length: M + 1 }, (_, i) => i).filter((i) => M <= 12 || i % 2 === 0).map((i) => <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-ink-soft)">{i}</text>)}
        {linha(lenta, 'var(--color-warn)', 1.5, true)}{linha(normal, 'var(--color-ink-soft)', 1.5, true)}{linha(rapida, 'var(--color-ok)', 1.5, true)}
        {linha(proposta, 'var(--color-accent)', 3)}
        {proposta.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="3.5" fill="var(--color-accent)" />)}
      </svg>
      <div className="flex flex-wrap gap-4 text-xs text-ink-soft">
        <span><i className="mr-1 inline-block h-1 w-4 align-middle bg-accent" />Proposta</span><span><i className="mr-1 inline-block h-0.5 w-4 align-middle bg-ok" />Rápida</span>
        <span><i className="mr-1 inline-block h-0.5 w-4 align-middle bg-ink-soft" />Normal</span><span><i className="mr-1 inline-block h-0.5 w-4 align-middle bg-warn" />Lenta</span>
      </div>
    </div>
  )
}
