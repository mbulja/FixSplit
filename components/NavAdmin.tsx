'use client'

import { usePathname } from 'next/navigation'

export default function NavAdmin() {
  const pathname = usePathname()
  if (!pathname.startsWith('/admin')) return null
  return (
    <a href="/admin" className="ml-auto px-3 py-1.5 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 transition-colors flex items-center gap-1.5">
      ⚙️ Admin
    </a>
  )
}
