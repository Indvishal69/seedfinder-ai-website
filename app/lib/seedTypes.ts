/* Shared seed data types and small pure helpers used by the finder UI. */

export type Feature = {
  name?: string;
  type?: string;
  coordinates?: string;
  description?: string;
};

export type Source = {
  title?: string;
  url?: string;
  website?: string;
  evidence?: string;
};

export type SeedResult = {
  title?: string;
  seed?: string;
  edition?: string;
  version?: string;
  spawn?: string;
  confidence?: string;
  tags?: string[];
  whyMatches?: string;
  features?: Feature[];
  sources?: Source[];
  notes?: string;
  id?: string;
};

export type ApiResult = {
  query: string;
  generatedAt: string;
  disclaimer?: string;
  seeds: SeedResult[];
  websitesUsed?: Source[];
  rawGroundingSources?: Source[];
  provider?: string;
  providerMode?: string;
  cached?: boolean;
  requestedResults?: number;
};

export function uniqueSeeds(seeds: SeedResult[]) {
  const seen = new Set<string>();
  return seeds.filter((seed) => {
    const key = `${seed.seed || seed.title}-${seed.edition || ''}-${seed.version || ''}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function seedTags(seed: SeedResult) {
  const fromSeed = Array.isArray(seed.tags) ? seed.tags : [];
  const generated = [
    seed.edition,
    seed.version,
    ...(seed.features || []).flatMap((feature) => [feature.type, feature.name])
  ];

  const seen = new Set<string>();
  return [...fromSeed, ...generated]
    .map((tag) => String(tag || '').trim())
    .filter((tag) => tag && tag.length <= 32)
    .filter((tag) => {
      const key = tag.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);
}

export function normalizeSources(sources?: Source[]) {
  if (!sources) return [];
  const seen = new Set<string>();
  return sources.filter((source) => {
    const key = source.url || `${source.title}-${source.website}`;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
