import type { Etapa, Finalidade } from './constantes'
import { ordemEtapa } from './constantes'

export type TarefaAutomatica = { titulo: string; emDias: number }

// Tarefas criadas ao entrar numa etapa (validadas no protótipo; cartilha v12).
export function tarefasDaEtapa(nova: Etapa, ctx: { finalidade: Finalidade; prazoObraMeses: number }): TarefaAutomatica[] {
  const t: TarefaAutomatica[] = []
  switch (nova) {
    case 'simulacao':
      t.push({ titulo: 'Fazer a pré-análise do terreno (garantia Caixa)', emDias: 3 })
      break
    case 'documentacao':
      t.push({ titulo: 'Enviar lista de documentos ao cliente', emDias: 1 })
      break
    case 'analise_caixa':
      t.push({ titulo: 'Cobrar retorno da análise da Caixa', emDias: 10 })
      break
    case 'contrato':
      t.push({ titulo: 'Emitir ART/RRT de execução', emDias: 3 }, { titulo: 'Conferir validade do alvará', emDias: 3 },
        { titulo: 'Agendar assinatura do contrato', emDias: 7 })
      break
    case 'em_obra':
      if (ctx.finalidade !== 'reforma_garantia') t.push({ titulo: 'Afixar adesivo de obra modelo CAIXA', emDias: 2 })
      t.push({ titulo: 'Inscrever a obra no CNO (até 30 dias do início)', emDias: 20 })
      for (let k = 1; k <= Math.max(1, ctx.prazoObraMeses); k++)
        t.push({ titulo: `PLS da etapa ${k}: medição + 12 fotos georreferenciadas`, emDias: 30 * k })
      break
    case 'concluido':
      if (ctx.finalidade === 'reforma_garantia') {
        t.push({ titulo: 'Pedir a vistoria final da Caixa (RAE) para liberar a parcela bloqueada', emDias: 5 })
      } else {
        t.push({ titulo: 'Obter habite-se', emDias: 15 },
          { titulo: 'Aferir a obra no SERO e emitir a CND da obra (Receita Federal)', emDias: 25 },
          { titulo: 'Averbar a construção na matrícula (habite-se + CND)', emDias: 45 },
          { titulo: 'Entregar matrícula averbada à Caixa (libera a última parcela)', emDias: 50 })
      }
      break
  }
  return t
}

// A partir de "Documentação" o checklist de documentos é gerado (se ainda não existir).
export const geraChecklist = (nova: Etapa) => nova !== 'cancelado' && ordemEtapa(nova) >= ordemEtapa('documentacao')
