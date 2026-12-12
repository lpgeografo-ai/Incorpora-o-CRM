'use client'

import { useMemo, useState, useTransition } from 'react'
import { salvarSimulacao } from '@/lib/actions/projetos'
import type { Resultado } from '@/lib/actions/form'
import { LINHAS, type Linha } from '@/lib/dominio/constantes'
import { fmtData } from '@/lib/dominio/datas'
import { brl, brl0, n2, numeroBR } from '@/lib/dominio/formato'
import { simular, type EntradaSimulacao, type ParametrosSimulador, type ResultadoSimulacao } from '@/lib/dominio/simulador'
import { Aviso, Button, Field, Secao, inputClass } from '../../../_components/ui'

type Salva = { entrada?: EntradaSimulacao; resultado?: ResultadoSimulacao; salva_em?: string }
const CAMPOS: [keyof EntradaSimulacao, string, 'moeda' | 'int' | 'pct'][] = [
  ['renda', 'Renda familiar bruta (R$)', 'moeda'], ['idade', 'Idade do proponente mais velho', 'int'],
  ['valorImovel', 'Valor do imóvel / VA (R$)', 'moeda'], ['recursosProprios', 'Recursos próprios (R$)', 'moeda'],
  ['fgts', 'FGTS a usar (R$)', 'moeda'], ['prazoObraMeses', 'Prazo de obra (meses)', 'int'],
  ['prazoMeses', 'Prazo de amortização (meses)', 'int'], ['taxaAnualPct', 'Taxa de juros (% a.a.)', 'pct'],
]

function Barra({ nome, v, mx, forte }: { nome: string; v: number; mx: number; forte: boolean }) {
  return (
    <div className="mb-2 grid grid-cols-[9.5rem_minmax(0,1fr)_auto] items-center gap-3 text-[13px]">
      <span>{nome}</span>
      <div className="h-5 rounded bg-line-soft"><div className={`h-full rounded ${forte ? 'bg-accent' : 'bg-accent/40'}`} style={{ width: `${(v / mx) * 100}%` }} /></div>
      <b className="tabular-nums whitespace-nowrap">{brl0(v)}</b>
    </div>
  )
}

