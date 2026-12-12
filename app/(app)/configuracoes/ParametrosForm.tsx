'use client'

import { useActionState } from 'react'
import { salvarParametros } from '@/lib/actions/configuracoes'
import type { Resultado } from '@/lib/actions/form'
import { n2 } from '@/lib/dominio/formato'
import type { Parametros } from '@/lib/tipos'
import { Aviso, Button, Field, inputClass } from '../../_components/ui'

const v = (x: number | null) => (x == null ? '' : n2(Number(x)))

export default function ParametrosForm({ p, podeEditar }: { p: Parametros; podeEditar: boolean }) {
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(salvarParametros, null)
  const campos: [keyof Parametros, string, string?][] = [
    ['taxa_sbpe_aa', 'Taxa SBPE (% a.a.)', 'vazia até o escritório preencher'], ['taxa_fgts_aa', 'Taxa FGTS (% a.a.)'], ['taxa_mcmv_aa', 'Taxa MCMV (% a.a.)'],
    ['comprometimento_renda_pct', 'Comprometimento máx. da renda (%)'], ['cota_max_pct', 'Cota máx. de financiamento (%)'],
    ['prazo_amortizacao_min_meses', 'Amortização mínima (meses)'], ['prazo_amortizacao_max_meses', 'Amortização máxima (meses)'],
    ['bdi_max_construtora_pct', 'BDI máx. construtora (%)'], ['bdi_max_autonomo_pct', 'BDI máx. autônomo (%)'],
  ]
  return (
    <form action={acao}>
      <fieldset disabled={!podeEditar}>
        <div className="grid gap-x-3 sm:grid-cols-3">
          {campos.map(([k, l, h]) => (
            <Field key={k} label={l} hint={h}><input name={k} inputMode="decimal" defaultValue={k.startsWith('prazo') ? String(p[k] ?? '') : v(p[k] as number | null)} className={inputClass} /></Field>
          ))}
        </div>
        <label className="mb-3 flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="cub_desonerado_padrao" defaultChecked={p.cub_desonerado_padrao} /> Orçar com CUB desonerado por padrão</label>
        <p className="mb-3 text-[13px] text-ink-soft">Regras da cartilha Caixa v12: idade + obra + amortização até 80 anos e 6 meses; cota até 80%; BDI até 18% (construtora) ou 6% (autônomo). Confira as taxas vigentes de cada linha na Caixa.</p>
        {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
        {podeEditar && <Button type="submit" disabled={salvando}>Salvar parâmetros</Button>}
      </fieldset>
    </form>
  )
}
