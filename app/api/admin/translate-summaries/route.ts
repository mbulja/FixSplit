import { NextResponse } from 'next/server'
import { getSupabase } from '@/lib/supabase'
import Groq from 'groq-sdk'

function getGroq() {
  return new Groq({ apiKey: process.env.GROQ_API_KEY })
}

async function translateToCroatian(text: string): Promise<string> {
  const response = await getGroq().chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [{
      role: 'user',
      content: `Translate this municipal issue summary to Croatian. Return ONLY the translated text, no quotes, no explanation, max 100 characters:\n\n${text}`,
    }],
    max_tokens: 150,
    temperature: 0.1,
  })
  return response.choices[0]?.message?.content?.trim() ?? text
}

export async function POST() {
  const supabase = getSupabase()
  const { data: reports, error } = await supabase
    .from('reports')
    .select('id, ai_summary')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!reports) return NextResponse.json({ updated: 0 })

  let updated = 0
  const errors: string[] = []

  for (const report of reports) {
    if (!report.ai_summary) continue
    try {
      const translated = await translateToCroatian(report.ai_summary)
      await supabase.from('reports').update({ ai_summary: translated }).eq('id', report.id)
      updated++
    } catch (err) {
      errors.push(`${report.id}: ${String(err)}`)
    }
  }

  return NextResponse.json({ updated, total: reports.length, errors })
}
