import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { Parametros, Perfil } from './tipos'
import type { ParametrosSimulador } from './dominio/simulador'

// Leituras repetidas em várias telas (uma consulta por requisição).
export const lerParametros = cache(async (): Promise<Parametros> => {
  const supabase = await createClient()
  const { data } = await supabase.from('parametros').select('*').maybeSingle()
  return (data ?? {
    cub_desonerado_padrao: false, bdi_padrao_pct: 0, bdi_max_construtora_pct: 18, bdi_max_autonomo_pct: 6,
    comprometimento_renda_pct: 30, cota_max_pct: 80, prazo_amortizacao_min_meses: 60, prazo_amortizacao_max_meses: 420,
    idade_mais_prazos_max_meses: 966, taxa_sbpe_aa: null, taxa_fgts_aa: null, taxa_mcmv_aa: null,
  }) as Parametros
})

export const paramsSimulador = (p: Parametros): ParametrosSimulador => ({
  comprometimentoPct: Number(p.comprometimento_renda_pct),
  cotaMaxPct: Number(p.cota_max_pct),
  prazoMinMeses: p.prazo_amortizacao_min_meses,
  prazoMaxMeses: p.prazo_amortizacao_max_meses,
  idadeMaisPrazosMaxMeses: p.idade_mais_prazos_max_meses,
})

export const lerEquipe = cache(async (): Promise<Perfil[]> => {
  const supabase = await createClient()
  const { data } = await supabase.from('perfis').select('id, nome, email, role').order('nome')
  return (data ?? []) as Perfil[]
})

export const nomePorId = (equipe: Perfil[]) => Object.fromEntries(equipe.map((p) => [p.id, p.nome])) as Record<string, string>
