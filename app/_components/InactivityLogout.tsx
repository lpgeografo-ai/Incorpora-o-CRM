'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const EVENTOS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'] as const

// Sai da conta depois de N minutos sem interação (herdado do Nivo/eco-crm).
export default function InactivityLogout({ timeoutMinutes = 60 }: { timeoutMinutes?: number }) {
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const supabase = createClient()

    async function sair() {
      await supabase.auth.signOut()
      router.push('/login')
      router.refresh()
    }
    function resetar() {
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(sair, timeoutMinutes * 60 * 1000)
    }

    resetar()
    EVENTOS.forEach((e) => window.addEventListener(e, resetar, { passive: true }))
    return () => {
      if (timer.current) clearTimeout(timer.current)
      EVENTOS.forEach((e) => window.removeEventListener(e, resetar))
    }
  }, [timeoutMinutes, router])

  return null
}
