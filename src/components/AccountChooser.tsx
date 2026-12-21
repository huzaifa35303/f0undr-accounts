'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, UserRoundPlus, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const storageKey = 'foundr:remembered-emails';

export function AccountChooser({ children }: { children: ReactNode }) {
  const router = useRouter();
  const authorization = useSearchParams().get('authorization_id');
  const [displayName, setDisplayName] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [remember, setRemember] = useState(false);
  const [chosen, setChosen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    async function load() {
      const { data } = await createClient().auth.getUser();
      if (!live) return;
      const email = data.user?.email || '';
      const name = data.user?.user_metadata?.display_name || data.user?.user_metadata?.full_name || data.user?.user_metadata?.name;
      setDisplayName(typeof name === 'string' ? name.trim().slice(0, 80) : '');
      setActive(email);
      try {
        const list = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (Array.isArray(list)) {
          const emails = list.filter(value => typeof value === 'string' && value.length <= 254).slice(0, 5);
          setSaved(emails);
          setRemember(emails.includes(email));
        }
      } catch {}
    }
    load().catch(() => { if (live) setError('Could not load your account. Refresh and try again.'); });
    return () => { live = false; };
  }, []);

  function save(emails: string[]) {
    setSaved(emails);
    try { localStorage.setItem(storageKey, JSON.stringify(emails)); }
    catch { setError('Your browser could not save this preference.'); }
  }

  async function switchAccount(email: string) {
    if (!authorization || busy) return;
    setBusy(true);
    try {
      if (active) {
        const result = await createClient().auth.signOut({ scope: 'local' });
        if (result.error) throw result.error;
      }
      const next = '/oauth/consent?authorization_id=' + encodeURIComponent(authorization);
      try { sessionStorage.setItem('foundr:login-hint', email); } catch {}
      router.replace('/login?next=' + encodeURIComponent(next));
    } catch {
      setError('Could not switch accounts. Please try again.');
      setBusy(false);
    }
  }

  if (chosen || !authorization) return children;
  const others = saved.filter(email => email !== active);
  const row = 'flex min-w-0 items-center gap-3 rounded-xl px-3 py-4 text-left hover:bg-bg-hover disabled:opacity-60';
  return <div className="mx-auto w-full max-w-4xl px-4 py-10">
    <section className="glass-surface overflow-hidden rounded-3xl">
      <header className="flex items-center gap-3 border-b border-border-subtle px-6 py-4 text-sm font-medium">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent font-bold text-bg">f.</span>
        Sign in with f0undr
      </header>
      <div className="grid gap-6 p-6 sm:p-10 md:grid-cols-2">
        <div>
          <h1 className="text-3xl font-medium tracking-tight">Choose an account</h1>
          <p className="mt-3 text-sm leading-6 text-text-secondary">Continue with your signed-in account or sign in with a different email.</p>
        </div>
        <div className="min-w-0 space-y-3">
          {active === null && !error && <p role="status">Checking sign-in…</p>}
          {active && <>
            <button disabled={busy} className={row+' w-full'} onClick={() => {
              save((remember ? [active, ...others] : others).slice(0,5));
              setChosen(true);
            }}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-subtle text-lg font-medium text-accent">{active[0].toUpperCase()}</span>
              <span className="min-w-0 flex-1 break-all text-sm font-medium">{displayName || active}<span className="block text-xs text-text-muted">{displayName && active + " · "}Signed in</span></span>
              <ArrowRight size={16}/>
            </button>
            <label className="flex items-center gap-2 px-3 text-xs text-text-secondary"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Remember this email on this browser (up to 5)</label>
          </>}
          {others.map(email=><div key={email} className="flex items-center border-t border-border-subtle">
            <button disabled={busy} className={row+' flex-1'} onClick={()=>switchAccount(email)}><span className="break-all text-sm">{email}<span className="block text-xs text-text-muted">Sign in again</span></span></button>
            <button aria-label={'Forget '+email} className="p-2 text-text-secondary" onClick={()=>save(saved.filter(item=>item!==email))}><X size={16}/></button>
          </div>)}
          {active !== null && <button disabled={busy} className={row+' w-full border-t border-border-subtle text-sm font-medium'} onClick={()=>switchAccount('')}>
            <UserRoundPlus size={19}/>{busy?'Opening sign-in…':active || others.length?'Use another account':'Sign in or create an account'}
          </button>}
          {active && <p className="px-3 text-xs leading-5 text-text-muted">Switching accounts signs you out of f0undr Accounts on this browser.</p>}
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        </div>
      </div>
    </section>
  </div>;
}
