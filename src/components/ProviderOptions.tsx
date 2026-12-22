'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

let pending: Promise<{ google: boolean; passkeys: boolean }> | undefined;

export function useProviders() {
  const [providers, setProviders] = useState({ google: false, passkeys: false });
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !apikey) return;
    pending ??= fetch(url + '/auth/v1/settings', { headers: { apikey }, signal: AbortSignal.timeout(5000) })
      .then(response => response.json()).then(settings => ({
        google: settings.external?.google === true,
        passkeys: settings.passkeys_enabled === true && !!window.PublicKeyCredential,
      })).catch(() => {
        pending = undefined;
        return { google: false, passkeys: false };
      });
    void pending.then(setProviders);
  }, []);
  return providers;
}

export function PasskeyButton({ onLogin }: { onLogin?: (mfa: boolean) => void }) {
  const { passkeys } = useProviders();
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  if (!passkeys) return null;

  async function start() {
    setBusy(true);
    setMessage('');
    try {
      const { auth } = createClient();
      if (onLogin) {
        const result = await auth.signInWithPasskey();
        if (result.error) throw result.error;
        const { data, error } = await auth.mfa.getAuthenticatorAssuranceLevel();
        if (error || !data?.currentLevel) {
          await auth.signOut({ scope: 'local' });
          throw Error();
        }
        onLogin(data.nextLevel === 'aal2' && data.currentLevel !== 'aal2');
      } else {
        const result = await auth.registerPasskey();
        if (result.error) throw result.error;
        setMessage('Passkey added. You can use it next time you sign in.');
      }
    } catch {
      setMessage('Passkey verification did not finish. Try again or use your password.');
    } finally {
      setBusy(false);
    }
  }

  return <div>
    <button type="button" disabled={busy} onClick={start} className="w-full rounded-lg border border-border-strong p-3 text-sm hover:bg-bg-hover">
      {busy ? 'Waiting for your device…' : onLogin ? 'Sign in with a passkey' : 'Add a passkey'}
    </button>
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
  </div>;
}
