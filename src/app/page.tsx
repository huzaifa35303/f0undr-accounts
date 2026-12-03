import Link from 'next/link';
import { ArrowRight, KeyRound, ShieldCheck, Smartphone } from 'lucide-react';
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

      <main className="mx-auto flex w-full max-w-container flex-1 flex-col justify-center px-4 py-14 sm:px-6">
        <section className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
          <div className="space-y-6">
            <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-text-primary sm:text-5xl [overflow-wrap:break-word]">
              One f0undr Account for every app you build or use
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-text-secondary">
              Sign in once with your f0undr credentials, protect access with an authenticator app, and manage every connected device from one place.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {userEmail ? (
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-bg hover:opacity-90 transition-standard"
                >
                  <span>Open your account</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-bg hover:opacity-90 transition-standard"
                  >
                    <span>Create f0undr Account</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center rounded-xl border border-border-strong bg-bg-subtle px-5 py-3 text-sm font-medium text-text-primary hover:bg-bg-hover transition-standard"
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="glass-surface rounded-2xl p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent border border-accent/30">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-text-primary">
                  Your own f0undr password
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  Use any email address with a dedicated password hashed by Supabase Auth. Optional Google sign-in stays separate.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 border-t border-border-subtle pt-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent border border-accent/30">
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-text-primary">
                  Two-step login and device control
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  Pair an authenticator app via TOTP and sign out individual browsers or devices remotely anytime.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 border-t border-border-subtle pt-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-subtle text-accent border border-accent/30">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-text-primary">
                  Sign in with f0undr everywhere
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  Built on Supabase OAuth 2.1 with PKCE so future f0undr web, mobile, and desktop apps authenticate cleanly.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
