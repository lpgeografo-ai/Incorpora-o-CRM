import { importarCub } from '@/lib/cub/importar'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Chamado pelo cron da Vercel (vercel.json), que envia "Authorization: Bearer $CRON_SECRET".
export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET
  if (!segredo || request.headers.get('authorization') !== `Bearer ${segredo}`) {
    return Response.json({ erro: 'não autorizado' }, { status: 401 })
  }
  const r = await importarCub()
  return Response.json(r, { status: r.status === 'falha' ? 500 : 200 })
}
