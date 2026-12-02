import type { Metadata } from 'next';
import Navbar from '../components/Navbar';
import ToolsClient from './ToolsClient';

export const metadata: Metadata = {
  title: 'Minecraft Seed Tools — Seed Decoder, Distance & Nether Calculator',
  description:
    'Free Minecraft seed tools: convert a text seed into its Java numeric value, measure distance and direction between coordinates, convert Overworld to Nether coordinates, and generate random seeds.',
  keywords: [
    'minecraft seed decoder',
    'minecraft seed converter',
    'minecraft distance calculator',
    'nether coordinate calculator',
    'minecraft random seed generator',
    'text seed to number minecraft'
  ],
  alternates: { canonical: '/tools' },
  openGraph: {
    title: 'Minecraft Seed Tools — SeedFinder AI',
    description:
      'Decode text seeds, calculate coordinate distance and direction, convert Overworld ↔ Nether coordinates, and generate random Minecraft seeds.',
    url: '/tools',
    siteName: 'SeedFinder AI',
    type: 'website'
  }
};

export default function ToolsPage() {
  return (
    <>
      <Navbar activeTab="tools" />
      <ToolsClient />
    </>
  );
}
