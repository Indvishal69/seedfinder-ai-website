import Link from 'next/link';
import Navbar from './components/Navbar';

export default function NotFound() {
  return (
    <>
      <Navbar activeTab="none" />
      <main className="shell notfound">
        <div className="notfound-code" aria-hidden="true">404</div>
        <h1>This chunk hasn&apos;t generated yet</h1>
        <p>The page you are looking for doesn&apos;t exist or has moved. Try one of these instead:</p>
        <div className="notfound-links">
          <Link className="primary-btn" href="/">🔍 AI Seed Finder</Link>
          <Link className="secondary-btn" href="/tools">🛠️ Tools</Link>
          <Link className="secondary-btn" href="/seed-guides">📖 Seed guides</Link>
          <Link className="secondary-btn" href="/feed">🌍 Community feed</Link>
        </div>
      </main>
    </>
  );
}
