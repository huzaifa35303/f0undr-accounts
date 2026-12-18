import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { fetchAdminOverviewData } from '@/lib/adminData';
import { Navbar } from '@/components/Navbar';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/admin');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar userEmail={user.email} isAdmin={false} />
        <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4">
          <div className="glass-surface rounded-2xl p-6 text-center space-y-4">
            <ShieldAlert size={24} strokeWidth={1.5} className="mx-auto text-danger" aria-hidden="true" />
            <h1 className="text-xl font-medium text-text-primary">Admin access required</h1>
            <p className="text-sm text-text-secondary">
              Your account does not have the <code className="font-mono text-text-primary">admin</code> role
            </p>
            <Link
              href="/profile"
              className="btn-primary inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium transition-standard"
            >
              Return to profile
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const { stats, reports, users } = await fetchAdminOverviewData(supabase);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userEmail={user.email} isAdmin />
      <main className="mx-auto w-full max-w-container flex-1 px-4 py-10 sm:px-6 space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-medium tracking-tight text-text-primary">
            f0undr Admin Dashboard
          </h1>
          <p className="text-sm text-text-secondary">
            Account growth, security adoption, and user reports. Passwords are never visible.
          </p>
        </div>

        <AdminDashboardClient
          initialStats={stats}
          initialReports={reports}
          initialUsers={users}
        />
      </main>
    </div>
  );
}
