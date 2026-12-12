'use client'

import { useActionState, useState, useTransition } from 'react'
import { atualizarProjeto, mudarEtapa } from '@/lib/actions/projetos'
import type { Resultado } from '@/lib/actions/form'
import { ETAPAS, ETAPA_ROTULO, FINALIDADES, LINHAS, MOTIVOS_CANCELAMENTO, type Finalidade, type Linha } from '@/lib/dominio/constantes'
import { diasAte, fmtData } from '@/lib/dominio/datas'
import { n2 } from '@/lib/dominio/formato'
import { SISTEMAS_CONSTRUTIVOS, motivoInovador } from '@/lib/dominio/sistemas'
import type { Projeto } from '@/lib/tipos'
import { Aviso, Button, Field, Secao, inputClass } from '../../../_components/ui'

const ck = 'flex items-center gap-2 text-[13.5px] text-ink mb-3'

export default function ResumoForm({ p, equipe, rts }: { p: Projeto; equipe: { id: string; nome: string }[]; rts: { id: string; nome: string }[] }) {
  const [estado, acao, salvando] = useActionState<Resultado, FormData>(atualizarProjeto, null)
  const [etapaMsg, setEtapaMsg] = useState<Resultado>(null)
  const [mudando, iniciar] = useTransition()
  const [finalidade, setFinalidade] = useState<Finalidade>(p.finalidade)
  const [linha, setLinha] = useState<Linha>(p.linha_recurso)
  const [sistema, setSistema] = useState(p.sistema_construtivo ?? SISTEMAS_CONSTRUTIVOS[0])
  const [pav, setPav] = useState(p.pavimentos ?? 1)
  const [eps, setEps] = useState(p.usa_eps)
  const [inov, setInov] = useState(p.sistema_inovador)
  const motivo = motivoInovador(sistema, pav, eps)
  const atrasado = (diasAte(p.proximo_passo_em) ?? 0) < 0

  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <div className="grid gap-4">
        <Secao titulo="Etapa do funil" extra={`desde ${fmtData(p.etapa_alterada_em)}`}>
          <select defaultValue={p.etapa} disabled={mudando} className={inputClass}
            onChange={(e) => { const v = e.target.value; iniciar(async () => setEtapaMsg(await mudarEtapa(p.id, v))) }}>
            {[...ETAPAS.map(([k]) => k), 'cancelado' as const].map((k) => <option key={k} value={k}>{ETAPA_ROTULO[k]}</option>)}
          </select>
          {etapaMsg?.mensagem && <div className="mt-3"><Aviso tom={etapaMsg.ok ? 'info' : 'erro'}>{etapaMsg.mensagem}</Aviso></div>}
        </Secao>
        <form action={acao} id="form-projeto" className="contents">
          <input type="hidden" name="id" value={p.id} />
          <Secao titulo="Próximo passo">
            <div className="grid gap-x-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Field label="O que precisa acontecer"><input name="proximo_passo" defaultValue={p.proximo_passo ?? ''} placeholder="Ex.: receber matrícula atualizada" className={inputClass} /></Field>
              <Field label="Até quando"><input name="proximo_passo_em" type="date" defaultValue={p.proximo_passo_em ?? ''} className={inputClass} /></Field>
            </div>
            {!p.proximo_passo || !p.proximo_passo_em
              ? <Aviso tom="atencao">Defina o próximo passo e a data: processos sem próximo passo aparecem no painel.</Aviso>
              : atrasado && <Aviso tom="erro">Próximo passo atrasado há {-(diasAte(p.proximo_passo_em) ?? 0)} dias.</Aviso>}
          </Secao>
          <Secao titulo="Observações"><textarea name="observacoes" rows={3} defaultValue={p.observacoes ?? ''} className={inputClass} /></Secao>
        </form>
      </div>

      <Secao titulo="Processo">
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field label="Título"><input form="form-projeto" name="titulo" defaultValue={p.titulo ?? ''} className={inputClass} /></Field>
          <Field label="Responsável">
            <select form="form-projeto" name="responsavel_id" defaultValue={p.responsavel_id ?? ''} className={inputClass}>
              <option value="">—</option>{equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </Field>
          <Field label="Modalidade">
            <select form="form-projeto" name="finalidade" value={finalidade} onChange={(e) => setFinalidade(e.target.value as Finalidade)} className={inputClass}>
              {Object.entries(FINALIDADES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Linha de recurso">
            <select form="form-projeto" name="linha_recurso" value={linha} onChange={(e) => setLinha(e.target.value as Linha)} className={inputClass}>
              {Object.entries(LINHAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Valor do imóvel pronto (VA, R$)"><input form="form-projeto" name="valor_imovel_proposto" inputMode="decimal" defaultValue={p.valor_imovel_proposto ? n2(p.valor_imovel_proposto) : ''} className={inputClass} /></Field>
          <Field label="Valor do terreno (R$)"><input form="form-projeto" name="valor_terreno" inputMode="decimal" defaultValue={p.valor_terreno ? n2(p.valor_terreno) : ''} className={inputClass} /></Field>
          <Field label="RT do projeto (RTP)">
            <select form="form-projeto" name="rtp_id" defaultValue={p.rtp_id ?? ''} className={inputClass}><option value="">—</option>{rts.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}</select>
          </Field>
          <Field label="RT da execução (RTE)">
            <select form="form-projeto" name="rte_id" defaultValue={p.rte_id ?? ''} className={inputClass}><option value="">—</option>{rts.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}</select>
          </Field>
          <Field label="Sistema construtivo">
            <select form="form-projeto" name="sistema_construtivo" value={sistema} onChange={(e) => setSistema(e.target.value)} className={inputClass}>
              {SISTEMAS_CONSTRUTIVOS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Pavimentos"><input form="form-projeto" name="pavimentos" type="number" min={1} max={4} value={pav} onChange={(e) => setPav(Number(e.target.value) || 1)} className={inputClass} /></Field>
        </div>
        {p.etapa === 'cancelado' && (
          <Field label="Motivo do cancelamento">
            <select form="form-projeto" name="motivo_cancelamento" defaultValue={p.motivo_cancelamento ?? 'Outro'} className={inputClass}>
              {MOTIVOS_CANCELAMENTO.map((m) => <option key={m}>{m}</option>)}
            </select>
          </Field>
        )}
        <label className={ck}><input form="form-projeto" type="checkbox" name="usa_eps" checked={eps} onChange={(e) => setEps(e.target.checked)} /> Há uso de EPS como elemento, componente ou sistema</label>
        {eps && <Field label="Fornecedor/sistemista do EPS"><input form="form-projeto" name="eps_fornecedor" defaultValue={p.eps_fornecedor ?? ''} className={inputClass} /></Field>}
        {motivo && <Aviso tom="atencao">Será tratado como <b>sistema inovador</b> ({motivo}): exige DATec, documentação complementar e manifestação da CIHAR.</Aviso>}
        <label className={ck}><input form="form-projeto" type="checkbox" name="sistema_inovador" checked={inov} onChange={(e) => setInov(e.target.checked)} /> Marcar como sistema inovador</label>
        {(inov || motivo) && (
          <div className="grid gap-x-3 sm:grid-cols-2">
            <Field label="Nome do DATec"><input form="form-projeto" name="datec_nome" defaultValue={p.datec_nome ?? ''} className={inputClass} /></Field>
            <Field label="Nº do DATec"><input form="form-projeto" name="datec_numero" defaultValue={p.datec_numero ?? ''} className={inputClass} /></Field>
            <Field label="Validade do DATec"><input form="form-projeto" name="datec_validade" type="date" defaultValue={p.datec_validade ?? ''} className={inputClass} /></Field>
            <Field label="Detentor"><input form="form-projeto" name="datec_detentor" defaultValue={p.datec_detentor ?? ''} className={inputClass} /></Field>
          </div>
        )}
        {p.datec_validade && (diasAte(p.datec_validade) ?? 0) < 0 && <Aviso tom="erro">DATec vencido: a Caixa não financia sistema inovador sem DATec válido.</Aviso>}
        {linha === 'sbpe' && ['construcao_terreno_proprio', 'aquisicao_terreno_construcao', 'reforma_garantia'].includes(finalidade) && (
          <label className={ck}><input form="form-projeto" type="checkbox" name="antecipacao" defaultChecked={p.antecipacao} /> Antecipação de recursos ({finalidade === 'reforma_garantia' ? '20% do financiado' : 'até 20% do financiado, limitado ao terreno'})</label>
        )}
        {finalidade === 'conclusao' && linha === 'sbpe' && <Aviso tom="erro">Conclusão de obra só é financiada com FGTS.</Aviso>}
        {finalidade === 'reforma_garantia' && linha !== 'sbpe' && <Aviso tom="erro">Reforma Casa com Garantia de Imóvel é só SBPE.</Aviso>}
        {finalidade === 'reforma_garantia' && <Aviso>Obra de até 6 meses (repactuação automática até 9), 20% antecipados e no mínimo 20% bloqueados para a última etapa; vistoria presencial só no final. Não exige projeto aprovado, alvará para as liberações, adesivo nem averbação.</Aviso>}
        {estado && <Aviso tom={estado.ok ? 'ok' : 'erro'}>{estado.mensagem}</Aviso>}
        <Button disabled={salvando} className="mt-1" onClick={() => (document.getElementById('form-projeto') as HTMLFormElement)?.requestSubmit()}>
          {salvando ? 'Salvando...' : 'Salvar projeto'}
        </Button>
      </Secao>
    </div>
  )
}
