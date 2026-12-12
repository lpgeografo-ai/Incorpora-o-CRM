import Link from 'next/link'
import { Users, HardHat, Calculator, Table2 } from 'lucide-react'
import { exigirPerfil } from '@/lib/perfil'
import { createClient } from '@/lib/supabase/server'
import { Aviso, Card, PageHeader } from '../../_components/ui'

const ATALHOS = [
  { href: '/clientes', label: 'Clientes', texto: 'Cadastro de PF, terrenos e contatos', icon: Users },
  { href: '/projetos', label: 'Projetos', texto: 'Funil do financiamento Caixa', icon: HardHat },
  { href: '/orcamentos', label: 'Orçamentos', texto: 'CUB-SP, 20 serviços PCI e cronograma', icon: Calculator },
  { href: '/cub', label: 'Tabela CUB-SP', texto: 'Valores mensais com e sem desoneração', icon: Table2 },
]

export default async function PainelPage() {
  const perfil = await exigirPerfil()
  const supabase = await createClient()

  // Conferência rápida de que as migrações e a carga de referência da PCI rodaram.
  const [servicos, curvas] = await Promise.all([
    supabase.from('servicos_pci').select('item', { count: 'exact', head: true }),
    supabase.from('curvas_referencia').select('id', { count: 'exact', head: true }),
  ])
  const baseOk = !servicos.error && servicos.count === 20 && !curvas.error && (curvas.count ?? 0) > 0

  return (
    <>
      <PageHeader title={`Olá, ${perfil.nome.split(' ')[0]}`} subtitle="Visão geral do escritório" />

      {baseOk ? (
        <Aviso tom="ok">Base conectada: {servicos.count} serviços da PCI e {curvas.count} curvas de cronograma de referência carregados.</Aviso>
      ) : (
        <Aviso tom="atencao">
          Dados de referência da PCI não encontrados. Rode as migrações de <code>supabase/migrations/</code> no projeto Supabase.
          {servicos.error && <> ({servicos.error.message})</>}
        </Aviso>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ATALHOS.map(({ href, label, texto, icon: Icon }) => (
          <Link key={href} href={href} className="block transition hover:-translate-y-px">
            <Card className="h-full p-5 hover:shadow-md">
              <Icon size={20} className="mb-3 text-accent" />
              <div className="font-semibold text-ink">{label}</div>
              <div className="mt-1 text-[13px] text-ink-soft">{texto}</div>
            </Card>
          </Link>
        ))}
      </div>
    </>
  )
}
