'use client';

import { useState } from 'react';
import { Copy, Check, ShieldCheck, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export interface MfaFactorSummary {
  id: string;
  friendlyName: string;
  status: string;
  createdAt: string;
}

interface TwoStepMfaCardProps {
  initialFactors: MfaFactorSummary[];
  onFactorsChanged?: (hasVerified: boolean) => void;
}

export function TwoStepMfaCard({
  initialFactors,
  onFactorsChanged,
}: TwoStepMfaCardProps) {
  const [factors, setFactors] = useState<MfaFactorSummary[]>(initialFactors);
  const [enrolling, setEnrolling] = useState(false);
  const [pendingFactorId, setPendingFactorId] = useState<string | null>(null);
  const [qrCodeSvg, setQrCodeSvg] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [friendlyName, setFriendlyName] = useState('Authenticator App');
  const [verifyCode, setVerifyCode] = useState('');
  const [pendingRemoveFactorId, setPendingRemoveFactorId] = useState<string | null>(null);
  const [removeCode, setRemoveCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refreshFactors() {
    const supabase = createClient();
    const { data } = await supabase.auth.mfa.listFactors();
    const next: MfaFactorSummary[] = (data?.totp ?? []).map((f) => ({
      id: f.id,
      friendlyName: f.friendly_name || 'Authenticator App',
      status: f.status,
      createdAt: f.created_at,
    }));
    setFactors(next);
    onFactorsChanged?.(next.some((f) => f.status === 'verified'));
  }

  async function handleStartEnroll() {
    setError(null);
    setStatus(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        issuer: 'f0undr',
        friendlyName: friendlyName.trim() || 'Authenticator App',
      });

      if (enrollErr || !data) {
        setError(enrollErr?.message || 'Could not start authenticator enrollment.');
        setLoading(false);
        return;
      }

      setPendingFactorId(data.id);
      setQrCodeSvg(data.totp.qr_code);
      setSecret(data.totp.secret);
      setEnrolling(true);
    } catch {
      setError('Failed to start two-step enrollment.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyEnrollment(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingFactorId) return;

    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: pendingFactorId,
        code: verifyCode.trim(),
      });

      if (verifyErr) {
        setError('Code did not match. Check your authenticator clock and try again.');
        setLoading(false);
        return;
      }

      setEnrolling(false);
      setPendingFactorId(null);
      setQrCodeSvg(null);
      setSecret(null);
      setVerifyCode('');
      await refreshFactors();
      setStatus('Two-step login is now active on your f0undr Account.');
    } catch {
      setError('Could not verify authenticator code.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelEnroll() {
    if (pendingFactorId) {
      const supabase = createClient();
      await supabase.auth.mfa.unenroll({ factorId: pendingFactorId });
    }
    setEnrolling(false);
    setPendingFactorId(null);
    setQrCodeSvg(null);
    setSecret(null);
    setVerifyCode('');
  }

  async function handleRemoveFactor(factorId: string) {
    setError(null);
    setStatus(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
        setPendingRemoveFactorId(factorId);
        setLoading(false);
        return;
      }

      const { error: unenrollErr } = await supabase.auth.mfa.unenroll({ factorId });

      if (unenrollErr) {
        if (/aal2/i.test(unenrollErr.message)) {
          setPendingRemoveFactorId(factorId);
        } else {
          setError(unenrollErr.message);
        }
      } else {
        setPendingRemoveFactorId(null);
        await refreshFactors();
        setStatus('Authenticator removed.');
      }
    } catch {
      setError('Failed to remove authenticator.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmRemoveWithCode(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingRemoveFactorId) return;
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: pendingRemoveFactorId,
        code: removeCode.trim(),
      });

      if (verifyErr) {
        setError('Invalid 6-digit authenticator code.');
        setLoading(false);
        return;
      }

      const { error: unenrollErr } = await supabase.auth.mfa.unenroll({
        factorId: pendingRemoveFactorId,
      });

      if (unenrollErr) {
        setError(unenrollErr.message);
      } else {
        setPendingRemoveFactorId(null);
        setRemoveCode('');
        await refreshFactors();
        setStatus('Authenticator removed.');
      }
    } catch {
      setError('Failed to verify and remove authenticator.');
    } finally {
      setLoading(false);
    }
  }

  async function copySecret() {
    if (!secret) return;
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const verifiedFactors = factors.filter((f) => f.status === 'verified');
  const qrDataUri = qrCodeSvg
    ? qrCodeSvg.startsWith('data:')
      ? qrCodeSvg
      : `data:image/svg+xml;utf8,${encodeURIComponent(qrCodeSvg)}`
    : null;

  return (
    <section className="glass-surface rounded-2xl p-6 space-y-5" aria-labelledby="mfa-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-bg-subtle text-accent">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="mfa-heading" className="text-lg font-semibold text-text-primary">
              Two-step login (Authenticator app)
            </h2>
            <p className="text-sm text-text-secondary">
              Require a 6-digit TOTP code from Google Authenticator, 1Password, or Authy at sign-in.
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            verifiedFactors.length > 0
              ? 'bg-success-subtle text-success border border-success/30'
              : 'bg-bg-subtle text-text-secondary border border-border-subtle'
          }`}
        >
          {verifiedFactors.length > 0 ? 'Enabled' : 'Off'}
        </span>
      </div>

      {verifiedFactors.length > 0 && (
        <ul className="space-y-2.5">
          {verifiedFactors.map((factor) => (
            <li
              key={factor.id}
              className="rounded-xl border border-border-subtle bg-bg-subtle px-4 py-3 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-text-primary">{factor.friendlyName}</p>
                  <p className="text-xs text-text-muted">
                    Added {new Date(factor.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveFactor(factor.id)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs text-text-secondary hover:border-danger/40 hover:text-danger transition-standard"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>

              {pendingRemoveFactorId === factor.id && (
                <form
                  onSubmit={handleConfirmRemoveWithCode}
                  className="flex flex-wrap items-end gap-2.5 border-t border-border-subtle pt-3"
                >
                  <div className="space-y-1">
                    <label htmlFor={`remove-totp-${factor.id}`} className="block text-xs text-text-secondary">
                      Enter 6-digit code to confirm removal
                    </label>
                    <input
                      id={`remove-totp-${factor.id}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={removeCode}
                      onChange={(e) => setRemoveCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-36 rounded-xl border border-border-strong bg-bg px-3 py-1.5 font-mono text-sm text-text-primary focus:border-accent"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading || removeCode.length !== 6}
                    className="rounded-xl border border-danger/50 bg-danger-subtle px-3.5 py-1.5 text-xs font-semibold text-danger hover:bg-danger/20 disabled:opacity-40 transition-standard"
                  >
                    {loading ? 'Removing...' : 'Confirm remove'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingRemoveFactorId(null);
                      setRemoveCode('');
                    }}
                    className="rounded-xl border border-border-subtle px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {!enrolling ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5 flex-1 min-w-[200px]">
            <label htmlFor="factor-label" className="block text-xs font-medium text-text-secondary">
              Device label
            </label>
            <input
              id="factor-label"
              type="text"
              maxLength={40}
              value={friendlyName}
              onChange={(e) => setFriendlyName(e.target.value)}
              placeholder="e.g. Pixel 9 Authenticator"
              className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2 text-sm text-text-primary focus:border-accent"
            />
          </div>
          <button
            type="button"
            onClick={handleStartEnroll}
            disabled={loading}
            className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50 transition-standard"
          >
            {loading ? 'Generating QR...' : 'Set up authenticator app'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleVerifyEnrollment} className="space-y-4 rounded-xl border border-border-strong bg-bg-subtle p-4">
          <div className="grid gap-5 sm:grid-cols-[160px_minmax(0,1fr)] items-center">
            {qrDataUri && (
              <div className="mx-auto rounded-xl bg-white p-2.5">
                <img src={qrDataUri} alt="Authenticator QR code" className="h-36 w-36" />
              </div>
            )}
            <div className="space-y-3">
              <p className="text-sm text-text-primary font-medium">
                1. Scan this QR code in your authenticator app
              </p>
              {secret && (
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate rounded-lg border border-border-subtle bg-bg px-3 py-1.5 font-mono text-xs text-text-secondary">
                    {secret}
                  </code>
                  <button
                    type="button"
                    onClick={copySecret}
                    className="inline-flex items-center gap-1 rounded-lg border border-border-strong px-2.5 py-1.5 text-xs text-text-primary hover:bg-bg-hover"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="enroll-code" className="block text-xs font-medium text-text-secondary">
                  2. Enter the 6-digit code to activate
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="enroll-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-36 rounded-xl border border-border-strong bg-bg px-3.5 py-2 font-mono text-sm text-text-primary focus:border-accent"
                  />
                  <button
                    type="submit"
                    disabled={loading || verifyCode.length !== 6}
                    className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50 transition-standard"
                  >
                    {loading ? 'Verifying...' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEnroll}
                    className="rounded-xl border border-border-subtle px-3 py-2 text-xs text-text-secondary hover:text-text-primary"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {status && <p className="text-xs text-success">{status}</p>}
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
