'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { exigirPerfil } from '@/lib/perfil'
import { cpf, data, erro, inteiro, numero, texto, type Resultado } from './form'

function dadosCliente(fd: FormData) {
  return {
    nome: texto(fd, 'nome'),
    cpf: cpf(fd, 'cpf'),
    rg: texto(fd, 'rg'),
    data_nascimento: data(fd, 'data_nascimento'),
    estado_civil: texto(fd, 'estado_civil'),
    regime_bens: texto(fd, 'regime_bens'),
    profissao: texto(fd, 'profissao'),
    email: texto(fd, 'email'),
    telefone: texto(fd, 'telefone'),
    renda_mensal: numero(fd, 'renda_mensal'),
    fgts_saldo: numero(fd, 'fgts_saldo'),
    dependentes: inteiro(fd, 'dependentes') ?? 0,
    conjuge_nome: texto(fd, 'conjuge_nome'),
    conjuge_cpf: cpf(fd, 'conjuge_cpf'),
    conjuge_nascimento: data(fd, 'conjuge_nascimento'),
    conjuge_renda_mensal: numero(fd, 'conjuge_renda_mensal'),
    conjuge_fgts_saldo: numero(fd, 'conjuge_fgts_saldo'),
    cep: texto(fd, 'cep'),
    logradouro: texto(fd, 'logradouro'),
    numero: texto(fd, 'numero'),
    complemento: texto(fd, 'complemento'),
    bairro: texto(fd, 'bairro'),
    municipio: texto(fd, 'municipio'),
    uf: texto(fd, 'uf') ?? 'SP',
    origem: texto(fd, 'origem'),
    observacoes: texto(fd, 'observacoes'),
  }
}

export async function salvarCliente(_prev: Resultado, fd: FormData): Promise<Resultado> {
  const perfil = await exigirPerfil()
  const id = texto(fd, 'id')
  const dados = dadosCliente(fd)
  if (!dados.nome) return { ok: false, mensagem: 'Informe o nome do cliente.' }
  if (dados.estado_civil !== 'casado' && dados.estado_civil !== 'uniao_estavel') dados.regime_bens = null

  const supabase = await createClient()
  let novoId: string | null = null
  try {
    if (id) {
      const { error } = await supabase.from('clientes').update(dados).eq('id', id)
      if (error) throw new Error(error.message)
    } else {
      const { data: row, error } = await supabase.from('clientes').insert({ ...dados, criado_por: perfil.id }).select('id').single()
      if (error) throw new Error(error.message)
      novoId = row.id
    }
  } catch (e) {
    return erro(e)
  }
  revalidatePath('/clientes')
  if (novoId) redirect(`/clientes/${novoId}`)
  revalidatePath(`/clientes/${id}`)
  return { ok: true, mensagem: 'Dados salvos.' }
}

export async function excluirCliente(id: string): Promise<Resultado> {
  await exigirPerfil()
  const supabase = await createClient()
  const { count } = await supabase.from('projetos').select('id', { count: 'exact', head: true }).eq('cliente_id', id)
  if (count) return { ok: false, mensagem: 'Este cliente tem projetos. Exclua os projetos antes.' }
  const { error } = await supabase.from('clientes').delete().eq('id', id)
  if (error) return erro(error.message)
  revalidatePath('/clientes')
  return { ok: true, mensagem: 'Cliente excluído.' }
}

export async function registrarInteracao(_prev: Resultado, fd: FormData): Promise<Resultado> {
  await exigirPerfil()
  const descricao = texto(fd, 'descricao')
  if (!descricao) return { ok: false, mensagem: 'Escreva o que aconteceu.' }
  const clienteId = texto(fd, 'cliente_id')
  const projetoId = texto(fd, 'projeto_id')
  const supabase = await createClient()
  const { error } = await supabase.from('interacoes').insert({
    cliente_id: clienteId, projeto_id: projetoId, tipo: texto(fd, 'tipo') ?? 'nota', descricao,
  })
  if (error) return erro(error.message)
  if (clienteId) revalidatePath(`/clientes/${clienteId}`)
  if (projetoId) revalidatePath(`/projetos/${projetoId}`)
  return { ok: true, mensagem: 'Registrado.' }
}
