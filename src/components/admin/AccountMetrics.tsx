import type { AdminStats } from './AdminDashboardClient';

export function AccountMetrics({ stats }: { stats: AdminStats }) {
  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Account metrics">
      <div className="glass-surface rounded-xl p-5 space-y-1.5">
        <p className="text-xs text-text-secondary">Total users</p>
        <p className="text-3xl font-medium tabular-nums text-text-primary">{stats.total_users}</p>
        <p className="text-xs text-text-muted tabular-nums">{stats.verified_users} email verified</p>
      </div>

      <div className="glass-surface rounded-xl p-5 space-y-1.5">
        <p className="text-xs text-text-secondary">Two-step (2FA) users</p>
        <p className="text-3xl font-medium tabular-nums text-text-primary">{stats.mfa_enabled_users}</p>
        <p className="text-xs text-text-muted">TOTP authenticator enrolled</p>
      </div>

      <div className="glass-surface rounded-xl p-5 space-y-1.5">
        <p className="text-xs text-text-secondary">Active sessions</p>
        <p className="text-3xl font-medium tabular-nums text-text-primary">{stats.active_sessions}</p>
        <p className="text-xs text-text-muted">Connected devices</p>
      </div>

      <div className="glass-surface rounded-xl p-5 space-y-1.5">
        <p className="text-xs text-text-secondary">Open reports</p>
        <p className="text-3xl font-medium tabular-nums text-text-primary">{stats.open_reports}</p>
        <p className="text-xs text-text-muted tabular-nums">{stats.total_reports} total submitted</p>
      </div>
    </section>
  );
}
