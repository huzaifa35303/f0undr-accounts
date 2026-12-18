'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, ShieldAlert, Check } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { sanitizeNextPath } from '@/lib/security';

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get('next'), '/profile');

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasLength = password.length >= 10;
  const hasCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!acceptedTerms) {
      setError('Confirm that you are at least 13 years old and accept the Terms and Privacy Policy');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          email,
          password,
          acceptedTerms,
          next: nextPath,
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        needsEmailConfirmation?: boolean;
      };

      if (!res.ok) {
        setError(payload.error || 'Could not create account');
        setLoading(false);
        return;
      }

      if (payload.needsEmailConfirmation) {
        router.push(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
      } else {
        router.push(nextPath);
        router.refresh();
      }
    } catch {
      setError('Network error while creating your account');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-14">
      <div className="glass-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight text-text-primary">
            Create your f0undr Account
          </h1>
          <p className="text-sm text-text-secondary">
            Name, email, and a dedicated f0undr password
          </p>
        </div>

        <GoogleAuthButton nextPath={nextPath} label="Sign up with Google" />

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-border-subtle" />
          <span className="mx-3 text-xs text-text-muted">or use any email</span>
          <div className="flex-grow border-t border-border-subtle" />
        </div>

        <div
          className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-subtle px-3.5 py-2.5 text-xs leading-relaxed text-text-primary"
          role="note"
        >
          <ShieldAlert size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
          <span>
            Create a unique <strong>f0undr password</strong>. Never enter your Gmail or personal email password here.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="displayName" className="block text-sm font-medium text-text-primary">
              Name
            </label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Name"
              className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-text-primary">
              Email address
            </label>
            <input
              id="email"
              name="email"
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
            <label htmlFor="password" className="block text-sm font-medium text-text-primary">
              f0undr password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="10+ characters"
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

            <ul className="mt-2 space-y-1 text-xs text-text-muted">
              <li className={`flex items-center gap-2 ${hasLength ? 'text-success' : ''}`}>
                <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>At least 10 characters</span>
              </li>
              <li className={`flex items-center gap-2 ${hasCase ? 'text-success' : ''}`}>
                <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Upper and lowercase letters</span>
              </li>
              <li className={`flex items-center gap-2 ${hasDigit ? 'text-success' : ''}`}>
                <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>At least one number</span>
              </li>
            </ul>
          </div>

          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              required
              className="mt-0.5 h-4 w-4 rounded border-border-strong bg-bg accent-accent"
            />
            <span>
              I confirm I am at least 13 years old and agree to the{' '}
              <Link href="/terms" className="text-text-primary underline underline-offset-2 hover:text-accent">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link href="/privacy" className="text-text-primary underline underline-offset-2 hover:text-accent">
                Privacy Policy
              </Link>
            </span>
          </label>

          {error && (
            <p
              className="rounded-lg border border-danger/40 bg-danger-subtle px-3.5 py-2.5 text-sm text-danger"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary h-10 w-full rounded-lg px-4 text-sm font-medium disabled:opacity-50 transition-standard"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-text-secondary">
          Already have a f0undr Account?{' '}
          <Link
            href={nextPath !== '/profile' ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
            className="font-medium text-text-primary hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center">
        <Suspense fallback={<div className="text-sm text-text-secondary">Loading...</div>}>
          <SignUpForm />
        </Suspense>
      </main>
    </div>
  );
}
