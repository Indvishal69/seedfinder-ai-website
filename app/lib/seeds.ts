/* Deterministic local seed generator — used only when no Google Gemini key is
   configured. Every result is clearly marked as simulated demo content so
   players never mistake it for a verified web-sourced seed. */

const BIOMES = [
  'plains', 'desert', 'taiga', 'snowy plains', 'jungle', 'badlands',
  'mushroom fields', 'cherry grove', 'savanna', 'swamp', 'birch forest',
];
const STRUCTURES = [
  'village', 'trial chamber', 'ancient city', 'woodland mansion',
  'ocean monument', 'stronghold', 'nether fortress', 'shipwreck',
  'desert temple', 'jungle temple', 'igloo', 'pillager outpost',
];
const FEELS = [
  'survival island', 'mountain valley', 'river crossing', 'coastal cove',
  'canyon rim', 'mesa plateau', 'ice spikes', 'flower forest',
];

function xmur3(str: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return (h >>> 0) / 0xffffffff;
  };
}

function pick(rand: () => number, arr: string[]) {
  return arr[Math.floor(rand() * arr.length)];
}

export function localSeedCandidates({
  query,
  edition = 'Any',
  version = 'Latest',
  count = 5,
}: {
  query: string;
  edition?: string;
  version?: string;
  count?: number;
}) {
  const rand = xmur3(query.toLowerCase());
  const seeds: any[] = [];
  const q = query.toLowerCase();

  const wantsVillage = q.includes('village');
  const wantsIsland = q.includes('island');
  const wantsMansion = q.includes('mansion');
  const wantsMonument = q.includes('monument');
  const wantsAncient = q.includes('ancient') || q.includes('warden');
  const wantsTrial = q.includes('trial');
  const wantsSpeedrun = q.includes('speedrun') || q.includes('stronghold');

  const pools: string[] = [];
  if (wantsVillage) pools.push('village');
  if (wantsIsland) pools.push('survival island');
  if (wantsMansion) pools.push('woodland mansion');
  if (wantsMonument) pools.push('ocean monument');
  if (wantsAncient) pools.push('ancient city');
  if (wantsTrial) pools.push('trial chamber');
  if (wantsSpeedrun) pools.push('stronghold');
  if (!pools.length) pools.push(...['village', 'survival island', 'trial chamber', 'ancient city']);

  const n = Math.min(Math.max(count, 1), 10);
  for (let i = 0; i < n; i++) {
    const structure = pick(rand, pools);
    const biome = pick(rand, BIOMES);
    const feel = pick(rand, FEELS);
    const raw = `${query}|${i}|${structure}|${biome}`;
    const h = xmur3(raw);
    const seed = (Math.floor(h() * 0x7fffffff) * (h() < 0.5 ? -1 : 1)).toString();
    const x = Math.floor(h() * 6000) - 3000;
    const z = Math.floor(h() * 6000) - 3000;

    seeds.push({
      title: `${structure.charAt(0).toUpperCase() + structure.slice(1)} ${feel} Seed`,
      seed,
      edition: edition === 'Any' ? pick(rand, ['Java', 'Bedrock']) : edition,
      version,
      spawn: `${feel} near spawn, X: ${x}, Z: ${z}`,
      confidence: 'Simulated (demo mode)',
      whyMatches: `Matches "${query}" with ${structure} near ${biome}. This is a simulated demo result — verify in-game before long-term play.`,
      tags: [structure, biome, edition === 'Any' ? pick(rand, ['Java', 'Bedrock']) : edition, version],
      features: [
        { name: structure, type: 'Structure', coordinates: `X: ${x} Z: ${z}`, description: `Demo-placed ${structure}.` },
        { name: biome, type: 'Biome', coordinates: 'near spawn', description: `Demo-generated ${biome} area.` },
      ],
      sources: [
        {
          title: 'SeedFinder AI — Local Demo Generator',
          website: 'seedfinder-ai-website',
          url: 'https://seedfinder-ai-website.vercel.app',
          evidence: 'No Google Gemini key configured, so this seed was generated locally. Not web-verified.',
        },
      ],
      notes: 'Demo-mode seed. Connect GEMINI_API_KEY to get web-grounded, source-verified seeds.',
      id: `demo-${seed}-${i}`,
    });
  }
  return seeds;
}

export function dailySeed(date: Date = new Date()) {
  const ymd = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const rand = xmur3(`daily-${ymd}`);
  const structure = pick(rand, STRUCTURES);
  const biome = pick(rand, BIOMES);
  const seed = Math.floor(rand() * 0x7fffffff).toString();
  return {
    title: `Daily Pick: ${structure.charAt(0).toUpperCase() + structure.slice(1)} in ${biome}`,
    seed,
    edition: pick(rand, ['Java', 'Bedrock']),
    version: '1.21',
    spawn: `Fresh daily pick — ${biome} near spawn`,
    confidence: 'Daily demo pick',
    whyMatches: `Today's featured demo seed with ${structure} near ${biome}. No API used.`,
    tags: [structure, biome, 'daily'],
    features: [{ name: structure, type: 'Structure', coordinates: 'near spawn', description: 'Daily featured demo seed.' }],
    sources: [
      {
        title: 'SeedFinder AI — Daily Demo',
        website: 'seedfinder-ai-website',
        url: 'https://seedfinder-ai-website.vercel.app',
        evidence: 'Simulated daily pick. Configure GEMINI_API_KEY for web-verified daily seeds.',
      },
    ],
    notes: 'Demo mode. Verify coordinates in-game.',
    id: `daily-${ymd}`,
  };
}
