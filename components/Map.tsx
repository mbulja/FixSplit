'use client'

import { useEffect, useRef } from 'react'
import { Report } from '@/lib/supabase'
import { CATEGORY_COLORS, CATEGORY_ICONS, parseImageUrls } from '@/lib/utils'

const SPLIT_CENTER: [number, number] = [43.5081, 16.4402]

type LeafletMap = ReturnType<typeof import('leaflet')['map']>
type LeafletMarker = ReturnType<typeof import('leaflet')['marker']>
type LeafletType = typeof import('leaflet')

type Props = {
  reports?: Report[]
  showHeatmap?: boolean
  onVote?: (reportId: string) => void
  height?: string
}

export default function Map({ reports = [], showHeatmap = false, onVote, height = '100%' }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const heatLayerRef = useRef<unknown>(null)
  const markersRef = useRef<LeafletMarker[]>([])

  useEffect(() => {
    let cancelled = false

    async function init() {
      if (!containerRef.current) return

      const L = (await import('leaflet')).default
      await import('leaflet/dist/leaflet.css')

      if (cancelled || !containerRef.current) return

      // Guard against StrictMode double-mount
      const container = containerRef.current as HTMLElement & { _leaflet_id?: number }
      if (container._leaflet_id) return
      if (mapRef.current) return

      const map = L.map(containerRef.current).setView(SPLIT_CENTER, 14)
      mapRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(map)

      renderMarkers(L, map)
    }

    init()

    return () => {
      cancelled = true
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mapRef.current) return
    import('leaflet').then(({ default: L }) => {
      if (mapRef.current) renderMarkers(L, mapRef.current)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reports, onVote])

  useEffect(() => {
    if (!mapRef.current) return
    import('leaflet').then(async ({ default: L }) => {
      if (!mapRef.current) return
      if (showHeatmap && reports.length > 0) {
        // @ts-expect-error leaflet.heat has no types
        await import('leaflet.heat')
        if (heatLayerRef.current) {
          // @ts-expect-error dynamic
          mapRef.current.removeLayer(heatLayerRef.current)
        }
        mapRef.current.invalidateSize()
        const points = reports.map((r) => [r.latitude, r.longitude, 0.8])
        try {
          // @ts-expect-error dynamic
          heatLayerRef.current = L.heatLayer(points, { radius: 35, blur: 20, maxZoom: 17 }).addTo(mapRef.current)
        } catch {
          // canvas not ready, will retry on next render
        }
      } else {
        if (heatLayerRef.current) {
          // @ts-expect-error dynamic
          mapRef.current.removeLayer(heatLayerRef.current)
          heatLayerRef.current = null
        }
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHeatmap, reports])

  function renderMarkers(L: LeafletType, map: LeafletMap) {
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    reports.forEach((report) => {
      const color = CATEGORY_COLORS[report.category] ?? '#6B7280'
      const icon = CATEGORY_ICONS[report.category] ?? '📍'

      const markerIcon = L.divIcon({
        html: `<div style="
          background:${color};
          width:36px;height:36px;
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          border:3px solid white;
          box-shadow:0 2px 8px rgba(0,0,0,0.3);
          display:flex;align-items:center;justify-content:center;
        "><span style="transform:rotate(45deg);font-size:16px;display:block;text-align:center;line-height:30px;">${icon}</span></div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -38],
      })

      const severityColors: Record<string, string> = {
        low: '#22C55E', medium: '#EAB308', high: '#F97316', critical: '#EF4444'
      }
      const sevColor = severityColors[report.severity] ?? '#6B7280'
      const images = parseImageUrls(report.image_url)
      const firstImage = images[0]

      const popupHtml = `
        <div style="min-width:220px;font-family:system-ui,sans-serif;">
          ${firstImage ? `<img src="${firstImage}" style="width:100%;height:120px;object-fit:cover;border-radius:6px;margin-bottom:8px;" />` : ''}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <span style="background:${color};color:white;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600;">${icon} ${report.category}</span>
            <span style="background:${sevColor}22;color:${sevColor};padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600;">${report.severity}</span>
          </div>
          <p style="font-size:13px;font-weight:600;margin:0 0 4px;color:#111;">${report.ai_summary || report.description}</p>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px;">
            <span style="font-size:12px;color:#6B7280;">👍 ${report.vote_count} prijava</span>
            ${onVote ? `<button
              id="vote-btn-${report.id}"
              onclick="
                var btn = this;
                btn.disabled = true;
                btn.style.transform = 'scale(1.2)';
                btn.style.background = '#639922';
                btn.style.transition = 'all 0.15s ease';
                btn.innerHTML = '✅ Glasano!';
                setTimeout(function(){ btn.style.transform = 'scale(1)'; }, 150);
                window.__splitfix_vote('${report.id}');
              "
              style="background:#0F6E56;color:white;border:none;padding:6px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.15s ease;">
              I have this too
            </button>` : ''}
          </div>
        </div>
      `

      const marker = L.marker([report.latitude, report.longitude], { icon: markerIcon })
        .addTo(map)
        .bindPopup(popupHtml, { maxWidth: 280 })

      markersRef.current.push(marker)
    })

    if (onVote) {
      // @ts-expect-error global
      window.__splitfix_vote = onVote
    }
  }

  return <div ref={containerRef} style={{ height, width: '100%' }} />
}
