'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from './AuthContext';
import AuthModal from './AuthModal';
import UserMenu from './UserMenu';

export default function Navbar({ activeTab }: { activeTab?: string }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchUser, setSearchUser] = useState('');

  const tab = activeTab || (pathname === '/' ? 'finder' : pathname.replace('/', '') || 'finder');

  // Don't render the shared navbar on the main page since it has its own nav
  if (pathname === '/') return null;

  return (
    <>
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

      <nav className="top-nav" aria-label="Main navigation">
        <Link className="brand-lockup" href="/">
          <img src="/favicon.svg" alt="SeedFinder AI Logo" style={{ width: 32, height: 32, borderRadius: 6, imageRendering: 'pixelated', border: '1px solid var(--mc-text-blue)' }} />
          <span>SeedFinder<span className="brand-ai">AI</span></span>
        </Link>

        <button
          className="mobile-menu-btn"
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <span className={`hamburger ${mobileMenuOpen ? 'open' : ''}`} />
        </button>

        <div className={`nav-links ${mobileMenuOpen ? 'nav-open' : ''}`}>
          <Link href="/" className={tab === 'finder' ? 'active' : ''}>
            <span className="nav-icon">🔍</span> AI Finder
          </Link>
          <Link href="/feed" className={tab === 'feed' ? 'active' : ''}>
            <span className="nav-icon">🌍</span> Feed
          </Link>
          <Link href="/tools" className={tab === 'tools' ? 'active' : ''}>
            <span className="nav-icon">🛠️</span> Tools
          </Link>
          <Link href="/seed-guides" className={tab === 'seed-guides' ? 'active' : ''}>
            <span className="nav-icon">📖</span> Guides
          </Link>
          {user && (
            <>
              <button className="nav-create-post-btn" type="button" onClick={() => { window.location.href = '/feed?create=1'; }}>
                ➕ Create Post
              </button>
              <Link href={`/u/${encodeURIComponent(user.user_metadata?.user_name || user.id.slice(0, 8))}`}>
                <span className="nav-icon">👤</span> Profile
              </Link>
            </>
          )}
          <div style={{ position: 'relative', margin: '4px 0', width: '100%', maxWidth: '220px' }}>
            <input
              type="text"
              placeholder="🔍 Search Users..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              style={{ background: '#1e1e1e', color: '#fff', border: '2px solid #555', padding: '6px 12px', fontSize: '0.9rem', fontFamily: 'var(--font-sans)', width: '100%', borderRadius: '4px' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchUser.trim()) {
                  window.location.href = `/u/${searchUser.trim()}`;
                  setSearchUser('');
                }
              }}
            />
          </div>
        </div>

        <UserMenu onOpenAuth={() => setShowAuthModal(true)} />
      </nav>
    </>
  );
}
