import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import './enhancements.css';
import { AuthProvider } from './components/AuthContext';
import { siteUrl } from './lib/seedGuides';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

/** NEXT_PUBLIC_SITE_URL if it is a valid URL, otherwise the default site URL. */
function resolveSiteUrl(): URL {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || siteUrl);
  } catch {
    return new URL(siteUrl);
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#3d2b1f',
};

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(),
  applicationName: 'SeedFinder AI',
  title: 'SeedFinder AI — Minecraft Seed Finder',
  description:
    'Find real Minecraft seeds with AI. Java + Bedrock, versions, coordinates, source websites, daily picks, favorites, and a creator community. Free to use.',
  keywords: ['Minecraft seed finder', 'Minecraft seeds', 'Java seeds', 'Bedrock seeds', 'Minecraft 1.21 seeds', 'AI seed finder'],
  icons: { apple: '/favicon.png' },
  openGraph: {
    siteName: 'SeedFinder AI',
    title: 'SeedFinder AI — Minecraft Seed Finder',
    description: 'Find real Minecraft seeds with AI — source-verified seeds, daily picks, favorites, creator feed.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'SeedFinder AI — Minecraft Seed Finder',
    description: 'Find real Minecraft seeds with AI — source-verified seeds, daily picks, favorites, creator feed.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
