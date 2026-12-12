import Link from 'next/link'
import { lerParametros } from '@/lib/dados'
import ClienteForm from '../../../_components/crm/ClienteForm'
import { PageHeader } from '../../../_components/ui'

export default async function NovoClientePage() {
  const p = await lerParametros()
  return (
    <>
      <div className="mb-1 text-[13px] text-ink-soft"><Link href="/clientes" className="text-accent">Clientes</Link> /</div>
      <PageHeader title="Novo cliente" />
      <div className="max-w-5xl"><ClienteForm comprometimentoPct={Number(p.comprometimento_renda_pct)} /></div>
    </>
  )
}
