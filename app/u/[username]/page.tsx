'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { getProfileByUsername } from '../../lib/supabase';
import Feed from '../../components/Feed';
import { Metadata } from 'next';

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const [profile, setProfile] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const p = await getProfileByUsername(username);
      setProfile(p);
      setNotFound(!p);
      setLoading(false);
    })();
  }, [username]);

  if (loading) return <div className="shell">Loading profile…</div>;
  if (notFound) return <div className="shell"><div className="empty-card">Player not found.</div></div>;

  return (
    <>
      <Navbar activeTab="feed" />
      <section className="profile-page">
        <div className="profile-header">
          <div className="profile-avatar">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span className="avatar-initial">{String(profile.username).slice(0, 1).toUpperCase()}</span>}
          </div>
          <div>
            <h1>@{profile.username}</h1>
            {profile.bio && <p>{profile.bio}</p>}
          </div>
          <Link href="/feed?create=1"><button className="primary-btn">Message / Follow (coming soon)</button></Link>
        </div>
        <h2>Posts by @{profile.username}</h2>
        <Feed myPosts={true} userId={profile.id} />
      </section>
    </>
  );
}
