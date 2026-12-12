'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil, exigirSocio } from '@/lib/perfil'
import { booleano, cpf, erro, inteiro, numero, texto, type Resultado } from './form'

export async function salvarParametros(_prev: Resultado, fd: FormData): Promise<Resultado> {
  await exigirSocio()
  const n = (k: string, padrao: number) => numero(fd, k) ?? padrao
  const dados = {
    taxa_sbpe_aa: numero(fd, 'taxa_sbpe_aa'), taxa_fgts_aa: numero(fd, 'taxa_fgts_aa'), taxa_mcmv_aa: numero(fd, 'taxa_mcmv_aa'),
    comprometimento_renda_pct: n('comprometimento_renda_pct', 30), cota_max_pct: n('cota_max_pct', 80),
    prazo_amortizacao_min_meses: inteiro(fd, 'prazo_amortizacao_min_meses') ?? 60,
    prazo_amortizacao_max_meses: inteiro(fd, 'prazo_amortizacao_max_meses') ?? 420,
    bdi_max_construtora_pct: n('bdi_max_construtora_pct', 18), bdi_max_autonomo_pct: n('bdi_max_autonomo_pct', 6),
    cub_desonerado_padrao: booleano(fd, 'cub_desonerado_padrao'),
  }
  if (dados.comprometimento_renda_pct <= 0 || dados.comprometimento_renda_pct > 100) return { ok: false, mensagem: 'Comprometimento deve estar entre 0 e 100%.' }
  if (dados.prazo_amortizacao_min_meses > dados.prazo_amortizacao_max_meses) return { ok: false, mensagem: 'Prazo mínimo maior que o máximo.' }
  const supabase = await createClient()
  const { error } = await supabase.from('parametros').update(dados).eq('id', true)
  if (error) return erro(error.message)
  revalidatePath('/', 'layout')
  return { ok: true, mensagem: 'Parâmetros salvos.' }
}

export async function salvarResponsavel(_prev: Resultado, fd: FormData): Promise<Resultado> {
  await exigirPerfil()
  const nome = texto(fd, 'nome'), registro = texto(fd, 'registro')
  if (!nome || !registro) return { ok: false, mensagem: 'Informe nome e nº do registro.' }
  const supabase = await createClient()
  const dados = { nome, registro, conselho: texto(fd, 'conselho') ?? 'CREA', uf: texto(fd, 'uf') ?? 'SP', cpf: cpf(fd, 'cpf'), email: texto(fd, 'email'), telefone: texto(fd, 'telefone') }
  const id = texto(fd, 'id')
  const { error } = id ? await supabase.from('responsaveis_tecnicos').update(dados).eq('id', id) : await supabase.from('responsaveis_tecnicos').insert(dados)
  if (error) return erro(error.message.includes('conselho_registro') ? 'Já existe um RT com este conselho e registro.' : error.message)
  revalidatePath('/configuracoes')
  return { ok: true, mensagem: 'Responsável técnico salvo.' }
}

export async function alternarResponsavel(id: string, ativo: boolean): Promise<Resultado> {
  await exigirPerfil()
  const supabase = await createClient()
  const { error } = await supabase.from('responsaveis_tecnicos').update({ ativo }).eq('id', id)
  if (error) return erro(error.message)
  revalidatePath('/configuracoes')
  return { ok: true, mensagem: '' }
}
