# SplitFix

AI-powered platform where people in Split, Croatia report city problems such as potholes, broken street lights, waste and flooding. Language models sort each report by type, rate its severity, filter spam and detect duplicates, and the city gets an admin dashboard to review and forward reports. Built by a team of 5 at the Sheep AI Hackathon.

**Demo video:** https://www.youtube.com/watch?v=a7w46eSVC0g

## Features

**For citizens**
- Report an issue with a photo, a description and a GPS location picked on an interactive map
- Write reports in Croatian or English

**AI pipeline (LLaMA vision and text models on Groq)**
- Sorts each report into a category
- Rates severity from 1 to 10
- Gives each report a trust score to catch spam
- Writes a short summary in Croatian

**Duplicate detection**
- Finds nearby reports within 100 m using the haversine distance
- An LLM then checks whether they describe the same issue

**Admin dashboard**
- Stats and a heatmap of problem areas
- Approve, reject and resolve actions
- Forwarding of reports to the responsible city utility companies

## Tech stack

- Next.js and TypeScript (frontend and API routes)
- Tailwind CSS
- Supabase (PostgreSQL database and file storage for photos)
- Groq API with LLaMA vision and text models
- Leaflet for interactive maps

## How it works

1. A citizen submits a report with a photo, description and location.
2. The AI pipeline analyzes the photo and text and adds a category, severity, trust score and summary.
3. The app looks for reports within 100 m, and an LLM decides whether any of them is the same issue.
4. The report appears in the admin dashboard, where the city reviews it and forwards it to the right utility company.

## Getting started

Requirements: Node.js 18+, a Supabase project and a Groq API key.

```bash
npm install
```

Create a `.env.local` file (never commit it):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GROQ_API_KEY=
```

Start the development server:

```bash
npm run dev
```

## Author

Mate Buljan
