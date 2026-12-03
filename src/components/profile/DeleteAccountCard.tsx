'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface DeleteAccountCardProps {
  hasVerifiedMfa: boolean;
}

export function DeleteAccountCard({ hasVerifiedMfa }: DeleteAccountCardProps) {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [needsMfaCode, setNeedsMfaCode] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (confirmation !== 'DELETE') {
      setError('Type DELETE in all caps to confirm.');
      return;
    }

    setDeleting(true);
    try {
      const supabase = createClient();

      if (hasVerifiedMfa) {
        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
          if (!totpCode.trim()) {
            setNeedsMfaCode(true);
            setError('Enter your 6-digit authenticator code to delete your account.');
            setDeleting(false);
            return;
          }
          const { data: factors } = await supabase.auth.mfa.listFactors();
          const factor = factors?.totp.find((f) => f.status === 'verified');
          if (factor) {
            const { error: mfaErr } = await supabase.auth.mfa.challengeAndVerify({
              factorId: factor.id,
              code: totpCode.trim(),
            });
            if (mfaErr) {
              setError('Invalid authenticator code.');
              setDeleting(false);
              return;
            }
          }
        }
      }

      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation }),
      });

      const payload = (await res.json()) as { error?: string; code?: string };
      if (!res.ok) {
        if (payload.code === 'mfa_required') {
          setNeedsMfaCode(true);
        }
        setError(payload.error || 'Could not delete account.');
        setDeleting(false);
        return;
      }

      router.push('/signup');
      router.refresh();
    } catch {
      setError('Failed to delete account.');
      setDeleting(false);
    }
  }

  return (
    <section
      className="glass-surface rounded-2xl border-danger/30 p-6 space-y-4"
      aria-labelledby="delete-account-heading"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-danger/40 bg-danger-subtle text-danger">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="delete-account-heading" className="text-lg font-semibold text-text-primary">
            Delete f0undr Account
          </h2>
          <p className="text-sm text-text-secondary">
            Permanently removes your profile, uploaded avatar, active device sessions, and sign-in access across all f0undr apps.
          </p>
        </div>
      </div>

      <form onSubmit={handleDeleteAccount} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="delete-confirm" className="block text-xs font-medium text-text-secondary">
              Type <span className="font-mono text-text-primary">DELETE</span> to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="DELETE"
              className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2 text-sm font-mono text-text-primary focus:border-danger"
            />
          </div>

          {needsMfaCode && (
            <div className="space-y-1.5">
              <label htmlFor="delete-totp" className="block text-xs font-medium text-text-secondary">
                Authenticator code
              </label>
              <input
                id="delete-totp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2 text-sm font-mono text-text-primary focus:border-danger"
              />
            </div>
          )}
        </div>

        {error && (
          <p className="text-xs text-danger" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={deleting || confirmation !== 'DELETE'}
          className="rounded-xl border border-danger/50 bg-danger-subtle px-4 py-2 text-sm font-semibold text-danger hover:bg-danger/20 disabled:opacity-40 transition-standard"
        >
          {deleting ? 'Deleting account...' : 'Permanently delete account'}
        </button>
      </form>
    </section>
  );
}
