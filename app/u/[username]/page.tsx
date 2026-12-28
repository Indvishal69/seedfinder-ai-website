'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Navbar from '../../components/Navbar';
import Feed from '../../components/Feed';
import { useAuth } from '../../components/AuthContext';
import { getProfileByUsername, updateProfile } from '../../lib/supabase';

export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  const username = decodeURIComponent(String(params?.username || ''));
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [bioDraft, setBioDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let live = true;
    (async () => {
      const p = await getProfileByUsername(username);
      if (!live) return;
      setProfile(p);
      setNotFound(!p);
      setLoading(false);
    })();
    return () => {
      live = false;
    };
  }, [username]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || saving) return;
    const nextName = nameDraft.trim();
    if (!/^[A-Za-z0-9_]{3,24}$/.test(nextName)) {
      setMessage('A username has 3-24 letters, numbers or underscores.');
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      await updateProfile(profile.id, { username: nextName, bio: bioDraft.trim() });
      // The address contains the username, so move to the new one.
      window.location.href = `/u/${encodeURIComponent(nextName)}`;
    } catch (err: any) {
      setMessage(/duplicate|unique/i.test(err?.message || '') ? 'That username is taken.' : err?.message || 'Could not save.');
      setSaving(false);
    }
  }

  if (loading) return <div className="shell">Loading profile…</div>;
  if (notFound)
    return (
      <>
        <Navbar activeTab="feed" />
        <div className="shell">
          <div className="empty-card">Player not found.</div>
        </div>
      </>
    );

  const isMe = user?.id === profile.id;

  return (
    <>
      <Navbar activeTab="feed" />
      <section className="profile-page">
        <div className="profile-header">
          <div className="profile-avatar">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" />
            ) : (
              <span className="avatar-initial">{String(profile.username).slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          {editing ? (
            <form className="profile-edit" onSubmit={saveProfile}>
              <label>
                Username
                <input value={nameDraft} maxLength={24} onChange={(e) => setNameDraft(e.target.value)} />
              </label>
              <label>
                About you
                <textarea value={bioDraft} maxLength={200} rows={2} onChange={(e) => setBioDraft(e.target.value)} />
              </label>
              {message && <p className="comment-error" role="alert">{message}</p>}
              <div className="profile-edit-actions">
                <button type="submit" className="post-submit" disabled={saving}>
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button type="button" className="composer-attach" onClick={() => setEditing(false)} disabled={saving}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div>
                <h1>@{profile.username}</h1>
                {profile.bio && <p>{profile.bio}</p>}
              </div>
              {isMe && (
                <button
                  type="button"
                  className="composer-attach"
                  onClick={() => {
                    setNameDraft(profile.username || '');
                    setBioDraft(profile.bio || '');
                    setMessage('');
                    setEditing(true);
                  }}
                >
                  ✏️ Edit profile
                </button>
              )}
            </>
          )}
        </div>
        <h2>Posts by @{profile.username}</h2>
        <Feed myPosts={true} userId={profile.id} />
      </section>
    </>
  );
}
