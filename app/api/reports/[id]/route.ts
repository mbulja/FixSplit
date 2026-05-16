import { NextRequest, NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = getSupabase()
  const { id } = await params
  const body = await request.json()
  const { action, duplicate_of, severity, severity_score } = body

  let updates: Record<string, unknown> = {}

  switch (action) {
    case 'approve':
      updates = { status: 'approved', is_visible: true }
      break
    case 'reject':
      updates = { status: 'rejected', is_visible: false }
      break
    case 'resolve':
      updates = { status: 'resolved', is_visible: false }
      break
    case 'duplicate':
      updates = { status: 'rejected', is_visible: false, duplicate_of }
      if (duplicate_of) {
        const { data: orig } = await supabase.from('reports').select('vote_count').eq('id', duplicate_of).single()
        await supabase.from('reports').update({ vote_count: (orig?.vote_count ?? 0) + 1 }).eq('id', duplicate_of)
      }
      break
    case 'update':
      if (severity) {
        const scoreMap: Record<string, number> = { low: 2, medium: 5, high: 7, critical: 10 }
        updates = {
          severity,
          severity_score: severity_score ?? scoreMap[severity] ?? 5,
        }
      }
      break
    case 'vote': {
      // Increment vote_count directly
      const { data: current } = await supabase.from('reports').select('vote_count').eq('id', id).single()
      updates = { vote_count: (current?.vote_count ?? 0) + 1 }
      break
    }
    default:
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('reports')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
