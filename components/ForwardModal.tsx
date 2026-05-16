'use client'

import { useState } from 'react'
import { Report } from '@/lib/supabase'
import { COMPANIES, getSuggestedCompanies, Company } from '@/lib/companies'
import { CATEGORY_LABELS_HR, SEVERITY_LABELS_HR } from '@/lib/utils'
import { parseImageUrls } from '@/lib/utils'

type Props = {
  report: Report
  onClose: () => void
}

function buildEmailBody(report: Report, company: Company): string {
  const images = parseImageUrls(report.image_url)
  const dateStr = new Date(report.created_at).toLocaleDateString('hr-HR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
  const mapsUrl = `https://www.google.com/maps?q=${report.latitude},${report.longitude}`
  const categoryHr = CATEGORY_LABELS_HR[report.category] ?? report.category
  const severityHr = SEVERITY_LABELS_HR[report.severity] ?? report.severity

  return `Poštovani,

prosljeđujemo Vam prijavu komunalnog problema zaprimljenu i verificiranu putem sustava AmoRišit.

━━━━━━━━━━━━━━━━━━━━━━━━━
DETALJI PRIJAVE
━━━━━━━━━━━━━━━━━━━━━━━━━
Datum prijave: ${dateStr}
Kategorija: ${categoryHr}
Hitnost: ${severityHr} (${report.severity_score}/10)
Glasova građana: ${report.vote_count}

OPIS GRAĐANINA:
„${report.description}"

AI ANALIZA:
„${report.ai_summary}"

LOKACIJA:
Koordinate: ${report.latitude.toFixed(6)}, ${report.longitude.toFixed(6)}
Google karte: ${mapsUrl}
${images.length > 0 ? `\nFOTOGRAFIJA:\n${images[0]}` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━

Molimo Vas da pregledate navedenu prijavu i poduzmete odgovarajuće mjere u skladu s Vašom nadležnošću.

S poštovanjem,
AmoRišit sustav – Grad Split`
}

export default function ForwardModal({ report, onClose }: Props) {
  const suggested = getSuggestedCompanies(report.category)
  const [selected, setSelected] = useState<Company>(suggested[0])
  const [copied, setCopied] = useState(false)

  const subject = `[SPLITFIX] Prijava – ${CATEGORY_LABELS_HR[report.category] ?? report.category} – ${new Date(report.created_at).toLocaleDateString('hr-HR')}`
  const body = buildEmailBody(report, selected)
  const mailtoUrl = `mailto:${selected.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

  async function copyToClipboard() {
    await navigator.clipboard.writeText(`Predmet: ${subject}\n\n${body}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="font-bold text-lg text-gray-900">📨 Proslijedi prijavu</h2>
            <p className="text-xs text-gray-500 mt-0.5">Odaberi nadležnu tvrtku i pošalji e-mail</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600">✕</button>
        </div>

        <div className="p-6 space-y-5">
          {/* Company selection */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Odaberi tvrtku</p>
            <div className="space-y-2">
              {COMPANIES.map((company) => {
                const isSuggested = company.categories.includes(report.category)
                const isSelected = selected.id === company.id
                return (
                  <button
                    key={company.id}
                    onClick={() => setSelected(company)}
                    className={`w-full text-left rounded-xl border-2 p-3 transition-all ${
                      isSelected
                        ? 'border-[#0F6E56] bg-[#0F6E56]/5'
                        : 'border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-xl mt-0.5">{company.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-gray-900">{company.shortName}</span>
                          {isSuggested && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0F6E56] text-white">
                              PREPORUČENO
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{company.description}</p>
                        <p className="text-xs text-blue-600 mt-0.5">{company.email}</p>
                      </div>
                      {isSelected && <span className="text-[#0F6E56] text-lg mt-0.5">✓</span>}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Email preview */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Pregled e-maila</p>
            <div className="bg-gray-50 rounded-xl p-4 text-xs text-gray-600 font-mono whitespace-pre-wrap max-h-48 overflow-y-auto border border-gray-100">
              <span className="text-gray-400">Prima: </span>{selected.email}{'\n'}
              <span className="text-gray-400">Predmet: </span>{subject}{'\n\n'}
              {body}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={copyToClipboard}
              className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-sm font-semibold text-gray-700 hover:border-gray-300 transition-colors"
            >
              {copied ? '✅ Kopirano!' : '📋 Kopiraj tekst'}
            </button>
            <a
              href={mailtoUrl}
              className="flex-1 py-3 rounded-xl text-sm font-bold text-white text-center transition-colors hover:opacity-90"
              style={{ background: '#0F6E56' }}
              onClick={onClose}
            >
              📧 Pošalji
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
