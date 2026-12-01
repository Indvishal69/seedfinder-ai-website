import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from './components/AuthContext';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'SeedFinder AI — Minecraft Seed Finder',
  description:
    'Find real Minecraft seeds with AI. Java + Bedrock, versions, coordinates, source websites, daily picks, favorites, and a creator community. Free to use.',
  openGraph: {
    siteName: 'SeedFinder AI',
    title: 'SeedFinder AI — Minecraft Seed Finder',
    description: 'Find real Minecraft seeds with AI — source-verified seeds, daily picks, favorites, creator feed.',
    type: 'website',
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
