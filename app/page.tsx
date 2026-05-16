'use client'

import { useEffect, useState, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { Report } from '@/lib/supabase'
import CategoryBadge from '@/components/CategoryBadge'
import SeverityBadge from '@/components/SeverityBadge'
import { CATEGORY_LABELS, SEVERITY_LABELS_HR } from '@/lib/utils'

const Map = dynamic(() => import('@/components/Map'), { ssr: false })
const ReportForm = dynamic(() => import('@/components/ReportForm'), { ssr: false })

const CATEGORIES = ['road', 'lighting', 'waste', 'vandalism', 'water', 'parks', 'traffic', 'other']
const SEVERITIES = ['low', 'medium', 'high', 'critical']

export default function HomePage() {
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [filterCategory, setFilterCategory] = useState('')
  const [filterSeverity, setFilterSeverity] = useState('')
  const [showReportModal, setShowReportModal] = useState(false)

  const fetchReports = useCallback(async () => {
    const params = new URLSearchParams()
    if (filterCategory) params.set('category', filterCategory)
    if (filterSeverity) params.set('severity', filterSeverity)
    const res = await fetch(`/api/reports?${params}`)
    if (res.ok) setReports(await res.json())
    setLoading(false)
  }, [filterCategory, filterSeverity])

  useEffect(() => { fetchReports() }, [fetchReports])

  async function handleVote(reportId: string) {
    await fetch(`/api/reports/${reportId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'vote' }),
    })
    fetchReports()
  }

  const categoryCounts = reports.reduce((acc, r) => {
    acc[r.category] = (acc[r.category] ?? 0) + 1
    return acc
  }, {} as Record<string, number>)
  const topCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0]

  return (
    <>
      <div className="flex flex-col lg:flex-row" style={{ minHeight: 'calc(100vh - 57px)' }}>

        {/* Left panel */}
        <div className="w-full lg:w-[400px] lg:flex-shrink-0 flex flex-col bg-white border-r border-gray-100 lg:overflow-y-auto lg:h-[calc(100vh-57px)] lg:sticky lg:top-[57px]">

          {/* Hero */}
          <div className="px-6 pt-8 pb-6">
            <div className="inline-flex items-center gap-1.5 bg-[#0F6E56]/10 text-[#0F6E56] text-xs font-semibold px-3 py-1 rounded-full mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0F6E56] animate-pulse inline-block" />
              Split, Hrvatska
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2 leading-tight">
              Klik za bolji Split
            </h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              Primijeti komunalni problem? Prijavi ga u sekundi — AI ga automatski klasificira, a grad reagira.
            </p>
          </div>

          {/* Pulsing CTA button */}
          <div className="px-6 pb-6">
            <button
              onClick={() => setShowReportModal(true)}
              className="pulse-btn w-full py-4 rounded-2xl font-bold text-white text-base flex items-center justify-center gap-2.5 transition-transform hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: 'linear-gradient(135deg, #0F6E56 0%, #1a9b78 100%)' }}
            >
              <span className="text-xl">📍</span>
              Prijavi problem
            </button>
          </div>

          {/* Stats */}
          {!loading && (
            <div className="px-6 pb-5">
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-gray-50 rounded-xl p-3 text-center">
                  <div className="text-xl font-bold text-[#0F6E56]">{reports.length}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5 font-medium">Na karti</div>
                </div>
                <div className="bg-gray-50 rounded-xl p-3 text-center">
                  <div className="text-xl font-bold text-[#378ADD]">{Object.keys(categoryCounts).length}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5 font-medium">Kategorija</div>
                </div>
                <div className="bg-gray-50 rounded-xl p-3 text-center">
                  <div className="text-xl font-bold text-[#EF9F27]">
                    {reports.reduce((s, r) => s + r.vote_count, 0)}
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5 font-medium">Glasova</div>
                </div>
              </div>
            </div>
          )}

          {/* Divider */}
          <div className="h-px bg-gray-100 mx-6" />

          {/* Filters */}
          <div className="px-6 py-4 space-y-2">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Filtriraj kartu</p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="text-xs border border-gray-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#0F6E56] bg-white text-gray-700"
              >
                <option value="">Sve kategorije</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                ))}
              </select>
              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="text-xs border border-gray-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#0F6E56] bg-white text-gray-700"
              >
                <option value="">Sve hitnosti</option>
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>{SEVERITY_LABELS_HR[s]}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => setShowHeatmap((v) => !v)}
              className={`w-full text-xs px-3 py-2 rounded-lg font-semibold transition-all ${
                showHeatmap
                  ? 'bg-[#0F6E56] text-white'
                  : 'border border-gray-200 text-gray-500 hover:border-[#0F6E56] hover:text-[#0F6E56]'
              }`}
            >
              🔥 Toplinska karta
            </button>
          </div>

          {/* Divider */}
          <div className="h-px bg-gray-100 mx-6" />

          {/* Recent reports */}
          <div className="px-6 py-4 flex-1">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-3">Nedavne prijave</p>
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <div className="text-3xl mb-2">🗺️</div>
                <p className="text-sm font-medium">Nema prijava</p>
                <p className="text-xs mt-1">Budi prvi koji prijavi problem!</p>
              </div>
            ) : (
              <div className="space-y-1">
                {reports.slice(0, 10).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-gray-50 transition-colors cursor-default"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 line-clamp-1 leading-snug">
                        {r.description}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <CategoryBadge category={r.category} />
                        <SeverityBadge severity={r.severity} score={r.severity_score} />
                      </div>
                    </div>
                    {r.vote_count > 0 && (
                      <span className="text-[10px] text-gray-400 shrink-0 mt-0.5 font-medium">
                        👍 {r.vote_count}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Map — full height on desktop, fixed height on mobile */}
        <div className="flex-1 relative h-72 lg:h-auto">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <div className="text-4xl mb-3">🗺️</div>
                <p className="text-gray-400 text-sm">Učitavanje karte...</p>
              </div>
            </div>
          ) : (
            <Map reports={reports} showHeatmap={showHeatmap} onVote={handleVote} height="100%" />
          )}
        </div>
      </div>

      {/* Report modal */}
      {showReportModal && (
        <div
          className="fixed inset-0 bg-black/60 z-[9999] flex items-start justify-center p-4 overflow-y-auto"
          onClick={() => setShowReportModal(false)}
        >
          <div
            className="bg-[#F8F9FA] rounded-2xl shadow-2xl w-full max-w-lg my-8 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-white rounded-t-2xl border-b border-gray-100 sticky top-0 z-10">
              <div>
                <h2 className="font-bold text-lg text-gray-900">Prijavi komunalni problem</h2>
                <p className="text-xs text-gray-500 mt-0.5">AI će automatski klasificirati tvoju prijavu</p>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>
            <ReportForm onSuccess={() => { setShowReportModal(false); fetchReports() }} />
          </div>
        </div>
      )}
    </>
  )
}
