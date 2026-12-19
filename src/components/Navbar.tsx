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
    `inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-sm transition-standard ${
      active
        ? 'bg-bg-hover text-text-primary border border-border-strong'
        : 'text-text-secondary hover:text-text-primary hover:bg-bg-subtle border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg">
      <div className="mx-auto flex min-h-16 flex-wrap py-3 max-w-container items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href={userEmail ? '/profile' : '/'}
          className="inline-flex items-center gap-2.5 text-text-primary hover:opacity-90 transition-standard"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-bg font-mono text-sm font-semibold">
            f0
          </span>
          <span className="text-lg font-semibold tracking-tight">
            f0undr <span className="hidden sm:inline text-text-secondary font-normal">Accounts</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Account navigation">
          {userEmail ? (
            <>
              <Link href="/profile" className={navLinkClass(pathname === '/profile')}>
                <User size={16} strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Profile</span>
              </Link>
              <Link href="/reports" className={navLinkClass(pathname === '/reports')}>
                <Flag size={16} strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Reports</span>
              </Link>
              <Link href="/oauth/demo" className={navLinkClass(pathname.startsWith('/oauth'))}>
                <LockKeyhole size={16} strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only md:not-sr-only">OAuth SDK</span>
              </Link>
              {isAdmin && (
                <Link href="/admin" className={navLinkClass(pathname.startsWith('/admin'))}>
                  <Shield size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Admin</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-border-subtle px-2.5 text-sm text-text-secondary hover:border-border-strong hover:text-text-primary active:scale-[0.985] transition-standard"
              >
                <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-8 items-center px-3 text-sm text-text-secondary hover:text-text-primary transition-standard"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="btn-primary inline-flex h-8 items-center rounded-lg px-3.5 text-sm font-medium transition-standard"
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
