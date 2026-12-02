'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="shell notfound">
      <div className="notfound-code" aria-hidden="true">⚠️</div>
      <h1>Something went wrong</h1>
      <p>This page hit an unexpected error. You can try again, or head back to the seed finder.</p>
      <div className="notfound-links">
        <button className="primary-btn" type="button" onClick={reset}>🔄 Try again</button>
        <Link className="secondary-btn" href="/">🔍 Back to the finder</Link>
      </div>
    </main>
  );
}
