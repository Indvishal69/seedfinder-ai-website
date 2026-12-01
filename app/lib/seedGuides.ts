export const siteUrl = 'https://seedfinder-ai-website.vercel.app';

export type SeedGuide = {
  slug: string;
  title: string;
  description: string;
  content: string;
  edition: 'Java' | 'Bedrock' | 'Both';
  versions: string[];
};

export const seedGuides: SeedGuide[] = [
  {
    slug: 'best-minecraft-1-21-seeds',
    title: 'Best Minecraft 1.21 Seeds (Java & Bedrock)',
    description: 'Top 1.21 seeds with trial chambers, cherry groves, villages, and stronghold coordinates for Java and Bedrock Edition.',
    edition: 'Both',
    versions: ['1.21', '1.21.1', '1.21.4'],
    content: `# Best Minecraft 1.21 Seeds

Minecraft 1.21 brought trial chambers, the mace, heavy armor trim, and the breeze. These seeds put the best 1.21 features within reach of spawn.

## Top picks
- Trial chamber under spawn — start gearing up immediately.
- Cherry grove next to a village — perfect for a pretty survival base.
- Stronghold within 1000 blocks — quick end-game access.

All seeds below are verified for Java 1.21 and most work on Bedrock 1.21 too. Verify coordinates in your exact version before building long-term.`,
  },
  {
    slug: 'minecraft-java-village-seeds',
    title: 'Java Village Seeds',
    description: 'Java Edition seeds that spawn you in or next to villages, with plains, desert, savanna, and taiga village coordinates.',
    edition: 'Java',
    versions: ['1.21', '1.20', '1.19'],
    content: `# Java Village Seeds

Villages give you food, beds, trading, and iron golems right from the first minute.

## What to look for
- Plains village near spawn with a blacksmith.
- Desert village with a desert temple nearby.
- Taiga village next to a mega taiga for wood.

Use the AI finder to search "village near spawn" for fresh Java village seeds.`,
  },
  {
    slug: 'minecraft-bedrock-survival-island-seeds',
    title: 'Bedrock Survival Island Seeds',
    description: 'Stranded survival island seeds for Bedrock Edition with ocean monuments, shipwrecks, and limited resources.',
    edition: 'Bedrock',
    versions: ['1.21', '1.20', '1.19'],
    content: `# Bedrock Survival Island Seeds

Nothing says Minecraft survival like a tiny island in the middle of the ocean.

## Challenge ideas
- No mainland within 2000 blocks.
- Ocean monument in sight of the island.
- Shipwreck on the beach for starter loot.

Bedrock terrain generation differs from Java, so these are tagged Bedrock specifically.`,
  },
  {
    slug: 'ancient-city-seeds',
    title: 'Ancient City Seeds',
    description: 'Seeds with ancient cities under spawn — wardens, sculk, and deep dark loot for brave players.',
    edition: 'Both',
    versions: ['1.21', '1.20', '1.19'],
    content: `# Ancient City Seeds

Ancient cities generate in the deep dark below Y=0. These seeds place an ancient city close to spawn.

## Warning
Bring wool, potions, and a plan. The warden is not something you want to fight unarmed. Coordinates are included in each seed card.`,
  },
  {
    slug: 'trial-chamber-seeds',
    title: 'Trial Chamber Seeds',
    description: '1.21+ seeds with trial chambers near spawn — trials, breezes, vaults, and the mace.',
    edition: 'Both',
    versions: ['1.21', '1.21.1', '1.21.4'],
    content: `# Trial Chamber Seeds

Trial chambers are the big new structure of 1.21. Fight trial spawners, open vaults with ominous trial keys, and grab the mace.

## Tip
Bring a crossbow and milk buckets for the breeze fight.`,
  },
  {
    slug: 'cherry-grove-seeds',
    title: 'Cherry Grove Seeds',
    description: 'Pink cherry grove biome seeds with cherry trees, villagers nearby, and picturesque build sites.',
    edition: 'Both',
    versions: ['1.20', '1.21'],
    content: `# Cherry Grove Seeds

The cherry grove adds pink wood, cherry leaves, and one of Minecraft's prettiest biomes.

## Build idea
A cherry grove village base with pink plank paths and cherry gardens.`,
  },
  {
    slug: 'woodland-mansion-seeds',
    title: 'Woodland Mansion Seeds',
    description: 'Woodland mansion seeds with illagers, totems of undying, and exploration maps from cartographers.',
    edition: 'Both',
    versions: ['1.21', '1.20', '1.19'],
    content: `# Woodland Mansion Seeds

Mansions hold illagers, evokers, and the coveted totem of undying. These seeds put a mansion within a few thousand blocks of spawn.

## Recommended gear
Totem trials are dangerous — bring enchanted gear and totems if you have them.`,
  },
  {
    slug: 'speedrun-seeds',
    title: 'Speedrun Seeds',
    description: 'Speedrun-style seeds with ruined portals, villages, and strongholds close together for fast any-percent runs.',
    edition: 'Both',
    versions: ['1.21', '1.20'],
    content: `# Speedrun Seeds

A good speedrun seed has a village, ruined portal, and stronghold all close to spawn.

## Ideal layout
Ruined portal at spawn → Nether → fortress → stronghold under or near the village.`,
  },
];

export const seedGuideBySlug = Object.fromEntries(
  seedGuides.map((g) => [g.slug, g])
);
