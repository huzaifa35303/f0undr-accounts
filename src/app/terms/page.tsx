import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { createClient } from '@/lib/supabase/server';

export const metadata = {
  alternates: { canonical: "/terms" },
  title: 'Terms of Service',
  description: 'Terms governing use of f0undr Accounts and Sign in with f0undr.',
};

export default async function TermsPage() {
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
            Terms of Service
          </h1>
          <p className="text-sm text-text-secondary">
            Effective December 2, 2026 · f0undr Studio
          </p>
        </div>

        <section className="glass-surface rounded-2xl p-6 space-y-4 text-sm leading-relaxed text-text-secondary">
          <h2 className="text-base font-medium text-text-primary">1. Eligibility and age requirement</h2>
          <p>
            You must be at least 13 years old (or the minimum age required by law in your country) to create a f0undr Account.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">2. Free account service</h2>
          <p>
            f0undr Accounts is provided free of charge with no hidden fees. Any paid services on separate f0undr platforms display their own terms and refund policies prior to checkout.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">3. Account security</h2>
          <p>
            Create a unique f0undr password and never reuse passwords from Gmail or other email providers. You are responsible for safeguarding your credentials and two-step authenticator device.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">4. Acceptable use and termination</h2>
          <p>
            You may not use f0undr Accounts for unauthorized access, automated abuse, impersonation, or rate-limit evasion. You can delete your account anytime from{' '}
            <Link href="/profile" className="text-accent hover:underline">
              Profile
            </Link>
            , or report abuse at{' '}
            <Link href="/reports" className="text-accent hover:underline">
              Safety &amp; Reports
            </Link>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
