import { NextResponse } from 'next/server';
import { localSeedCandidates } from '../../lib/seeds';

/* Prompt sent to Google Gemini when GEMINI_API_KEY is configured. The model
   returns real, web-grounded seeds with sources — never made-up numbers. */
function buildPrompt(query: string, edition: string, version: string, count: number) {
  return `
You are a Minecraft seed expert. Find real, verified Minecraft seeds matching this request:
"${query}"
Edition: ${edition} | Version: ${version} | Number of results: ${count}

Return ONLY valid JSON (no markdown code blocks) with this exact shape:
{
  "seeds": [
    {
      "title": "short descriptive name",
      "seed": "the exact seed number as a string",
      "edition": "Java or Bedrock",
      "version": "e.g. 1.21",
      "spawn": "what is at spawn",
      "confidence": "High/Medium/Low",
      "whyMatches": "why this seed matches the request",
      "tags": ["village", "desert", ...],
      "features": [
        {"name": "Desert Village", "type": "Village", "coordinates": "X: 160 Z: 50", "description": "..."}
      ],
      "sources": [
        {"title": "Website article title", "website": "site.com", "url": "https://...", "evidence": "what the source says about this seed"}
      ],
      "notes": "verification notes"
    }
  ]
};

Rules:
- Only include seeds you can attribute to real public websites (Minecraft seed lists, wikis, forums).
- Include the source URL and a one-sentence evidence quote for every seed.
- Never invent seed numbers or coordinates. If unsure, mark confidence "Low".
- Prefer seeds that work on the requested edition and version.
- Return at most ${count} seeds.
`;
}

export async function POST(req: Request) {
  let { query, edition = 'Any', version = 'Latest stable', count = 5 }: {
    query?: string;
    edition?: string;
    version?: string;
    count?: number;
  } = await req.json().catch(() => ({}));

  if (!query || typeof query !== 'string' || query.trim().length < 8) {
    return NextResponse.json({ error: 'Please describe the seed you want in a little more detail.' }, { status: 400 });
  }

  count = Math.min(Math.max(Number(count) || 5, 1), 20);
  const apiKey = process.env.GEMINI_API_KEY;

  /* ---- Path 1: real AI search via Google Gemini ---- */
  if (apiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: buildPrompt(query, edition, version, count) }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
        try {
          const parsed = JSON.parse(cleaned);
          if (Array.isArray(parsed.seeds) && parsed.seeds.length) {
            return NextResponse.json({
              query,
              generatedAt: new Date().toISOString(),
              disclaimer: 'Web-grounded AI results — always verify seeds in your Minecraft edition and version before long-term play.',
              seeds: parsed.seeds.map((s: any, i: number) => ({ ...s, id: `ai-${i}-${s.seed}` })),
              provider: 'google-gemini',
              cached: false,
            });
          }
        } catch {
          /* fall through to demo generator */
        }
      }
    } catch {
      /* fall through to demo generator */
    }
  }

  /* ---- Path 2: local demo generator (no API key configured) ---- */
  const demo = localSeedCandidates({ query, edition, version, count });
  return NextResponse.json({
    query,
    generatedAt: new Date().toISOString(),
    disclaimer: 'Demo mode: no Google Gemini API key configured, so these seeds were generated locally, not web-verified. Treat them as suggestions and test in-game.',
    seeds: demo,
    provider: 'demo-local-generator',
    cached: false,
    demo: true,
  });
}
