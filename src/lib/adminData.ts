import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
  AdminReportRow,
  AdminStats,
  AdminUserRow,
} from '@/components/admin/AdminDashboardClient';

export async function fetchAdminOverviewData(supabase: SupabaseClient): Promise<{
  stats: AdminStats;
  reports: AdminReportRow[];
  users: AdminUserRow[];
}> {
  const [statsRes, reportsRes, profilesRes] = await Promise.all([
    supabase.rpc('get_admin_dashboard_stats'),
    supabase
      .from('reports')
      .select(
        'id, reporter_id, category, subject, description, status, admin_notes, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('profiles')
      .select('id, display_name, role, created_at')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  const statsRow = Array.isArray(statsRes.data) ? statsRes.data[0] : statsRes.data;
  const reports = (reportsRes.data as AdminReportRow[]) ?? [];
  const profiles = profilesRes.data ?? [];

  const emailMap = new Map<
    string,
    { email: string; confirmed: boolean; lastSignIn: string | null }
  >();

  if (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY) {
    try {
      const admin = createAdminClient();
      const { data: usersPage } = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      for (const u of usersPage?.users ?? []) {
        emailMap.set(u.id, {
          email: u.email ?? 'hidden',
          confirmed: Boolean(u.email_confirmed_at),
          lastSignIn: u.last_sign_in_at ?? null,
        });
      }
    } catch {
    }
  }

  const users: AdminUserRow[] = profiles.map((p) => {
    const meta = emailMap.get(p.id);
    return {
      id: p.id,
      displayName: p.display_name,
      role: p.role,
      email: meta?.email ?? '—',
      emailConfirmed: meta?.confirmed ?? false,
      lastSignInAt: meta?.lastSignIn ?? null,
      createdAt: p.created_at,
    };
  });

  const stats: AdminStats = {
    total_users: Number(statsRow?.total_users ?? users.length),
    verified_users: Number(statsRow?.verified_users ?? 0),
    mfa_enabled_users: Number(statsRow?.mfa_enabled_users ?? 0),
    active_sessions: Number(statsRow?.active_sessions ?? 0),
    open_reports: Number(statsRow?.open_reports ?? 0),
    total_reports: Number(statsRow?.total_reports ?? reports.length),
  };

  return { stats, reports, users };
}
