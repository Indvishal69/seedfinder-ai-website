/* Starter seeds that ship with the site. Each one lists the public page it came from. */
import type { SeedResult } from './seedTypes';

export const PRELOADED_SEEDS: SeedResult[] = [
  {
    title: 'Quick Minecraft 1.21 Beginning',
    seed: '-6538244134311383951',
    edition: 'Java',
    version: '1.21',
    spawn: 'Desert spawn with a village nearby.',
    confidence: 'Preloaded',
    whyMatches: 'A strong starter seed with a village and quick trial chamber access.',
    features: [
      { name: 'Desert Village', type: 'Village', coordinates: 'X: 160 Z: 50', description: 'Village close to spawn.' },
      { name: 'Trial Chamber', type: 'Trial Chamber', coordinates: 'below/near village', description: 'Source describes quick trial chamber access.' }
    ],
    sources: [
      {
        title: '25 Best Minecraft 1.21 Seeds to Try (Java & Bedrock) - Beebom',
        website: 'beebom.com',
        url: 'https://beebom.com/best-minecraft-1-21-seeds/',
        evidence: 'Source lists Seed Code -6538244134311383951 for Java 1.21 with village coordinates.'
      }
    ],
    notes: 'Preloaded library seed. Verify in the listed version before long-term play.'
  },
  {
    title: 'Village in Ancient City Spawn',
    seed: '2422215857861955386',
    edition: 'Java',
    version: '1.20 - 1.21.11',
    spawn: 'Spawn coordinates around X: 19 Y: -50 Z: -7.',
    confidence: 'Preloaded',
    whyMatches: 'Village-focused Java seed with ancient city and multiple nearby structures listed by source.',
    features: [
      { name: 'Village #1', type: 'Village', coordinates: '179, -720', description: 'Plains village.' },
      { name: 'Village #2', type: 'Village', coordinates: '784, -272', description: 'Plains village.' },
      { name: 'Woodland Mansion', type: 'Mansion', coordinates: '495, 843', description: 'Mansion listed by source.' }
    ],
    sources: [
      {
        title: 'Village in ancient city spawn - WiseHosting',
        website: 'wisehosting.com',
        url: 'https://wisehosting.com/minecraft-seeds/village-in-ancient-city-spawn',
        evidence: 'Source lists Java seed 2422215857861955386 with 1.20-1.21.11 compatibility and coordinates.'
      }
    ],
    notes: 'Preloaded library seed. Verify coordinates in your exact version.'
  },
  {
    title: 'Isolated Village on an Ocean',
    seed: '-2621657933082943030',
    edition: 'Java',
    version: '1.20 - 1.21.11',
    spawn: 'Spawn coordinates around X: 5 Y: 63 Z: 3.',
    confidence: 'Preloaded',
    whyMatches: 'A Java ocean/village seed with multiple villages and stronghold details listed by source.',
    features: [
      { name: 'Taiga Village', type: 'Village', coordinates: '847, 97', description: 'Village listed by source.' },
      { name: 'Plains Village', type: 'Village', coordinates: '1184, 592', description: 'Village listed by source.' },
      { name: 'Stronghold', type: 'Stronghold', coordinates: '1636, -428', description: 'Stronghold listed by source.' }
    ],
    sources: [
      {
        title: 'Isolated village on an ocean - WiseHosting',
        website: 'wisehosting.com',
        url: 'https://wisehosting.com/minecraft-seeds/isolated-village-on-an-ocean',
        evidence: 'Source lists Java seed -2621657933082943030 with version compatibility and coordinates.'
      }
    ],
    notes: 'Preloaded library seed. Good for ocean/village searches.'
  },
  {
    title: 'Multiple Structures Spawn',
    seed: '-767300786513247025',
    edition: 'Java',
    version: '1.20 - 1.21.11',
    spawn: 'Spawn coordinates around X: 10 Y: 95 Z: 2.',
    confidence: 'Preloaded',
    whyMatches: 'A structure-heavy Java seed with villages, ancient cities, stronghold, and mansion.',
    features: [
      { name: 'Village #1', type: 'Village', coordinates: '79, 639', description: 'Plains village.' },
      { name: 'Ancient City #1', type: 'Ancient City', coordinates: '-232, -136', description: 'Ancient city listed by source.' },
      { name: 'Woodland Mansion', type: 'Mansion', coordinates: '-863, 1520', description: 'Mansion listed by source.' }
    ],
    sources: [
      {
        title: 'Multiple structures spawn - WiseHosting',
        website: 'wisehosting.com',
        url: 'https://wisehosting.com/minecraft-seeds/multiple-structures-spawn',
        evidence: 'Source lists Java seed -767300786513247025 with multiple structures and coordinates.'
      }
    ],
    notes: 'Preloaded library seed. Useful for structure-heavy searches.'
  },
  {
    title: 'Twin Islands: Badlands and Jungle',
    seed: '7850875',
    edition: 'Java / Bedrock terrain',
    version: '1.20',
    spawn: 'Large vertical islands around spawn.',
    confidence: 'Preloaded',
    whyMatches: 'Island seed with badlands and jungle island features listed by source.',
    features: [
      { name: 'Badlands Island', type: 'Biome / Island', coordinates: 'near spawn', description: 'Small badlands island topped with trees.' },
      { name: 'Jungle Island', type: 'Biome / Island', coordinates: 'near spawn', description: 'Larger jungle island near spawn.' }
    ],
    sources: [
      {
        title: 'The best Minecraft seeds in 2026 - PC Gamer',
        website: 'pcgamer.com',
        url: 'https://www.pcgamer.com/best-minecraft-seeds/',
        evidence: 'Source lists Seed 7850875 with version 1.20 and twin-island description.'
      }
    ],
    notes: 'Preloaded library seed. Verify exact structure placement in your edition.'
  },
  {
    title: 'Java & Bedrock Plains Village Hub',
    seed: '9137002542963915989',
    edition: 'Java / Bedrock',
    version: '1.21',
    spawn: 'Plains village near spawn.',
    confidence: 'Preloaded',
    whyMatches: 'Village-focused 1.21 seed listed for both Java and Bedrock.',
    features: [
      { name: 'Plains Village', type: 'Village', coordinates: 'near spawn', description: 'Village close to spawn according to source.' },
      { name: 'Trial Chambers', type: 'Trial Chamber', coordinates: 'nearby', description: 'Accessible trial chambers listed by source.' },
      { name: 'Ancient City', type: 'Ancient City', coordinates: 'nearby', description: 'Ancient city listed by source.' }
    ],
    sources: [
      {
        title: 'Minecraft Village Seeds - ExitLag',
        website: 'exitlag.com',
        url: 'https://www.exitlag.com/blog/minecraft-village-seeds/',
        evidence: 'Source lists Seed 9137002542963915989 for Java & Bedrock 1.21.'
      }
    ],
    notes: 'Preloaded library seed. Verify in-game before long-term play.'
  }
];
