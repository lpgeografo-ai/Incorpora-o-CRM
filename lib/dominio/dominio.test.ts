import { describe, expect, it } from 'vitest'
import { simular, type ParametrosSimulador } from './simulador'
import { codigosChecklist, situacaoDocumento } from './checklist'
import { motivoInovador } from './sistemas'
import { tarefasDaEtapa, geraChecklist } from './automacoes'
import { resumoPreAnalise, rotuloItemPre } from './preAnalise'
import { diasAte, hojeBrasil, idadeAnos, somarMeses } from './datas'
import { numeroBR } from './formato'

const P: ParametrosSimulador = { comprometimentoPct: 30, cotaMaxPct: 80, prazoMinMeses: 60, prazoMaxMeses: 420, idadeMaisPrazosMaxMeses: 966 }
const base = { renda: 20700, idade: 40, valorImovel: 650000, recursosProprios: 120000, fgts: 47000, sistema: 'SAC' as const, prazoMeses: 420, prazoObraMeses: 10, taxaAnualPct: 11.29 }

describe('simulador', () => {
  it('limita pela necessidade quando renda e cota sobram', () => {
    const r = simular(base, P)
    expect(r.necessidade).toBe(483000)
    expect(r.limiteCota).toBe(520000)
    expect(r.limitante).toBe('necessidade')
    expect(r.financiavel).toBe(483000)
    expect(r.faltaEntrada).toBe(0)
    // SAC: 1ª parcela = PV/n + PV*i
    const i = Math.pow(1.1129, 1 / 12) - 1
    expect(r.primeiraParcela).toBeCloseTo(483000 / 420 + 483000 * i, 6)
    expect(r.ultimaParcela).toBeLessThan(r.primeiraParcela)
  })

  it('soma idade + obra + amortização até 80 anos e 6 meses', () => {
    const r = simular({ ...base, idade: 60, prazoObraMeses: 12 }, P)
    expect(r.prazoMaxPorIdade).toBe(966 - 720 - 12)
    expect(r.prazoEfetivo).toBe(234)
    expect(r.avisos.join()).toContain('80 anos e 6 meses')
  })

  it('limita pela renda e aponta a entrada que falta', () => {
    const r = simular({ ...base, renda: 6000, recursosProprios: 0, fgts: 0 }, P)
    expect(r.limitante).toBe('renda')
    expect(r.primeiraParcela).toBeCloseTo(6000 * 0.3, 2)
    expect(r.faltaEntrada).toBeGreaterThan(0)
  })

  it('Price tem parcela constante', () => {
    const r = simular({ ...base, sistema: 'PRICE' }, P)
    expect(r.primeiraParcela).toBeCloseTo(r.ultimaParcela, 8)
  })
})

describe('checklist', () => {
  const ctx = { finalidade: 'construcao_terreno_proprio' as const, estadoCivil: 'casado' as const, temConjuge: true, temFgts: true, conjugeTemFgts: false, inovador: false }
  it('construção pede projetos complementares e CNO, sem vendedor', () => {
    const c = codigosChecklist(ctx)
    expect(c).toEqual(expect.arrayContaining(['art_rrt_estrutural', 'art_rrt_impermeabilizacao', 'cno', 'conjuge_renda', 'extrato_fgts']))
    expect(c).not.toContain('vendedor_rg_cpf')
    expect(c).not.toContain('conjuge_fgts')
    expect(new Set(c).size).toBe(c.length)
  })
  it('aquisição pede documentos do vendedor; reforma usa PRM; inovador pede DATec e CIHAR', () => {
    expect(codigosChecklist({ ...ctx, finalidade: 'aquisicao_terreno_construcao' })).toContain('compromisso_compra_venda')
    const ref = codigosChecklist({ ...ctx, finalidade: 'reforma_garantia' })
    expect(ref).toContain('prm'); expect(ref).not.toContain('alvara'); expect(ref).not.toContain('pci')
    expect(codigosChecklist({ ...ctx, inovador: true })).toEqual(expect.arrayContaining(['datec', 'cihar']))
  })
  it('situação considera vencimento em 7 dias', () => {
    expect(situacaoDocumento('recebido', '2026-12-20', 3).tom).toBe('atencao')
    expect(situacaoDocumento('aprovado', '2026-12-01', -2).texto).toBe('vencido')
    expect(situacaoDocumento('pendente', null, null).texto).toBe('pendente')
  })
})

