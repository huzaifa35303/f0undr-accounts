'use client';

import { useEffect, useState } from 'react';
import { AppWindow, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface ConnectedGrant {
  clientId: string;
  clientName: string;
  scopes: string[];
  grantedAt: string;
}

export function ConnectedAppsCard() {
  const [grants, setGrants] = useState<ConnectedGrant[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadGrants() {
      try {
        const supabase = createClient();
        const { data, error: grantsErr } = await supabase.auth.oauth.listGrants();
        if (!active) return;
        if (grantsErr || !Array.isArray(data)) throw new Error();
        {
          setGrants(
            data.map((g) => ({
              clientId: g.client.id,
              clientName: g.client.name || 'f0undr App',
              scopes: g.scopes,
              grantedAt: g.granted_at,
            }))
          );
        }
      } catch {
        if (active) setError("Could not load connected apps. Reload to retry.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadGrants();
    return () => {
      active = false;
    };
  }, []);

  async function handleRevoke(clientId: string) {
    setError(null);
    setRevokingId(clientId);
    try {
      const supabase = createClient();
      const { error: revokeErr } = await supabase.auth.oauth.revokeGrant({ clientId });
      if (revokeErr) {
        setError(revokeErr.message);
      } else {
        setGrants((prev) => prev.filter((g) => g.clientId !== clientId));
      }
    } catch {
      setError('Could not revoke app access');
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <section className="glass-surface rounded-2xl p-6 space-y-4" aria-labelledby="connected-apps-heading">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg text-text-secondary">
          <AppWindow size={16} strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div>
          <h2 id="connected-apps-heading" className="text-lg font-medium text-text-primary">
            Connected f0undr apps
          </h2>
          <p className="text-sm text-text-secondary">
            Websites and apps authorized via Sign in with f0undr
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-text-muted">Checking authorized apps...</p>
      ) : error && !grants.length ? null : grants.length === 0 ? (
        <p className="text-sm text-text-muted">
          No ecosystem apps have active OAuth access yet
        </p>
      ) : (
        <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg">
          {grants.map((grant) => (
            <li
              key={grant.clientId}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-text-primary">{grant.clientName}</p>
                <p className="text-xs text-text-muted tabular-nums">
                  Scopes <span className="font-mono">{grant.scopes.join(', ')}</span> · Authorized{' '}
                  {new Date(grant.grantedAt).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRevoke(grant.clientId)}
                disabled={revokingId === grant.clientId}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle px-3 text-xs text-text-secondary hover:border-danger/40 hover:text-danger transition-standard"
              >
                <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>{revokingId === grant.clientId ? 'Revoking...' : 'Revoke'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
