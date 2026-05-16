import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import NavAdmin from '@/components/NavAdmin'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'AmoRišit — Klik za bolji Split',
  description: 'AI platforma za prijavu komunalnih problema u gradu Splitu',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hr">
      <body className={`${inter.className} bg-[#F8F9FA]`}>
        <header className="bg-[#0F2027] text-white shadow-lg sticky top-0 z-50">
          <div className="w-full px-6 flex items-center relative" style={{ height: '56px' }}>
            {/* Centered logo */}
            <a href="/" className="hover:opacity-90 transition-opacity absolute left-1/2 -translate-x-1/2 flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="AmoRišit" className="h-9 w-9 object-contain" />
              <span className="text-2xl font-bold tracking-tight">
                <span className="text-white">Amo</span><span style={{ color: '#E8533A' }}>Rišit</span>
              </span>
            </a>
            {/* Admin link — only visible on /admin pages */}
            <NavAdmin />
          </div>
        </header>
        {children}
      </body>
    </html>
  )
}
