'use client';

import { useEffect, useState } from 'react';
import { dailySeed } from '../lib/seeds';
import { saveUserFavorite, getUserFavorites, getUserFavoriteRows, removeUserFavorite } from '../lib/supabase';
import { useAuth } from './AuthContext';

export default function DailySeeds({ onCopySeed }: { onCopySeed: (seed: string) => void }) {
  const { user } = useAuth();
  const [seed, setSeed] = useState<any>(null);
  const [favorited, setFavorited] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    // Use the freshly computed seed: the `seed` state is still null inside this effect,
    // which made the heart always show "not favorited".
    const today = dailySeed();
    setSeed(today);
    (async () => {
      if (!user) {
        setFavorited(false);
        return;
      }
      try {
        const favs = await getUserFavorites(user.id);
        setFavorited(favs.some((f: any) => f.seed === today?.seed));
      } catch {
        /* ignore */
      }
    })();
  }, [user]);

  async function toggleFavorite() {
    if (!user) return;
    setLoading(true);
    try {
      if (favorited) {
        const rows = await getUserFavoriteRows(user.id);
        const match = rows.find((r: any) => r.seed?.seed === seed?.seed);
        if (match?.id) await removeUserFavorite(match.id);
        setFavorited(false);
        setToast('Removed from daily picks');
      } else {
        await saveUserFavorite(user.id, seed);
        setFavorited(true);
        setToast('❤️ Daily pick saved!');
      }
    } catch {
      setToast('Could not save favorite');
    } finally {
      setLoading(false);
    }
  }

  function copy() {
    if (!seed?.seed) return;
    onCopySeed(seed.seed);
  }

  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <section className="daily-seeds-section" id="daily-seeds">
      <div className="daily-header">
        <span className="badge badge-new">🎯 Daily Seed</span>
        <h2>Today's Pick</h2>
        <p>{today} — a fresh featured seed, no API call needed.</p>
      </div>
      <div className="daily-grid">
        {seed ? (
          <article className="daily-card">
            <div className="daily-title-row">
              <div className="daily-icon-badge">⛏️</div>
              <div>
                <h3>{seed.title}</h3>
                <div className="daily-meta">
                  <span className="meta">{seed.edition}</span>
                  <span className="meta">{seed.version}</span>
                  <span className="meta confidence">{seed.confidence}</span>
                </div>
              </div>
              <div className="daily-timer">
                <span className="timer-label">Resets at midnight</span>
              </div>
            </div>
            <div className="daily-highlight">{seed.whyMatches}</div>
            <div className="daily-seed-box">
              <div className="seed-value">{seed.seed}</div>
              <button className="copy-btn" type="button" onClick={copy}>
                📋 Copy
              </button>
            </div>
            <div className="tag-row">
              {seed.tags?.map((tag: string) => (
                <span className="tag-chip" key={tag}>{tag}</span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <button
                className="fav-btn"
                type="button"
                onClick={toggleFavorite}
                disabled={loading}
              >
                {favorited ? '❤️ Saved' : '❤️ Save daily pick'}
              </button>
            </div>
          </article>
        ) : (
          <div className="empty-card">Loading today's pick…</div>
        )}
      </div>
      {seed?.notes && <p className="daily-note">{seed.notes}</p>}
      {toast && <div className="toast-notification" style={{ position: 'static' }}>{toast}</div>}
    </section>
  );
}
