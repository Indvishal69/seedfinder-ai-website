import { NextResponse } from 'next/server';
import { localSeedCandidates } from '../../lib/seeds';
import {
  TtlCache,
  buildPrompt,
  extractJsonObject,
  getGeminiKeys,
  getGeminiModels,
  normalizeSeeds,
  sanitizeSearchInput,
  searchCacheKey,
  sourcesFromGrounding,
  type SearchInput,
} from '../../lib/gemini';

// Google Search grounded answers can take longer than the 10s serverless default.
export const maxDuration = 60;

const TOTAL_BUDGET_MS = 50_000;
const PER_ATTEMPT_MS = 30_000;
const MAX_ATTEMPTS = 4;

// Identical searches are answered from memory for 6 hours (per server instance).
const cache = new TtlCache<Record<string, unknown>>(6 * 60 * 60 * 1000, 200);

type Attempt = { ok: true; payload: Record<string, unknown> } | { ok: false };

async function askGemini(input: SearchInput, apiKey: string, model: string, timeoutMs: number): Promise<Attempt> {
  let response: Response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: buildPrompt(input) }] }],
        tools: [{ google_search: {} }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 8192 },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    // Network error or timeout: another key/model may still work.
    return { ok: false };
  }

  if (!response.ok) {
    // 429/5xx = busy, 401/403 = bad or exhausted key, 404 = model not available to this key.
    return { ok: false };
  }

  const data = await response.json().catch(() => null);
  const candidate = data?.candidates?.[0];
  const text = (Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [])
    .map((part: { text?: string }) => part?.text || '')
    .join('');

  const seeds = normalizeSeeds(extractJsonObject(text), input.count);
  if (!seeds.length) {
    return { ok: false };
  }

  const grounding = sourcesFromGrounding(candidate);
  const fromSeeds = seeds.flatMap((seed) => seed.sources || []);

  return {
    ok: true,
    payload: {
      query: input.query,
      generatedAt: new Date().toISOString(),
      disclaimer: 'Web-grounded AI results — always verify seeds in your Minecraft edition and version before long-term play.',
      seeds,
      websitesUsed: fromSeeds,
      rawGroundingSources: grounding,
      provider: 'google-gemini',
      providerMode: 'google-search-grounding',
      requestedResults: input.count,
    },
  };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = sanitizeSearchInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const input = parsed.input;

  const keys = getGeminiKeys(process.env);

  /* ---- Path 1: real AI search via Google Gemini (with Google Search grounding) ---- */
  if (keys.length) {
    const cacheKey = searchCacheKey(input);
    const cached = cache.get(cacheKey);
    if (cached) {
      return NextResponse.json({ ...cached, cached: true });
    }

    const models = getGeminiModels(process.env);
    const deadline = Date.now() + TOTAL_BUDGET_MS;
    let attempts = 0;

    // Try each key with the primary model first, then fall back to the next model.
    outer: for (const model of models) {
      for (const key of keys) {
        const remaining = deadline - Date.now();
        if (attempts >= MAX_ATTEMPTS || remaining < 3_000) break outer;
        attempts += 1;

        const result = await askGemini(input, key, model, Math.min(PER_ATTEMPT_MS, remaining));
        if (result.ok) {
          cache.set(cacheKey, result.payload);
          return NextResponse.json({ ...result.payload, cached: false });
        }
      }
    }

    // Keys are configured but none worked. Do not pass off made-up seeds as search results:
    // the site shows matching saved seeds (or this message) instead.
    return NextResponse.json(
      { error: 'Google AI is busy right now. Try again in 30 seconds or open Other Seeds.' },
      { status: 503 }
    );
  }

  /* ---- Path 2: local demo generator (no API key configured) ---- */
  const demo = localSeedCandidates({
    query: input.query,
    edition: input.edition,
    version: input.version,
    count: input.count,
  });
  return NextResponse.json({
    query: input.query,
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Demo mode: no Google AI API key configured, so these seeds were generated locally, not web-verified. Treat them as suggestions and test in-game.',
    seeds: demo,
    provider: 'demo-local-generator',
    cached: false,
    demo: true,
  });
}
