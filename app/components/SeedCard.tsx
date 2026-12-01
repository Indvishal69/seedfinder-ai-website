'use client';

import { useState } from 'react';
import { useAuth } from './AuthContext';
import { saveUserFavorite as supabaseAddFavorite, removeUserFavorite } from '../lib/supabase';

type SeedResult = {
  id?: string;
  title?: string;
  seed?: string;
  edition?: string;
  version?: string;
  spawn?: string;
  confidence?: string;
  tags?: string[];
  whyMatches?: string;
  features?: any[];
  sources?: any[];
  notes?: string;
};

type SeedCardProps = {
  seed: SeedResult;
  onCopy?: (seed: string) => void;
  onShare?: (seed: SeedResult) => void;
  isFavorite?: boolean;
  onFavoriteChange?: () => void;
  compact?: boolean;
};

export function seedTags(seed: SeedResult) {
  const fromSeed = Array.isArray(seed.tags) ? seed.tags : [];
  const generated = [seed.edition, seed.version, ...(seed.features || []).flatMap((f) => [f.type, f.name])];
  const seen = new Set<string>();
  return [...fromSeed, ...generated]
    .map((tag) => String(tag || '').trim())
    .filter((tag) => tag && tag.length <= 32)
    .filter((tag) => {
      const key = tag.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);
}

export default function SeedCard({
  seed,
  onCopy,
  onShare,
  isFavorite = false,
  onFavoriteChange,
  compact = false,
}: SeedCardProps) {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [favSaving, setFavSaving] = useState(false);

  async function copySeed() {
    if (!seed.seed) return;
    await navigator.clipboard.writeText(seed.seed);
    setCopied(true);
    onCopy?.(seed.seed);
    setTimeout(() => setCopied(false), 1400);
  }

  async function toggleFavorite() {
    if (!user) return;
    setFavSaving(true);
    try {
      if (isFavorite && seed.id) {
        await removeUserFavorite(seed.id);
      } else {
        await supabaseAddFavorite(user.id, seed);
      }
      onFavoriteChange?.();
    } catch {
      /* toast handled by parent */
    } finally {
      setFavSaving(false);
    }
  }

  return (
    <article className={['seed-card', compact ? 'compact' : ''].filter(Boolean).join(' ')}>
      <div className="seed-top">
        <h3>{seed.title || `Seed #${seed.seed?.slice(-6)}`}</h3>
        <div className="seed-top-actions">
          <button
            className="fav-btn"
            type="button"
            onClick={toggleFavorite}
            disabled={favSaving}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            {isFavorite ? '❤️' : '🤍'}
          </button>
          <span className="confidence">{seed.confidence || 'Check source'}</span>
        </div>
      </div>

      <div className="meta-row">
        <span className="meta">{seed.edition || 'Edition unknown'}</span>
        <span className="meta">{seed.version || 'Version unknown'}</span>
        {seed.spawn && <span className="meta">📍 {seed.spawn}</span>}
      </div>

      {seedTags(seed).length && (
        <div className="tag-row">
          {seedTags(seed).map((tag) => (
            <span className="tag-chip" key={tag}>{tag}</span>
          ))}
        </div>
      )}

      <div className="seed-box">
        <div className="seed-value">{seed.seed || 'Seed not shown by source'}</div>
        <button className="copy-btn" type="button" onClick={copySeed}>
          {copied ? '✓ Copied' : '📋 Copy'}
        </button>
        {seed.seed && onShare && (
          <a
            href={`/feed?shareSeed=${encodeURIComponent(seed.seed)}&title=${encodeURIComponent(seed.title || 'Minecraft Seed')}&desc=${encodeURIComponent(seed.whyMatches || seed.spawn || '')}`}
            className="copy-btn"
            style={{ textDecoration: 'none', background: '#1c2833', color: '#4dedf4', border: '1px solid var(--mc-text-blue)' }}
            title="Share this seed to Feed"
          >
            📤 Share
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
            {seed.features.map((feature, i) => (
              <li className="feature-item" key={`${feature.name}-${i}`}>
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
            {seed.sources.map((source, i) => (
              <li className="source-item" key={`${source.url || source.title}-${i}`}>
                {source.url ? (
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.title || source.website || source.url}
                  </a>
                ) : (
                  <strong>{source.title || source.website || 'Source listed'}</strong>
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
  );
}
