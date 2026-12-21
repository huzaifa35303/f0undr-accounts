import { Navbar } from '@/components/Navbar';
import { createClient } from '@/lib/supabase/server';

export const metadata = {
  alternates: { canonical: "/cookie-policy" },
  title: 'Cookie Policy',
  description: 'Strictly necessary session cookies used by f0undr Accounts.',
};

export default async function CookiePolicyPage() {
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
    <div className="flex-1 flex flex-col">
      <Navbar userEmail={userEmail} isAdmin={isAdmin} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-medium tracking-tight text-text-primary">
            Cookie Policy
          </h1>
          <p className="text-sm text-text-secondary">
            Effective December 2, 2026 · f0undr Studio
          </p>
        </div>

        <section className="glass-surface rounded-2xl p-6 space-y-4 text-sm leading-relaxed text-text-secondary">
          <h2 className="text-base font-medium text-text-primary">1. Strictly necessary authentication cookies</h2>
          <p>
            f0undr Accounts uses essential HTTP cookies (`sb-*-auth-token`) to keep you signed in securely across pages, refresh your session, and enforce two-step verification.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">2. Browser storage for OAuth PKCE</h2>
          <p>
            When signing into a connected f0undr app via &ldquo;Sign in with f0undr&rdquo;, temporary `sessionStorage` keys (`f0undr_pkce_verifier`, `f0undr_oauth_state`) prevent cross-site request forgery and are cleared immediately after token exchange.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">3. Zero advertising or tracking cookies</h2>
          <p>
            We do not load third-party ad networks, analytics trackers, or cross-site marketing pixels on f0undr Accounts.
          </p>
        </section>
      </main>
    </div>
  );
}
