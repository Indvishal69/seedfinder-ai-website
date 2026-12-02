'use client';

import { Fragment, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AdsterraBannerAd, AdsterraNativeBannerAd, AdsterraSocialBar } from './components/AdsterraAds';
import { useAuth } from './components/AuthContext';
import AuthModal from './components/AuthModal';
import UserMenu from './components/UserMenu';
import DailySeeds from './components/DailySeeds';
import { saveUserFavorite, getUserFavoriteRows, removeUserFavorite, saveSearchHistory } from './lib/supabase';
import { POPULAR_TAGS } from './lib/tags';
import type { ApiResult, SeedResult } from './lib/seedTypes';
import { normalizeSources, seedTags, uniqueSeeds } from './lib/seedTypes';
import { PRELOADED_SEEDS } from './lib/preloadedSeeds';
import { copyToClipboard } from './lib/clipboard';
import ExportButtons from './components/ExportButtons';
import {
  LOOSE_MATCH,
  STRICT_MATCH,
  buildShareUrl,
  collectTags,
  filterSeeds,
  matchSeedsToQuery,
  parseShareParams,
  pickRandomSeed,
  pushRecentSearch,
  seedKey,
  sortSeeds,
  type EditionFilter,
  type LibrarySort,
  type SearchParams
} from './lib/seedLibrary';


const examples = [
  'Java 1.21 seed with a village near spawn, trial chamber nearby, and a beautiful mountain valley',
  'Bedrock seed for survival island with ocean monument, shipwreck, and village not too far away',
  'Java seed with ancient city under spawn and cherry grove near mountains',
  'Speedrun style seed with ruined portal, village, and stronghold coordinates',
  'Minecraft 1.21 seed with cherry grove, village, and trial chamber all within 500 blocks',
  'Best Java seed for building a medieval kingdom with nearby plains and river',
  'Bedrock 1.21 seed with mushroom island near spawn',
];

const SAVED_SEARCHES_KEY = 'seedfinder:saved-searches:v1';
const SAVED_SEEDS_KEY = 'seedfinder:saved-seeds:v1';
const RECENT_SEARCHES_KEY = 'seedfinder:recent-searches:v1';
const LIBRARY_PAGE_SIZE = 12;


type SavedSearch = {
  key: string;
  result: ApiResult;
};

/** A row of the user's `favorites` table: `id` is the row id, `seed` the saved seed. */
type FavoriteRow = { id: string; seed: SeedResult };

function makeLocalSearchKey(query: string, edition: string, version: string, count: string) {
  return JSON.stringify({
    query: query.toLowerCase().replace(/\s+/g, ' ').trim(),
    edition: edition.toLowerCase().trim(),
    version: version.toLowerCase().trim(),
    count
  });
}



