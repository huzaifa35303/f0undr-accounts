'use client';

import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { validatePasswordStrength } from '@/lib/security';

interface ChangePasswordCardProps {
  hasVerifiedMfa: boolean;
  initialAal: string;
}

export function ChangePasswordCard({
  hasVerifiedMfa,
  initialAal,
}: ChangePasswordCardProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [needsElevation, setNeedsElevation] = useState(
    hasVerifiedMfa && initialAal !== 'aal2'
  );
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      setError(strength.reason || 'Choose a stronger password.');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
        if (!totpCode.trim()) {
          setNeedsElevation(true);
          setError('Enter your 6-digit authenticator code to authorize a password change.');
          setSaving(false);
          return;
        }

        const { data: factors } = await supabase.auth.mfa.listFactors();
        const factor = factors?.totp.find((f) => f.status === 'verified');
        if (!factor) {
          setError('No verified authenticator factor found.');
          setSaving(false);
          return;
        }

        const { error: mfaErr } = await supabase.auth.mfa.challengeAndVerify({
          factorId: factor.id,
          code: totpCode.trim(),
        });

        if (mfaErr) {
          setError('Invalid authenticator code.');
          setSaving(false);
          return;
        }
        setNeedsElevation(false);
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) {
        setError(updateErr.message);
      } else {
        setNewPassword('');
        setConfirmPassword('');
        setTotpCode('');
        setStatus('Your f0undr password has been updated.');
      }
    } catch {
      setError('Failed to update password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="glass-surface rounded-2xl p-6 space-y-5" aria-labelledby="change-password-heading">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-bg-subtle text-accent">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="change-password-heading" className="text-lg font-semibold text-text-primary">
            Change f0undr password
          </h2>
          <p className="text-sm text-text-secondary">
            Passwords are hashed by Supabase Auth and never readable by anyone, including admins.
          </p>
        </div>
      </div>

      <form onSubmit={handleChangePassword} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="new-pw" className="block text-sm font-medium text-text-primary">
            New password
          </label>
          <input
            id="new-pw"
            type="password"
            autoComplete="new-password"
            required
            minLength={10}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="10+ chars, upper, lower, digit"
            className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirm-pw" className="block text-sm font-medium text-text-primary">
            Confirm new password
          </label>
          <input
            id="confirm-pw"
            type="password"
            autoComplete="new-password"
            required
            minLength={10}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat new password"
            className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
          />
        </div>

        {needsElevation && (
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="pw-totp" className="block text-sm font-medium text-text-primary">
              Authenticator code (2FA required for password updates)
            </label>
            <input
              id="pw-totp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full max-w-xs rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 font-mono text-sm text-text-primary focus:border-accent"
            />
          </div>
        )}

        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            {status && <p className="text-xs text-success">{status}</p>}
            {error && (
              <p className="text-xs text-danger" role="alert">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl border border-border-strong bg-bg-subtle px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-hover disabled:opacity-50 transition-standard"
          >
            {saving ? 'Updating...' : 'Update password'}
          </button>
        </div>
      </form>
    </section>
  );
}
