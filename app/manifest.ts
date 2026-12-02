import type { MetadataRoute } from 'next';

/* Web app manifest: lets players install SeedFinder AI to their home screen / desktop. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SeedFinder AI — Minecraft Seed Finder',
    short_name: 'SeedFinder',
    description: 'Find real Minecraft seeds with AI: Java + Bedrock, versions, coordinates and source links.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#3d2b1f',
    theme_color: '#3d2b1f',
    categories: ['games', 'utilities'],
    icons: [
      { src: '/favicon.png', sizes: '256x256', type: 'image/png', purpose: 'any' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Seed tools', short_name: 'Tools', url: '/tools' },
      { name: 'Community feed', short_name: 'Feed', url: '/feed' },
    ],
  };
}
