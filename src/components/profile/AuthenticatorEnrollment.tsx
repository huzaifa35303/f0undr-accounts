import { Check, Copy } from 'lucide-react';

interface EnrollmentProps {
  qrDataUri: string | null;
  secret: string | null;
  copied: boolean;
  loading: boolean;
  verifyCode: string;
  setVerifyCode: (code: string) => void;
  copySecret: () => void;
  handleVerifyEnrollment: React.FormEventHandler<HTMLFormElement>;
  handleCancelEnroll: () => void;
}

export function AuthenticatorEnrollment({
  qrDataUri, secret, copied, loading, verifyCode, setVerifyCode,
  copySecret, handleVerifyEnrollment, handleCancelEnroll,
}: EnrollmentProps) {
  return (
    <form onSubmit={handleVerifyEnrollment} className="space-y-4 rounded-xl border border-border-strong bg-bg p-4">
      <div className="grid gap-5 sm:grid-cols-[160px_minmax(0,1fr)] items-center">
        {qrDataUri && (
          <div className="mx-auto rounded-lg bg-white p-2.5">
            <img src={qrDataUri} alt="Authenticator QR code" className="h-36 w-36" />
          </div>
        )}
        <div className="space-y-3">
          <p className="text-sm font-medium text-text-primary">
            1. Scan this QR code in your authenticator app
          </p>
          {secret && (
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded-lg border border-border-subtle bg-bg-subtle px-3 py-1.5 font-mono text-xs text-text-secondary">
                {secret}
              </code>
              <button
                type="button"
                onClick={copySecret}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-strong px-2.5 text-xs text-text-primary hover:bg-bg-hover"
              >
                {copied ? <Check size={14} strokeWidth={1.5} className="text-success" /> : <Copy size={14} strokeWidth={1.5} />}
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
                className="h-9 w-36 rounded-lg border border-border-strong bg-bg-subtle px-3.5 font-mono text-sm tabular-nums text-text-primary focus:border-accent"
              />
              <button
                type="submit"
                disabled={loading || verifyCode.length !== 6}
                className="btn-primary h-9 rounded-lg px-4 text-sm font-medium disabled:opacity-50 transition-standard"
              >
                {loading ? 'Verifying...' : 'Activate'}
              </button>
              <button
                type="button"
                onClick={handleCancelEnroll}
                className="h-9 rounded-lg border border-border-subtle px-3 text-xs text-text-secondary hover:text-text-primary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
