'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Shield, LogOut, User, Flag, LockKeyhole } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface NavbarProps {
  userEmail?: string | null;
  isAdmin?: boolean;
}

export function Navbar({ userEmail, isAdmin }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut({ scope: 'local' });
    router.push('/login');
    router.refresh();
  }

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-standard ${
      active
        ? 'bg-accent-subtle text-accent border border-accent/40'
        : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-container items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href={userEmail ? '/profile' : '/'}
          className="inline-flex items-center gap-2.5 text-text-primary hover:opacity-90 transition-standard"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/40 bg-accent-subtle text-accent font-mono text-sm font-semibold">
            f0
          </span>
          <span className="text-base font-semibold tracking-tight">
            f0undr <span className="text-text-secondary font-normal">Accounts</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Account navigation">
          {userEmail ? (
            <>
              <Link href="/profile" className={navLinkClass(pathname === '/profile')}>
                <User className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Profile</span>
              </Link>
              <Link href="/reports" className={navLinkClass(pathname === '/reports')}>
                <Flag className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Reports</span>
              </Link>
              <Link href="/oauth/demo" className={navLinkClass(pathname.startsWith('/oauth'))}>
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">OAuth SDK</span>
              </Link>
              {isAdmin && (
                <Link href="/admin" className={navLinkClass(pathname.startsWith('/admin'))}>
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  <span>Admin</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-sm text-text-secondary hover:border-border-strong hover:text-text-primary transition-standard"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={navLinkClass(pathname === '/login')}>
                Log in
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center rounded-lg bg-accent px-3.5 py-1.5 text-sm font-semibold text-bg hover:opacity-90 transition-standard"
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
