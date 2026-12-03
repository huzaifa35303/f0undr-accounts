'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MailCheck } from 'lucide-react';
import { Navbar } from '@/components/Navbar';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') ?? '';
  const [email, setEmail] = useState(initialEmail);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    if (!email.trim()) {
      setError('Enter the email address you signed up with.');
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/auth/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const payload = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok) {
        setError(payload.error || 'Could not resend verification email.');
      } else {
        setStatus('A fresh verification link has been sent to your inbox.');
      }
    } catch {
      setError('Could not resend verification email.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <div className="glass-surface rounded-2xl p-6 sm:p-8 space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/40 bg-accent-subtle text-accent">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-text-primary">Check your email</h1>
          <p className="text-sm text-text-secondary">
            We sent a verification link{email ? ` to ${email}` : ''}. Click the link in your inbox to activate your f0undr Account before logging in.
          </p>
        </div>

        <form onSubmit={handleResend} className="space-y-3 text-left pt-2">
          <label htmlFor="resend-email" className="block text-xs font-medium text-text-secondary">
            Did not receive it? Resend confirmation email
          </label>
          <input
            id="resend-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
          />
          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-xl border border-border-strong bg-bg-subtle px-4 py-2.5 text-sm font-medium text-text-primary hover:bg-bg-hover disabled:opacity-50 transition-standard"
          >
            {sending ? 'Sending...' : 'Resend verification email'}
          </button>
        </form>

        {status && (
          <p className="rounded-xl border border-success/40 bg-success-subtle px-3 py-2 text-xs text-success">
            {status}
          </p>
        )}
        {error && (
          <p className="rounded-xl border border-danger/40 bg-danger-subtle px-3 py-2 text-xs text-danger" role="alert">
            {error}
          </p>
        )}

        <div className="pt-2">
          <Link href="/login" className="text-sm font-medium text-accent hover:underline">
            Return to log in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center">
        <Suspense fallback={<div className="text-sm text-text-secondary">Loading...</div>}>
          <VerifyEmailContent />
        </Suspense>
      </main>
    </div>
  );
}
