'use client';

import { useState } from 'react';
import {
  startF0undrOAuthLogin,
  type F0undrOAuthConfig,
} from '@/lib/f0undrOAuthClient';

interface SignInWithF0undrButtonProps {
  config: F0undrOAuthConfig;
  label?: string;
}

export function SignInWithF0undrButton({
  config,
  label = 'Sign in with f0undr',
}: SignInWithF0undrButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setLoading(true);
    try {
      await startF0undrOAuthLogin(config);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not launch Sign in with f0undr'
      );
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="btn-primary inline-flex h-10 items-center justify-center gap-2.5 rounded-lg px-4 text-sm font-medium disabled:opacity-50 transition-standard"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded bg-bg text-accent font-mono text-[11px] font-medium">
          f0
        </span>
        <span>{loading ? 'Opening f0undr Accounts...' : label}</span>
      </button>
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
