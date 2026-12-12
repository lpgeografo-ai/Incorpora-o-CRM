import type { EstadoCivil, Finalidade } from './constantes'
import { ehReforma } from './constantes'

// Quais documentos (códigos de tipos_documento) se aplicam a um projeto.
// Fonte: cartilha Caixa Habitação PF v12, seção 7 (docs/caixa/regras-cartilha.md).
export type ContextoChecklist = {
  finalidade: Finalidade
  estadoCivil: EstadoCivil | null
  temConjuge: boolean
  temFgts: boolean
  conjugeTemFgts: boolean
  inovador: boolean
}

export function codigosChecklist(c: ContextoChecklist): string[] {
  const l = ['rg_cpf', 'comprovante_residencia', 'comprovante_renda', 'ir', 'ficha_cadastral', 'certidao_estado_civil']
  if (c.temFgts) l.push('extrato_fgts')
  if (c.temConjuge) {
    l.push('conjuge_rg_cpf', 'conjuge_renda')
    if (c.conjugeTemFgts) l.push('conjuge_fgts')
  }
  l.push('matricula', 'onus_reais', 'iptu')
  if (ehReforma(c.finalidade)) {
    l.push('estudo_preliminar', 'art_rrt_execucao', 'prm')
  } else {
    l.push('projeto_aprovado', 'alvara', 'art_rrt_projeto', 'art_rrt_estrutural', 'art_rrt_eletrico',
      'art_rrt_hidrossanitario', 'art_rrt_impermeabilizacao', 'art_rrt_execucao', 'memorial_descritivo', 'pci', 'cno')
  }
  if (c.finalidade === 'aquisicao_terreno_construcao') l.push('vendedor_rg_cpf', 'vendedor_certidoes', 'compromisso_compra_venda')
  if (c.inovador) l.push('datec', 'mo41235', 'mo41234', 'cessao_tecnologia', 'cat', 'rce', 'cihar')
  return l
}

// Nome da certidão de estado civil exibido no checklist.
export function nomeCertidaoEstadoCivil(e: EstadoCivil | null): string {
  switch (e) {
    case 'solteiro': return 'Certidão de nascimento'
    case 'casado': return 'Certidão de casamento'
    case 'uniao_estavel': return 'Declaração ou escritura de união estável'
    case 'divorciado':
    case 'separado': return 'Certidão de casamento com averbação do divórcio/separação'
    case 'viuvo': return 'Certidão de casamento + certidão de óbito'
    default: return 'Certidão de estado civil'
  }
}

export type SituacaoDocumento = { tom: 'ok' | 'atencao' | 'erro' | 'neutro'; texto: string }

// Situação exibida (status + validade). Vence em até 7 dias = atenção.
export function situacaoDocumento(status: string, validade: string | null, diasParaVencer: number | null): SituacaoDocumento {
  if (status === 'dispensado') return { tom: 'neutro', texto: 'dispensado' }
  if (status === 'pendente') return { tom: 'atencao', texto: 'pendente' }
  if (validade && diasParaVencer !== null) {
    if (diasParaVencer < 0) return { tom: 'erro', texto: 'vencido' }
    if (diasParaVencer <= 7) return { tom: 'atencao', texto: `vence em ${diasParaVencer} d` }
  }
  return { tom: 'ok', texto: status === 'aprovado' ? 'aprovado' : 'recebido' }
}
