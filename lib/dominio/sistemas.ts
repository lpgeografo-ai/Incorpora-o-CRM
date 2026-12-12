// Sistemas construtivos (listas da PCI jun/2025 e PRM mar/2026) e quando viram "inovador"
// (cartilha v12, item 3.3 – equívocos frequentes).
export const SISTEMAS_CONSTRUTIVOS = [
  'Estrutura de concreto, aço ou madeira com vedação em blocos cerâmicos',
  'Estrutura de concreto, aço ou madeira com vedação em blocos de concreto',
  'Estrutura de concreto, aço ou madeira com vedação em blocos de gesso',
  'Estrutura de concreto, aço ou madeira com vedação em blocos de solo-cimento',
  'Alvenaria estrutural (blocos cerâmicos ou de concreto)',
  'Alvenaria estrutural com outro material',
  'Blocos de solo-cimento estruturais',
  'Paredes de concreto moldadas no local (NBR 16055)',
  'Painéis de paredes de concreto pré-moldados (NBR 16475)',
  'Paredes de concreto com fôrmas incorporadas',
  'Parede de concreto celular moldada no local (NBR 17071)',
  'Painéis de PVC preenchidos com concreto (NBR 17077)',
  'Light Wood Frame (NBR 16936)',
  'Light Steel Framing (NBR 16970)',
  'Painel leve modular pré-fabricado com EPS (NBR 17073)',
  'Outros painéis com EPS (ICF, Flatwall, Screengrid…)',
  'Madeira na vedação',
  'Outro sistema',
] as const

const SEMPRE_INOVADOR = new Set<string>([
  'Alvenaria estrutural com outro material',
  'Blocos de solo-cimento estruturais',
  'Paredes de concreto com fôrmas incorporadas',
  'Outros painéis com EPS (ICF, Flatwall, Screengrid…)',
  'Madeira na vedação',
])

// Motivo pelo qual o sistema é tratado como inovador, ou null se é convencional.
export function motivoInovador(sistema: string | null | undefined, pavimentos: number, usaEps: boolean): string | null {
  const s = sistema ?? ''
  if (SEMPRE_INOVADOR.has(s)) return 'sem norma ABNT para este uso'
  if (s.startsWith('Light Steel') && pavimentos > 2) return 'a NBR 16970 limita a 2 pavimentos'
  if (s.startsWith('Painel leve') && pavimentos > 1) return 'a NBR 17073 só admite casa térrea quando estrutural'
  if (usaEps && !s.startsWith('Painel leve')) return 'uso de EPS fora da NBR 17073'
  return null
}
