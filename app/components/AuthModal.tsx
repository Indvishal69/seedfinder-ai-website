'use client';

import { useEffect, useRef, useState } from 'react';
import { signInWithOtp as signIn, verifyOtp as verifyOtpCode } from '../lib/supabase';

export default function AuthModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const closeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  function handleBackdrop(e: React.MouseEvent) {
    if (e.target === closeRef.current) onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (step === 'email') {
        await signIn(email.trim());
        setStep('code');
      } else {
        await verifyOtpCode(token.trim(), email);
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      ref={closeRef}
      className="auth-overlay"
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Sign in"
    >
      <div className="auth-modal">
        <button className="auth-close" type="button" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <div className="auth-header">
          <span className="auth-icon">🔑</span>
          <h2>{mode === 'signin' ? 'Sign in to SeedFinder' : 'Create your account'}</h2>
          <p>
            Enter your email. We'll send a one-time sign-in code or link — no password needed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-body">
          {step === 'email' ? (
            <>
              <div className="auth-field">
                <label htmlFor="auth-email">Email address</label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="auth-mode">
                <button
                  type="button"
                  className={mode === 'signin' ? 'auth-mode-active' : ''}
                  onClick={() => setMode('signin')}
                >
                  Sign in
                </button>
                <span>or</span>
                <button
                  type="button"
                  className={mode === 'signup' ? 'auth-mode-active' : ''}
                  onClick={() => setMode('signup')}
                >
                  Sign up
                </button>
              </div>
              <button
                className="auth-submit"
                type="submit"
                disabled={loading || !email.trim().includes('@')}
              >
                {loading ? 'Sending code...' : 'Send sign-in code'}
              </button>
            </>
          ) : (
            <>
              <div className="auth-field">
                <label htmlFor="auth-code">Sign-in code</label>
                <input
                  id="auth-code"
                  type="text"
                  autoComplete="one-time-code"
                  required
                  maxLength={6}
                  value={token}
                  onChange={(e) => setToken(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                />
              </div>
              <p className="auth-hint">
                Check your inbox (and spam folder) for the 6-digit code. You can also just tap the
                sign-in link in the same email.
              </p>
              <button className="auth-submit" type="submit" disabled={loading || token.length !== 6}>
                {loading ? 'Verifying...' : 'Verify code'}
              </button>
              <button type="button" className="auth-back" onClick={() => setStep('email')}>
                ← Back
              </button>
            </>
          )}
          {error && <div className="auth-error">{error}</div>}
        </form>

        <div className="auth-footer">
          Already have access? Browse and search without an account — favorites and posts need sign in.
          <button type="button" onClick={onClose} className="auth-continue">
            Continue without account
          </button>
        </div>
      </div>
    </div>
  );
}
