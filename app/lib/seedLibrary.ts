/* Pure helpers for the seed library, shareable search links, recent searches and exports.
   No React or browser APIs in here so everything can be tested on its own. */

import type { SeedResult } from './seedTypes';

/* ------------------------------------------------------------------ */
/* Editions, versions, filtering and sorting                          */
/* ------------------------------------------------------------------ */

export type EditionFilter = 'all' | 'java' | 'bedrock';
export type LibrarySort = 'default' | 'a-z' | 'version';

/** Which editions a seed is listed for. "Java / Bedrock" counts for both. */
export function seedEditions(seed: SeedResult): { java: boolean; bedrock: boolean } {
  const text = (seed.edition || '').toLowerCase();
  return { java: text.includes('java'), bedrock: text.includes('bedrock') };
}

/** Highest version number found in a string such as "1.20 - 1.21.11", as comparable numbers. */
export function parseVersion(version?: string): number[] {
  const found = (version || '').match(/\d+(?:\.\d+)+/g) || [];
  let best: number[] = [];
  for (const token of found) {
    const parts = token.split('.').map(Number);
    if (compareVersions(parts, best) > 0) best = parts;
  }
  return best;
}

export function compareVersions(a: number[], b: number[]): number {
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function seedHaystack(seed: SeedResult): string {
  return [
    seed.seed,
    seed.title,
    seed.edition,
    seed.version,
    seed.spawn,
    seed.whyMatches,
    seed.notes,
    ...(seed.tags || []),
    ...(seed.features || []).flatMap((feature) => [feature.name, feature.type, feature.description, feature.coordinates]),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export type LibraryFilter = {
  text?: string;
  edition?: EditionFilter;
  tag?: string;
};

/** Every search word must appear somewhere in the seed (AND match), case-insensitive. */
export function filterSeeds(seeds: SeedResult[], { text = '', edition = 'all', tag = '' }: LibraryFilter): SeedResult[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const wantedTag = tag.trim().toLowerCase();

  return seeds.filter((seed) => {
    if (edition !== 'all') {
      const editions = seedEditions(seed);
      if (!editions[edition]) return false;
    }
    if (wantedTag && !seedTagList(seed).some((item) => item.toLowerCase() === wantedTag)) return false;
    if (words.length) {
      const text = seedHaystack(seed);
      if (!words.every((word) => text.includes(word))) return false;
    }
    return true;
  });
}

export function sortSeeds(seeds: SeedResult[], sort: LibrarySort): SeedResult[] {
  if (sort === 'default') return seeds;
  const copy = [...seeds];
  if (sort === 'a-z') {
    return copy.sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' }));
  }
  // Newest Minecraft version first; seeds with no version go last.
  return copy.sort((a, b) => compareVersions(parseVersion(b.version), parseVersion(a.version)));
}

/** Tags used for filtering: explicit tags plus structure types, trimmed and deduplicated. */
export function seedTagList(seed: SeedResult): string[] {
  const raw = [...(seed.tags || []), ...(seed.features || []).map((feature) => feature.type)];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const tag = String(item || '').trim();
    if (!tag || tag.length > 32) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out;
}

/** Most common tags across a list of seeds, for the filter chips. */
export function collectTags(seeds: SeedResult[], limit = 12): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const seed of seeds) {
    for (const tag of seedTagList(seed)) {
      const key = tag.toLowerCase();
      const entry = counts.get(key);
      if (entry) entry.count += 1;
      else counts.set(key, { label: tag, count: 1 });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit)
    .map((entry) => entry.label);
}

export function pickRandomSeed(seeds: SeedResult[], random: () => number = Math.random): SeedResult | null {
  if (!seeds.length) return null;
  return seeds[Math.min(Math.floor(random() * seeds.length), seeds.length - 1)];
}

/* ------------------------------------------------------------------ */
/* Matching a free-text search against saved seeds                     */
/* ------------------------------------------------------------------ */

// Words that say nothing about *which* seed the player wants.
const QUERY_STOPWORDS = new Set([
  'seed', 'seeds', 'minecraft', 'java', 'bedrock', 'edition', 'version', 'the', 'and', 'for', 'with', 'that',
  'this', 'from', 'into', 'near', 'not', 'too', 'all', 'are', 'can', 'has', 'have', 'you', 'your', 'one', 'any',
  'also', 'than', 'then', 'them', 'where', 'which', 'within', 'around', 'best', 'good', 'great', 'nice', 'some',
  'very', 'want', 'need', 'find', 'make', 'like', 'just', 'but', 'who', 'its', 'get', 'got',
]);

/** The meaningful words of a search (lowercase, deduplicated, no filler). */
export function queryTerms(query: string): string[] {
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const raw of query.toLowerCase().replace(/[^a-z0-9\s.-]/g, ' ').split(/\s+/)) {
    const term = raw.replace(/^[.-]+|[.-]+$/g, '');
    if (term.length < 3 || QUERY_STOPWORDS.has(term) || seen.has(term)) continue;
    seen.add(term);
    terms.push(term);
  }
  return terms;
}

export type MatchRule = { minMatched: number; minRatio: number };

/** Strong matches only: used to answer from the library instead of calling the AI. */
export const STRICT_MATCH: MatchRule = { minMatched: 2, minRatio: 0.6 };
/** Any overlap at all: used as the fallback when the AI is unavailable. */
export const LOOSE_MATCH: MatchRule = { minMatched: 1, minRatio: 0 };

/** Seeds that contain enough of the search's meaningful words, best match first.
 *  A seed number typed into the search always matches. */
export function matchSeedsToQuery(seeds: SeedResult[], query: string, rule: MatchRule, limit: number): SeedResult[] {
  const terms = queryTerms(query);
  const lowered = query.toLowerCase();

  return seeds
    .map((seed) => {
      const text = seedHaystack(seed);
      return {
        seed,
        matched: terms.filter((term) => text.includes(term)).length,
        exact: !!seed.seed && lowered.includes(String(seed.seed).toLowerCase()),
      };
    })
    .filter(
      ({ matched, exact }) =>
        exact || (terms.length > 0 && matched >= rule.minMatched && matched / terms.length >= rule.minRatio)
    )
    .sort((a, b) => Number(b.exact) - Number(a.exact) || b.matched - a.matched)
    .slice(0, limit)
    .map(({ seed }) => seed);
}

/** Stable identity for a seed, used to avoid saving the same favorite twice. */
export function seedKey(seed: SeedResult): string {
  return `${seed.seed || seed.title || ''}|${seed.edition || ''}|${seed.version || ''}`.toLowerCase();
}

/* ------------------------------------------------------------------ */
/* Shareable search links                                             */
/* ------------------------------------------------------------------ */

export type SearchParams = {
  query: string;
  edition: string;
  version: string;
  count: string;
};

const SHARE_EDITIONS = ['Any', 'Java', 'Bedrock'];
const SHARE_COUNTS = ['5', '10', '15', '20'];

export function buildShareUrl(origin: string, params: SearchParams): string {
  const url = new URL('/', origin);
  url.searchParams.set('q', params.query);
  if (params.edition && params.edition !== 'Any') url.searchParams.set('edition', params.edition);
  if (params.version && params.version !== 'Latest stable') url.searchParams.set('version', params.version);
  if (params.count && params.count !== '5') url.searchParams.set('count', params.count);
  return url.toString();
}

/** Reads a shared link's query string. Returns null unless it carries a usable `q`. */
export function parseShareParams(search: string): SearchParams | null {
  const params = new URLSearchParams(search);
  const query = (params.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (query.length < 8) return null;

  const editionRaw = (params.get('edition') || '').toLowerCase();
  const edition = SHARE_EDITIONS.find((item) => item.toLowerCase() === editionRaw) || 'Any';

  const version = (params.get('version') || '').replace(/[^\w .+-]/g, '').trim().slice(0, 24) || 'Latest stable';

  const countRaw = params.get('count') || '';
  const count = SHARE_COUNTS.includes(countRaw) ? countRaw : '5';

  return { query, edition, version, count };
}

/* ------------------------------------------------------------------ */
/* Recent searches                                                    */
/* ------------------------------------------------------------------ */

/** Adds a search to the front of the list, removing any earlier copy (case-insensitive). */
export function pushRecentSearch(list: string[], query: string, max = 8): string[] {
  const value = query.replace(/\s+/g, ' ').trim();
  if (value.length < 8) return list;
  const rest = list.filter((item) => item.toLowerCase() !== value.toLowerCase());
  return [value, ...rest].slice(0, max);
}

/* ------------------------------------------------------------------ */
/* Exports                                                            */
/* ------------------------------------------------------------------ */

export type ExportFormat = 'txt' | 'csv' | 'json';

function csvCell(value: unknown): string {
  let text = value === undefined || value === null ? '' : String(value);
  // Stop spreadsheet apps from treating text as a formula.
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function firstSourceUrl(seed: SeedResult): string {
  return (seed.sources || []).find((source) => source.url)?.url || '';
}

export function seedsToCsv(seeds: SeedResult[]): string {
  const header = ['Title', 'Seed', 'Edition', 'Version', 'Spawn', 'Tags', 'Structures', 'Source'];
  const rows = seeds.map((seed) =>
    [
      seed.title,
      seed.seed,
      seed.edition,
      seed.version,
      seed.spawn,
      (seed.tags || []).join('; '),
      (seed.features || [])
        .map((feature) => [feature.name || feature.type, feature.coordinates].filter(Boolean).join(' '))
        .filter(Boolean)
        .join('; '),
      firstSourceUrl(seed),
    ]
      .map(csvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\r\n') + '\r\n';
}

export function seedsToText(seeds: SeedResult[]): string {
  return (
    seeds
      .map((seed, index) => {
        const lines = [
          `${index + 1}. ${seed.title || 'Minecraft seed'}`,
          `   Seed: ${seed.seed || 'n/a'}`,
          `   Edition: ${seed.edition || 'unknown'} | Version: ${seed.version || 'unknown'}`,
        ];
        if (seed.spawn) lines.push(`   Spawn: ${seed.spawn}`);
        for (const feature of seed.features || []) {
          const label = feature.name || feature.type;
          if (label) lines.push(`   - ${label}${feature.coordinates ? ` (${feature.coordinates})` : ''}`);
        }
        const url = firstSourceUrl(seed);
        if (url) lines.push(`   Source: ${url}`);
        return lines.join('\n');
      })
      .join('\n\n') + '\n'
  );
}

export function exportSeeds(seeds: SeedResult[], format: ExportFormat): { content: string; mime: string; extension: string } {
  if (format === 'csv') return { content: seedsToCsv(seeds), mime: 'text/csv;charset=utf-8', extension: 'csv' };
  if (format === 'json') return { content: JSON.stringify(seeds, null, 2), mime: 'application/json', extension: 'json' };
  return { content: seedsToText(seeds), mime: 'text/plain;charset=utf-8', extension: 'txt' };
}
