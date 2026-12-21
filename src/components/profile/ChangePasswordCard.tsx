'use client';

import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { usePasswordEmail } from '@/components/usePasswordEmail';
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
  const emailCheck = usePasswordEmail();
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
      setError('New passwords do not match');
      return;
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      setError(strength.reason || 'Choose a stronger password');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
        if (!totpCode.trim()) {
          setNeedsElevation(true);
          setError('Enter your 6-digit authenticator code to authorize a password change');
          setSaving(false);
          return;
        }

        const { data: factors } = await supabase.auth.mfa.listFactors();
        const factor = factors?.totp.find((f) => f.status === 'verified');
        if (!factor) {
          setError('No verified authenticator factor found');
          setSaving(false);
          return;
        }

        const { error: mfaErr } = await supabase.auth.mfa.challengeAndVerify({
          factorId: factor.id,
          code: totpCode.trim(),
        });

        if (mfaErr) {
          setError('Invalid authenticator code');
          setSaving(false);
          return;
        }
        setNeedsElevation(false);
      }

      const result = await emailCheck.submit(newPassword);
      if (!result.done && !result.error) {
        setSaving(false);
        return;
      }
      if (result.error) {
        setError(result.error);
      } else {
        setNewPassword('');
        setConfirmPassword('');
        setTotpCode('');
        setStatus('Password updated');
      }
    } catch {
      setError('Failed to update password');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="glass-surface rounded-2xl p-6 space-y-5" aria-labelledby="change-password-heading">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg text-text-secondary">
          <KeyRound size={16} strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div>
          <h2 id="change-password-heading" className="text-lg font-medium text-text-primary">
            Change f0undr password
          </h2>
          <p className="text-sm text-text-secondary">
            Verify your email before saving a new password.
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
            placeholder="10+ characters"
            className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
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
            placeholder="Repeat password"
            className="h-10 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
          />
        </div>

        {emailCheck.field}
        {needsElevation && (
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="pw-totp" className="block text-sm font-medium text-text-primary">
              Authenticator code
            </label>
            <input
              id="pw-totp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="h-10 w-full max-w-xs rounded-lg border border-border-strong bg-bg px-3.5 font-mono text-sm tabular-nums text-text-primary focus:border-accent"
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
            className="h-9 rounded-lg border border-border-strong bg-bg-hover px-4 text-sm font-medium text-text-primary hover:border-text-muted active:scale-[0.985] disabled:opacity-50 transition-standard"
          >
            {saving ? 'Please wait…' : emailCheck.label}
          </button>
        </div>
      </form>
    </section>
  );
}
