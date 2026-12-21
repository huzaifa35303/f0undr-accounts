import { PublicGuides } from "@/components/PublicGuides";
import { graph, homeMetadata } from "@/lib/publicSite";
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Fingerprint, MonitorSmartphone, Blocks, KeyRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';

export const metadata = homeMetadata;

const settings = [
  { id: 'password', label: 'Change password', icon: KeyRound },
  { id: 'verification', label: 'Two-step verification', icon: Fingerprint },
  { id: 'devices', label: 'Review signed-in devices', icon: MonitorSmartphone },
  { id: 'apps', label: 'Manage connected apps', icon: Blocks },
];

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
    <div className="flex-1 flex flex-col">
      <Navbar userEmail={userEmail} isAdmin={isAdmin} />

      <main className="mx-auto grid w-full max-w-container flex-1 items-center gap-12 px-5 py-14 sm:px-6 lg:grid-cols-2 lg:gap-24">
        <section>
          <h1 className="text-[clamp(2.75rem,6vw,5rem)] font-medium leading-[1.04] tracking-[-0.06em]">
            Your f0undr<br />account<span className="text-accent">.</span>
          </h1>
          <p className="mt-6 max-w-sm break-words leading-7 text-text-secondary">
            {userEmail || 'Sign in to update your profile and choose which devices and apps can access your account.'}
          </p>
          <Link href={userEmail ? '/profile' : '/login'} className="btn-primary mt-8 inline-flex h-12 items-center gap-5 rounded-lg px-6 text-sm font-medium transition-standard">
            {userEmail ? 'Open profile' : 'Sign in'} <ArrowRight size={18} aria-hidden />
          </Link>
        </section>
        <nav aria-label="Account settings" className="divide-y divide-border-strong border-y border-border-strong">
          {settings.map(({ id, label, icon: Icon }) => {
            const target = '/profile#' + id;
            return (
              <Link key={id} href={userEmail ? target : '/login?next=' + encodeURIComponent(target)}
                className="group flex items-center gap-4 py-6 hover:text-accent transition-standard">
                <Icon className="text-accent" size={22} strokeWidth={1.6} aria-hidden />
                {label}
                <ArrowUpRight size={18} className="ml-auto text-text-muted group-hover:text-accent" aria-hidden />
              </Link>
            );
          })}
        </nav>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <PublicGuides />
    </div>
  );
}
