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
        err instanceof Error ? err.message : 'Could not launch Sign in with f0undr.'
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
        className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-accent/50 bg-accent-subtle px-5 py-2.5 text-sm font-semibold text-text-primary hover:bg-accent/20 disabled:opacity-50 transition-standard"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-accent text-bg font-mono text-xs font-semibold">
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
