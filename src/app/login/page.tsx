'use client';

import { PasskeyButton } from '@/components/ProviderOptions';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { createClient } from '@/lib/supabase/client';
import { sanitizeNextPath } from '@/lib/security';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get('next'), '/profile');
  const urlError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(urlError);
  const [unverifiedEmail, setUnverifiedEmail] = useState(false);

  const [mfaStep, setMfaStep] = useState(false);
  const [totpCode, setTotpCode] = useState('');

  useEffect(() => {
    if (!nextPath.startsWith('/oauth/consent?')) return;
    try {
      const hint = sessionStorage.getItem('foundr:login-hint');
      sessionStorage.removeItem('foundr:login-hint');
      if (hint) window.setTimeout(() => setEmail(hint), 0);
    } catch {}
  }, [nextPath]);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setUnverifiedEmail(false);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        code?: string;
        mfaRequired?: boolean;
        remainingAttempts?: number;
      };

      if (!res.ok) {
        if (payload.code === 'email_not_confirmed') {
          setUnverifiedEmail(true);
        }
        const suffix =
          typeof payload.remainingAttempts === 'number' && payload.remainingAttempts > 0
            ? ` (${payload.remainingAttempts} attempt${payload.remainingAttempts === 1 ? '' : 's'} left)`
            : '';
        setError(`${payload.error || 'Sign-in failed'}${suffix}`);
        setLoading(false);
        return;
      }

      if (payload.mfaRequired) {
        setMfaStep(true);
        setLoading(false);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Network error while signing in');
      setLoading(false);
    }
  }

  async function handleMfaVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data: factors, error: listErr } = await supabase.auth.mfa.listFactors();
      if (listErr) {
        setError(listErr.message);
        setLoading(false);
        return;
      }

      const totpFactor = factors.totp.find((f) => f.status === 'verified');
      if (!totpFactor) {
        setError('No verified authenticator factor found on this account');
        setLoading(false);
        return;
      }

      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: totpFactor.id,
        code: totpCode.trim(),
      });

      if (verifyErr) {
        setError('Invalid 6-digit authenticator code');
        setLoading(false);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Failed to verify authenticator code');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-14">
      <div className="glass-surface rounded-2xl p-6 sm:p-8 space-y-6">
        {!mfaStep ? (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl font-medium tracking-tight text-text-primary">
                Sign in to f0undr
              </h1>
            </div>

            <GoogleAuthButton nextPath={nextPath} />
            <PasskeyButton onLogin={mfa=>{
              if (mfa) setMfaStep(true);
              else {router.push(nextPath);router.refresh()}
            }}/>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border-subtle" />
              <span className="mx-3 text-xs text-text-muted">or with email</span>
              <div className="flex-grow border-t border-border-subtle" />
            </div>

            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-sm font-medium text-text-primary">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-medium text-text-primary">
                    f0undr password
                  </label>
                  <Link href="/forgot-password" className="text-xs text-text-secondary hover:text-text-primary">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 pr-10 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-muted hover:text-text-primary"
                  >
                    {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  className="rounded-lg border border-danger/40 bg-danger-subtle px-3.5 py-2.5 text-sm text-danger space-y-1.5"
                  role="alert"
                >
                  <p>{error}</p>
                  {unverifiedEmail && (
                    <Link
                      href={`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`}
                      className="inline-block text-xs font-medium text-text-primary underline"
                    >
                      Resend verification email
                    </Link>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary h-10 w-full rounded-lg px-4 text-sm font-medium disabled:opacity-50 transition-standard"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <p className="text-center text-sm text-text-secondary">
              New to f0undr?{' '}
              <Link
                href={nextPath !== '/profile' ? `/signup?next=${encodeURIComponent(nextPath)}` : '/signup'}
                className="font-medium text-text-primary hover:underline"
              >
                Create an account
              </Link>
            </p>
          </>
        ) : (
          <form onSubmit={handleMfaVerify} className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-strong bg-bg text-text-secondary">
                <KeyRound size={16} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-medium text-text-primary">Two-step verification</h1>
                <p className="text-xs text-text-secondary">
                  Enter the 6-digit code from your authenticator app
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="totpCode" className="block text-sm font-medium text-text-primary">
                Authenticator code
              </label>
              <input
                id="totpCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="h-11 w-full rounded-lg border border-border-strong bg-bg px-4 text-center font-mono text-base tabular-nums tracking-[0.2em] text-text-primary placeholder:text-text-muted focus:border-accent"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-danger/40 bg-danger-subtle px-3.5 py-2.5 text-sm text-danger" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || totpCode.length !== 6}
              className="btn-primary h-10 w-full rounded-lg px-4 text-sm font-medium disabled:opacity-50 transition-standard"
            >
              {loading ? 'Verifying...' : 'Verify and continue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex-1 flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center">
        <Suspense fallback={<div className="text-sm text-text-secondary">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
