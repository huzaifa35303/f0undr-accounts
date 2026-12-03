'use client';

import { useState } from 'react';
import { Flag } from 'lucide-react';

export interface UserReportItem {
  id: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

interface ReportsClientProps {
  initialReports: UserReportItem[];
}

const STATUS_BADGE: Record<string, string> = {
  open: 'bg-warning-subtle text-warning border-warning/30',
  investigating: 'bg-accent-subtle text-accent border-accent/30',
  resolved: 'bg-success-subtle text-success border-success/30',
  dismissed: 'bg-bg-subtle text-text-muted border-border-subtle',
};

export function ReportsClient({ initialReports }: ReportsClientProps) {
  const [reports, setReports] = useState<UserReportItem[]>(initialReports);
  const [category, setCategory] = useState('account_issue');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, subject, description }),
      });

      const payload = (await res.json()) as {
        error?: string;
        report?: UserReportItem;
      };

      if (!res.ok || !payload.report) {
        setError(payload.error || 'Could not submit report.');
        setSubmitting(false);
        return;
      }

      setReports((prev) => [
        {
          ...payload.report!,
          description,
          admin_notes: null,
        },
        ...prev,
      ]);
      setSubject('');
      setDescription('');
      setStatusMsg('Report submitted to the f0undr team.');
    } catch {
      setError('Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="glass-surface rounded-2xl p-6 space-y-5" aria-labelledby="submit-report-heading">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-bg-subtle text-accent">
            <Flag className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="submit-report-heading" className="text-lg font-semibold text-text-primary">
              Submit a report
            </h2>
            <p className="text-sm text-text-secondary">
              Flag security concerns, bugs, abuse, or account issues for review.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="report-category" className="block text-sm font-medium text-text-primary">
              Category
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary focus:border-accent"
            >
              <option value="account_issue">Account issue</option>
              <option value="security">Security vulnerability</option>
              <option value="abuse">Abuse or impersonation</option>
              <option value="bug">Bug report</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-subject" className="block text-sm font-medium text-text-primary">
              Subject
            </label>
            <input
              id="report-subject"
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short summary of the issue"
              className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-desc" className="block text-sm font-medium text-text-primary">
              Details
            </label>
            <textarea
              id="report-desc"
              rows={5}
              required
              minLength={10}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened. Never include passwords."
              className="w-full rounded-xl border border-border-strong bg-bg-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent"
            />
          </div>

          {statusMsg && <p className="text-xs text-success">{statusMsg}</p>}
          {error && (
            <p className="text-xs text-danger" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50 transition-standard"
          >
            {submitting ? 'Submitting...' : 'Send report'}
          </button>
        </form>
      </section>

      <section className="glass-surface rounded-2xl p-6 space-y-4" aria-labelledby="my-reports-heading">
        <h2 id="my-reports-heading" className="text-lg font-semibold text-text-primary">
          Your submitted reports
        </h2>

        {reports.length === 0 ? (
          <p className="text-sm text-text-muted">You have not submitted any reports.</p>
        ) : (
          <ul className="space-y-3">
            {reports.map((report) => (
              <li
                key={report.id}
                className="rounded-xl border border-border-subtle bg-bg-subtle p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-text-primary">{report.subject}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      STATUS_BADGE[report.status] || STATUS_BADGE.open
                    }`}
                  >
                    {report.status}
                  </span>
                </div>
                <p className="text-xs text-text-secondary line-clamp-3">{report.description}</p>
                {report.admin_notes && (
                  <p className="rounded-lg border border-border-subtle bg-bg px-3 py-2 text-xs text-text-primary">
                    <strong>Admin note:</strong> {report.admin_notes}
                  </p>
                )}
                <p className="text-[11px] text-text-muted">
                  {report.category} · {new Date(report.created_at).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
