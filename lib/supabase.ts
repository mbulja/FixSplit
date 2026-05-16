import { createClient } from '@supabase/supabase-js'

export function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export type Report = {
  id: string
  created_at: string
  description: string
  image_url: string | null
  latitude: number
  longitude: number
  category: 'road' | 'lighting' | 'waste' | 'vandalism' | 'water' | 'parks' | 'traffic' | 'other'
  severity: 'low' | 'medium' | 'high' | 'critical'
  severity_score: number
  ai_summary: string
  trust_score: number
  status: 'pending' | 'approved' | 'rejected' | 'resolved'
  is_visible: boolean
  duplicate_of: string | null
  vote_count: number
}
