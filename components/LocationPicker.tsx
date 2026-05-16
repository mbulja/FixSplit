'use client'

import { useEffect, useRef } from 'react'

type Props = {
  lat: number
  lng: number
  onChange: (lat: number, lng: number) => void
}

export default function LocationPicker({ lat, lng, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<ReturnType<typeof import('leaflet')['map']> | null>(null)
  const markerRef = useRef<ReturnType<typeof import('leaflet')['marker']> | null>(null)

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

      const map = L.map(containerRef.current).setView([lat, lng], 15)
      mapRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(map)

      const icon = L.divIcon({
        html: `<div style="background:#0F6E56;width:28px;height:28px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      })

      const marker = L.marker([lat, lng], { draggable: true, icon }).addTo(map)
      markerRef.current = marker

      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        onChange(pos.lat, pos.lng)
      })

      map.on('click', (e: { latlng: { lat: number; lng: number } }) => {
        marker.setLatLng([e.latlng.lat, e.latlng.lng])
        onChange(e.latlng.lat, e.latlng.lng)
      })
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

  return (
    <div className="relative">
      <div ref={containerRef} style={{ height: 280, width: '100%', borderRadius: 12, overflow: 'hidden' }} />
      <div className="absolute bottom-2 left-2 bg-white/90 backdrop-blur text-xs text-gray-600 px-2 py-1 rounded-lg shadow">
        📍 {lat.toFixed(5)}, {lng.toFixed(5)}
      </div>
      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur text-xs text-gray-600 px-2 py-1 rounded-lg shadow">
        Tap map or drag pin
      </div>
    </div>
  )
}
