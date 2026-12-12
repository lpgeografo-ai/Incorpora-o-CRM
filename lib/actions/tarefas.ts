'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil } from '@/lib/perfil'
import { data, erro, texto, type Resultado } from './form'

export async function alternarTarefa(id: string, concluida: boolean): Promise<Resultado> {
  await exigirPerfil()
  const supabase = await createClient()
  const { error } = await supabase.from('tarefas').update({ concluida_em: concluida ? new Date().toISOString() : null }).eq('id', id)
  if (error) return erro(error.message)
  revalidatePath('/', 'layout')
  return { ok: true, mensagem: '' }
}

export async function criarTarefa(_prev: Resultado, fd: FormData): Promise<Resultado> {
  const perfil = await exigirPerfil()
  const titulo = texto(fd, 'titulo')
  if (!titulo) return { ok: false, mensagem: 'Descreva a tarefa.' }
  const supabase = await createClient()
  const projetoId = texto(fd, 'projeto_id')
  let clienteId = texto(fd, 'cliente_id')
  if (projetoId && !clienteId) {
    const { data: p } = await supabase.from('projetos').select('cliente_id').eq('id', projetoId).maybeSingle()
    clienteId = p?.cliente_id ?? null
  }
  const { error } = await supabase.from('tarefas').insert({
    titulo, projeto_id: projetoId, cliente_id: clienteId, vencimento: data(fd, 'vencimento'),
    responsavel_id: texto(fd, 'responsavel_id') ?? perfil.id,
  })
  if (error) return erro(error.message)
  revalidatePath('/', 'layout')
  return { ok: true, mensagem: 'Tarefa criada.' }
}
