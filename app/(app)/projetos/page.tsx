import { Card, EmptyState, PageHeader } from '../../_components/ui'

export default function ProjetosPage() {
  return (
    <>
      <PageHeader title="Projetos" subtitle="Funil do financiamento: Lead → Simulação → … → Concluído" />
      <Card>
        <EmptyState>Em construção (Fase 2).</EmptyState>
      </Card>
    </>
  )
}
