# AI Minecraft Seed Finder

A Vercel-ready Next.js website that uses Google AI on the server to find real Minecraft seeds from the web, then displays:

- Seed number/string
- Minecraft edition: Java / Bedrock / Both
- Version information
- Spawn details
- Structures, biomes, and coordinates
- Source websites used for each seed
- A combined "Websites used" list

## Recent improvements

- **Share a search**: the "Share results" button copies (or opens the phone share sheet for) a link like `/?q=village+near+spawn&edition=Java`; opening it runs the search.
- **Download results**: save any result list, your favorites, or the filtered seed library as TXT, CSV or JSON.
- **Seed library search**: search, filter by edition or tag, sort by Minecraft version or name, "Show more" paging (it used to stop at 12 seeds), and a "Surprise me" button.
- **Recent searches** under the search box, and **Ctrl/Cmd + Enter** to search.
- **Favorites fixes**: the remove button now works, and the same seed is not saved twice.
- **AI search fixes**: reads `GOOGLE_AI_API_KEY`, `GOOGLE_AI_API_KEYS` and `GEMINI_API_KEY`; model is set with `GEMINI_MODEL` (default `gemini-2.5-flash-lite`); uses Google Search grounding; fails over between keys; caches identical searches for 6 hours. If Google AI is unavailable the site shows matching saved seeds instead of made-up ones.
- **Smarter library matching**: generic words like "seed" or "java" no longer count as a match, so the AI is asked when the saved library has no strong match.
- **Installable (PWA manifest)**, a friendly 404 / error page, navigation on the Tools page, and `/feed` in the sitemap.
- The middleware no longer crashes every page when the Supabase environment variables are missing.

## Important: API key safety

Do **not** put your Google AI API key in frontend code. This project reads the key only on the server from an environment variable:

```bash
GOOGLE_AI_API_KEY=your_key_here
```

`.env.local` is already ignored by Git, so local keys do not get committed.

## Local setup

```bash
npm install
cp .env.example .env.local
# Open .env.local and paste your Google AI Studio key
npm run dev
```

Then open `http://localhost:3000`.

## Deploy on Vercel

1. Upload/import this project to Vercel.
2. Go to **Project Settings > Environment Variables**.
3. Add:
   - Name: `GOOGLE_AI_API_KEY`
   - Value: your Google AI Studio API key
4. Redeploy.

Optional environment variable:

```bash
GEMINI_MODEL=gemini-3.5-flash
```

Use a model that supports Google Search grounding. The API route tries search-enabled Gemini models and returns an error instead of guessing if web search grounding is unavailable.

## How it works

- The browser sends your seed request to `/api/find-seeds`.
- The API route runs server-side only.
- The server calls Google AI with Google Search grounding enabled.
- The response is converted into JSON and rendered as seed cards.

## Notes

Minecraft world generation can change between versions. Always verify a seed in the exact Minecraft edition/version shown by the source website.

## Multiple Google AI keys / quota failover

The API route supports multiple legitimate Gemini API keys for failover:

```env
GOOGLE_AI_API_KEYS=key_1,key_2,key_3
```

or:

```env
GOOGLE_AI_API_KEY=primary_key
GOOGLE_AI_API_KEY_2=second_key
GOOGLE_AI_API_KEY_3=third_key
```

Important: do not use multiple keys/accounts to bypass provider limits. Keys from the same Google Cloud / AI Studio project usually share the same quota. For public traffic, enable billing or request higher quota.

The route also includes a small 6-hour in-memory cache for identical searches to reduce repeated API calls.

## Local LLM note

A local LLM cannot run inside a normal Vercel serverless project. You can run Ollama on your own PC/VPS and expose a secure API endpoint, but that requires the machine to stay online and it still needs a search API for live web results.

## Current AI mode

The live app uses Gemini API keys with Google Search grounding only. Serper and Groq are not used by the active seed search route.

Supported Gemini key variables:

```env
GOOGLE_AI_API_KEY=first_key
GOOGLE_AI_API_KEY_2=second_key
```

or:

```env
GOOGLE_AI_API_KEYS=key_1,key_2
```

The homepage also includes a browser-based seed library. Preloaded seeds are shown by default, and verified AI results are saved in the visitor's browser so repeated searches can be returned without another API call. For global saved seeds across all users, add a database such as Vercel KV, Upstash Redis, or Supabase.

## Global saved seed library

