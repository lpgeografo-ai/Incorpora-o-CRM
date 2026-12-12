// Gera supabase/migrations/20261212000400_seed_referencias.sql a partir dos
// dados extraídos do modelo oficial da Caixa (docs/caixa/). Rode de novo se o
// modelo for atualizado:  node scripts/gerar-seed-pci.mjs

import { readFileSync, writeFileSync } from 'node:fs'

const ref = JSON.parse(readFileSync('docs/caixa/pci-referencias.json', 'utf8'))
const lista = readFileSync('docs/caixa/dump-celulas/Lista.txt', 'utf8')

const q = (s) => `'${String(s).trim().replace(/'/g, "''")}'`
const linhas = []
const out = (s = '') => linhas.push(s)

out('-- ============================================================================')
out('-- 0004 · CARGA DE REFERÊNCIA — gerado por scripts/gerar-seed-pci.mjs')
out('-- Fonte: modelo oficial PCI/PLS da Caixa (docs/caixa/). Não edite à mão.')
out('-- ============================================================================')
out()

// --- 20 serviços da PCI --------------------------------------------------------
out('insert into public.servicos_pci (item, servico, incidencia_min_pct, incidencia_max_pct) values')
out(ref.etapas_incidencia.map((e) => `  (${e.item}, ${q(e.servico)}, ${e.incidencia_min_pct}, ${e.incidencia_max_pct})`).join(',\n') + ';')
out()

// --- Curvas de cronograma -----------------------------------------------------
// Faixas de VA (valor do imóvel) conforme a aba Curvas_padrão.
const FAIXAS = [
  { va_min: null, va_max: 264000 },     // VA <= 264 mil
  { va_min: 264000, va_max: 500000 },   // 264 mil < VA < 500 mil
  { va_min: 500000, va_max: null },     // VA >= 500 mil
]
out('insert into public.curvas_referencia (intervalo, descricao, va_min, va_max, velocidade, acumulado_pct) values')
const curvas = []
ref.curvas_acumuladas_pct_por_etapa_1_a_24.forEach((c, i) => {
  for (const vel of ['lenta', 'normal', 'rapida']) {
    if (c[vel].length !== 24) throw new Error(`Curva ${c.intervalo}/${vel} não tem 24 etapas`)
    const { va_min, va_max } = FAIXAS[i]
    curvas.push(`  (${i + 1}, ${q(c.intervalo)}, ${va_min ?? 'null'}, ${va_max ?? 'null'}, '${vel}', '{${c[vel].join(',')}}')`)
  }
})
out(curvas.join(',\n') + ';')
out()

// --- Listas fechadas (aba Lista) ---------------------------------------------
// Cada coluna é uma lista; linha 1 é o título. Algumas colunas têm blocos
// extras depois do primeiro "Outros"/"Outra" (ex.: declarações de garantia na
// coluna A), então cortamos ali.
const COLUNAS = {
  A: 'teto', B: 'cobertura', C: 'acabamento_externo_interno', D: 'esquadrias',
  E: 'revestimento_parede_areas_molhadas', F: 'revestimento_piso_areas_molhadas',
  G: 'revestimento_piso_areas_secas', H: 'paredes_paineis', I: 'loucas_metais',
  J: 'abastecimento_agua', K: 'esgoto', L: 'drenagem', M: 'energia_alternativa',
  N: 'area_servico', O: 'cozinha', P: 'implantacao', Q: 'agua_quente',
  R: 'sistema_construtivo', S: 'projeto_padrao', T: 'padrao_acabamento',
}
const celulas = {}
for (const l of lista.split('\n')) {
  const m = l.match(/^([A-Z]+)(\d+)\t(.*)$/)
  if (m) (celulas[m[1]] ??= {})[Number(m[2])] = m[3]
}
const opcoes = []
for (const [col, nome] of Object.entries(COLUNAS)) {
  const valores = Object.keys(celulas[col]).map(Number).sort((a, b) => a - b).filter((r) => r > 1).map((r) => celulas[col][r])
  const fim = valores.findIndex((v) => /^Outr[oa]s?\b/.test(v.trim()))
  const escolhidos = fim >= 0 ? valores.slice(0, fim + 1) : valores
  escolhidos.forEach((v, i) => opcoes.push(`  (${q(nome)}, ${i + 1}, ${q(v)})`))
}
out('insert into public.opcoes_pci (lista, ordem, valor) values')
out(opcoes.join(',\n') + ';')
out()

// --- Coeficientes de área equivalente (NBR 12721:2006, 5.7.3) -----------------
// Faixas usuais da norma; "padrão" = ponto médio. Editáveis no admin (sócio).
const COEF = [
  ['Área privativa (padrão do CUB)', 1.0, 1.0, 'Área de referência'],
  ['Varandas', 0.75, 1.0],
  ['Terraços/áreas descobertas sobre laje', 0.3, 0.6],
  ['Garagem (subsolo)', 0.5, 0.75],
  ['Estacionamento sobre terreno', 0.05, 0.1],
  ['Área de serviço aberta (unifamiliar padrão baixo)', 0.5, 0.5],
  ['Área privativa sem acabamento', 0.75, 0.9],
  ['Barrilete / caixa d\'água / casa de máquinas', 0.5, 0.75],
  ['Piscina', 0.5, 0.75],
  ['Quintais, calçadas e jardins', 0.1, 0.3],
  ['Projeção do terreno sem benfeitoria', 0, 0],
]
out('insert into public.coef_area_equivalente (categoria, coef_min, coef_max, coef_padrao, ordem, observacao) values')
out(COEF.map(([cat, min, max, obs], i) => {
  const padrao = Math.round(((min + max) / 2) * 100) / 100
  return `  (${q(cat)}, ${min}, ${max}, ${padrao}, ${i + 1}, ${obs ? q(obs) : 'null'})`
}).join(',\n') + ';')

writeFileSync('supabase/migrations/20261212000400_seed_referencias.sql', linhas.join('\n') + '\n')
console.log(`ok: ${ref.etapas_incidencia.length} serviços, ${curvas.length} curvas, ${opcoes.length} opções, ${COEF.length} coeficientes`)
