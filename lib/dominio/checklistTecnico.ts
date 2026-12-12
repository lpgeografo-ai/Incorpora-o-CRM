import type { Linha } from './constantes'

// Conferência técnica do projeto antes de protocolar (cartilha Caixa v12, itens 4.3 e 4.4).
export const ITENS_TECNICOS: { codigo: string; texto: string; so?: 'fgts' }[] = [
  { codigo: 'afast_paralela', texto: 'Janelas, terraços e varandas paralelos à divisa a pelo menos 1,50 m' },
  { codigo: 'afast_perpendicular', texto: 'Aberturas perpendiculares à divisa a pelo menos 0,75 m (ou com elemento antidevassa)' },
  { codigo: 'divisa_independente', texto: 'Paredes de divisa independentes das construções vizinhas, até o telhado' },
  { codigo: 'ventilacao', texto: 'Salas e dormitórios com iluminação e ventilação para fachada ou área livre (círculo de 1,50 m)' },
  { codigo: 'nivel', texto: 'Nível interno acima do externo' },
  { codigo: 'drenagem', texto: 'Solução de drenagem do lote (sem acúmulo de água na frente ou no fundo)' },
  { codigo: 'teto', texto: 'Todos os cômodos com laje ou forro; forro sem laje só com telha cerâmica ou de concreto' },
  { codigo: 'cobertura', texto: 'Telha cerâmica/concreto; fibrocimento (≥ 6 mm) ou metálica só com laje' },
  { codigo: 'revestimento', texto: 'Todas as paredes internas e externas revestidas (tijolo aparente impermeabilizado)' },
  { codigo: 'esquadrias', texto: 'Portas ou janelas em todos os vãos; cobogó não substitui esquadria' },
  { codigo: 'eletrica', texto: 'Medição individual, no mínimo 4 circuitos, DR e circuito exclusivo do chuveiro' },
  { codigo: 'agua', texto: 'Medição individual e reservatório de pelo menos 500 L' },
  { codigo: 'esgoto', texto: 'Esgoto em rede ou fossa + filtro/sumidouro conforme NBR 17076' },
  { codigo: 'desnivel', texto: 'Proteção nos desníveis acentuados entre lotes (talude ou muro de arrimo)' },
  { codigo: 'barra_box', texto: 'Revestimento impermeável de 1,50 m no box e sobre lavatório, pia e tanque', so: 'fgts' },
  { codigo: 'calcada', texto: 'Calçada de proteção de 50 cm no perímetro da casa', so: 'fgts' },
  { codigo: 'area_servico', texto: 'Área de serviço externa coberta', so: 'fgts' },
]

export const itensTecnicos = (linha: Linha) => ITENS_TECNICOS.filter((i) => !i.so || linha !== 'sbpe')

export function resumoTecnico(linha: Linha, respostas: Record<string, string>) {
  const itens = itensTecnicos(linha)
  const ok = itens.filter((i) => respostas[i.codigo] === 'sim' || respostas[i.codigo] === 'na').length
  const nao = itens.filter((i) => respostas[i.codigo] === 'nao').length
  return { total: itens.length, ok, nao, pendentes: itens.length - ok - nao }
}
