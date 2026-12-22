'use client';

import { useState } from 'react';
import { Laptop, LogOut, Smartphone, Tablet, Terminal } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { parseUserAgent } from '@/lib/userAgent';

export interface DeviceSession {
  id: string;
  created_at: string;
  updated_at: string;
  user_agent: string;
  ip: string;
  aal: string;
}

interface DevicesCardProps {
  initialSessions: DeviceSession[];
  currentSessionId: string | null;
}

export function DevicesCard({ initialSessions, currentSessionId }: DevicesCardProps) {
  const [sessions, setSessions] = useState<DeviceSession[]>(initialSessions);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [revokingOthers, setRevokingOthers] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRevokeSession(sessionId: string) {
    setError(null);
    setStatus(null);
    setBusyId(sessionId);

    try {
      const supabase = createClient();
      const { data: revoked, error: rpcErr } = await supabase.rpc('revoke_my_session', {
        p_session_id: sessionId,
      });

      if (rpcErr || !revoked) {
        setError(rpcErr?.message || 'Could not sign out that device');
      } else {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        setStatus('Device session signed out');
      }
    } catch {
      setError('Failed to revoke session');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSignOutOtherDevices() {
    setError(null);
    setStatus(null);
    setRevokingOthers(true);

    try {
      const supabase = createClient();
      const { error: signOutErr } = await supabase.auth.signOut({ scope: 'others' });
      if (signOutErr) {
        setError(signOutErr.message);
      } else {
        setSessions((prev) =>
          currentSessionId ? prev.filter((s) => s.id === currentSessionId) : prev
        );
        setStatus('Signed out of all other devices');
      }
    } catch {
      setError('Could not sign out other devices');
    } finally {
      setRevokingOthers(false);
    }
  }

  function renderIcon(deviceType: ReturnType<typeof parseUserAgent>['deviceType']) {
    if (deviceType === 'Mobile') return <Smartphone size={16} strokeWidth={1.5} aria-hidden="true" />;
    if (deviceType === 'Tablet') return <Tablet size={16} strokeWidth={1.5} aria-hidden="true" />;
    if (deviceType === 'Client') return <Terminal size={16} strokeWidth={1.5} aria-hidden="true" />;
    return <Laptop size={16} strokeWidth={1.5} aria-hidden="true" />;
  }

  return (
    <section className="glass-surface rounded-2xl p-6 space-y-5" aria-labelledby="devices-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="devices-heading" className="text-lg font-medium text-text-primary">
            Logged-in devices
          </h2>
          <p className="text-sm text-text-secondary">
            Review active sessions across f0undr and revoke any device you do not recognize
          </p>
        </div>

        {sessions.length > 1 && (
          <button
            type="button"
            onClick={handleSignOutOtherDevices}
            disabled={revokingOthers}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-bg-hover px-3.5 text-xs font-medium text-text-primary hover:border-text-muted disabled:opacity-50 transition-standard"
          >
            <LogOut size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>{revokingOthers ? 'Signing out...' : 'Log out all other devices'}</span>
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <p className="text-sm text-text-muted">No active device sessions found</p>
      ) : (
        <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg">
          {sessions.map((session) => {
            const parsed = parseUserAgent(session.user_agent);
            const isCurrent = currentSessionId === session.id;

            return (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-subtle text-text-secondary">
                    {renderIcon(parsed.deviceType)}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-text-primary">
                        {parsed.browser} on {parsed.os}
                      </span>
                      {isCurrent && (
                        <span className="rounded-md bg-accent-subtle px-2 py-0.5 text-xs font-medium text-accent">
                          Current device
                        </span>
                      )}
                      <span className="rounded-md border border-border-subtle px-1.5 py-0.5 font-mono text-[11px] text-text-muted">
                        {session.aal}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted tabular-nums">
                      Signed in {new Date(session.created_at).toLocaleString()} · IP <span className="font-mono">{session.ip}</span> · Active{' '}
                      {new Date(session.updated_at || session.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                {!isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(session.id)}
                    disabled={busyId === session.id}
                    className="h-8 rounded-lg border border-border-strong px-3 text-xs font-medium text-text-primary hover:border-danger/50 hover:text-danger disabled:opacity-50 transition-standard"
                  >
                    {busyId === session.id ? 'Signing out...' : 'Log out'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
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
