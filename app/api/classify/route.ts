import { NextRequest, NextResponse } from 'next/server'
import { classifyReport, checkDuplicate } from '@/lib/claude'
import { getSupabase } from '@/lib/supabase'
import { haversineDistance } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { description, imageBase64, latitude, longitude } = body

    let classification
    let classifyError: string | null = null

    try {
      classification = await classifyReport(description, imageBase64, latitude, longitude)
    } catch (err) {
      classifyError = String(err)
      console.error('[classify] Gemini error:', err)
    }

    // Check for nearby reports for deduplication
    let duplicateResult = null
    if (classification) {
      const { data: nearbyReports } = await getSupabase()
        .from('reports')
        .select('id, ai_summary, description, latitude, longitude')
        .eq('status', 'approved')
        .eq('is_visible', true)

      if (nearbyReports && nearbyReports.length > 0) {
        const within100m = nearbyReports
          .map((r) => ({
            ...r,
            distance_meters: Math.round(haversineDistance(latitude, longitude, r.latitude, r.longitude)),
          }))
          .filter((r) => r.distance_meters <= 100)

        if (within100m.length > 0) {
          try {
            duplicateResult = await checkDuplicate(description, classification.ai_summary, within100m)
          } catch {
            // non-fatal
          }
        }
      }
    }

    return NextResponse.json({ classification, duplicateResult, classifyError })
  } catch (error) {
    console.error('[classify] Route error:', error)
    return NextResponse.json(
      { error: 'Classification failed', details: String(error) },
      { status: 500 }
    )
  }
}
