import Navbar from '../components/Navbar';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — SeedFinder AI',
  description: 'SeedFinder AI privacy policy.',
};

export default function PrivacyPage() {
  return (
    <>
      <Navbar activeTab="privacy" />
      <section className="seo-section">
        <div className="seo-section-head">
          <span className="badge">🔒 Privacy</span>
          <h1>Privacy Policy</h1>
          <p>Last updated: December 1, 2026</p>
        </div>
        <div className="policy-card">
          <p>SeedFinder AI does not sell your personal data. We use Supabase for authentication; your email is stored by Supabase auth. Seed data you save (favorites, searches) is stored in your account and can be deleted by signing out or requesting account deletion.</p>
          <p>Public posts and comments in the community feed are visible to everyone. Do not share personal information in posts.</p>
          <p>Third-party ads may be served via Adsterra placeholders on this site.</p>
        </div>
      </section>
    </>
  );
}
