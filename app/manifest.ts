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
    // Chrome only offers "Install app" when the manifest has a 192px and a 512px PNG icon.
    // The maskable one has extra padding so Android's round/squircle masks don't crop the logo.
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Seed tools', short_name: 'Tools', url: '/tools' },
      { name: 'Community feed', short_name: 'Feed', url: '/feed' },
    ],
  };
}
