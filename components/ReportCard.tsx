'use client'

import { Report } from '@/lib/supabase'
import SeverityBadge from './SeverityBadge'
import CategoryBadge from './CategoryBadge'

export default function ReportCard({
  report,
  actions,
}: {
  report: Report
  actions?: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex gap-0">
        {report.image_url && (
          <div className="w-32 sm:w-40 flex-shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={report.image_url}
              alt="Report"
              className="w-full h-full object-cover"
              style={{ maxHeight: 160 }}
            />
          </div>
        )}
        <div className="p-4 flex-1 min-w-0">
          <div className="flex flex-wrap gap-2 mb-2">
            <CategoryBadge category={report.category} />
            <SeverityBadge severity={report.severity} score={report.severity_score} />
            {report.trust_score !== undefined && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                Trust {Math.round(report.trust_score * 100)}%
              </span>
            )}
          </div>

          <p className="text-sm text-gray-500 mb-1 line-clamp-2">{report.description}</p>

          {report.ai_summary && (
            <p className="text-sm font-medium text-gray-800 mb-2 line-clamp-2">
              🤖 {report.ai_summary}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
            <span>📍 {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}</span>
            <span>🗓️ {new Date(report.created_at).toLocaleDateString('hr-HR')}</span>
            {report.vote_count > 0 && <span>👍 {report.vote_count} votes</span>}
          </div>

          {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </div>
  )
}