The site supports a global saved seed database with Upstash Redis. When Gemini returns verified seeds, the server saves:

- the full search result for repeated same searches
- each seed card in the global seed library

Add these Vercel environment variables:

```env
UPSTASH_REDIS_REST_URL=https://your-upstash-db.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_upstash_rest_token
```

If these variables are missing, the site still works and uses the visitor's browser storage only.

The seed library section also includes an Adsterra native ad placement.

## JSON repair + separate saved section

If Gemini returns malformed JSON, the API route now tries an automatic Gemini JSON repair pass without Google Search before failing. The homepage seed library is split into two sections:

- Built-in preloaded seeds
- AI saved seeds, with its own Adsterra ad placement

## Seed tags + stronger JSON stability

Seed cards now support short tags such as `Village`, `Java`, `1.21`, and `Trial Chamber`.

To reduce malformed JSON errors from Gemini Search grounding, the route now uses a safer two-step flow:

1. Gemini + Google Search returns compact research notes.
2. Gemini without search converts the notes into strict JSON using `responseMimeType: application/json`.

This avoids most errors like `Bad control character in string literal` and `Expected ':' after property name`.

## Saved seeds tab

The homepage seed library is now a tabbed section with:

- **AI Saved Seeds** tab
- **Built-in Seeds** tab

The Saved Seeds tab includes its own ad placement and is linked from the footer.

## Saved tab in-feed ads + seed details

The Saved Seeds tab now shows full seed details on each card:

- Why this seed
- What is where / coordinates
- Source links and evidence
- Notes
- Tags

It also adds in-feed Adsterra native ads inside the Saved Seeds tab after every 3 saved seed cards.

## Professional polish + auto-scroll

The homepage now includes a sticky professional navigation bar, feature stats, and smooth auto-scroll to the results area as soon as seeds are returned from AI, cache, or the saved library.

## Other Seeds tab + mobile/pro UI update

The homepage now uses clearer wording:

- **Other Seeds** tab: seeds discovered from searches and saved globally/browser-side.
- **Built-in Seeds** tab: starter picks already included with the site.

The Other Seeds tab includes ads and full seed details. The finder auto-scrolls to the results once seeds are generated.

## Clean UI redesign

The homepage has been redesigned around two simple areas:

- **AI Finder**: search form and generated results.
- **Other Seeds**: a separate tab for seeds discovered from searches plus built-in picks.

Mobile ads are adjusted so phone users see compact 320x50 placements and the large sidebar ad is hidden on small screens. The Other Seeds tab includes in-feed ads and full seed details.

## Speed and quota improvements

The API now uses a fast Gemini model strategy:

- It tries only the configured Gemini model plus the Flash-Lite fallback instead of burning quota on many old models.
- It no longer tries `gemini-2.0-flash`, which often has free-tier limit 0.
- It requests fewer extra candidates to make responses faster.
- If Google AI quota is busy, the UI shows matching seeds from Other Seeds instead of a huge technical error.

Recommended Vercel setting:

```env
GEMINI_MODEL=gemini-2.5-flash-lite
```

## Ads and sign-in settings

**Ads.** The page shows Adsterra ads: a social bar, 728x90 / 320x50 / 300x250 banners and native banners. The keys are in `app/lib/adConfig.ts` (taken from the original v1 site); each can be replaced, or all ads switched off, with the `NEXT_PUBLIC_ADS_ENABLED` / `NEXT_PUBLIC_ADSTERRA_*` variables listed in `.env.example`. Banner and native ads each run in their own small iframe; the social bar loads Adsterra's script on the page.

**Community posts.** Signed-in players can post with a picture (shrunk in the browser, stored in the public `post-images` Storage bucket), like posts, comment and reply, delete their own posts and comments, and pin one post to the top of their profile. A profile row is created automatically at sign-up. The database side is in `supabase/migrations/20261228_community_features.sql`: run it once on a Supabase project that was set up from an older `supabase/schema.sql`.

**Sign-in links.** Where the link in the sign-in email lands is decided by the Supabase project, not by this code. In the Supabase dashboard open *Authentication -> URL Configuration* and set the Site URL to `https://seedfinder-ai-website.vercel.app`, then add `https://seedfinder-ai-website.vercel.app/**` (and `http://localhost:3000/**` for local work) to the Redirect URLs. To make the email show the 6-digit code the sign-in window asks for, add `{{ .Token }}` to the *Magic Link* and *Confirm signup* email templates.
