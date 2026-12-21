'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { usePasswordEmail } from '@/components/usePasswordEmail';
import { validatePasswordStrength } from '@/lib/security';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [needsMfa, setNeedsMfa] = useState(false);
  const emailCheck = usePasswordEmail();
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
      setError('Passwords do not match');
      return;
    }

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      setError(strength.reason || 'Choose a stronger password');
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
            setError('Invalid authenticator code');
            setLoading(false);
            return;
          }
          setNeedsMfa(false);
        }
      }

      const result = await emailCheck.submit(password);
      if (!result.done && !result.error) {
        setLoading(false);
        return;
      }
      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      setMessage('Your f0undr password has been updated');
      setTimeout(() => {
        router.push('/profile');
        router.refresh();
      }, 1200);
    } catch {
      setError('Failed to update password');
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="glass-surface w-full max-w-md rounded-2xl p-6 sm:p-8 space-y-5">
          {hasSession === null ? (
            <p className="text-sm text-text-secondary">Checking recovery session...</p>
          ) : hasSession === false ? (
            <div className="space-y-4">
              <h1 className="text-2xl font-medium tracking-tight text-text-primary">
                Recovery link required
              </h1>
              <p className="text-sm leading-relaxed text-text-secondary">
                Your password reset session is missing or expired. Request a fresh recovery link to continue.
              </p>
              <Link
                href="/forgot-password"
                className="btn-primary inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium transition-standard"
              >
                Request reset link
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-medium tracking-tight text-text-primary">
                  Choose a new f0undr password
                </h1>
                <p className="text-sm text-text-secondary">
                  10+ characters with upper/lowercase letters and a number
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {needsMfa && (
                  <div className="space-y-1.5">
                    <label htmlFor="mfa-code" className="block text-sm font-medium text-text-primary">
                      Authenticator code
                    </label>
                    <input
                      id="mfa-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 font-mono text-sm tabular-nums text-text-primary focus:border-accent"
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
                    placeholder="10+ characters"
                    className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-sm text-text-primary focus:border-accent"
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
                    placeholder="Repeat password"
                    className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-sm text-text-primary focus:border-accent"
                  />
                </div>

                {emailCheck.field}
                {message && (
                  <p className="rounded-lg border border-success/40 bg-success-subtle px-3.5 py-2.5 text-sm text-success">
                    {message}
                  </p>
                )}
                {error && (
                  <p className="rounded-lg border border-danger/40 bg-danger-subtle px-3.5 py-2.5 text-sm text-danger" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary h-10 w-full rounded-lg px-4 text-sm font-medium disabled:opacity-50 transition-standard"
                >
                  {loading ? 'Please wait…' : emailCheck.label}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
