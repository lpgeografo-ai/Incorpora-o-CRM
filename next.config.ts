import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // @react-pdf/renderer roda só no servidor (Route Handlers de PDF, Fase 3).
  serverExternalPackages: ['@react-pdf/renderer'],
}

export default nextConfig
