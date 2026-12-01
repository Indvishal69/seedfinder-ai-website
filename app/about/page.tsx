import Navbar from '../components/Navbar';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About — SeedFinder AI',
  description: 'About SeedFinder AI: a free Minecraft seed finder with AI-powered search, source websites, and a creator community.',
};

export default function AboutPage() {
  return (
    <>
      <Navbar activeTab="about" />
      <section className="seo-section">
        <div className="seo-section-head">
          <span className="badge">ℹ️ About</span>
          <h1>About SeedFinder AI</h1>
          <p>SeedFinder AI helps Minecraft players find great seeds — villages, ancient cities, trial chambers, mansions, islands, and more — with source links, edition details, versions, and coordinates.</p>
        </div>
        <div className="policy-card">
          <h2>How it works</h2>
          <ul style={{ marginLeft: '24px', color: '#d0d0d0', lineHeight: 1.8 }}>
            <li>Describe the world you want (edition, version, structures, biomes).</li>
            <li>AI searches the web with sources and returns real seed numbers with coordinates.</li>
            <li>Save your favorites to your account and access them on any device.</li>
            <li>Use the free browser tools: seed decoder, distance calculator, random seed generator.</li>
          </ul>
          <h2>Community</h2>
          <p>Share your discoveries in the community feed, like and comment on other players' posts, and show off your best seeds.</p>
          <p className="footer-note">SeedFinder AI is not affiliated with Mojang Studios or Microsoft. Minecraft is a trademark of Mojang AB.</p>
        </div>
      </section>
    </>
  );
}
