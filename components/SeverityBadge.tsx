'use client'

const config = {
  low: { label: 'Niska', bg: 'bg-green-100', text: 'text-green-800', dot: 'bg-green-500' },
  medium: { label: 'Srednja', bg: 'bg-yellow-100', text: 'text-yellow-800', dot: 'bg-yellow-500' },
  high: { label: 'Visoka', bg: 'bg-orange-100', text: 'text-orange-800', dot: 'bg-orange-500' },
  critical: { label: 'Kritična', bg: 'bg-red-100', text: 'text-red-800', dot: 'bg-red-500' },
}

export default function SeverityBadge({ severity, score }: { severity: string; score?: number }) {
  const c = config[severity as keyof typeof config] ?? config.medium
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
      {score !== undefined && <span className="opacity-70">({score}/10)</span>}
    </span>
  )
}
