'use client';

import { useState } from 'react';
import { Flag, ShieldCheck, Users, Activity, CheckCircle2 } from 'lucide-react';

export interface AdminStats {
  total_users: number;
  verified_users: number;
  mfa_enabled_users: number;
  active_sessions: number;
  open_reports: number;
  total_reports: number;
}

export interface AdminReportRow {
  id: string;
  reporter_id: string | null;
  category: string;
  subject: string;
  description: string;
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminUserRow {
  id: string;
  displayName: string;
  role: string;
  email: string;
  emailConfirmed: boolean;
  lastSignInAt: string | null;
  createdAt: string;
}

interface AdminDashboardClientProps {
  initialStats: AdminStats;
  initialReports: AdminReportRow[];
  initialUsers: AdminUserRow[];
}

export function AdminDashboardClient({
  initialStats,
  initialReports,
  initialUsers,
}: AdminDashboardClientProps) {
  const [stats, setStats] = useState<AdminStats>(initialStats);
  const [reports, setReports] = useState<AdminReportRow[]>(initialReports);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedReport, setSelectedReport] = useState<AdminReportRow | null>(
    initialReports[0] ?? null
  );
  const [nextStatus, setNextStatus] = useState<AdminReportRow['status']>(
    initialReports[0]?.status ?? 'open'
  );
  const [adminNotes, setAdminNotes] = useState(initialReports[0]?.admin_notes ?? '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function selectReport(report: AdminReportRow) {
    setSelectedReport(report);
    setNextStatus(report.status);
    setAdminNotes(report.admin_notes ?? '');
    setFeedback(null);
    setError(null);
  }

  async function handleUpdateReport(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedReport) return;

    setSaving(true);
    setFeedback(null);
    setError(null);

    try {
      const res = await fetch('/api/admin/overview', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId: selectedReport.id,
          status: nextStatus,
          adminNotes,
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        report?: { id: string; status: AdminReportRow['status']; admin_notes: string | null; updated_at: string };
      };

      if (!res.ok || !payload.report) {
        setError(payload.error || 'Could not update report.');
        setSaving(false);
        return;
      }

      const updatedReports = reports.map((r) =>
        r.id === selectedReport.id
          ? {
              ...r,
              status: payload.report!.status,
              admin_notes: payload.report!.admin_notes,
              updated_at: payload.report!.updated_at,
            }
          : r
      );
      setReports(updatedReports);
      setSelectedReport((prev) =>
        prev
          ? {
              ...prev,
              status: payload.report!.status,
              admin_notes: payload.report!.admin_notes,
              updated_at: payload.report!.updated_at,
            }
          : null
      );
      setStats((prev) => ({
        ...prev,
        open_reports: updatedReports.filter((r) =>
          r.status === 'open' || r.status === 'investigating'
        ).length,
      }));
      setFeedback('Report updated.');
    } catch {
      setError('Failed to save report update.');
    } finally {
      setSaving(false);
    }
  }

  const visibleReports =
    filterStatus === 'all'
      ? reports
      : reports.filter((r) => r.status === filterStatus);

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Account metrics">
        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-medium">Total users</span>
            <Users className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="text-3xl font-semibold tabular-nums text-text-primary">{stats.total_users}</p>
          <p className="text-xs text-text-muted tabular-nums">{stats.verified_users} email verified</p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-medium">Two-step (2FA) users</span>
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
          </div>
          <p className="text-3xl font-semibold tabular-nums text-text-primary">{stats.mfa_enabled_users}</p>
          <p className="text-xs text-text-muted">TOTP authenticator enrolled</p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-medium">Active sessions</span>
            <Activity className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="text-3xl font-semibold tabular-nums text-text-primary">{stats.active_sessions}</p>
          <p className="text-xs text-text-muted">Across connected devices</p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-medium">Open reports</span>
            <Flag className="h-4 w-4 text-warning" aria-hidden="true" />
          </div>
          <p className="text-3xl font-semibold tabular-nums text-text-primary">{stats.open_reports}</p>
          <p className="text-xs text-text-muted tabular-nums">{stats.total_reports} total submitted</p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="glass-surface rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-text-primary">Reports queue</h2>
            <select
              aria-label="Filter reports by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-xl border border-border-strong bg-bg-subtle px-3 py-1.5 text-xs text-text-primary focus:border-accent"
            >
              <option value="all">All ({reports.length})</option>
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>

          {visibleReports.length === 0 ? (
            <p className="text-sm text-text-muted">No reports match this filter.</p>
          ) : (
            <ul className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {visibleReports.map((report) => {
                const isSelected = selectedReport?.id === report.id;
                return (
                  <li key={report.id}>
                    <button
                      type="button"
                      onClick={() => selectReport(report)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-standard ${
                        isSelected
                          ? 'border-accent/60 bg-accent-subtle'
                          : 'border-border-subtle bg-bg-subtle hover:border-border-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-text-primary">
                          {report.subject}
                        </span>
                        <span className="rounded-full border border-border-subtle bg-bg px-2.5 py-0.5 text-[11px] text-text-secondary">
                          {report.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-text-muted">
                        {report.category} · {new Date(report.created_at).toLocaleString()}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="glass-surface rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-text-primary">Triage report</h2>
          {!selectedReport ? (
            <p className="text-sm text-text-muted">Select a report from the queue to review it.</p>
          ) : (
            <form onSubmit={handleUpdateReport} className="space-y-4">
              <div className="rounded-xl border border-border-subtle bg-bg-subtle p-4 space-y-2">
                <p className="text-sm font-semibold text-text-primary">{selectedReport.subject}</p>
                <p className="text-xs text-text-muted">
                  Category: {selectedReport.category} · Reporter ID:{' '}
                  <span className="font-mono">{selectedReport.reporter_id || 'deleted-user'}</span>
                </p>
                <p className="text-sm text-text-secondary whitespace-pre-wrap pt-1">
                  {selectedReport.description}
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-report-status" className="block text-sm font-medium text-text-primary">
                  Resolution status
                </label>
                <select
                  id="admin-report-status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as AdminReportRow['status'])}
                  className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2 text-sm text-text-primary focus:border-accent"
                >
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-notes" className="block text-sm font-medium text-text-primary">
                  Response note (visible to reporter)
                </label>
                <textarea
                  id="admin-notes"
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Optional action taken or note to the user..."
                  className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2 text-sm text-text-primary focus:border-accent"
                />
              </div>

              {feedback && <p className="text-xs text-success">{feedback}</p>}
              {error && (
                <p className="text-xs text-danger" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50 transition-standard"
              >
                {saving ? 'Saving...' : 'Save resolution'}
              </button>
            </form>
          )}
        </div>
      </section>

      <section className="glass-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">Registered accounts</h2>
            <p className="text-xs text-text-secondary">
              Shows account metadata only. Passwords and password hashes are never queried or shown.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success-subtle px-3 py-1 text-xs text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Zero password exposure
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-subtle text-xs text-text-secondary">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Name</th>
                <th className="py-2.5 pr-4 font-medium">Email</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 pr-4 font-medium">Role</th>
                <th className="py-2.5 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {initialUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 text-text-primary font-medium">{u.displayName || '—'}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-text-secondary">{u.email}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs ${
                        u.emailConfirmed
                          ? 'bg-success-subtle text-success'
                          : 'bg-warning-subtle text-warning'
                      }`}
                    >
                      {u.emailConfirmed ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-text-secondary">{u.role}</td>
                  <td className="py-3 text-xs text-text-muted">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
