'use client'

import { useActionState } from 'react'
import { criarProjeto } from '@/lib/actions/projetos'
import type { Resultado } from '@/lib/actions/form'
import { FINALIDADES, LINHAS } from '@/lib/dominio/constantes'
import { Aviso, Button, Field, Secao, inputClass } from '../../../_components/ui'

export default function NovoProjetoForm({ clientes, equipe, clienteSel, eu }: {
  clientes: { id: string; nome: string }[]; equipe: { id: string; nome: string }[]; clienteSel: string; eu: string
}) {
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(criarProjeto, null)
  return (
    <form action={acao}>
      <Secao titulo="Dados do processo">
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field label="Cliente *">
            <select name="cliente_id" required defaultValue={clienteSel} className={inputClass}>
              <option value="">Escolha…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </Field>
          <Field label="Título" hint="Ex.: Casa térrea 120 m²"><input name="titulo" className={inputClass} /></Field>
          <Field label="Modalidade">
            <select name="finalidade" defaultValue="construcao_terreno_proprio" className={inputClass}>
              {Object.entries(FINALIDADES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Linha de recurso">
            <select name="linha_recurso" defaultValue="sbpe" className={inputClass}>
              {Object.entries(LINHAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Valor do imóvel pronto (VA, R$)"><input name="valor_imovel_proposto" inputMode="decimal" className={inputClass} /></Field>
          <Field label="Responsável">
            <select name="responsavel_id" defaultValue={eu} className={inputClass}>
              {equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </Field>
        </div>
        {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
        <Button type="submit" disabled={salvando}>{salvando ? 'Criando...' : 'Criar projeto'}</Button>
      </Secao>
    </form>
  )
}
