import { seedGuides } from '../lib/seedGuides';
import Navbar from '../components/Navbar';
import Link from 'next/link';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Minecraft Seed Guides — SeedFinder AI',
  description: 'Guides for the best Minecraft seeds: villages, ancient cities, trial chambers, cherry groves, speedrun seeds, and more.',
};

export default function SeedGuidesPage() {
  return (
    <>
      <Navbar activeTab="seed-guides" />
      <section className="seo-section">
        <div className="seo-section-head">
          <span className="badge">📖 Minecraft seed guides</span>
          <h2>Seed Guides</h2>
          <p>Edition-specific guides with structure locations, biome tips, and coordinates for every major Minecraft seed category.</p>
        </div>
        <div className="seo-link-grid">
          {seedGuides.map((guide) => (
            <a key={guide.slug} href={`/seed-guides/${guide.slug}`} className="guide-card">
              <h3>{guide.title}</h3>
              <span className="meta">{guide.edition}</span>
              <span className="meta">{guide.versions.join(', ')}</span>
              <p>{guide.description}</p>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
