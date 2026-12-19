'use client';

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { AuthenticatorEnrollment } from './AuthenticatorEnrollment';
import { AuthenticatorList } from './AuthenticatorList';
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
        setError(enrollErr?.message || 'Could not start authenticator enrollment');
        setLoading(false);
        return;
      }

      setPendingFactorId(data.id);
      setQrCodeSvg(data.totp.qr_code);
      setSecret(data.totp.secret);
      setEnrolling(true);
    } catch {
      setError('Failed to start two-step enrollment');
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
      setStatus('Two-step login is now active');
    } catch {
      setError('Could not verify authenticator code');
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
        setStatus('Authenticator removed');
      }
    } catch {
      setError('Failed to remove authenticator');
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
        setError('Invalid 6-digit authenticator code');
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
        setStatus('Authenticator removed');
      }
    } catch {
      setError('Failed to verify and remove authenticator');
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
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg text-text-secondary">
            <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div>
            <h2 id="mfa-heading" className="text-lg font-medium text-text-primary">
              Two-step login (Authenticator app)
            </h2>
            <p className="text-sm text-text-secondary">
              Require a 6-digit TOTP code at sign-in
            </p>
          </div>
        </div>

        <span
          className={`rounded-md border px-2.5 py-0.5 text-xs font-medium ${
            verifiedFactors.length > 0
              ? 'bg-success-subtle text-success border-success/30'
              : 'bg-bg text-text-muted border-border-subtle'
          }`}
        >
          {verifiedFactors.length > 0 ? 'Enabled' : 'Off'}
        </span>
      </div>

      {verifiedFactors.length > 0 && (
        <AuthenticatorList
          verifiedFactors={verifiedFactors}
          pendingRemoveFactorId={pendingRemoveFactorId}
          loading={loading}
          removeCode={removeCode}
          setRemoveCode={setRemoveCode}
          handleRemoveFactor={handleRemoveFactor}
          handleConfirmRemoveWithCode={handleConfirmRemoveWithCode}
          cancelRemoval={() => {
            setPendingRemoveFactorId(null);
            setRemoveCode('');
          }}
        />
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
              placeholder="Pixel 9 Authenticator"
              className="h-9 w-full rounded-lg border border-border-strong bg-bg px-3.5 text-sm text-text-primary focus:border-accent"
            />
          </div>
          <button
            type="button"
            onClick={handleStartEnroll}
            disabled={loading}
            className="btn-primary h-9 rounded-lg px-4 text-sm font-medium disabled:opacity-50 transition-standard"
          >
            {loading ? 'Generating QR...' : 'Set up authenticator app'}
          </button>
        </div>
      ) : (
        <AuthenticatorEnrollment
          qrDataUri={qrDataUri}
          secret={secret}
          copied={copied}
          loading={loading}
          verifyCode={verifyCode}
          setVerifyCode={setVerifyCode}
          copySecret={copySecret}
          handleVerifyEnrollment={handleVerifyEnrollment}
          handleCancelEnroll={handleCancelEnroll}
        />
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
