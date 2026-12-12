// Vocabulário do domínio. Os códigos batem com os CHECKs das migrações.

export const ETAPAS = [
  ['lead', 'Lead'],
  ['simulacao', 'Simulação'],
  ['documentacao', 'Documentação'],
  ['projeto_aprovado', 'Projeto aprovado'],
  ['orcamento_pci', 'Orçamento/PCI'],
  ['analise_caixa', 'Análise Caixa'],
  ['contrato', 'Contrato'],
  ['em_obra', 'Em obra'],
  ['concluido', 'Concluído'],
] as const
export type Etapa = (typeof ETAPAS)[number][0] | 'cancelado'
export const ETAPA_ROTULO: Record<Etapa, string> = { ...Object.fromEntries(ETAPAS), cancelado: 'Cancelado' } as Record<Etapa, string>
export const ordemEtapa = (e: Etapa) => ETAPAS.findIndex(([k]) => k === e)
export const ehEtapa = (v: string): v is Etapa => v in ETAPA_ROTULO

export const FINALIDADES = {
  construcao_terreno_proprio: 'Construção em terreno próprio',
  aquisicao_terreno_construcao: 'Aquisição de terreno e construção',
  conclusao: 'Conclusão de obra (só FGTS, >70% executada)',
  reforma: 'Reforma com ou sem ampliação (PRM)',
  reforma_garantia: 'Reforma Casa com Garantia de Imóvel (SBPE)',
} as const
export type Finalidade = keyof typeof FINALIDADES
export const ehReforma = (f: Finalidade) => f === 'reforma' || f === 'reforma_garantia'

export const LINHAS = { sbpe: 'SBPE', fgts: 'FGTS', mcmv: 'FGTS · Minha Casa Minha Vida' } as const
export type Linha = keyof typeof LINHAS

export const ESTADO_CIVIL = {
  solteiro: 'Solteiro(a)', casado: 'Casado(a)', uniao_estavel: 'União estável',
  divorciado: 'Divorciado(a)', separado: 'Separado(a)', viuvo: 'Viúvo(a)',
} as const
export type EstadoCivil = keyof typeof ESTADO_CIVIL

export const REGIME_BENS = {
  comunhao_parcial: 'Comunhão parcial', comunhao_universal: 'Comunhão universal',
  separacao_total: 'Separação total', participacao_final: 'Participação final nos aquestos',
} as const

export const TIPOS_INTERACAO = {
  nota: 'Nota', ligacao: 'Ligação', whatsapp: 'WhatsApp', email: 'E-mail', reuniao: 'Reunião', visita: 'Visita',
} as const
export type TipoInteracao = keyof typeof TIPOS_INTERACAO | 'etapa' | 'sistema'

export const MOTIVOS_CANCELAMENTO = [
  'Renda insuficiente', 'Restrição cadastral', 'Desistência do cliente', 'Pendência no terreno', 'Foi para concorrente', 'Outro',
] as const

export const SERVICOS_HONORARIO = [
  'Projeto arquitetônico', 'Aprovação na prefeitura', 'Orçamento e PCI', 'RT de execução / acompanhamento', 'Vistorias e medições', 'Outro',
] as const

export const STATUS_DOCUMENTO = { pendente: 'Pendente', recebido: 'Recebido', aprovado: 'Aprovado', dispensado: 'Dispensado' } as const
export type StatusDocumento = keyof typeof STATUS_DOCUMENTO
