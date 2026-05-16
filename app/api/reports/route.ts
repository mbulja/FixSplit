import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  const supabase = getSupabase()
  const { searchParams } = new URL(request.url)
  const all = searchParams.get('all') === 'true'
  const category = searchParams.get('category')
  const severity = searchParams.get('severity')

  let query = supabase.from('reports').select('*').order('created_at', { ascending: false })

  if (!all) {
    query = query.eq('is_visible', true).eq('status', 'approved')
  }

  if (category) query = query.eq('category', category)
  if (severity) query = query.eq('severity', severity)

  const { data, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabase()
    const body = await request.json()
    const {
      description,
      image_url,
      latitude,
      longitude,
      classification,
      duplicateResult,
    } = body

    // Determine auto-approval
    const trustScore: number = classification?.trust_score ?? 0
    const severity: string = classification?.severity ?? 'medium'
    let status = 'pending'
    let isVisible = false

    if (trustScore >= 0.95) {
      status = 'approved'
      isVisible = true
    } else if (trustScore >= 0.85 && (severity === 'low' || severity === 'medium')) {
      status = 'approved'
      isVisible = true
    }

    // Handle deduplication
    if (duplicateResult?.is_duplicate && duplicateResult.duplicate_of_id) {
      const { data: orig } = await supabase.from('reports').select('vote_count').eq('id', duplicateResult.duplicate_of_id).single()
      await supabase.from('reports').update({ vote_count: (orig?.vote_count ?? 0) + 1 }).eq('id', duplicateResult.duplicate_of_id)

      const { data, error } = await supabase
        .from('reports')
        .insert({
          description,
          image_url: image_url || null,
          latitude,
          longitude,
          category: classification?.category ?? 'other',
          severity: classification?.severity ?? 'medium',
          severity_score: classification?.severity_score ?? 5,
          ai_summary: classification?.ai_summary ?? description,
          trust_score: classification?.trust_score ?? 0.5,
          status: 'rejected',
          is_visible: false,
          duplicate_of: duplicateResult.duplicate_of_id,
          vote_count: 0,
        })
        .select()
        .single()

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ report: data, is_duplicate: true, duplicate_of_id: duplicateResult.duplicate_of_id })
    }

    const { data, error } = await supabase
      .from('reports')
      .insert({
        description,
        image_url: image_url || null,
        latitude,
        longitude,
        category: classification?.category ?? 'other',
        severity: classification?.severity ?? 'medium',
        severity_score: classification?.severity_score ?? 5,
        ai_summary: classification?.ai_summary ?? description,
        trust_score: classification?.trust_score ?? 0.5,
        status,
        is_visible: isVisible,
        duplicate_of: null,
        vote_count: 0,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ report: data, is_duplicate: false })
  } catch (error) {
    console.error('Report POST error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
