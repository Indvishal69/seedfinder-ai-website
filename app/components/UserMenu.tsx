'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { signOut, getProfile, updateProfile } from '../lib/supabase';
import Link from 'next/link';

export default function UserMenu({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { user, loading, signOut: handleSignOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!user) return;
    setProfileLoading(true);
    try {
      const p = await getProfile(user.id);
      setProfile(p);
    } catch {
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) return <span className="user-menu-loading">…</span>;
  if (!user) {
    return (
      <button className="nav-auth-btn" type="button" onClick={onOpenAuth} aria-label="Sign in">
        🔑 Sign in
      </button>
    );
  }

  const initials = (user.user_metadata?.user_name || user.email?.split('@')[0] || 'U')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="user-menu" onClick={(e) => e.stopPropagation()}>
      <button className="user-avatar-btn" type="button" onClick={() => setOpen(!open)} aria-label="Account menu">
        {profile?.avatar_url ? (
          <img className="user-avatar-img" src={profile.avatar_url} alt="" />
        ) : (
          <span className="user-avatar-initial">{initials}</span>
        )}
      </button>
      {open && (
        <div className="user-dropdown">
          <div className="user-dropdown-header">
            <div className="user-dropdown-avatar">
              {profile?.avatar_url ? (
                <img className="user-avatar-img" src={profile.avatar_url} alt="" />
              ) : (
                <span className="user-avatar-initial">{initials}</span>
              )}
            </div>
            <div>
              <strong>{profile?.username || user.email?.split('@')[0] || 'Player'}</strong>
              <small>{user.email}</small>
            </div>
          </div>
          <div className="user-dropdown-divider" />
          <button
            className="user-dropdown-item"
            type="button"
            onClick={() => {
              setOpen(false);
              window.location.href = `/u/${encodeURIComponent(profile?.username || user.id.slice(0, 8))}`;
            }}
          >
            👤 My Profile
          </button>
          <button
            className="user-dropdown-item"
            type="button"
            onClick={() => {
              setOpen(false);
              window.location.href = '/feed?create=1';
            }}
          >
            ✍️ Create Post
          </button>
          <button
            className="user-dropdown-item"
            type="button"
            onClick={() => {
              setOpen(false);
              window.location.href = '/feed';
            }}
          >
            🌍 Community Feed
          </button>
          <button
            className="user-dropdown-item"
            type="button"
            onClick={async () => {
              setOpen(false);
              await handleSignOut();
            }}
          >
            🚪 Sign out
          </button>
        </div>
      )}
    </div>
  );
}
