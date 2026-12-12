'use client'

import { useRef, useState, useTransition } from 'react'
import { atualizarChecklist, atualizarDocumento, enviarArquivo, linkArquivo } from '@/lib/actions/projetos'
import type { Resultado } from '@/lib/actions/form'
import { situacaoDocumento } from '@/lib/dominio/checklist'
import { STATUS_DOCUMENTO } from '@/lib/dominio/constantes'
import type { Documento, TipoDocumento } from '@/lib/tipos'
import { Aviso, Button, Card, Secao, Tag, td, th } from '../../../_components/ui'

const GRUPOS: Record<string, string> = {
  proponente: 'Proponente', conjuge: 'Cônjuge / 2º proponente', imovel: 'Imóvel e projeto',
  vendedor: 'Vendedor do terreno', inovador: 'Sistema construtivo inovador', obra: 'Obra',
}
const campo = 'campo rounded-md border border-line bg-surface px-2 py-1 text-[13px]'

export default function Documentos({ projetoId, documentos, tipos, diasPara }: {
  projetoId: string; documentos: Documento[]; tipos: TipoDocumento[]; diasPara: Record<string, number | null>
}) {
  const [msg, setMsg] = useState<Resultado>(null)
  const [pendente, iniciar] = useTransition()
  const tipo = Object.fromEntries(tipos.map((t) => [t.codigo, t]))
  const entregues = documentos.filter((d) => d.status !== 'pendente').length
  const ordenados = [...documentos].sort((a, b) => (tipo[a.tipo]?.ordem ?? 99) - (tipo[b.tipo]?.ordem ?? 99))
  const grupos = [...new Set(ordenados.map((d) => tipo[d.tipo]?.grupo ?? 'obra'))]
  const atualizar = () => iniciar(async () => setMsg(await atualizarChecklist(projetoId)))

  if (!documentos.length) return (
    <Secao titulo="Checklist de documentos">
      <p className="mb-3 text-[13px] text-ink-soft">O checklist é gerado sozinho quando o projeto entra em “Documentação”, conforme a modalidade, o estado civil, o cônjuge, o vendedor e o sistema construtivo.</p>
      {msg && <Aviso tom={msg.ok ? 'ok' : 'erro'}>{msg.mensagem}</Aviso>}
      <Button disabled={pendente} onClick={atualizar}>Gerar agora</Button>
    </Secao>
  )

  return (
    <div className="grid gap-4">
      <Secao titulo={`${entregues} de ${documentos.length} documentos entregues`} extra={<button className="text-accent" disabled={pendente} onClick={atualizar}>Atualizar checklist</button>}>
        <div className="h-2 overflow-hidden rounded bg-line-soft"><div className="h-full bg-ok" style={{ width: `${(entregues / documentos.length) * 100}%` }} /></div>
        <p className="mt-2 text-[13px] text-ink-soft">Ao marcar como recebido ou enviar o arquivo, a validade é preenchida sozinha (certidões 30 dias, alvará 1 ano). O painel avisa 7 dias antes de vencer.</p>
        {msg && <div className="mt-2"><Aviso tom={msg.ok ? 'ok' : 'erro'}>{msg.mensagem}</Aviso></div>}
      </Secao>
      {grupos.map((g) => (
        <Card key={g} className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr><th className={th}>{GRUPOS[g] ?? g}</th><th className={th}>Situação</th><th className={th}>Status</th><th className={th}>Validade</th><th className={th}>Arquivo</th></tr></thead>
            <tbody>{ordenados.filter((d) => (tipo[d.tipo]?.grupo ?? 'obra') === g).map((d) => <Linha key={d.id} d={d} nome={d.descricao ?? tipo[d.tipo]?.nome ?? d.tipo} dias={diasPara[d.id]} />)}</tbody>
          </table>
        </Card>
      ))}
    </div>
  )
}

function Linha({ d, nome, dias }: { d: Documento; nome: string; dias: number | null }) {
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()
  const arquivo = useRef<HTMLInputElement>(null)
  const s = situacaoDocumento(d.status, d.validade, dias)
  const salvar = (campos: { status?: string; validade?: string | null }) => iniciar(async () => {
    const r = await atualizarDocumento(d.id, campos); setErro(r?.ok ? null : r?.mensagem ?? null)
  })
  return (
    <tr className={pendente ? 'opacity-60' : ''}>
      <td className={td}>{nome}{erro && <div className="text-xs text-danger">{erro}</div>}</td>
      <td className={td}><Tag tom={s.tom}>{s.texto}</Tag></td>
      <td className={td}>
        <select defaultValue={d.status} onChange={(e) => salvar({ status: e.target.value })} className={campo}>
          {Object.entries(STATUS_DOCUMENTO).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </td>
      <td className={td}><input type="date" defaultValue={d.validade ?? ''} onChange={(e) => salvar({ validade: e.target.value || null })} className={campo} /></td>
      <td className={`${td} whitespace-nowrap`}>
        {d.storage_path && (
          <button className="mr-3 text-accent underline" onClick={() => iniciar(async () => { const u = await linkArquivo(d.id); if (u) window.open(u, '_blank') })}>
            {d.nome_arquivo ?? 'abrir'}
          </button>
        )}
        <button className="text-accent" onClick={() => arquivo.current?.click()}>{d.storage_path ? 'Substituir' : 'Anexar'}</button>
        <input ref={arquivo} type="file" hidden onChange={(e) => {
          const f = e.target.files?.[0]; if (!f) return
          const fd = new FormData(); fd.set('id', d.id); fd.set('arquivo', f)
          iniciar(async () => { const r = await enviarArquivo(fd); setErro(r?.ok ? null : r?.mensagem ?? null) })
        }} />
      </td>
    </tr>
  )
}
