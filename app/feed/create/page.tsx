'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function FeedCreate() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/feed?create=1');
  }, [router]);
  return null;
}
