'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createBrowserClient, getSession, getUser, signInWithOtp, verifyOtp, signOut } from '../lib/supabase';

type User = {
  id: string;
  email?: string | null;
  user_metadata?: any;
} | null;

type AuthContextType = {
  user: User;
  loading: boolean;
  signIn: (email: string) => Promise<void>;
  verifyOtpCode: (token: string, email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const session = await getSession();
        if (mounted) setUser(session?.user ?? null);
      } catch {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Keep `user` in sync with Supabase. Without this, finishing the sign-in code in the modal
  // (or returning from the email link) left the page showing "Sign in" until a manual reload.
  useEffect(() => {
    let subscription: { unsubscribe: () => void } | undefined;
    try {
      const { data } = createBrowserClient().auth.onAuthStateChange((_event: string, session: any) => {
        setUser(session?.user ?? null);
        setLoading(false);
      });
      subscription = data?.subscription;
    } catch {
      // Supabase is not configured: demo mode, nothing to listen to.
    }
    return () => subscription?.unsubscribe();
  }, []);

  async function signIn(email: string) {
    setLoading(true);
    try {
      await signInWithOtp(email);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtpCode(token: string, email: string) {
    setLoading(true);
    try {
      await verifyOtp(token, email);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    setLoading(true);
    try {
      await signOut();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, verifyOtpCode, signOut: handleSignOut }}>
      {children}
    </AuthContext.Provider>
  );
}
