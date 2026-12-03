'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const payload = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok) {
        setError(payload.error || 'Could not send password reset email.');
      } else {
        setSent(true);
      }
    } catch {
      setError('Could not send password reset email.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="glass-surface w-full max-w-md rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold text-text-primary">Reset your password</h1>
            <p className="text-sm text-text-secondary">
              Enter your f0undr Account email and we will send a password recovery link.
            </p>
          </div>

          {sent ? (
            <div className="space-y-4">
              <p className="rounded-xl border border-success/40 bg-success-subtle px-4 py-3 text-sm text-success">
                If an account exists for {email}, a recovery link is on its way. Check your inbox.
              </p>
              <Link href="/login" className="inline-block text-sm font-medium text-accent hover:underline">
                Back to log in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reset-email" className="block text-sm font-medium text-text-primary">
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
                />
              </div>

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
                {loading ? 'Sending link...' : 'Send reset link'}
              </button>

              <p className="text-center text-sm text-text-secondary">
                <Link href="/login" className="font-medium text-accent hover:underline">
                  Back to log in
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
