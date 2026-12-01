import Navbar from '../components/Navbar';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact — SeedFinder AI',
  description: 'Contact SeedFinder AI support.',
};

export default function ContactPage() {
  return (
    <>
      <Navbar activeTab="contact" />
      <section className="seo-section">
        <div className="seo-section-head">
          <span className="badge">✉️ Contact</span>
          <h1>Contact Us</h1>
          <p>Questions, seed suggestions, or feature requests? Get in touch.</p>
        </div>
        <div className="policy-card">
          <h2>Contact</h2>
          <p>Email: <a href="mailto:support@seedfinder-ai-website.example">support@seedfinder-ai-website.example</a></p>
          <p>Report bugs or suggest features through GitHub issues on the project repository.</p>
          <p>Not affiliated with Mojang or Microsoft.</p>
        </div>
      </section>
    </>
  );
}
