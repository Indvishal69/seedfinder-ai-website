import { seedGuideBySlug } from '../../lib/seedGuides';
import Navbar from '../../components/Navbar';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = seedGuideBySlug[slug];
  if (!guide) return { title: 'Guide not found' };
  return {
    title: `${guide.title} — SeedFinder AI`,
    description: guide.description,
  };
}

export default async function SeedGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = seedGuideBySlug[slug];
  if (!guide) notFound();

  return (
    <>
      <Navbar activeTab="seed-guides" />
      <section className="seo-section">
        <div className="seo-section-head">
          <span className="badge">📖 {guide.edition}</span>
          <h1>{guide.title}</h1>
          <p>{guide.description}</p>
        </div>
        <div style={{ whiteSpace: 'pre-line', lineHeight: 1.7, color: '#d0d0d0', fontFamily: 'var(--font-pixel-read)', fontSize: '1.4rem' }}>
          {guide.content}
        </div>
      </section>
    </>
  );
}
