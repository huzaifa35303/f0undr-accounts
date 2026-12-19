import { Check } from 'lucide-react';
import type { AdminUserRow } from './AdminDashboardClient';

export function UserDirectory({ initialUsers }: { initialUsers: AdminUserRow[] }) {
  return (
    <section className="glass-surface rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-medium text-text-primary">Registered accounts</h2>
          <p className="text-xs text-text-secondary">
            Shows account metadata only. Passwords and password hashes are never queried or shown.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-success/30 bg-success-subtle px-2.5 py-1 text-xs text-success">
          <Check size={14} strokeWidth={1.5} aria-hidden="true" />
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
                    className={`rounded-md px-2 py-0.5 text-xs ${
                      u.emailConfirmed
                        ? 'bg-success-subtle text-success'
                        : 'bg-warning-subtle text-warning'
                    }`}
                  >
                    {u.emailConfirmed ? 'Verified' : 'Pending'}
                  </span>
                </td>
                <td className="py-3 pr-4 font-mono text-xs text-text-secondary">{u.role}</td>
                <td className="py-3 text-xs text-text-muted tabular-nums">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
