'use client'

import { useActionState, useState } from 'react'
import { salvarPreAnalise } from '@/lib/actions/projetos'
import type { Resultado } from '@/lib/actions/form'
import { LINHAS, ehReforma } from '@/lib/dominio/constantes'
import { ITENS_PRE_ANALISE, resumoPreAnalise, rotuloItemPre, type RespostaPre } from '@/lib/dominio/preAnalise'
import type { Projeto } from '@/lib/tipos'
import { Aviso, Button, Secao, inputClass } from '../../../_components/ui'

export default function PreAnaliseForm({ p }: { p: Projeto }) {
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(salvarPreAnalise, null)
  const [resp, setResp] = useState<Record<string, RespostaPre>>((p.pre_analise ?? {}) as Record<string, RespostaPre>)
  const r = resumoPreAnalise(resp)
  const reforma = ehReforma(p.finalidade)
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Secao titulo="Condições para o imóvel ser aceito como garantia" extra={`${r.sim}/${r.total}`}>
        <form action={acao}>
          <input type="hidden" name="id" value={p.id} />
          {ITENS_PRE_ANALISE.map(([k]) => (
            <div key={k} className="flex items-center gap-3 border-t border-line-soft py-2 first:border-0">
              <div className="flex-1 text-[13.5px]">{rotuloItemPre(k, p.finalidade)}</div>
              <select name={k} value={resp[k] ?? ''} onChange={(e) => setResp({ ...resp, [k]: e.target.value as RespostaPre })} className={`${inputClass} w-auto py-1 text-[13px]`}>
                <option value="">Não verificado</option><option value="sim">Sim</option><option value="nao">Não</option>
              </select>
            </div>
          ))}
          {estado && <div className="mt-3"><Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso></div>}
          <Button type="submit" disabled={salvando} className="mt-2">Salvar pré-análise</Button>
        </form>
      </Secao>
      <Secao titulo="Resultado">
        {r.nao > 0 ? <Aviso tom="erro">{r.nao} condição(ões) não atendida(s). A Caixa não aceita o imóvel como garantia: resolva antes de investir em projeto.</Aviso>
          : r.apto ? <Aviso tom="ok">Terreno apto: pode seguir para projeto e documentação.</Aviso>
          : <Aviso tom="atencao">Faltam {r.pendentes} item(ns) para verificar.</Aviso>}
        <p className="text-[13px] text-ink-soft">Fonte: cartilha Caixa Habitação PF v12 (dez/2025), itens 4.1, 4.2 e 4.5. Via, água, energia e iluminação pública precisam existir já na apresentação da proposta.</p>
        <h3 className="mt-4 mb-2 text-sm font-semibold">Regras da linha {LINHAS[p.linha_recurso]}</h3>
        <ul className="list-disc space-y-1 pl-5 text-[13px] text-ink-soft">
          <li>{reforma ? `Reforma: prazo de obra de ${p.linha_recurso === 'sbpe' ? '1' : '2'} a 6 meses, prorrogável até 9.` : `Prazo de obra de 2 a 24 meses (prorrogável até ${p.linha_recurso === 'sbpe' ? '30' : '36'}), contado 30 dias após a contratação.`}</li>
          <li>{p.linha_recurso === 'sbpe' ? 'Pode antecipar até 20% do financiado (na construção, limitado ao valor do terreno).' : 'Sem antecipação de recursos.'}</li>
          <li>{p.linha_recurso === 'sbpe' ? 'Piscina, elevador, automação, paisagismo e similares são financiáveis.' : 'Piscina, elevador, automação, paisagismo e similares não são financiáveis.'}</li>
          {p.linha_recurso !== 'sbpe' && <li>Exige revestimento impermeável de 1,50 m no box, calçada de 50 cm no perímetro e área de serviço coberta.</li>}
        </ul>
      </Secao>
    </div>
  )
}
