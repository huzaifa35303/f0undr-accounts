'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { validatePasswordStrength } from '@/lib/security';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [needsMfa, setNeedsMfa] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!active) return;

        if (!user) {
          setHasSession(false);
          return;
        }

        setHasSession(true);
        const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (active && data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2') {
          setNeedsMfa(true);
        }
      } catch {
        if (active) setHasSession(false);
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      setError(strength.reason || 'Choose a stronger password.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (needsMfa) {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const factor = factors?.totp.find((f) => f.status === 'verified');
        if (factor) {
          const { error: mfaErr } = await supabase.auth.mfa.challengeAndVerify({
            factorId: factor.id,
            code: totpCode.trim(),
          });
          if (mfaErr) {
            setError('Invalid authenticator code.');
            setLoading(false);
            return;
          }
          setNeedsMfa(false);
        }
      }

      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        setLoading(false);
        return;
      }

      setMessage('Your f0undr password has been updated. Redirecting...');
      setTimeout(() => {
        router.push('/profile');
        router.refresh();
      }, 1200);
    } catch {
      setError('Failed to update password.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="glass-surface w-full max-w-md rounded-2xl p-6 sm:p-8 space-y-5">
          {hasSession === null ? (
            <p className="text-sm text-text-secondary">Checking recovery session...</p>
          ) : hasSession === false ? (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold text-text-primary">Recovery link required</h1>
              <p className="text-sm text-text-secondary">
                Your password reset session is missing or expired. Request a fresh recovery link to continue.
              </p>
              <Link
                href="/forgot-password"
                className="inline-block rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-bg hover:opacity-90 transition-standard"
              >
                Request reset link
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold text-text-primary">Choose a new f0undr password</h1>
                <p className="text-sm text-text-secondary">
                  Use at least 10 characters with upper/lowercase letters and a number.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {needsMfa && (
                  <div className="space-y-1.5">
                    <label htmlFor="mfa-code" className="block text-sm font-medium text-text-primary">
                      Authenticator app code (required before changing password)
                    </label>
                    <input
                      id="mfa-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit code"
                      className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 font-mono text-sm text-text-primary focus:border-accent"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="new-password" className="block text-sm font-medium text-text-primary">
                    New f0undr password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={10}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary focus:border-accent"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="confirm-password" className="block text-sm font-medium text-text-primary">
                    Confirm password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={10}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary focus:border-accent"
                  />
                </div>

                {message && (
                  <p className="rounded-xl border border-success/40 bg-success-subtle px-3.5 py-2.5 text-sm text-success">
                    {message}
                  </p>
                )}
                {error && (
                  <p className="rounded-xl border border-danger/40 bg-danger-subtle px-3.5 py-2.5 text-sm text-danger" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50 transition-standard"
                >
                  {loading ? 'Updating...' : 'Save new password'}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
