import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { NOME_APP } from '@/lib/versao'
import './globals.css'

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] })

export const metadata: Metadata = {
  title: NOME_APP,
  description: 'CRM e orçamento de obra (CUB-SP) para financiamento Caixa — pessoa física',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  )
}