function HomeContent() {
  const { user } = useAuth();
  const [query, setQuery] = useState(examples[0]);
  const [edition, setEdition] = useState('Any');
  const [version, setVersion] = useState('Latest stable');
  const [count, setCount] = useState('5');
  const [savedSeeds, setSavedSeeds] = useState<SeedResult[]>([]);
  const [globalSeeds, setGlobalSeeds] = useState<SeedResult[]>([]);
  const [globalLibraryReady, setGlobalLibraryReady] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedSeed, setCopiedSeed] = useState('');
  const [activeSeedTab, setActiveSeedTab] = useState<'preloaded' | 'saved'>('saved');
  const [activePageTab, setActivePageTab] = useState<'finder' | 'daily' | 'favorites' | 'other'>('finder');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [favoriteRows, setFavoriteRows] = useState<FavoriteRow[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [lastSearch, setLastSearch] = useState<SearchParams | null>(null);
  const [libText, setLibText] = useState('');
  const [libEdition, setLibEdition] = useState<EditionFilter>('all');
  const [libTag, setLibTag] = useState('');
  const [libSort, setLibSort] = useState<LibrarySort>('default');
  const [libVisible, setLibVisible] = useState(LIBRARY_PAGE_SIZE);
  const [toastMessage, setToastMessage] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const resultsRef = useRef<HTMLElement | null>(null);
  const autoRanRef = useRef(false);

  const allSources = useMemo(() => {
    const fromSeeds = result?.seeds?.flatMap((seed) => seed.sources || []) || [];
    return normalizeSources([...(result?.websitesUsed || []), ...fromSeeds, ...(result?.rawGroundingSources || [])]);
  }, [result]);

  const resultOptions = ['5', '10', '15', '20'];
  const librarySeeds = useMemo(() => uniqueSeeds([...PRELOADED_SEEDS, ...globalSeeds, ...savedSeeds]), [globalSeeds, savedSeeds]);
  const aiSavedSeeds = useMemo(() => uniqueSeeds([...globalSeeds, ...savedSeeds]), [globalSeeds, savedSeeds]);
  const activeLibrarySeeds = activeSeedTab === 'preloaded' ? PRELOADED_SEEDS : aiSavedSeeds;
  const favorites = useMemo(() => favoriteRows.map((row) => row.seed), [favoriteRows]);
  const libraryTags = useMemo(() => collectTags(activeLibrarySeeds, 12), [activeLibrarySeeds]);
  const visibleLibrarySeeds = useMemo(
    () => sortSeeds(filterSeeds(activeLibrarySeeds, { text: libText, edition: libEdition, tag: libTag }), libSort),
    [activeLibrarySeeds, libText, libEdition, libTag, libSort]
  );
  const libraryFiltersActive = Boolean(libText.trim() || libEdition !== 'all' || libTag);

  function showToast(message: string) {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 2500);
  }

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_SEEDS_KEY) || '[]') as SeedResult[];
      if (Array.isArray(saved)) setSavedSeeds(saved);
    } catch {
      setSavedSeeds([]);
    }

    try {
      const recent = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]');
      if (Array.isArray(recent)) {
        setRecentSearches(recent.filter((item): item is string => typeof item === 'string').slice(0, 8));
      }
    } catch {
      setRecentSearches([]);
    }

    fetch('/api/seed-library')
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data?.seeds)) setGlobalSeeds(data.seeds);
        setGlobalLibraryReady(Boolean(data?.configured));
      })
      .catch(() => setGlobalLibraryReady(false));
  }, []);

  // Load favorites when user logs in
  useEffect(() => {
    if (user) {
      loadFavoriteRows(user.id);
    } else {
      setFavoriteRows([]);
    }
  }, [user]);

  // A shared link (/?q=...) runs its search as soon as the page opens.
  useEffect(() => {
    if (autoRanRef.current) return;
    autoRanRef.current = true;
    const shared = parseShareParams(window.location.search);
    if (!shared) return;
    setQuery(shared.query);
    setEdition(shared.edition);
    setVersion(shared.version);
    setCount(shared.count);
    void runSearch(shared);
  }, []);

  async function loadFavoriteRows(userId: string) {
    try {
      const rows = await getUserFavoriteRows(userId);
      setFavoriteRows(
        rows
          .filter((row: any) => row?.id && row?.seed)
          .map((row: any) => ({ id: String(row.id), seed: row.seed as SeedResult }))
      );
    } catch {
      setFavoriteRows([]);
    }
  }

  function openFinder() {
    setActivePageTab('finder');
    setMobileMenuOpen(false);
    window.setTimeout(() => document.getElementById('finder')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  function openDaily() {
    setActivePageTab('daily');
    setMobileMenuOpen(false);
    window.setTimeout(() => document.getElementById('daily-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  function openFavorites() {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setActivePageTab('favorites');
    setMobileMenuOpen(false);
  }

  function openOtherSeeds() {
    setActivePageTab('other');
    setMobileMenuOpen(false);
    window.setTimeout(() => document.getElementById('seed-library')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  function openResults() {
    setActivePageTab('finder');
    setMobileMenuOpen(false);
    scrollToResults();
  }

  function loadSavedSearch(searchKey: string) {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_SEARCHES_KEY) || '[]') as SavedSearch[];
      return saved.find((item) => item.key === searchKey)?.result || null;
    } catch {
      return null;
    }
  }

  function saveAiResult(searchKey: string, data: ApiResult) {
    try {
      const stored = JSON.parse(localStorage.getItem(SAVED_SEEDS_KEY) || '[]');
      const nextSeeds = uniqueSeeds([...(data.seeds || []), ...(Array.isArray(stored) ? stored : [])]).slice(0, 80);
      setSavedSeeds(nextSeeds);
      setGlobalSeeds((current) => uniqueSeeds([...(data.seeds || []), ...current]).slice(0, 120));
      localStorage.setItem(SAVED_SEEDS_KEY, JSON.stringify(nextSeeds));

      const savedSearches = JSON.parse(localStorage.getItem(SAVED_SEARCHES_KEY) || '[]') as SavedSearch[];
      const nextSearches = [{ key: searchKey, result: data }, ...savedSearches.filter((item) => item.key !== searchKey)].slice(0, 40);
      localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(nextSearches));
    } catch {
      // Browser storage can be blocked; the app should still work.
    }
  }

  /** Saved seeds that fit a search. `strict` = good enough to answer without asking the AI. */
  function findLibraryMatches(strict: boolean, searchText: string, resultCount: string) {
    return matchSeedsToQuery(librarySeeds, searchText, strict ? STRICT_MATCH : LOOSE_MATCH, Number(resultCount) || 5);
  }

  function scrollToResults() {
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  async function addToFavorites(seed: SeedResult) {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (favoriteRows.some((row) => seedKey(row.seed) === seedKey(seed))) {
      showToast('❤️ Already in your favorites');
      return;
    }
    try {
      await saveUserFavorite(user.id, seed as Record<string, unknown>);
      await loadFavoriteRows(user.id);
      showToast('❤️ Added to favorites!');
    } catch {
      showToast('Failed to save favorite');
    }
  }

  async function removeFromFavorites(rowId: string) {
    if (!user) return;
    try {
      await removeUserFavorite(rowId);
      await loadFavoriteRows(user.id);
      showToast('Removed from favorites');
    } catch {
      showToast('Failed to remove favorite');
    }
  }

  function rememberSearch(text: string) {
    setRecentSearches((current) => {
      const next = pushRecentSearch(current, text);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // Storage can be blocked; recent searches just will not persist.
      }
      return next;
    });
  }

  function clearRecentSearches() {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // ignore
    }
  }

  async function shareResults() {
    if (!lastSearch) return;
    const url = buildShareUrl(window.location.origin, lastSearch);
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'SeedFinder AI — Minecraft seeds', text: `Minecraft seeds for: ${lastSearch.query}`, url });
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return; // share sheet closed
    }
    showToast((await copyToClipboard(url)) ? '🔗 Link copied — opening it runs this search' : 'Could not copy the link');
  }

  function switchSeedTab(tab: 'preloaded' | 'saved') {
    setActiveSeedTab(tab);
    setLibTag('');
    setLibVisible(LIBRARY_PAGE_SIZE);
  }

  function clearLibraryFilters() {
    setLibText('');
    setLibEdition('all');
    setLibTag('');
    setLibSort('default');
    setLibVisible(LIBRARY_PAGE_SIZE);
  }

  function surpriseMe() {
    const pick = pickRandomSeed(activeLibrarySeeds);
    if (!pick?.seed) return;
    setLibText(pick.seed);
    setLibEdition('all');
    setLibTag('');
    setLibSort('default');
    setLibVisible(LIBRARY_PAGE_SIZE);
    showToast('🎲 Random seed picked — clear the search to see them all');
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void runSearch({ query, edition, version, count });
  }

  async function runSearch(params: SearchParams) {
    const { query: searchText, edition: searchEdition, version: searchVersion, count: searchCount } = params;
    setError('');
    setResult(null);

    if (searchText.trim().length < 8) {
      setError('Please describe the seed you want in a little more detail.');
      return;
    }

    setActivePageTab('finder');
    setLastSearch(params);
    rememberSearch(searchText);

    // Save search history for logged-in users
    if (user) {
      saveSearchHistory(user.id, searchText).catch(() => {});
    }

    const searchKey = makeLocalSearchKey(searchText, searchEdition, searchVersion, searchCount);
    const savedSearch = loadSavedSearch(searchKey);
    if (savedSearch) {
      setResult({ ...savedSearch, cached: true, provider: 'saved-browser-library' });
      scrollToResults();
      return;
    }

    const exactLibraryMatches = findLibraryMatches(true, searchText, searchCount);
    if (exactLibraryMatches.length) {
      setResult({
        query: searchText,
        generatedAt: new Date().toISOString(),
        disclaimer: 'Returned from your saved seed library. Verify seeds in the listed Minecraft version.',
        seeds: exactLibraryMatches,
        websitesUsed: normalizeSources(exactLibraryMatches.flatMap((seed) => seed.sources || [])),
        rawGroundingSources: [],
        provider: 'saved-seed-library',
        cached: true
      });
      scrollToResults();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/find-seeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchText, edition: searchEdition, version: searchVersion, count: Number(searchCount) })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'Something went wrong while searching.');
      }

      setResult(data);
      saveAiResult(searchKey, data);
      scrollToResults();
    } catch (err) {
      const fallbackSeeds = findLibraryMatches(false, searchText, searchCount);
      const message = err instanceof Error ? err.message : 'Something went wrong while searching.';

      if (fallbackSeeds.length) {
        setResult({
          query: searchText,
          generatedAt: new Date().toISOString(),
          disclaimer: 'Google AI is busy, so these matching seeds are shown from Other Seeds. Try AI search again in a few seconds.',
          seeds: fallbackSeeds,
          websitesUsed: normalizeSources(fallbackSeeds.flatMap((seed) => seed.sources || [])),
          rawGroundingSources: [],
          provider: 'other-seeds-fallback',
          cached: true
        });
        setError('');
        scrollToResults();
      } else {
        setError(message.includes('quota') || message.includes('busy') ? 'Google AI is busy right now. Try again in 30 seconds or open Other Seeds.' : message);
      }
    } finally {
      setLoading(false);
    }
  }

  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'SeedFinder AI — Minecraft Seed Finder',
    applicationCategory: 'GameApplication',
    operatingSystem: 'Web',
    description: 'Find real Minecraft seeds with AI, source websites, Java/Bedrock edition details, versions, and coordinates.',
    url: 'https://seedfinder-ai-website.vercel.app',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  };

  async function copySeed(seed?: string) {
    if (!seed) return;
    if (!(await copyToClipboard(seed))) {
      showToast('Could not copy — select the seed and copy it manually');
      return;
    }
    setCopiedSeed(seed);
    showToast('📋 Seed copied!');
    setTimeout(() => setCopiedSeed(''), 1400);
  }

  return (
    <main className="shell">
      <AdsterraSocialBar />

      {/* Toast notification */}
      {toastMessage && (
        <div className="toast-notification">
          {toastMessage}
        </div>
      )}

      {/* Auth modal */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

      {/* Modern Nav */}
      <nav className="top-nav" aria-label="Main navigation">
        <a className="brand-lockup" href="#finder">
          <img src="/favicon.svg" alt="SeedFinder AI Logo" style={{ width: 34, height: 34, borderRadius: 6, imageRendering: 'pixelated', border: '1px solid var(--mc-text-blue)' }} />
          <span>SeedFinder<span className="brand-ai">AI</span></span>
        </a>

        <button
          className="mobile-menu-btn"
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <span className={`hamburger ${mobileMenuOpen ? 'open' : ''}`} />
        </button>

        <div className={`nav-links ${mobileMenuOpen ? 'nav-open' : ''}`}>
          <button className={activePageTab === 'finder' ? 'active' : ''} type="button" onClick={openFinder}>
            <span className="nav-icon">🔍</span> AI Finder
          </button>
          <button className={activePageTab === 'daily' ? 'active' : ''} type="button" onClick={openDaily}>
            <span className="nav-icon">🎯</span> Daily
          </button>
          <a href="/feed">
            <span className="nav-icon">🌍</span> Feed
          </a>
          <button 
            type="button" 
            className="nav-create-post-btn"
            onClick={() => {
              if (!user) {
                showToast('🔑 Please sign in to create your first post!');
                setShowAuthModal(true);
              } else {
                window.location.href = '/feed?create=1';
              }
            }}
          >
            <span>➕</span> Create Post
          </button>
          <button type="button" onClick={openResults}>
            <span className="nav-icon">📊</span> Results
          </button>
          <button className={activePageTab === 'favorites' ? 'active' : ''} type="button" onClick={openFavorites}>
            <span className="nav-icon">❤️</span> Favorites
          </button>
          <button className={activePageTab === 'other' ? 'active' : ''} type="button" onClick={openOtherSeeds}>
            <span className="nav-icon">💾</span> Library
          </button>
          <a href="/seed-guides">
            <span className="nav-icon">📖</span> Guides
          </a>
          <a href="/tools">
            <span className="nav-icon">🛠️</span> Tools
          </a>
          
          <div style={{ position: 'relative', margin: '4px 0', width: '100%', maxWidth: '220px' }}>
            <input 
              type="text" 
              placeholder="🔍 Search Users..." 
              style={{ background: '#1e1e1e', color: '#fff', border: '2px solid #555', padding: '6px 12px', fontSize: '0.9rem', fontFamily: 'var(--font-sans)', width: '100%', borderRadius: '4px' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim() !== '') {
                  window.location.href = `/u/${(e.target as HTMLInputElement).value.trim()}`;
                }
              }}
            />
          </div>
        </div>

        <UserMenu onOpenAuth={() => setShowAuthModal(true)} />
      </nav>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }} />

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-inner">
          <div>
            <div className="badge-row">
              <span className="badge">🌐 Web sourced</span>
              <span className="badge">🔐 Server-side API key</span>
              <span className="badge">⛏️ Java + Bedrock</span>
              <span className="badge badge-new">✨ Daily Seeds</span>
            </div>
            <h1>
              AI Minecraft <span>Seed Finder</span>
            </h1>
            <p>
              Find real Minecraft seeds with source links, Java/Bedrock details, version info, and coordinates.
              Sign in to save favorites, get daily picks, and track your search history.
            </p>
            <div className="hero-cta-row">
              <button className="hero-cta" type="button" onClick={openFinder}>
                Start Finding Seeds
              </button>
              <button
                className="hero-cta-post"
                type="button"
                onClick={() => {
                  if (!user) {
                    showToast('🔑 Please sign in to create your first post!');
                    setShowAuthModal(true);
                  } else {
                    window.location.href = '/feed?create=1';
                  }
                }}
              >
                ✨ Create Your First Post
              </button>
              {!user && (
                <button className="hero-cta-secondary" type="button" onClick={() => setShowAuthModal(true)}>
                  Sign Up Free
                </button>
              )}
            </div>
          </div>

          <div className="process-card" aria-label="How the seed finder works">
            <div className="process-card-head">
              <span>Live workflow</span>
              <strong>Verified seed search</strong>
            </div>
            <ol className="process-list">
              <li><span>1</span><div><strong>Describe</strong><p>Write the world style, edition, version, and structures.</p></div></li>
              <li><span>2</span><div><strong>AI Searches</strong><p>Gemini checks public web with Google Search grounding.</p></div></li>
              <li><span>3</span><div><strong>Save & Reuse</strong><p>Save seeds to favorites and access them anytime.</p></div></li>
            </ol>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="pro-stats" aria-label="Website features">
        <div><strong>🔍 AI Search</strong><span>Gemini grounded sources</span></div>
        <div><strong>✅ Verified</strong><span>404/dead sources filtered</span></div>
        <div><strong>🎯 Daily Picks</strong><span>Fresh seeds every day</span></div>
        <div><strong>❤️ Favorites</strong><span>Save with your account</span></div>
      </section>

      {/* Community "Create Your First Post" Showcase Banner */}
      <section className="community-create-banner" aria-label="Create your first post">
        <div className="community-banner-content">
          <div className="community-banner-left">
            <div className="community-badge-tag">
              <span className="live-dot" /> 🎮 MINECRAFT COMMUNITY HUB
            </div>
            <h2>Share Your World — <span>Create Your First Post!</span></h2>
            <p>
              Found an incredible seed, discovered a rare structure, or built an epic SMP base?
              Share your screenshots, coordinates, and adventure with fellow Minecrafters.
              Get likes, comments, and followers!
            </p>
            <div className="community-perks">
              <span>📸 Post Screenshots</span>
              <span>🗺️ Attach Coordinates</span>
              <span>🏷️ 100+ Minecraft Tags</span>
              <span>💬 Live Comments</span>
              <span>🔴 Follow Creators</span>
            </div>
          </div>
          <div className="community-banner-actions">
            <button
              className="btn-create-post-large"
              type="button"
              onClick={() => {
                if (!user) {
                  showToast('🔑 Please sign in to create your first post!');
                  setShowAuthModal(true);
                } else {
                  window.location.href = '/feed?create=1';
                }
              }}
            >
              ➕ CREATE YOUR FIRST POST
            </button>
            <a href="/feed" className="btn-browse-feed-large">
              🌍 Browse Community Feed
            </a>
          </div>
        </div>
      </section>

      {/* Daily Seeds Section */}
      {activePageTab === 'daily' && (
        <div id="daily-section">
          <DailySeeds onCopySeed={(seed) => showToast(`📋 Seed ${seed} copied!`)} />
        </div>
      )}

      {/* Favorites Section */}
      {activePageTab === 'favorites' && user && (
        <section className="favorites-section" id="favorites">
          <div className="seo-section-head">
            <span className="badge">❤️ My Favorites</span>
            <h2>Saved Seeds</h2>
            <p>Your personal collection of favorite Minecraft seeds. Sign in on any device to access them.</p>
          </div>

          {favoriteRows.length > 0 && (
            <div className="result-actions">
              <ExportButtons seeds={favorites} filename="seedfinder-favorites" onDone={showToast} />
            </div>
          )}

          {favoriteRows.length > 0 ? (
            <div className="seed-grid">
              {favoriteRows.map(({ id: rowId, seed }, index) => (
                <article className="seed-card" key={`fav-${rowId}`}>
                  <div className="seed-top">
                    <h3>{seed.title || `Seed ${index + 1}`}</h3>
                    <button
                      className="fav-remove-btn"
                      type="button"
                      onClick={() => removeFromFavorites(rowId)}
                      title="Remove from favorites"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="meta-row">
                    <span className="meta">{seed.edition || 'Edition unknown'}</span>
                    <span className="meta">{seed.version || 'Version unknown'}</span>
                  </div>
                  <div className="seed-box">
                    <div className="seed-value">{seed.seed || 'No seed'}</div>
                    <button className="copy-btn" type="button" onClick={() => copySeed(seed.seed)}>
                      {copiedSeed === seed.seed ? '✓' : '📋'}
                    </button>
                    {seed.seed && (
                      <a
                        href={`/feed?shareSeed=${encodeURIComponent(seed.seed)}&title=${encodeURIComponent(seed.title || 'Minecraft Favorite Seed')}&desc=${encodeURIComponent(seed.whyMatches || '')}`}
                        className="copy-btn"
                        style={{ textDecoration: 'none', background: '#1c2833', color: '#4dedf4', border: '1px solid var(--mc-text-blue)' }}
                        title="Share seed to Minecraft Hub Feed"
                      >
                        📤 Share
                      </a>
                    )}
                  </div>
                  {seed.whyMatches && <p className="fav-description">{seed.whyMatches}</p>}
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-card">
              No favorites yet! Search for seeds and tap ❤️ to save them here.
            </div>
          )}
        </section>
      )}

      {/* AI Finder Section */}
      {activePageTab === 'finder' && (
        <>
      <div className="responsive-ad-stack top-ad">
        <AdsterraBannerAd size="728x90" label="Top advertisement" className="desktop-ad" />
        <AdsterraBannerAd size="320x50" label="Top advertisement" className="mobile-ad" />
      </div>

      <section className="search-panel" id="finder">
        <form className="form-card" onSubmit={submit}>
          <label htmlFor="query">Step 1 — Describe your Minecraft seed</label>
          <textarea
            id="query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) {
                e.preventDefault();
                void runSearch({ query, edition, version, count });
              }
            }}
            placeholder="Example: Java 1.21 village near spawn with trial chamber, cherry grove, and coordinates..."
          />

          {recentSearches.length > 0 && (
            <div className="recent-searches" aria-label="Recent searches">
              <span className="recent-label">🕘 Recent:</span>
              {recentSearches.slice(0, 5).map((item) => (
                <button key={item} type="button" className="chip-btn" title={item} onClick={() => setQuery(item)}>
                  {item.length > 42 ? `${item.slice(0, 42)}…` : item}
                </button>
              ))}
              <button type="button" className="chip-link" onClick={clearRecentSearches}>Clear</button>
            </div>
          )}

          {/* Quick 100+ Minecraft Tags */}
          <div style={{ margin: '8px 0 16px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ fontSize: '0.95rem', color: 'var(--mc-text-yellow)', fontWeight: 'bold' }}>🔥 100+ Tags:</span>
              <span style={{ fontSize: '0.85rem', color: '#888' }}>Click any tag to auto-add to your seed search:</span>
            </div>
            <div style={{ 
              display: 'flex', 
              gap: '6px', 
              overflowX: 'auto', 
              paddingBottom: '8px', 
              scrollbarWidth: 'thin' 
            }}>
              {POPULAR_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    const tagDesc = tag.replace(/([A-Z])/g, ' $1').trim();
                    setQuery((prev) => {
                      if (!prev.trim()) return `Minecraft seed with ${tagDesc}`;
                      if (prev.toLowerCase().includes(tagDesc.toLowerCase())) return prev;
                      return `${prev.trim()}, ${tagDesc}`;
                    });
                    showToast(`Added #${tag} to search!`);
                  }}
                  style={{
                    background: '#202020',
                    color: '#4dedf4',
                    border: '1px solid #3d3d3d',
                    padding: '4px 10px',
                    fontSize: '0.9rem',
                    fontFamily: 'var(--font-pixel-read)',
                    borderRadius: '2px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s'
                  }}
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>

          <div className="controls">
            <div className="field">
              <label htmlFor="edition">Edition</label>
              <select id="edition" value={edition} onChange={(e) => setEdition(e.target.value)}>
                <option>Any</option>
                <option>Java</option>
                <option>Bedrock</option>
              </select>
              <small>Choose Java, Bedrock, or let AI decide.</small>
            </div>

            <div className="field">
              <label htmlFor="version">Version</label>
              <input
                id="version"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.21, 1.20, Latest stable..."
              />
              <small>Write exact version if needed.</small>
            </div>

            <div className="field">
              <label htmlFor="count">Results</label>
              <select id="count" value={count} onChange={(e) => setCount(e.target.value)}>
                {resultOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <small>Fewer results = faster + less API usage.</small>
            </div>
          </div>

          <div className="action-row">
            <button className="primary-btn" disabled={loading} type="submit">
              {loading ? <><span className="loader" /> Searching real seeds...</> : '⚡ Find Real Seeds'}
            </button>
            <button
              className="secondary-btn"
              disabled={loading}
              type="button"
              onClick={() => setQuery(examples[Math.floor(Math.random() * examples.length)])}
            >
              🎲 Try example
            </button>
            <span className="helper-text">For fastest results choose 5 seeds. If AI is busy, matching Other Seeds will appear instantly. Tip: press Ctrl+Enter to search.</span>
          </div>
        </form>

        <div className="mobile-search-ad">
          <AdsterraBannerAd size="320x50" label="Mobile advertisement" />
        </div>

        <aside className="tips-card">
          <AdsterraBannerAd size="300x250" label="Sidebar advertisement" className="sidebar-ad" />

          <h2>💡 Tips for better results</h2>
          <ul>
            <li>Choose Java, Bedrock, or Any.</li>
            <li>Write the Minecraft version if you know it.</li>
            <li>Add must-have places like village, mansion, trial chamber, or island.</li>
            <li>Sign in to save favorites and access them from any device.</li>
            <li>Check Daily Picks for fresh seeds without using API.</li>
          </ul>
          <div className="status-strip">
            <strong>🟢 System Status</strong><br/>
            Gemini Google Search active. Seeds are cached for instant re-use. API keys auto-rotate when rate limited.
          </div>
        </aside>
      </section>

      <section className="results-wrap" id="results" ref={resultsRef} aria-live="polite">
        {error && <div className="error-card">⚠️ {error}</div>}

        {!error && !result && !loading && (
          <div className="empty-card">
            <div className="empty-illustration">🌎</div>
            <h3>Ready to explore</h3>
            <p>Results will appear here with seed numbers, edition, version, coordinates, and the website each seed came from.</p>
          </div>
        )}

        {result && (
          <div className="results-card">
            <div className="results-header">
              <div>
                <h2>🎉 Found seeds</h2>
                <div className="query-pill" title={result.query}>Query: {result.query}</div>
              </div>
              <div className="results-header-pills">
                <div className="query-pill">{result.cached ? '💾 Cached' : '🤖 AI Generated'}</div>
                <div className="query-pill">📅 {new Date(result.generatedAt).toLocaleString()}</div>
              </div>
            </div>

            <div className="result-actions">
              <button type="button" className="chip-btn" disabled={!lastSearch} onClick={shareResults}>
                🔗 Share results
              </button>
              <ExportButtons seeds={result.seeds || []} filename="seedfinder-results" onDone={showToast} />
            </div>

            {result.disclaimer && <p className="notice">{result.disclaimer}</p>}

            <AdsterraNativeBannerAd label="Sponsored Minecraft picks" className="results-ad" />

            <div className="seed-grid">
              {result.seeds?.map((seed, index) => (
                <article className="seed-card" key={`${seed.seed || 'seed'}-${index}`}>
                  <div className="seed-top">
                    <h3>{seed.title || `Seed ${index + 1}`}</h3>
                    <div className="seed-top-actions">
                      <button
                        className="fav-btn"
                        type="button"
                        onClick={() => addToFavorites(seed)}
                        title="Add to favorites"
                      >
                        ❤️
                      </button>
                      <span className="confidence">{seed.confidence || 'Check source'}</span>
                    </div>
                  </div>

                  <div className="meta-row">
                    <span className="meta">{seed.edition || 'Edition unknown'}</span>
                    <span className="meta">{seed.version || 'Version unknown'}</span>
                    {seed.spawn && <span className="meta">📍 {seed.spawn}</span>}
                  </div>

                  {!!seedTags(seed).length && (
                    <div className="tag-row">
                      {seedTags(seed).map((tag) => <span className="tag-chip" key={tag}>{tag}</span>)}
                    </div>
                  )}

                  <div className="seed-box">
                    <div className="seed-value">{seed.seed || 'Seed not shown by source'}</div>
                    <button className="copy-btn" type="button" onClick={() => copySeed(seed.seed)}>
                      {copiedSeed === seed.seed ? '✓ Copied' : '📋 Copy'}
                    </button>
                    {seed.seed && (
                      <a
                        href={`/feed?shareSeed=${encodeURIComponent(seed.seed)}&title=${encodeURIComponent(seed.title || 'Discovered Minecraft Seed')}&desc=${encodeURIComponent(seed.whyMatches || seed.spawn || '')}`}
                        className="copy-btn"
                        style={{ textDecoration: 'none', background: '#1c2833', color: '#4dedf4', border: '1px solid var(--mc-text-blue)' }}
                        title="Share this seed to Minecraft Hub Social Feed"
                      >
                        📤 Share to Feed
                      </a>
                    )}
                  </div>

                  {seed.whyMatches && (
                    <div className="card-section">
                      <h4>💡 Why this matches</h4>
                      <p>{seed.whyMatches}</p>
                    </div>
                  )}

                  {!!seed.features?.length && (
                    <div className="card-section">
                      <h4>📍 What is where</h4>
                      <ul className="feature-list">
                        {seed.features.map((feature, featureIndex) => (
                          <li className="feature-item" key={`${feature.name}-${featureIndex}`}>
                            <div className="feature-title">
                              <span>{feature.name || feature.type || 'Location'}</span>
                              {feature.coordinates && <span className="coords">{feature.coordinates}</span>}
                            </div>
                            {feature.description && <p>{feature.description}</p>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {!!seed.sources?.length && (
                    <div className="card-section">
                      <h4>🔗 Seed source</h4>
                      <ul className="source-list">
                        {normalizeSources(seed.sources).map((source, sourceIndex) => (
                          <li className="source-item" key={`${source.url || source.title}-${sourceIndex}`}>
                            {source.url ? (
                              <a href={source.url} target="_blank" rel="noreferrer">{source.title || source.website || source.url}</a>
                            ) : (
                              <strong>{source.title || source.website || 'Source listed by AI'}</strong>
                            )}
                            {source.evidence && <p>{source.evidence}</p>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {seed.notes && (
                    <div className="card-section">
                      <h4>📝 Notes</h4>
                      <p>{seed.notes}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>

            {!!allSources.length && (
              <div className="all-sources">
                <h3>🌐 Websites used</h3>
                <ol>
                  {allSources.map((source, index) => (
                    <li key={`${source.url || source.title}-${index}`}>
                      {source.url ? (
                        <a href={source.url} target="_blank" rel="noreferrer">{source.title || source.website || source.url}</a>
                      ) : (
                        <span>{source.title || source.website || 'Unnamed source'}</span>
                      )}
                      {source.evidence ? ` — ${source.evidence}` : ''}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </section>

        </>
      )}

      {activePageTab === 'other' && (
      <section className="seed-library-section seed-tabs-section" id="seed-library">
        <div className="seo-section-head">
          <span className="badge">💾 Seed library</span>
          <h2>Seed Library</h2>
          <p>
            Use the tabs below: Other Seeds shows seeds discovered from searches, and Built-in Seeds shows ready-to-copy starter picks.
            {globalLibraryReady ? ' Global database is connected, so other players can see newly found seeds too.' : ' Global database is not connected yet, so this browser saves local seeds only.'}
          </p>
        </div>

        <div className="seed-tabs" role="tablist" aria-label="Seed library tabs">
          <button
            className={`seed-tab ${activeSeedTab === 'saved' ? 'active' : ''}`}
            type="button"
            role="tab"
            aria-selected={activeSeedTab === 'saved'}
            onClick={() => switchSeedTab('saved')}
          >
            🌍 Other Seeds <span>{aiSavedSeeds.length}</span>
          </button>
          <button
            className={`seed-tab ${activeSeedTab === 'preloaded' ? 'active' : ''}`}
            type="button"
            role="tab"
            aria-selected={activeSeedTab === 'preloaded'}
            onClick={() => switchSeedTab('preloaded')}
          >
            📦 Built-in Seeds <span>{PRELOADED_SEEDS.length}</span>
          </button>
        </div>

        {activeSeedTab === 'saved' && (
          <AdsterraNativeBannerAd label="Other seeds advertisement" className="results-ad library-ad" />
        )}

        {activeLibrarySeeds.length > 0 && (
          <div className="library-controls">
            <div className="library-toolbar">
              <input
                type="search"
                className="library-search"
                placeholder="Search seeds, structures, biomes…"
                aria-label="Search the seed library"
                value={libText}
                onChange={(e) => {
                  setLibText(e.target.value);
                  setLibVisible(LIBRARY_PAGE_SIZE);
                }}
              />
              <select
                aria-label="Filter by edition"
                value={libEdition}
                onChange={(e) => {
                  setLibEdition(e.target.value as EditionFilter);
                  setLibVisible(LIBRARY_PAGE_SIZE);
                }}
              >
                <option value="all">All editions</option>
                <option value="java">Java</option>
                <option value="bedrock">Bedrock</option>
              </select>
              <select aria-label="Sort seeds" value={libSort} onChange={(e) => setLibSort(e.target.value as LibrarySort)}>
                <option value="default">Default order</option>
                <option value="version">Newest Minecraft version</option>
                <option value="a-z">A–Z</option>
              </select>
              <button type="button" className="chip-btn" onClick={surpriseMe}>🎲 Surprise me</button>
            </div>

            {libraryTags.length > 0 && (
              <div className="library-tags" role="group" aria-label="Filter by tag">
                {libraryTags.map((tag) => {
                  const selected = libTag.toLowerCase() === tag.toLowerCase();
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`chip-btn ${selected ? 'active' : ''}`}
                      aria-pressed={selected}
                      onClick={() => {
                        setLibTag(selected ? '' : tag);
                        setLibVisible(LIBRARY_PAGE_SIZE);
                      }}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="library-count" aria-live="polite">
              <span>
                Showing {Math.min(libVisible, visibleLibrarySeeds.length)} of {visibleLibrarySeeds.length} seed
                {visibleLibrarySeeds.length === 1 ? '' : 's'}
              </span>
              {libraryFiltersActive && (
                <button type="button" className="chip-link" onClick={clearLibraryFilters}>Clear filters</button>
              )}
              <ExportButtons seeds={visibleLibrarySeeds} filename="seedfinder-library" onDone={showToast} />
            </div>
          </div>
        )}

        {visibleLibrarySeeds.length ? (
          <div className="library-grid detailed-library-grid">
            {visibleLibrarySeeds.slice(0, libVisible).map((seed, index) => (
              <Fragment key={`${activeSeedTab}-${seed.seed}-${index}`}>
                <article className="library-card detailed-library-card">
                  <div className="seed-top">
                    <h3>{seed.title || (activeSeedTab === 'saved' ? 'Saved seed' : 'Preloaded seed')}</h3>
                    <div className="seed-top-actions">
                      <button className="fav-btn" type="button" onClick={() => addToFavorites(seed)} title="Add to favorites">❤️</button>
                      <span className="confidence">{seed.confidence || (activeSeedTab === 'saved' ? 'Saved' : 'Preloaded')}</span>
                    </div>
                  </div>
                  <div className="seed-value small">{seed.seed}</div>
                  <div className="meta-row">
                    <span className="meta">{seed.edition}</span>
                    <span className="meta">{seed.version}</span>
                    {seed.spawn && <span className="meta">📍 {seed.spawn}</span>}
                  </div>
                  {!!seedTags(seed).length && (
                    <div className="tag-row compact">
                      {seedTags(seed).map((tag) => <span className="tag-chip" key={tag}>{tag}</span>)}
                    </div>
                  )}

                  {seed.whyMatches && (
                    <div className="library-detail-block">
                      <h4>Why this seed</h4>
                      <p>{seed.whyMatches}</p>
                    </div>
                  )}

                  {!!seed.features?.length && (
                    <div className="library-detail-block">
                      <h4>What is where</h4>
                      <ul className="library-feature-list">
                        {seed.features.slice(0, 6).map((feature, featureIndex) => (
                          <li key={`${feature.name || feature.type}-${featureIndex}`}>
                            <strong>{feature.name || feature.type || 'Location'}</strong>
                            {feature.coordinates && <span>{feature.coordinates}</span>}
                            {feature.description && <p>{feature.description}</p>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {!!seed.sources?.length && (
                    <div className="library-detail-block">
                      <h4>Sources</h4>
                      <ul className="library-source-list">
                        {normalizeSources(seed.sources).slice(0, 3).map((source, sourceIndex) => (
                          <li key={`${source.url || source.title}-${sourceIndex}`}>
                            {source.url ? (
                              <a href={source.url} target="_blank" rel="noreferrer">
                                {source.title || source.website || 'Open source'}
                              </a>
                            ) : (
                              <strong>{source.title || source.website || 'Source'}</strong>
                            )}
                            {source.evidence && <p>{source.evidence}</p>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {seed.notes && (
                    <div className="library-detail-block">
                      <h4>Notes</h4>
                      <p>{seed.notes}</p>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button className="secondary-btn library-copy" style={{ flex: 1, margin: 0 }} type="button" onClick={() => copySeed(seed.seed)}>
                      {copiedSeed === seed.seed ? '✓ Copied' : '📋 Copy seed'}
                    </button>
                    {seed.seed && (
                      <a
                        href={`/feed?shareSeed=${encodeURIComponent(seed.seed)}&title=${encodeURIComponent(seed.title || 'Minecraft Library Seed')}&desc=${encodeURIComponent(seed.whyMatches || seed.spawn || '')}`}
                        className="secondary-btn"
                        style={{ textDecoration: 'none', padding: '6px 12px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', background: '#1c2833', color: '#4dedf4', border: '1px solid var(--mc-text-blue)' }}
                        title="Share this seed to Feed"
                      >
                        📤 Share
                      </a>
                    )}
                  </div>
                </article>

                {activeSeedTab === 'saved' && (index + 1) % 3 === 0 && (
                  <div className="library-inline-ad">
                    <AdsterraNativeBannerAd label="Other seeds in-feed advertisement" className="results-ad library-ad" />
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        ) : (
          <div className="empty-card library-empty">
            {activeLibrarySeeds.length
              ? 'No seeds match these filters. Try clearing the search or the tag.'
              : 'No other seeds yet. Run a search; verified results will appear in this tab automatically.'}
          </div>
        )}

        {visibleLibrarySeeds.length > libVisible && (
          <div className="library-more">
            <button type="button" className="secondary-btn" onClick={() => setLibVisible((n) => n + LIBRARY_PAGE_SIZE)}>
              Show more seeds ({visibleLibrarySeeds.length - libVisible} left)
            </button>
          </div>
        )}
      </section>

      )}

      <section className="seo-section">
        <div className="seo-section-head">
          <span className="badge">📈 Minecraft seed guides</span>
          <h2>Popular seed searches</h2>
          <p>
            Explore SEO-friendly guides for Java, Bedrock, 1.21 trial chambers, villages, ancient cities,
            cherry groves, survival islands, mansions, and speedrun-style seeds.
          </p>
        </div>
        <div className="seo-link-grid">
          <a href="/seed-guides/best-minecraft-1-21-seeds">⛏️ Best Minecraft 1.21 Seeds</a>
          <a href="/seed-guides/minecraft-java-village-seeds">🏘️ Java Village Seeds</a>
          <a href="/seed-guides/minecraft-bedrock-survival-island-seeds">🏝️ Bedrock Survival Island Seeds</a>
          <a href="/seed-guides/ancient-city-seeds">🌌 Ancient City Seeds</a>
          <a href="/seed-guides/trial-chamber-seeds">🧱 Trial Chamber Seeds</a>
          <a href="/seed-guides/cherry-grove-seeds">🌸 Cherry Grove Seeds</a>
          <a href="/seed-guides/woodland-mansion-seeds">🏚️ Woodland Mansion Seeds</a>
          <a href="/seed-guides/speedrun-seeds">⚡ Speedrun Seeds</a>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-brand">
          <span>⛏️</span> SeedFinder AI
        </div>
        <p>Built with ❤️ for Minecraft players. Powered by Google Gemini AI.</p>
        <nav className="footer-links" aria-label="Footer links">
          <a href="#seed-library" onClick={(e) => { e.preventDefault(); openOtherSeeds(); }}>Library</a>
          <a href="/seed-guides">Guides</a>
          <a href="/tools">Tools</a>
          <a href="/about">About</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/contact">Contact</a>
        </nav>
        <small className="footer-copy">© {new Date().getFullYear()} SeedFinder AI. Not affiliated with Mojang or Microsoft.</small>
      </footer>
    </main>
  );
}

export default function Home() {
  return <HomeContent />;
}
