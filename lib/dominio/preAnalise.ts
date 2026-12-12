import type { Finalidade } from './constantes'
import { ehReforma } from './constantes'

// Condições para o imóvel ser aceito como garantia (cartilha v12, itens 4.1, 4.2, 4.5).
export const ITENS_PRE_ANALISE = [
  ['urbana', 'Imóvel em área urbana, moradia unifamiliar (não é empreendimento)'],
  ['matricula', 'Matrícula individualizada, atualizada e sem ônus'],
  ['titular', ''],
  ['via', 'Via pública de acesso ao terreno já existente'],
  ['agua', 'Abastecimento de água já disponível (poço exige outorga)'],
  ['energia', 'Energia elétrica já disponível'],
  ['iluminacao', 'Iluminação pública na via do lote ou do condomínio'],
  ['esgoto', 'Solução de esgoto: rede pública ou fossa + filtro/sumidouro (NBR 17076)'],
  ['pluvial', 'Solução para águas pluviais'],
  ['contaminacao', 'Sem indícios de contaminação do terreno'],
] as const
export type ItemPreAnalise = (typeof ITENS_PRE_ANALISE)[number][0]
export type RespostaPre = 'sim' | 'nao' | ''

export function rotuloItemPre(item: ItemPreAnalise, finalidade: Finalidade): string {
  if (item !== 'titular') return ITENS_PRE_ANALISE.find(([k]) => k === item)![1]
  if (finalidade === 'aquisicao_terreno_construcao') return 'Terreno de propriedade de terceiros (o vendedor)'
  if (ehReforma(finalidade)) return 'Imóvel quitado e em nome de todos os proponentes'
  return 'Terreno em nome de todos os proponentes'
}

export function resumoPreAnalise(respostas: Partial<Record<string, RespostaPre>>) {
  const total = ITENS_PRE_ANALISE.length
  const sim = ITENS_PRE_ANALISE.filter(([k]) => respostas[k] === 'sim').length
  const nao = ITENS_PRE_ANALISE.filter(([k]) => respostas[k] === 'nao').length
  return { total, sim, nao, pendentes: total - sim - nao, apto: sim === total }
}
