import Navbar from '../components/Navbar';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service — SeedFinder AI',
  description: 'SeedFinder AI terms of service.',
};

export default function TermsPage() {
  return (
    <>
      <Navbar activeTab="terms" />
      <section className="seo-section">
        <div className="seo-section-head">
          <span className="badge">📄 Terms</span>
          <h1>Terms of Service</h1>
          <p>Last updated: December 1, 2026</p>
        </div>
        <div className="policy-card">
          <p>Use of SeedFinder AI is free. Seeds are provided for informational purposes; always verify seeds in your Minecraft version before long-term play.</p>
          <p>Community content is posted by users. SeedFinder AI is not responsible for user-submitted seeds, posts, or external websites linked from seed cards.</p>
          <p>SeedFinder AI is not affiliated with Mojang Studios or Microsoft.</p>
        </div>
      </section>
    </>
  );
}