export default function Simulador({ projetoId, linha, padrao, parametros, salva }: {
  projetoId: string; linha: Linha; padrao: EntradaSimulacao; parametros: ParametrosSimulador; salva: Salva
}) {
  const inicial = salva?.entrada ?? padrao
  const [txt, setTxt] = useState<Record<string, string>>(() => Object.fromEntries(CAMPOS.map(([k, , t]) => [k, t === 'int' ? String(inicial[k]) : n2(inicial[k] as number)])))
  const [sistema, setSistema] = useState<'SAC' | 'PRICE'>(inicial.sistema)
  const [msg, setMsg] = useState<Resultado>(null)
  const [salvando, iniciar] = useTransition()
  const entrada = useMemo<EntradaSimulacao>(() => ({
    ...(Object.fromEntries(CAMPOS.map(([k]) => [k, numeroBR(txt[k]) ?? 0])) as Omit<EntradaSimulacao, 'sistema'>), sistema,
  }), [txt, sistema])
  const r = simular(entrada, parametros)
  const mx = Math.max(r.necessidade, r.limiteRenda, r.limiteCota, 1)
  const semTaxa = !entrada.taxaAnualPct
  const lim = { necessidade: 'pela necessidade (VA − recursos − FGTS)', renda: `pela renda (parcela máxima de ${parametros.comprometimentoPct}%)`, cota: `pela cota de financiamento (${parametros.cotaMaxPct}% do VA)` }[r.limitante]
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Secao titulo="Dados da simulação" extra={<button className="text-accent" onClick={() => {
        setTxt(Object.fromEntries(CAMPOS.map(([k, , t]) => [k, t === 'int' ? String(padrao[k]) : n2(padrao[k] as number)]))); setSistema(padrao.sistema)
      }}>Puxar da ficha</button>}>
        <div className="grid gap-x-3 sm:grid-cols-2">
          {CAMPOS.map(([k, l, t]) => (
            <Field key={k} label={l}><input inputMode={t === 'int' ? 'numeric' : 'decimal'} value={txt[k]} onChange={(e) => setTxt({ ...txt, [k]: e.target.value })} className={inputClass} /></Field>
          ))}
          <Field label="Sistema">
            <select value={sistema} onChange={(e) => setSistema(e.target.value as 'SAC' | 'PRICE')} className={inputClass}>
              <option value="SAC">SAC (parcela decrescente)</option><option value="PRICE">Price (parcela fixa)</option>
            </select>
          </Field>
        </div>
        {semTaxa && <Aviso tom="atencao">Sem taxa de juros para a linha {LINHAS[linha]}. Um sócio pode cadastrá-la em Configurações.</Aviso>}
        {r.avisos.map((a) => <Aviso key={a} tom="atencao">{a}</Aviso>)}
        <p className="text-[13px] text-ink-soft">Não inclui seguros (MIP/DFI), tarifa de administração nem TR. A amortização só começa depois da obra concluída e averbada.</p>
      </Secao>
      <Secao titulo="Resultado" extra={`${sistema} · ${r.prazoEfetivo} meses · ${n2(entrada.taxaAnualPct)}% a.a.`}>
        <div className="text-[13px] text-ink-soft">Valor financiável</div>
        <div className="text-3xl font-bold tracking-tight">{brl(r.financiavel)}</div>
        <p className="mb-4 text-[13px] text-ink-soft">Limitado {lim}.</p>
        <Barra nome="Necessidade" mx={mx} v={r.necessidade} forte={r.limitante === 'necessidade'} />
        <Barra nome="Limite pela renda" mx={mx} v={r.limiteRenda} forte={r.limitante === 'renda'} />
        <Barra nome="Limite pela cota" mx={mx} v={r.limiteCota} forte={r.limitante === 'cota'} />
        <dl className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 text-sm">
          <dt className="text-ink-soft">{sistema === 'SAC' ? '1ª parcela' : 'Parcela'}</dt><dd className="text-right font-semibold tabular-nums">{brl(r.primeiraParcela)}</dd>
          {sistema === 'SAC' && <><dt className="text-ink-soft">Última parcela</dt><dd className="text-right font-semibold tabular-nums">{brl(r.ultimaParcela)}</dd></>}
          <dt className="text-ink-soft">Comprometimento da renda</dt><dd className={`text-right font-semibold tabular-nums ${r.comprometimentoPct > parametros.comprometimentoPct + 0.01 ? 'text-danger' : ''}`}>{n2(r.comprometimentoPct)}%</dd>
          <dt className="text-ink-soft">Entrada necessária (sem FGTS)</dt><dd className="text-right font-semibold tabular-nums">{brl(r.entradaNecessaria)}</dd>
          <dt className="text-ink-soft">Encargo médio na obra (juros)</dt><dd className="text-right font-semibold tabular-nums">{brl(r.encargoMedioObra)}/mês</dd>
          <dt className="text-ink-soft">Juros na amortização</dt><dd className="text-right font-semibold tabular-nums">{brl(r.jurosAmortizacao)}</dd>
        </dl>
        <div className="mt-3">{r.faltaEntrada > 0 ? <Aviso tom="erro">Faltam {brl(r.faltaEntrada)} de entrada para fechar a operação.</Aviso> : <Aviso tom="ok">A operação fecha com os recursos informados.</Aviso>}</div>
        {msg && <Aviso tom={msg.ok ? 'ok' : 'erro'}>{msg.mensagem}</Aviso>}
        <Button disabled={salvando || semTaxa} onClick={() => iniciar(async () => setMsg(await salvarSimulacao(projetoId, entrada)))}>Salvar no projeto</Button>
        {salva?.salva_em && salva.resultado && <p className="mt-2 text-[13px] text-ink-soft">Última salva em {fmtData(salva.salva_em)}: {brl(salva.resultado.financiavel)} em {salva.resultado.prazoEfetivo} meses, 1ª parcela {brl(salva.resultado.primeiraParcela)}.</p>}
      </Secao>
    </div>
  )
}
