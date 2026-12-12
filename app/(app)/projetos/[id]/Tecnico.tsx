'use client'

import Link from 'next/link'
import { useActionState, useState, useTransition } from 'react'
import { salvarChecklistTecnico } from '@/lib/actions/projetos'
import { novaVersao } from '@/lib/actions/orcamentos'
import type { Resultado } from '@/lib/actions/form'
import type { Linha } from '@/lib/dominio/constantes'
import { brl } from '@/lib/dominio/formato'
import { itensTecnicos, resumoTecnico } from '@/lib/dominio/checklistTecnico'
import { Aviso, Button, Secao, Tag, inputClass, td, th } from '../../../_components/ui'

type Versao = { id: string; versao: number; status: string; custo_total_producao: number; prazo_meses: number | null }

export default function Tecnico({ projetoId, linha, respostas, versoes }: { projetoId: string; linha: Linha; respostas: Record<string, string>; versoes: Versao[] }) {
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(salvarChecklistTecnico, null)
  const [resp, setResp] = useState(respostas)
  const [msg, setMsg] = useState<Resultado>(null)
  const [criando, iniciar] = useTransition()
  const r = resumoTecnico(linha, resp)
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Secao titulo="Orçamentos" extra={<Button disabled={criando} onClick={() => iniciar(async () => setMsg(await novaVersao(projetoId)))}>{criando ? 'Criando...' : versoes.length ? '+ Nova versão' : '+ Novo orçamento'}</Button>}>
        {msg && <Aviso tom={msg.ok ? 'ok' : 'erro'}>{msg.mensagem}</Aviso>}
        {versoes.length === 0 ? <p className="text-[13px] text-ink-soft">Nenhum orçamento. O primeiro parte do CUB mais recente da tipologia e padrão do projeto.</p> : (
          <table className="w-full text-sm">
            <thead><tr><th className={th}>Versão</th><th className={th}>Situação</th><th className={`${th} text-right`}>Prazo</th><th className={`${th} text-right`}>Custo total</th></tr></thead>
            <tbody>{versoes.map((v) => (
              <tr key={v.id}>
                <td className={td}><Link href={`/orcamentos/${v.id}`} className="font-semibold text-accent">v{v.versao}</Link></td>
                <td className={td}><Tag tom={v.status === 'finalizado' ? 'ok' : v.status === 'rascunho' ? 'atencao' : 'neutro'}>{v.status}</Tag></td>
                <td className={`${td} text-right`}>{v.prazo_meses ?? '—'} meses</td>
                <td className={`${td} text-right tabular-nums`}>{brl(Number(v.custo_total_producao))}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Secao>
      <Secao titulo="Conferência técnica do projeto" extra={`${r.ok}/${r.total}`}>
        <p className="-mt-1 mb-2 text-[13px] text-ink-soft">Exigências mínimas da cartilha (itens 4.3 e 4.4) a conferir antes de protocolar.</p>
        {r.nao > 0 ? <Aviso tom="erro">{r.nao} item(ns) não atendido(s): ajuste o projeto antes de protocolar.</Aviso>
          : r.pendentes === 0 ? <Aviso tom="ok">Projeto conferido.</Aviso> : null}
        <form action={acao}>
          <input type="hidden" name="id" value={projetoId} />
          {itensTecnicos(linha).map((i) => (
            <div key={i.codigo} className="flex items-center gap-3 border-t border-line-soft py-2 first:border-0">
              <div className="flex-1 text-[13.5px]">{i.texto}{i.so && <span className="ml-1 text-xs text-ink-soft">(FGTS/MCMV)</span>}</div>
              <select name={i.codigo} value={resp[i.codigo] ?? ''} onChange={(e) => setResp({ ...resp, [i.codigo]: e.target.value })} className={`${inputClass} w-auto py-1 text-[13px]`}>
                <option value="">Não verificado</option><option value="sim">Atende</option><option value="nao">Não atende</option><option value="na">Não se aplica</option>
              </select>
            </div>
          ))}
          {estado && <div className="mt-3"><Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso></div>}
          <Button type="submit" disabled={salvando} className="mt-2">Salvar conferência</Button>
        </form>
      </Secao>
    </div>
  )
}
