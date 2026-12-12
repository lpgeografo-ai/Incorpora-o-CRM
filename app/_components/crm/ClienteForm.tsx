'use client'

import { useActionState, useState } from 'react'
import { salvarCliente } from '@/lib/actions/clientes'
import type { Resultado } from '@/lib/actions/form'
import { ESTADO_CIVIL, REGIME_BENS } from '@/lib/dominio/constantes'
import { brl, fmtCpf, n2, numeroBR } from '@/lib/dominio/formato'
import type { Cliente } from '@/lib/tipos'
import { Aviso, Button, Field, Grade, Secao, inputClass } from '../ui'

const v = (x: number | null | undefined) => (x == null ? '' : n2(x))

export default function ClienteForm({ cliente, comprometimentoPct }: { cliente?: Cliente; comprometimentoPct: number }) {
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(salvarCliente, null)
  const [civil, setCivil] = useState(cliente?.estado_civil ?? 'solteiro')
  const [renda, setRenda] = useState(v(cliente?.renda_mensal))
  const [rendaConj, setRendaConj] = useState(v(cliente?.conjuge_renda_mensal))
  const familiar = (numeroBR(renda) ?? 0) + (numeroBR(rendaConj) ?? 0)
  const comConjuge = civil === 'casado' || civil === 'uniao_estavel'

  return (
    <form action={acao} className="grid gap-4">
      {cliente && <input type="hidden" name="id" value={cliente.id} />}
      <Secao titulo="Dados pessoais">
        <Grade>
          <Field label="Nome completo *"><input name="nome" required defaultValue={cliente?.nome} className={inputClass} /></Field>
          <Field label="CPF"><input name="cpf" inputMode="numeric" defaultValue={fmtCpf(cliente?.cpf)} placeholder="000.000.000-00" className={inputClass} /></Field>
          <Field label="RG"><input name="rg" defaultValue={cliente?.rg ?? ''} className={inputClass} /></Field>
          <Field label="Nascimento"><input name="data_nascimento" type="date" defaultValue={cliente?.data_nascimento ?? ''} className={inputClass} /></Field>
          <Field label="Profissão"><input name="profissao" defaultValue={cliente?.profissao ?? ''} className={inputClass} /></Field>
          <Field label="Estado civil">
            <select name="estado_civil" value={civil} onChange={(e) => setCivil(e.target.value as typeof civil)} className={inputClass}>
              {Object.entries(ESTADO_CIVIL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          {comConjuge && (
            <Field label="Regime de bens">
              <select name="regime_bens" defaultValue={cliente?.regime_bens ?? 'comunhao_parcial'} className={inputClass}>
                {Object.entries(REGIME_BENS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
          )}
          <Field label="Telefone"><input name="telefone" defaultValue={cliente?.telefone ?? ''} className={inputClass} /></Field>
          <Field label="E-mail"><input name="email" type="email" defaultValue={cliente?.email ?? ''} className={inputClass} /></Field>
          <Field label="Origem" hint="Indicação, corretor, Instagram, site…"><input name="origem" defaultValue={cliente?.origem ?? ''} className={inputClass} /></Field>
        </Grade>
      </Secao>

      <Secao titulo="Endereço">
        <Grade>
          <Field label="CEP"><input name="cep" defaultValue={cliente?.cep ?? ''} className={inputClass} /></Field>
          <Field label="Logradouro"><input name="logradouro" defaultValue={cliente?.logradouro ?? ''} className={inputClass} /></Field>
          <Field label="Número"><input name="numero" defaultValue={cliente?.numero ?? ''} className={inputClass} /></Field>
          <Field label="Complemento"><input name="complemento" defaultValue={cliente?.complemento ?? ''} className={inputClass} /></Field>
          <Field label="Bairro"><input name="bairro" defaultValue={cliente?.bairro ?? ''} className={inputClass} /></Field>
          <Field label="Município"><input name="municipio" defaultValue={cliente?.municipio ?? ''} className={inputClass} /></Field>
        </Grade>
      </Secao>

      <Secao titulo="Composição de renda" extra={<>Renda familiar <b className="text-ink">{brl(familiar)}</b></>}>
        <Grade>
          <Field label="Renda bruta mensal (R$)"><input name="renda_mensal" inputMode="decimal" value={renda} onChange={(e) => setRenda(e.target.value)} className={inputClass} /></Field>
          <Field label="Saldo FGTS (R$)"><input name="fgts_saldo" inputMode="decimal" defaultValue={v(cliente?.fgts_saldo)} className={inputClass} /></Field>
          <Field label="Dependentes"><input name="dependentes" type="number" min={0} defaultValue={cliente?.dependentes ?? 0} className={inputClass} /></Field>
        </Grade>
        <p className="mb-3 text-[13px] text-ink-soft">Cônjuge ou 2º proponente</p>
        <Grade>
          <Field label="Nome"><input name="conjuge_nome" defaultValue={cliente?.conjuge_nome ?? ''} className={inputClass} /></Field>
          <Field label="CPF"><input name="conjuge_cpf" inputMode="numeric" defaultValue={fmtCpf(cliente?.conjuge_cpf)} className={inputClass} /></Field>
          <Field label="Nascimento"><input name="conjuge_nascimento" type="date" defaultValue={cliente?.conjuge_nascimento ?? ''} className={inputClass} /></Field>
          <Field label="Renda bruta (R$)"><input name="conjuge_renda_mensal" inputMode="decimal" value={rendaConj} onChange={(e) => setRendaConj(e.target.value)} className={inputClass} /></Field>
          <Field label="Saldo FGTS (R$)"><input name="conjuge_fgts_saldo" inputMode="decimal" defaultValue={v(cliente?.conjuge_fgts_saldo)} className={inputClass} /></Field>
        </Grade>
        <p className="text-[13px] text-ink-soft">
          Parcela máxima estimada ({comprometimentoPct}% da renda familiar): <b className="text-ink">{brl(familiar * comprometimentoPct / 100)}</b>
        </p>
      </Secao>

      <Secao titulo="Observações">
        <textarea name="observacoes" rows={3} defaultValue={cliente?.observacoes ?? ''} className={inputClass} />
      </Secao>

      {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
      <div><Button type="submit" disabled={salvando}>{salvando ? 'Salvando...' : cliente ? 'Salvar alterações' : 'Cadastrar cliente'}</Button></div>
    </form>
  )
}
