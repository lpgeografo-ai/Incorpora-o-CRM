'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil, exigirSocio } from '@/lib/perfil'
import { importarCub } from '@/lib/cub/importar'
import { booleano, erro, numero, texto, type Resultado } from './form'

export async function importarCubAgora(): Promise<Resultado> {
  await exigirSocio()
  const r = await importarCub()
  revalidatePath('/cub'); revalidatePath('/painel')
  return { ok: r.status !== 'falha', mensagem: r.mensagem }
}

// Cadastro/correção manual de um valor (ex.: CUB com desoneração, se um dia for preciso).
export async function salvarValorCub(_prev: Resultado, fd: FormData): Promise<Resultado> {
  await exigirPerfil()
  const mes = texto(fd, 'mes') // AAAA-MM
  const valor = numero(fd, 'valor')
  if (!mes || !/^\d{4}-\d{2}$/.test(mes)) return { ok: false, mensagem: 'Informe o mês.' }
  if (!valor || valor <= 0) return { ok: false, mensagem: 'Informe um valor maior que zero.' }
  const supabase = await createClient()
  const { error } = await supabase.from('cub_sp').upsert({
    mes_ref: `${mes}-01`, tipo: texto(fd, 'tipo'), padrao: texto(fd, 'padrao'), desonerado: booleano(fd, 'desonerado'),
    valor_m2: valor, fonte: 'cadastro manual', origem: 'manual',
  }, { onConflict: 'mes_ref,tipo,padrao,desonerado' })
  if (error) return erro(error.message)
  revalidatePath('/cub')
  return { ok: true, mensagem: 'Valor salvo.' }
}
