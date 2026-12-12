import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { lerPagina, lerPlanilha, ultimoMes } from './parser'

export const PAGINA_CUB = 'https://sindusconsp.com.br/servicos/cub/'
const CABECALHOS = { 'User-Agent': 'Mozilla/5.0 (compatible; crm-escritorio/1.0)' }

export type ResultadoImportacao = { status: 'importado' | 'sem_novidade' | 'falha'; mensagem: string; mesRef: string | null; novos: number }

// Baixa a página e a planilha do Sinduscon-SP, confere o R8-N e grava o CUB SEM desoneração.
// Valores já existentes (inclusive manuais) não são sobrescritos.
export async function importarCub(): Promise<ResultadoImportacao> {
  const admin = createAdminClient()
  let r: ResultadoImportacao
  let url: string | null = null
  let conferencia: boolean | null = null
  try {
    const pag = await fetch(PAGINA_CUB, { headers: CABECALHOS, cache: 'no-store' })
    if (!pag.ok) throw new Error(`página do CUB respondeu ${pag.status}`)
    const card = lerPagina(await pag.text())
    url = card.linkPlanilha
    if (!url) throw new Error('link da planilha não encontrado na página')
    const arq = await fetch(url, { headers: CABECALHOS, cache: 'no-store' })
    if (!arq.ok) throw new Error(`planilha respondeu ${arq.status}`)
    const valores = await lerPlanilha(await arq.arrayBuffer())
    const mes = ultimoMes(valores)

    // Conferência: o R8-N do último mês da planilha precisa bater com o card da página.
    const r8n = valores.find((v) => v.mesRef === mes && v.tipo === 'R8' && v.padrao === 'normal')?.valor ?? null
    if (card.mesRef === mes && card.r8nSemDesoneracao != null) {
      conferencia = r8n != null && Math.abs(r8n - card.r8nSemDesoneracao) < 0.01
      if (!conferencia) throw new Error(`R8-N da planilha (${r8n}) diferente do publicado na página (${card.r8nSemDesoneracao})`)
    }

    const linhas = valores.map((v) => ({ mes_ref: v.mesRef, tipo: v.tipo, padrao: v.padrao, desonerado: false, valor_m2: v.valor, fonte: url, origem: 'automatica' }))
    let novos = 0
    for (let i = 0; i < linhas.length; i += 500) {
      const { data, error } = await admin.from('cub_sp')
        .upsert(linhas.slice(i, i + 500), { onConflict: 'mes_ref,tipo,padrao,desonerado', ignoreDuplicates: true })
        .select('id')
      if (error) throw new Error(error.message)
      novos += data?.length ?? 0
    }
    r = novos
      ? { status: 'importado', mensagem: `${novos} valor(es) novo(s); último mês ${mes.slice(5, 7)}/${mes.slice(0, 4)}.`, mesRef: mes, novos }
      : { status: 'sem_novidade', mensagem: `Nada novo; último mês publicado ${mes.slice(5, 7)}/${mes.slice(0, 4)}.`, mesRef: mes, novos }
  } catch (e) {
    r = { status: 'falha', mensagem: e instanceof Error ? e.message : String(e), mesRef: null, novos: 0 }
  }
  await admin.from('cub_importacoes').insert({
    mes_ref: r.mesRef, origem_url: url, status: r.status, tipos_importados: r.novos, conferencia_r8n: conferencia, mensagem: r.mensagem,
  })
  return r
}
