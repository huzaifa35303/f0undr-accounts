import { Trash2 } from 'lucide-react';
import type { MfaFactorSummary } from './TwoStepMfaCard';

interface ListProps {
  verifiedFactors: MfaFactorSummary[];
  pendingRemoveFactorId: string | null;
  loading: boolean;
  removeCode: string;
  setRemoveCode: (code: string) => void;
  handleRemoveFactor: (id: string) => void;
  handleConfirmRemoveWithCode: React.FormEventHandler<HTMLFormElement>;
  cancelRemoval: () => void;
}

export function AuthenticatorList({
  verifiedFactors, pendingRemoveFactorId, loading, removeCode, setRemoveCode,
  handleRemoveFactor, handleConfirmRemoveWithCode, cancelRemoval,
}: ListProps) {
  return (
    <ul className="space-y-2.5">
      {verifiedFactors.map((factor) => (
        <li
          key={factor.id}
          className="rounded-lg border border-border-subtle bg-bg px-4 py-3 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-text-primary">{factor.friendlyName}</p>
              <p className="text-xs text-text-muted tabular-nums">
                Added {new Date(factor.createdAt).toLocaleDateString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleRemoveFactor(factor.id)}
              disabled={loading}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle px-3 text-xs text-text-secondary hover:border-danger/40 hover:text-danger transition-standard"
            >
              <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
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
                  className="h-9 w-36 rounded-lg border border-border-strong bg-bg-subtle px-3 font-mono text-sm tabular-nums text-text-primary focus:border-accent"
                />
              </div>
              <button
                type="submit"
                disabled={loading || removeCode.length !== 6}
                className="h-9 rounded-lg border border-danger/50 bg-danger-subtle px-3.5 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-40 transition-standard"
              >
                {loading ? 'Removing...' : 'Confirm remove'}
              </button>
              <button
                type="button"
                onClick={cancelRemoval}
                className="h-9 rounded-lg border border-border-subtle px-3 text-xs text-text-secondary hover:text-text-primary"
              >
                Cancel
              </button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
