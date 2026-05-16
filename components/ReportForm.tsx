'use client'

import { useState, useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'

const LocationPicker = dynamic(() => import('./LocationPicker'), { ssr: false })

async function resizeImageToBase64(file: File, maxPx: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
      resolve(dataUrl.split(',')[1])
    }
    img.onerror = reject
    img.src = url
  })
}

type ClassificationResult = {
  category: string
  severity: string
  severity_score: number
  ai_summary: string
  trust_score: number
}

type SubmitResult = {
  classification: ClassificationResult
  is_duplicate: boolean
  duplicate_of_id: string | null
}

const SPLIT_CENTER = { lat: 43.5081, lng: 16.4402 }

const SEVERITY_LABELS: Record<string, string> = {
  low: 'Niska', medium: 'Srednja', high: 'Visoka', critical: 'Kritična'
}
const CATEGORY_LABELS: Record<string, string> = {
  road: 'Ceste', lighting: 'Javna rasvjeta', waste: 'Otpad',
  vandalism: 'Vandalizam', water: 'Voda i odvodnja', parks: 'Parkovi',
  traffic: 'Promet', other: 'Ostalo',
}
const SEVERITY_COLORS: Record<string, string> = {
  low: '#22C55E', medium: '#EAB308', high: '#F97316', critical: '#EF4444'
}

