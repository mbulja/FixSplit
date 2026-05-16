'use client'

import { CATEGORY_COLORS, CATEGORY_ICONS, CATEGORY_LABELS } from '@/lib/utils'

export default function CategoryBadge({ category }: { category: string }) {
  const icon = CATEGORY_ICONS[category] ?? '📍'
  const label = CATEGORY_LABELS[category] ?? category
  const color = CATEGORY_COLORS[category] ?? '#6B7280'

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold text-white"
      style={{ backgroundColor: color }}
    >
      <span>{icon}</span>
      {label}
    </span>
  )
}
