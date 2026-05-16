import Groq from 'groq-sdk'

function getGroq() {
  return new Groq({ apiKey: process.env.GROQ_API_KEY })
}

export type ClassificationResult = {
  category: 'road' | 'lighting' | 'waste' | 'vandalism' | 'water' | 'parks' | 'traffic' | 'other'
  severity: 'low' | 'medium' | 'high' | 'critical'
  severity_score: number
  ai_summary: string
  trust_score: number
  trust_reasoning: string
  is_duplicate_likely: boolean
  duplicate_reasoning: string
}

export type DuplicateCheckResult = {
  is_duplicate: boolean
  duplicate_of_id: string | null
  reasoning: string
}

function extractJson(text: string): string {
  const match = text.match(/\{[\s\S]*\}/)
  if (match) return match[0]
  return text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
}

function severityFromScore(score: number): ClassificationResult['severity'] {
  if (score <= 3) return 'low'
  if (score <= 6) return 'medium'
  if (score <= 8) return 'high'
  return 'critical'
}

const PROMPT = (description: string, latitude: number, longitude: number) => `Ti si klasifikator komunalnih problema za grad Split, Hrvatska.
Građanin može pisati na hrvatskom ili engleskom jeziku — razumi oba.

Prijava građanina: "${description}"
GPS: lat=${latitude}, lng=${longitude} (Split, Hrvatska)

VODIČ ZA OZBILJNOST — budi precizan, ne defaultaj na medium:
- 1-3 (low): samo estetski problem, nema sigurnosnog rizika
- 4-6 (medium): primjetan problem koji utječe na upotrebljivost
- 7-8 (high): sigurnosni rizik (velika rupa na cesti, pokvarena rasvjeta)
- 9-10 (critical): neposredna opasnost (poplava, ponor, urušena cesta, curenje plina)

KATEGORIJA: road, lighting, waste, vandalism, water, parks, traffic, other
- water = poplava, pucanje cijevi, odvodnja, kanalizacija

TRUST SCORE:
- 0.1-0.3: lažno, spam ili nije komunalni problem
- 0.5-0.7: moguće ali nejasno
- 0.8-1.0: jasan legitiman komunalni problem

OBAVEZNO: Polje "ai_summary" MORA biti napisano na HRVATSKOM jeziku. Kratka rečenica, max 100 znakova.

Vrati SAMO valjani JSON, bez dodatnog teksta:
{
  "category": "water",
  "severity_score": 9,
  "severity": "critical",
  "ai_summary": "Prijavljeno ozbiljno poplavljivanje koje predstavlja neposrednu opasnost za sigurnost.",
  "trust_score": 0.9,
  "trust_reasoning": "Plausible flood report with GPS coordinates in urban area.",
  "is_duplicate_likely": false,
  "duplicate_reasoning": "No indication of prior reports."
}`

export async function classifyReport(
  description: string,
  imageBase64: string | null,
  latitude: number,
  longitude: number
): Promise<ClassificationResult> {
  type ContentPart =
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string } }

  const content: ContentPart[] = []

  if (imageBase64) {
    content.push({
      type: 'image_url',
      image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
    })
  }

  content.push({ type: 'text', text: PROMPT(description, latitude, longitude) })

  const model = imageBase64 ? 'meta-llama/llama-4-scout-17b-16e-instruct' : 'llama-3.3-70b-versatile'

  const response = await getGroq().chat.completions.create({
    model,
    messages: [{ role: 'user', content }],
    max_tokens: 512,
    temperature: 0.1,
  })

  const text = response.choices[0]?.message?.content ?? ''
  console.log('[Groq raw response]', text)

  const json = extractJson(text)
  const parsed = JSON.parse(json) as ClassificationResult
  parsed.severity = severityFromScore(parsed.severity_score)
  return parsed
}

export async function checkDuplicate(
  newDescription: string,
  newSummary: string,
  existingReports: Array<{ id: string; ai_summary: string; description: string; distance_meters: number }>
): Promise<DuplicateCheckResult> {
  const prompt = `New report: "${newDescription}"
AI summary: "${newSummary}"

Nearby existing reports (within 100 meters):
${existingReports.map((r, i) => `${i + 1}. ID: ${r.id} | Distance: ${r.distance_meters}m | Summary: "${r.ai_summary}"`).join('\n')}

Is the new report describing the same issue as any existing report? Return ONLY JSON:
{"is_duplicate": false, "duplicate_of_id": null, "reasoning": "brief explanation"}`

  const response = await getGroq().chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 256,
    temperature: 0.1,
  })

  const text = response.choices[0]?.message?.content ?? ''
  const json = extractJson(text)
  return JSON.parse(json) as DuplicateCheckResult
}
