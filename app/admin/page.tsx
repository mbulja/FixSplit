'use client'

import { useEffect, useState, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { Report } from '@/lib/supabase'
import { parseImageUrls } from '@/lib/utils'
import StatCard from '@/components/StatCard'
import SeverityBadge from '@/components/SeverityBadge'
import CategoryBadge from '@/components/CategoryBadge'
import ReportDetailModal from '@/components/ReportDetailModal'
import ForwardModal from '@/components/ForwardModal'

const Map = dynamic(() => import('@/components/Map'), { ssr: false })

type Tab = 'pending' | 'approved' | 'all'

export default function AdminPage() {
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('pending')
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [duplicateModalReportId, setDuplicateModalReportId] = useState<string | null>(null)
  const [duplicateTarget, setDuplicateTarget] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [detailReport, setDetailReport] = useState<Report | null>(null)
  const [forwardReport, setForwardReport] = useState<Report | null>(null)

  const fetchReports = useCallback(async () => {
    const res = await fetch('/api/reports?all=true')
    if (res.ok) setReports(await res.json())
    setLoading(false)
  }, [])

  useEffect(() => { fetchReports() }, [fetchReports])

  async function doAction(id: string, action: string, extra?: Record<string, unknown>) {
    setActionLoading(id + action)
    try {
      await fetch(`/api/reports/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      })
      await fetchReports()
      if (detailReport?.id === id) {
        setDetailReport(prev => prev ? { ...prev, ...extra } as Report : null)
      }
      // Show forward modal after approval
      if (action === 'approve') {
        const approved = reports.find(r => r.id === id)
        if (approved) setForwardReport({ ...approved, status: 'approved', is_visible: true })
      }
    } finally {
      setActionLoading(null)
    }
  }

  const pending = reports.filter((r) => r.status === 'pending')
  const approved = reports.filter((r) => r.status === 'approved')
  const resolved = reports.filter((r) => r.status === 'resolved')
  const avgScore = reports.length
    ? (reports.reduce((s, r) => s + r.severity_score, 0) / reports.length).toFixed(1)
    : '—'

  const bySeverity = (a: Report, b: Report) => b.severity_score - a.severity_score
  const displayReports = (tab === 'pending' ? pending : tab === 'approved' ? approved : reports).slice().sort(bySeverity)

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Admin nadzorna ploča</h1>
          <p className="text-sm text-gray-500 mt-1">Upravljaj prijavama građana i odobravaj probleme za javnu kartu</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard label="Na čekanju" value={pending.length} icon="⏳" color="#378ADD" />
          <StatCard label="Odobreno" value={approved.length} icon="✅" color="#0F6E56" />
          <StatCard label="Riješeno" value={resolved.length} icon="🎉" color="#639922" />
          <StatCard label="Prosj. hitnost" value={avgScore} icon="📊" color="#EF9F27" />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-white rounded-xl p-1 shadow-sm border border-gray-100 w-fit">
          {(['pending', 'approved', 'all'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                tab === t ? 'bg-[#0F6E56] text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t === 'pending' ? `⏳ Na čekanju (${pending.length})` : t === 'approved' ? `✅ Odobreno (${approved.length})` : `📋 Sve (${reports.length})`}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Report list */}
          <div className="space-y-3">
            {loading ? (
              <div className="text-center py-12 text-gray-400">Učitavanje prijava...</div>
            ) : displayReports.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-400 shadow-sm border border-gray-100">
                <div className="text-3xl mb-2">🎉</div>
                <p className="font-semibold">Nema prijava u ovoj kategoriji</p>
              </div>
            ) : (
              displayReports.map((report) => {
                const images = parseImageUrls(report.image_url)
                return (
                  <div key={report.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="flex gap-0">
                      {/* Image(s) */}
                      {images.length > 0 && (
                        <div className="w-28 sm:w-36 flex-shrink-0 relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={images[0]}
                            alt="Report"
                            className="w-full h-full object-cover"
                            style={{ maxHeight: 180 }}
                          />
                          {images.length > 1 && (
                            <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                              +{images.length - 1}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="p-4 flex-1 min-w-0">
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          <CategoryBadge category={report.category} />
                          <SeverityBadge severity={report.severity} score={report.severity_score} />
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                            report.status === 'pending' ? 'bg-blue-100 text-blue-700' :
                            report.status === 'approved' ? 'bg-green-100 text-green-700' :
                            report.status === 'resolved' ? 'bg-gray-100 text-gray-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {report.status}
                          </span>
                        </div>

                        <p className="text-xs text-gray-500 mb-1 line-clamp-2">{report.description}</p>

                        {report.ai_summary && (
                          <p className="text-sm font-medium text-gray-800 mb-2 line-clamp-2">
                            🤖 {report.ai_summary}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400 mb-3">
                          <span>🛡️ Pouzdanost {Math.round(report.trust_score * 100)}%</span>
                          <span>🗓️ {new Date(report.created_at).toLocaleDateString('hr-HR')}</span>
                          {report.vote_count > 0 && <span>👍 {report.vote_count}</span>}
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => setDetailReport(report)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                          >
                            🔍 Detalji
                          </button>
                          {report.status === 'pending' && (
                            <>
                              <button
                                onClick={() => doAction(report.id, 'approve')}
                                disabled={actionLoading === report.id + 'approve'}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
                              >
                                ✅ Odobri
                              </button>
                              <button
                                onClick={() => doAction(report.id, 'reject')}
                                disabled={actionLoading === report.id + 'reject'}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 transition-colors"
                              >
                                ❌ Odbaci
                              </button>
                              <button
                                onClick={() => setDuplicateModalReportId(report.id)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                              >
                                🔄 Duplikat
                              </button>
                            </>
                          )}
                          {report.status === 'approved' && (
                            <>
                              <button
                                onClick={() => setForwardReport(report)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500 text-white hover:bg-blue-600 transition-colors"
                              >
                                📨 Proslijedi
                              </button>
                              <button
                                onClick={() => doAction(report.id, 'resolve')}
                                disabled={actionLoading === report.id + 'resolve'}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0F6E56] text-white hover:bg-[#0a5a44] disabled:opacity-50 transition-colors"
                              >
                                🎉 Označi riješenim
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Map panel */}
          <div className="hidden xl:block">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden sticky top-20">
              <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">Karta</h3>
                <button
                  onClick={() => setShowHeatmap((v) => !v)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    showHeatmap ? 'bg-[#0F6E56] text-white' : 'border border-gray-200 text-gray-600 hover:border-[#0F6E56]'
                  }`}
                >
                  🔥 Toplinska karta
                </button>
              </div>
              <div style={{ height: 500 }}>
                <Map reports={approved} showHeatmap={showHeatmap} height="500px" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detail modal */}
      {detailReport && (
        <ReportDetailModal
          report={detailReport}
          onClose={() => setDetailReport(null)}
          onAction={async (id, action, extra) => {
            await doAction(id, action, extra)
            // Refresh the report in modal after action
            const updated = reports.find(r => r.id === id)
            if (updated) setDetailReport(updated)
          }}
        />
      )}

      {/* Forward modal */}
      {forwardReport && (
        <ForwardModal report={forwardReport} onClose={() => setForwardReport(null)} />
      )}

      {/* Duplicate modal */}
      {duplicateModalReportId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-2">Označi kao duplikat</h3>
            <p className="text-sm text-gray-500 mb-4">Odaberi originalnu prijavu čiji je ovo duplikat.</p>
            <div className="text-xs text-gray-400 mb-4 max-h-40 overflow-y-auto space-y-1 border border-gray-100 rounded-xl p-2">
              {approved.map((r) => (
                <div
                  key={r.id}
                  className={`cursor-pointer p-2 rounded-lg flex gap-2 items-start transition-colors ${duplicateTarget === r.id ? 'bg-[#0F6E56]/10' : 'hover:bg-gray-50'}`}
                  onClick={() => setDuplicateTarget(r.id)}
                >
                  <code className="text-[10px] bg-gray-100 px-1 rounded shrink-0 mt-0.5">{r.id.slice(0, 8)}</code>
                  <span>{r.ai_summary || r.description}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { setDuplicateModalReportId(null); setDuplicateTarget('') }}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600"
              >
                Odustani
              </button>
              <button
                onClick={async () => {
                  if (!duplicateTarget) return
                  await doAction(duplicateModalReportId, 'duplicate', { duplicate_of: duplicateTarget })
                  setDuplicateModalReportId(null)
                  setDuplicateTarget('')
                }}
                disabled={!duplicateTarget}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: '#0F6E56' }}
              >
                Potvrdi duplikat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
