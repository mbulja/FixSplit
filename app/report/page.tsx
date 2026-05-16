'use client'

import dynamic from 'next/dynamic'

const ReportForm = dynamic(() => import('@/components/ReportForm'), { ssr: false })

export default function ReportPage() {
  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-lg mx-auto pt-6 pb-16 px-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Prijavi komunalni problem</h1>
          <p className="text-sm text-gray-500 mt-1">
            Pomozi učiniti Split boljim. AI će klasificirati tvoju prijavu, a grad će je pregledati.
          </p>
        </div>
        <ReportForm />
      </div>
    </div>
  )
}
