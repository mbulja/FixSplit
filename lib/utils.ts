export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export const CATEGORY_COLORS: Record<string, string> = {
  road: '#F97316',
  lighting: '#EAB308',
  waste: '#22C55E',
  vandalism: '#EF4444',
  water: '#3B82F6',
  parks: '#14B8A6',
  traffic: '#8B5CF6',
  other: '#6B7280',
}

export const CATEGORY_LABELS: Record<string, string> = {
  road: 'Ceste',
  lighting: 'Javna rasvjeta',
  waste: 'Otpad',
  vandalism: 'Vandalizam',
  water: 'Voda i odvodnja',
  parks: 'Parkovi',
  traffic: 'Promet',
  other: 'Ostalo',
}

export const CATEGORY_LABELS_HR: Record<string, string> = {
  road: 'Ceste i prometnice',
  lighting: 'Javna rasvjeta',
  waste: 'Otpad i čistoća',
  vandalism: 'Vandalizam',
  water: 'Voda i odvodnja',
  parks: 'Parkovi i zelenilo',
  traffic: 'Promet',
  other: 'Ostalo',
}

export const CATEGORY_ICONS: Record<string, string> = {
  road: '🛣️',
  lighting: '💡',
  waste: '🗑️',
  vandalism: '🔨',
  water: '💧',
  parks: '🌳',
  traffic: '🚦',
  other: '📍',
}

export const SEVERITY_COLORS: Record<string, string> = {
  low: '#22C55E',
  medium: '#EAB308',
  high: '#F97316',
  critical: '#EF4444',
}

export const SEVERITY_LABELS_HR: Record<string, string> = {
  low: 'Niska',
  medium: 'Srednja',
  high: 'Visoka',
  critical: 'Kritična',
}

export function parseImageUrls(imageUrl: string | null | undefined): string[] {
  if (!imageUrl) return []
  try {
    const parsed = JSON.parse(imageUrl)
    if (Array.isArray(parsed)) return parsed.filter(Boolean)
    return [imageUrl]
  } catch {
    return [imageUrl]
  }
}
