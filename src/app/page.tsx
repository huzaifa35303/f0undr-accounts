import Link from 'next/link';
import { ArrowRight, Check, KeyRound, Laptop, LockKeyhole, Smartphone } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';

export default async function HomePage() {
  let userEmail: string | null = null;
  let isAdmin = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      userEmail = user.email ?? null;
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      isAdmin = profile?.role === 'admin';
    }
  } catch {
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userEmail={userEmail} isAdmin={isAdmin} />

      <main className="mx-auto flex w-full max-w-container flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:py-16">
        <section className="grid gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-center">
          <div className="space-y-6">
            <h1 className="max-w-lg text-4xl font-medium tracking-[-0.025em] leading-[1.06] text-text-primary sm:text-5xl [overflow-wrap:break-word]">
              One f0undr Account for every app you build or use
            </h1>
            <p className="max-w-md text-base leading-7 text-text-secondary">
              Sign in once with your own f0undr password, pair an authenticator app, and sign out connected devices from a single console
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {userEmail ? (
                <Link
                  href="/profile"
                  className="btn-primary inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-medium transition-standard"
                >
                  <span>Open your account</span>
                  <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="btn-primary inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-medium transition-standard"
                  >
                    <span>Create f0undr Account</span>
                    <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center rounded-lg border border-border-strong bg-bg-subtle px-5 text-sm font-medium text-text-primary hover:bg-bg-hover active:scale-[0.985] transition-standard"
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>

          <div
            className="rounded-2xl border border-border-subtle bg-bg-subtle p-6 space-y-4"
            aria-label="Account console preview"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md border border-accent/30 bg-accent-subtle text-accent font-mono text-xs font-medium">
                  f0
                </span>
                <div>
                  <p className="text-sm font-medium text-text-primary">Account Passport</p>
                  <p className="font-mono text-xs text-text-muted">accounts.f0undrteam.site</p>
                </div>
              </div>
              <span className="rounded-md border border-success/30 bg-success-subtle px-2 py-0.5 font-mono text-xs text-success">
                aal2
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg px-4 py-3">
              <div className="flex items-center gap-3">
                <KeyRound size={16} strokeWidth={1.5} className="text-text-secondary shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-text-primary">Two-step authenticator</p>
                  <p className="text-xs text-text-muted">TOTP 6-digit verification</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-success">
                <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Active</span>
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-text-muted">Active devices</p>
              <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-bg">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <Laptop size={16} strokeWidth={1.5} className="text-text-secondary shrink-0" aria-hidden="true" />
                    <span className="text-sm text-text-primary">Chrome on Windows</span>
                  </div>
                  <span className="font-mono text-xs text-accent">Current</span>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <Smartphone size={16} strokeWidth={1.5} className="text-text-secondary shrink-0" aria-hidden="true" />
                    <span className="text-sm text-text-primary">Safari on iOS</span>
                  </div>
                  <span className="font-mono text-xs text-text-muted tabular-nums">12m ago</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg px-4 py-3">
              <div className="flex items-center gap-3">
                <LockKeyhole size={16} strokeWidth={1.5} className="text-text-secondary shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm text-text-primary">Sign in with f0undr</p>
                  <p className="font-mono text-xs text-text-muted">OAuth 2.1 · PKCE S256</p>
                </div>
              </div>
              <span className="font-mono text-xs text-text-secondary">openid</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
