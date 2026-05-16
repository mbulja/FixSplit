'use client'

import { useState } from 'react'
import { Report } from '@/lib/supabase'
import { parseImageUrls, SEVERITY_COLORS } from '@/lib/utils'
import SeverityBadge from './SeverityBadge'
import CategoryBadge from './CategoryBadge'

type Props = {
  report: Report
  onClose: () => void
  onAction: (id: string, action: string, extra?: Record<string, unknown>) => Promise<void>
}

const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const
const SEVERITY_SCORES: Record<string, number> = { low: 2, medium: 5, high: 7, critical: 10 }

export default function ReportDetailModal({ report, onClose, onAction }: Props) {
  const images = parseImageUrls(report.image_url)
  const [activeImg, setActiveImg] = useState(0)
  const [editingSeverity, setEditingSeverity] = useState(false)
  const [newSeverity, setNewSeverity] = useState(report.severity)
  const [saving, setSaving] = useState(false)

  async function saveSeverity() {
    setSaving(true)
    await onAction(report.id, 'update', { severity: newSeverity, severity_score: SEVERITY_SCORES[newSeverity] })
    setEditingSeverity(false)
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="font-bold text-lg text-gray-900">Report Details</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Images */}
          {images.length > 0 && (
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[activeImg]}
                alt="Report"
                className="w-full h-64 object-cover rounded-xl"
              />
              {images.length > 1 && (
                <div className="flex gap-2 mt-2">
                  {images.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={src}
                      alt={`Image ${i + 1}`}
                      onClick={() => setActiveImg(i)}
                      className={`w-16 h-16 object-cover rounded-lg cursor-pointer transition-all ${
                        activeImg === i ? 'ring-2 ring-[#0F6E56] ring-offset-1' : 'opacity-60 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Badges */}
          <div className="flex flex-wrap gap-2">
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

          {/* Description */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Citizen Description</p>
            <p className="text-sm text-gray-800 leading-relaxed">{report.description}</p>
          </div>

          {/* AI Summary */}
          {report.ai_summary && (
            <div className="bg-[#0F6E56]/5 rounded-xl p-4">
              <p className="text-xs font-semibold text-[#0F6E56] uppercase tracking-wide mb-1">🤖 AI Analysis</p>
              <p className="text-sm font-medium text-gray-800 leading-relaxed">{report.ai_summary}</p>
            </div>
          )}

          {/* Metadata grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-0.5">Trust Score</p>
              <p className="font-semibold text-gray-800">{Math.round(report.trust_score * 100)}%</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-0.5">Votes</p>
              <p className="font-semibold text-gray-800">👍 {report.vote_count}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-0.5">Location</p>
              <p className="font-semibold text-gray-800 text-xs">{report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 mb-0.5">Submitted</p>
              <p className="font-semibold text-gray-800">{new Date(report.created_at).toLocaleDateString('hr-HR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
            </div>
          </div>

          {/* Severity override */}
          <div className="border border-gray-100 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-700">Override Severity</p>
              {!editingSeverity && (
                <button
                  onClick={() => setEditingSeverity(true)}
                  className="text-xs text-[#0F6E56] font-semibold hover:underline"
                >
                  Edit
                </button>
              )}
            </div>
            {editingSeverity ? (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {SEVERITY_OPTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setNewSeverity(s)}
                      className={`py-2 rounded-xl text-xs font-bold transition-all border-2 ${
                        newSeverity === s ? 'text-white border-transparent' : 'bg-white border-gray-200 text-gray-600'
                      }`}
                      style={newSeverity === s ? { backgroundColor: SEVERITY_COLORS[s] } : {}}
                    >
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setEditingSeverity(false); setNewSeverity(report.severity) }}
                    className="flex-1 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveSeverity}
                    disabled={saving}
                    className="flex-1 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                    style={{ background: '#0F6E56' }}
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            ) : (
              <SeverityBadge severity={report.severity} score={report.severity_score} />
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 pt-1">
            {report.status === 'pending' && (
              <>
                <button
                  onClick={async () => { await onAction(report.id, 'approve'); onClose() }}
                  className="flex-1 py-3 rounded-xl text-sm font-bold bg-green-600 text-white hover:bg-green-700 transition-colors"
                >
                  ✅ Approve
                </button>
                <button
                  onClick={async () => { await onAction(report.id, 'reject'); onClose() }}
                  className="flex-1 py-3 rounded-xl text-sm font-bold bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  ❌ Reject
                </button>
              </>
            )}
            {report.status === 'approved' && (
              <button
                onClick={async () => { await onAction(report.id, 'resolve'); onClose() }}
                className="flex-1 py-3 rounded-xl text-sm font-bold text-white transition-colors"
                style={{ background: '#0F6E56' }}
              >
                🎉 Mark Resolved
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
