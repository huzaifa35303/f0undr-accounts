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
      setError('Enter the email address you signed up with');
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
        setError(payload.error || 'Could not resend verification email');
      } else {
        setStatus('A fresh verification link has been sent to your inbox');
      }
    } catch {
      setError('Could not resend verification email');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <div className="glass-surface rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-strong bg-bg text-text-secondary">
          <MailCheck size={18} strokeWidth={1.5} aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-medium tracking-tight text-text-primary">Check your email</h1>
          <p className="text-sm leading-relaxed text-text-secondary">
            We sent a verification link{email ? ` to ${email}` : ''}. Click the link in your inbox to activate your f0undr Account before logging in.
          </p>
        </div>

        <form onSubmit={handleResend} className="space-y-3 pt-1">
          <label htmlFor="resend-email" className="block text-xs font-medium text-text-secondary">
            Resend confirmation email
          </label>
          <input
            id="resend-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
          />
          <button
            type="submit"
            disabled={sending}
            className="h-10 w-full rounded-lg border border-border-strong bg-bg-hover px-4 text-sm font-medium text-text-primary hover:border-text-muted active:scale-[0.985] disabled:opacity-50 transition-standard"
          >
            {sending ? 'Sending...' : 'Resend verification email'}
          </button>
        </form>

        {status && (
          <p className="rounded-lg border border-success/40 bg-success-subtle px-3.5 py-2.5 text-xs text-success">
            {status}
          </p>
        )}
        {error && (
          <p className="rounded-lg border border-danger/40 bg-danger-subtle px-3.5 py-2.5 text-xs text-danger" role="alert">
            {error}
          </p>
        )}

        <div className="pt-1">
          <Link href="/login" className="text-sm font-medium text-text-primary hover:underline">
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