export default function ReportForm({ onSuccess }: { onSuccess?: () => void } = {}) {
  const [description, setDescription] = useState('')
  const [lat, setLat] = useState(SPLIT_CENTER.lat)
  const [lng, setLng] = useState(SPLIT_CENTER.lng)
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const addFiles = useCallback((files: File[]) => {
    const imageOnly = files.filter(f => f.type.startsWith('image/'))
    setImageFiles(prev => [...prev, ...imageOnly].slice(0, 5))
    imageOnly.forEach(file => {
      const reader = new FileReader()
      reader.onload = (e) => setImagePreviews(prev => [...prev, e.target?.result as string].slice(0, 5))
      reader.readAsDataURL(file)
    })
  }, [])

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index))
    setImagePreviews(prev => prev.filter((_, i) => i !== index))
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    addFiles(Array.from(e.dataTransfer.files))
  }, [addFiles])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!description.trim()) return
    setLoading(true)
    setError(null)

    try {
      // Upload all images
      const imageUrls: string[] = []
      for (const file of imageFiles) {
        const formData = new FormData()
        formData.append('file', file)
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
        if (uploadRes.ok) {
          const { url } = await uploadRes.json()
          if (url) imageUrls.push(url)
        }
      }

      // Resize first image to max 1024px and get base64 for AI vision
      let imageBase64: string | null = null
      if (imageFiles[0]) {
        imageBase64 = await resizeImageToBase64(imageFiles[0], 1024)
      }

      // Classify with AI
      const classifyRes = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description, imageBase64, latitude: lat, longitude: lng }),
      })

      let classification = null
      let duplicateResult = null

      if (classifyRes.ok) {
        const classifyData = await classifyRes.json()
        classification = classifyData.classification
        duplicateResult = classifyData.duplicateResult
        if (classifyData.classifyError) {
          console.warn('[AI classify error]', classifyData.classifyError)
        }
      } else {
        const errData = await classifyRes.json().catch(() => ({}))
        console.warn('[AI classify failed]', errData)
      }

      // Store multiple images as JSON array in image_url field
      const imageUrlValue = imageUrls.length === 0 ? null
        : imageUrls.length === 1 ? imageUrls[0]
        : JSON.stringify(imageUrls)

      // Save report
      const saveRes = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description,
          image_url: imageUrlValue,
          latitude: lat,
          longitude: lng,
          classification,
          duplicateResult,
        }),
      })

      if (!saveRes.ok) throw new Error('Failed to save report')
      const saveData = await saveRes.json()

      setResult({
        classification: classification ?? { category: 'other', severity: 'medium', severity_score: 5, ai_summary: description, trust_score: 0.5 },
        is_duplicate: saveData.is_duplicate,
        duplicate_of_id: saveData.duplicate_of_id,
      })
    } catch (err) {
      setError(String(err))
    } finally {
      setLoading(false)
    }
  }

  if (result) {
    const c = result.classification
    const sevColor = SEVERITY_COLORS[c.severity] ?? '#6B7280'

    return (
      <div className="max-w-lg mx-auto p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="text-5xl mb-4">{result.is_duplicate ? '🔄' : '✅'}</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {result.is_duplicate ? 'Već prijavljeno!' : 'Prijava zaprimljena!'}
          </h2>
          <p className="text-gray-600 mb-6">
            {result.is_duplicate
              ? 'Ovaj problem je već prijavljen. Tvoj glas je dodan postojećoj prijavi!'
              : 'AI je klasificirao tvoju prijavu. Grad će je pregledati i objaviti na karti.'}
          </p>

          <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">Kategorija</span>
              <span className="font-semibold text-gray-900">{CATEGORY_LABELS[c.category] ?? c.category}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">Hitnost</span>
              <span className="font-semibold px-3 py-0.5 rounded-full text-white text-sm" style={{ backgroundColor: sevColor }}>
                {SEVERITY_LABELS[c.severity]} ({c.severity_score}/10)
              </span>
            </div>
            {c.ai_summary && (
              <div>
                <span className="text-sm text-gray-500 block mb-1">AI analiza</span>
                <p className="text-sm font-medium text-gray-800 italic">&ldquo;{c.ai_summary}&rdquo;</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={() => { setResult(null); setDescription(''); setImageFiles([]); setImagePreviews([]) }}
              className="w-full py-3 rounded-xl font-semibold text-white"
              style={{ background: '#0F6E56' }}
            >
              Prijavi još jedan problem
            </button>
            {onSuccess && (
              <button
                onClick={onSuccess}
                className="w-full py-3 rounded-xl font-semibold text-gray-600 border border-gray-200 hover:border-gray-300 transition-colors"
              >
                Zatvori
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-lg mx-auto p-4 space-y-5">
      {/* Description */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          Opiši problem *
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="npr. Velika rupa na cesti kod OŠ Spinut, opasno za bicikliste"
          rows={4}
          required
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#0F6E56] focus:border-transparent"
        />
      </div>

      {/* Image Upload */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          Fotografije <span className="font-normal text-gray-400">(do 5, nije obavezno ali preporučeno)</span>
        </label>

        {/* Previews grid */}
        {imagePreviews.length > 0 && (
          <div className="grid grid-cols-3 gap-2 mb-2">
            {imagePreviews.map((src, i) => (
              <div key={i} className="relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Preview ${i + 1}`} className="w-full h-full object-cover rounded-xl" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 bg-black/60 text-white w-6 h-6 rounded-full text-xs hover:bg-black/80 flex items-center justify-center"
                >
                  ✕
                </button>
                {i === 0 && (
                  <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                    AI uses this
                  </span>
                )}
              </div>
            ))}
            {imagePreviews.length < 5 && (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center cursor-pointer hover:border-[#0F6E56]/50 transition-colors"
              >
                <span className="text-2xl text-gray-300">+</span>
              </div>
            )}
          </div>
        )}

        {imagePreviews.length === 0 && (
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl cursor-pointer transition-colors py-8 text-center ${
              isDragging ? 'border-[#0F6E56] bg-[#0F6E56]/5' : 'border-gray-200 hover:border-[#0F6E56]/50'
            }`}
          >
            <div className="text-3xl mb-2">📷</div>
            <p className="text-sm text-gray-500">Klikni ili povuci fotografiju ovdje</p>
            <p className="text-xs text-gray-400 mt-1">JPG, PNG do 10MB · do 5 fotografija</p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => { if (e.target.files) addFiles(Array.from(e.target.files)) }}
        />
      </div>

      {/* Location */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          Lokacija — klikni na kartu za postavljanje markera
        </label>
        <LocationPicker lat={lat} lng={lng} onChange={(newLat, newLng) => { setLat(newLat); setLng(newLng) }} />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">{error}</div>
      )}

      <button
        type="submit"
        disabled={loading || !description.trim()}
        className="w-full py-4 rounded-xl font-bold text-white text-base transition-opacity disabled:opacity-50"
        style={{ background: '#0F6E56' }}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            AI analizira tvoju prijavu...
          </span>
        ) : (
          '📤 Pošalji prijavu'
        )}
      </button>
    </form>
  )
}
