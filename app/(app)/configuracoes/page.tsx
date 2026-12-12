import { exigirPerfil } from '@/lib/perfil'
import { createClient } from '@/lib/supabase/server'
import DefinirSenhaForm from '../../_components/DefinirSenhaForm'
import { Card, PageHeader } from '../../_components/ui'
import ConvidarForm from './ConvidarForm'
import MembroRow from './MembroRow'

export default async function ConfiguracoesPage() {
  const perfil = await exigirPerfil()
  const ehSocio = perfil.role === 'socio'

  const supabase = await createClient()
  const { data: membros } = ehSocio
    ? await supabase.from('perfis').select('id, nome, email, role').order('criado_em')
    : { data: null }

  return (
    <>
      <PageHeader title="Configurações" subtitle={ehSocio ? 'Sua conta e a equipe do escritório' : 'Sua conta'} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-ink">Trocar minha senha</h2>
          <DefinirSenhaForm />
        </Card>

        {ehSocio && (
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold text-ink">Convidar para a equipe</h2>
            <ConvidarForm />
          </Card>
        )}
      </div>

      {ehSocio && (
        <Card className="mt-5 overflow-hidden">
          <h2 className="border-b border-line px-5 py-3 text-sm font-semibold text-ink">Equipe</h2>
          <table className="w-full text-sm">
            <thead className="bg-bg text-left text-xs text-ink-soft">
              <tr><th className="px-5 py-2 font-semibold">Nome</th><th className="px-5 py-2 font-semibold">E-mail</th><th className="px-5 py-2 font-semibold">Papel</th></tr>
            </thead>
            <tbody>
              {(membros ?? []).map((m) => <MembroRow key={m.id} membro={m} euMesmo={m.id === perfil.id} />)}
            </tbody>
          </table>
        </Card>
      )}
    </>
  )
}
