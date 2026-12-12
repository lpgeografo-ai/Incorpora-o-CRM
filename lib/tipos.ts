// Linhas das tabelas usadas pela interface (espelham as migrações em supabase/migrations).
import type { Etapa, EstadoCivil, Finalidade, Linha, StatusDocumento, TipoInteracao } from './dominio/constantes'

export type Cliente = {
  id: string; nome: string; cpf: string | null; rg: string | null; data_nascimento: string | null
  estado_civil: EstadoCivil | null; regime_bens: string | null; profissao: string | null
  email: string | null; telefone: string | null; renda_mensal: number | null; fgts_saldo: number | null; dependentes: number
  conjuge_nome: string | null; conjuge_cpf: string | null; conjuge_nascimento: string | null
  conjuge_renda_mensal: number | null; conjuge_fgts_saldo: number | null
  cep: string | null; logradouro: string | null; numero: string | null; complemento: string | null
  bairro: string | null; municipio: string | null; uf: string | null; origem: string | null; observacoes: string | null
  criado_em: string
}

export type Projeto = {
  id: string; codigo: number; cliente_id: string; terreno_id: string | null; titulo: string | null
  etapa: Etapa; etapa_alterada_em: string; motivo_cancelamento: string | null; responsavel_id: string | null
  finalidade: Finalidade; linha_recurso: Linha; antecipacao: boolean
  tipologia: string; padrao: 'baixo' | 'normal' | 'alto'; sistema_construtivo: string | null; pavimentos: number
  sistema_inovador: boolean; usa_eps: boolean; eps_fornecedor: string | null
  datec_nome: string | null; datec_numero: string | null; datec_validade: string | null; datec_detentor: string | null
  valor_terreno: number | null; valor_imovel_proposto: number | null; valor_avaliacao: number | null; valor_financiamento: number | null
  area_terreno_m2: number | null; area_construida_total_m2: number | null
  rtp_id: string | null; rte_id: string | null
  pre_analise: Record<string, 'sim' | 'nao' | ''>
  checklist_tecnico: Record<string, 'sim' | 'nao' | 'na'> | null
  proximo_passo: string | null; proximo_passo_em: string | null
  simulacao: Record<string, unknown>
  observacoes: string | null; criado_em: string
}

export type Perfil = { id: string; nome: string; email: string; role: 'socio' | 'colaborador' }

export type Interacao = {
  id: string; cliente_id: string | null; projeto_id: string | null; tipo: TipoInteracao
  descricao: string; ocorrida_em: string; autor_id: string | null
}

export type Tarefa = {
  id: string; titulo: string; descricao: string | null; cliente_id: string | null; projeto_id: string | null
  vencimento: string | null; responsavel_id: string | null; concluida_em: string | null; automatica: boolean
}

export type Documento = {
  id: string; projeto_id: string | null; cliente_id: string | null; tipo: string; descricao: string | null
  status: StatusDocumento; validade: string | null; storage_path: string | null; nome_arquivo: string | null
}

export type TipoDocumento = { codigo: string; nome: string; grupo: string; validade_dias: number | null; ordem: number }

export type Honorario = {
  id: string; projeto_id: string; servico: string; parcela: number; total_parcelas: number
  valor: number; vencimento: string; recebido_em: string | null; observacao: string | null
}

export type Parametros = {
  cub_desonerado_padrao: boolean; bdi_padrao_pct: number
  bdi_max_construtora_pct: number; bdi_max_autonomo_pct: number
  comprometimento_renda_pct: number; cota_max_pct: number
  prazo_amortizacao_min_meses: number; prazo_amortizacao_max_meses: number; idade_mais_prazos_max_meses: number
  taxa_sbpe_aa: number | null; taxa_fgts_aa: number | null; taxa_mcmv_aa: number | null
}