describe('sistemas construtivos', () => {
  it('detecta inovador pelos equívocos da cartilha v12', () => {
    expect(motivoInovador('Light Steel Framing (NBR 16970)', 2, false)).toBeNull()
    expect(motivoInovador('Light Steel Framing (NBR 16970)', 3, false)).toContain('2 pavimentos')
    expect(motivoInovador('Painel leve modular pré-fabricado com EPS (NBR 17073)', 2, true)).toContain('térrea')
    expect(motivoInovador('Blocos de solo-cimento estruturais', 1, false)).not.toBeNull()
    expect(motivoInovador('Alvenaria estrutural (blocos cerâmicos ou de concreto)', 1, true)).toContain('EPS')
  })
})

describe('automações por etapa', () => {
  it('em obra cria uma PLS por mês e reforma com garantia não pede adesivo', () => {
    const t = tarefasDaEtapa('em_obra', { finalidade: 'construcao_terreno_proprio', prazoObraMeses: 8 })
    expect(t.filter((x) => x.titulo.startsWith('PLS')).length).toBe(8)
    expect(t.some((x) => x.titulo.includes('adesivo'))).toBe(true)
    expect(tarefasDaEtapa('em_obra', { finalidade: 'reforma_garantia', prazoObraMeses: 4 }).some((x) => x.titulo.includes('adesivo'))).toBe(false)
  })
  it('concluído: averbação na construção, RAE na reforma com garantia', () => {
    expect(tarefasDaEtapa('concluido', { finalidade: 'aquisicao_terreno_construcao', prazoObraMeses: 10 }).map((x) => x.titulo).join()).toContain('CND da obra')
    expect(tarefasDaEtapa('concluido', { finalidade: 'reforma_garantia', prazoObraMeses: 6 })[0].titulo).toContain('RAE')
  })
  it('checklist a partir de documentação, nunca em cancelado', () => {
    expect(geraChecklist('simulacao')).toBe(false)
    expect(geraChecklist('documentacao')).toBe(true)
    expect(geraChecklist('em_obra')).toBe(true)
    expect(geraChecklist('cancelado')).toBe(false)
  })
})

describe('pré-análise', () => {
  it('resume e muda o texto da titularidade pela modalidade', () => {
    expect(resumoPreAnalise({ urbana: 'sim', via: 'nao' })).toMatchObject({ sim: 1, nao: 1, apto: false })
    expect(rotuloItemPre('titular', 'aquisicao_terreno_construcao')).toContain('terceiros')
    expect(rotuloItemPre('titular', 'reforma')).toContain('quitado')
  })
})

describe('datas e números', () => {
  it('hoje no fuso de Brasília às 23h UTC-3', () => {
    expect(hojeBrasil(new Date('2026-12-13T02:30:00Z'))).toBe('2026-12-12')
  })
  it('soma meses respeitando fim de mês', () => {
    expect(somarMeses('2026-01-31', 1)).toBe('2026-02-28')
    expect(somarMeses('2026-11-15', 3)).toBe('2027-02-15')
  })
  it('dias até e idade', () => {
    expect(diasAte('2026-12-20', '2026-12-12')).toBe(8)
    expect(diasAte('2026-12-10', '2026-12-12')).toBe(-2)
    expect(idadeAnos('1986-12-13', '2026-12-12')).toBe(39)
    expect(idadeAnos('1986-12-12', '2026-12-12')).toBe(40)
  })
  it('lê números no formato brasileiro', () => {
    expect(numeroBR('1.234,56')).toBe(1234.56)
    expect(numeroBR('R$ 650.000,00')).toBe(650000)
    expect(numeroBR('11.29')).toBe(11.29)
    expect(numeroBR('')).toBeNull()
  })
})
