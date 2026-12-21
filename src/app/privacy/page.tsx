import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { createClient } from '@/lib/supabase/server';

export const metadata = {
  alternates: { canonical: "/privacy" },
  title: 'Privacy Policy',
  description: 'How f0undr Accounts collects, protects, and lets you delete your data.',
};

export default async function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="text-sm text-text-secondary">
            Effective December 2, 2026 · Operated by f0undr Studio
          </p>
        </div>

        <section className="glass-surface rounded-2xl p-6 space-y-4 text-sm leading-relaxed text-text-secondary">
          <h2 className="text-base font-medium text-text-primary">1. Data we collect</h2>
          <p>
            f0undr Accounts follows strict data minimization. We collect only your display name, email address, an optional profile photo you upload, and hashed authentication credentials managed by Supabase Auth. Passwords are always hashed and never readable by administrators.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">2. Security and session records</h2>
          <p>
            Active device sessions store your browser user-agent and network IP address so you can review and remotely log out of devices on your Profile page. Failed login rate limits store salted HMAC-SHA256 hashes rather than plaintext emails or IP addresses.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">3. Transactional emails only</h2>
          <p>
            We send only essential account emails such as address verification, password recovery, and security notices. f0undr Accounts does not send marketing newsletters and does not sell or share personal data with advertisers.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">4. Third-party services</h2>
          <p>
            Authentication and storage run on Supabase. If you choose optional Google sign-in, Google shares only your basic identity profile with your consent.
          </p>

          <h2 className="text-base font-medium text-text-primary pt-2">5. Your rights and account deletion</h2>
          <p>
            You can update your name or photo, revoke connected OAuth apps, sign out devices, or permanently delete your account and uploaded avatar at any time from your{' '}
            <Link href="/profile" className="text-accent hover:underline">
              Profile page
            </Link>
            . For privacy questions, email{' '}
            <a href="mailto:huzaifa.f0undr@gmail.com" className="text-accent hover:underline">
              huzaifa.f0undr@gmail.com
            </a>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
