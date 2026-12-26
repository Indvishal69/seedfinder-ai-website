'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar';
import { createBrowserClient } from '../../lib/supabase';

/* Landing page for the sign-in link in the email. Supabase puts the session (or an error) in the
   URL; the Supabase client reads it as soon as it starts. This page waits for that, then sends the
   player home, or explains what went wrong instead of silently dropping them on a signed-out page. */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState('');

  useEffect(() => {
    // Read the URL before the first `await`: the Supabase client removes tokens and errors from it.
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    const urlError = hash.get('error_description') || query.get('error_description');
    const code = query.get('code');
    let cancelled = false;

    (async () => {
      if (urlError) {
        setError(urlError);
        return;
      }
      try {
        const sb = createBrowserClient();
        if (code) {
          const { error: exchangeError } = await sb.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }
        const { data } = await sb.auth.getSession();
        if (cancelled) return;
        if (data?.session) router.replace('/');
        else setError('We could not finish signing you in. The link may have expired, or it was opened in a different browser than the one you asked for the code in.');
      } catch (err: any) {
        if (!cancelled) setError(err?.message || 'Sign-in failed. Please request a new code.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <>
      <Navbar activeTab="none" />
      <main className="shell notfound">
        <div className="notfound-code" aria-hidden="true">{error ? '⚠️' : '⛏️'}</div>
        <h1>{error ? 'Sign-in did not finish' : 'Signing you in…'}</h1>
        <p>{error || 'One moment while we finish signing you in.'}</p>
        {error && (
          <div className="notfound-links">
            <Link className="primary-btn" href="/">Back to SeedFinder</Link>
          </div>
        )}
      </main>
    </>
  );
}
