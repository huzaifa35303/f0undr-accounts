import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { ReportsClient, type UserReportItem } from '@/components/reports/ReportsClient';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/reports');
  }

  const [{ data: profile }, { data: reports }] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).single(),
    supabase
      .from('reports')
      .select('id, category, subject, description, status, admin_notes, created_at')
      .eq('reporter_id', user.id)
      .order('created_at', { ascending: false }),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userEmail={user.email} isAdmin={profile?.role === 'admin'} />
      <main className="mx-auto w-full max-w-container flex-1 px-4 py-10 sm:px-6 space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight text-text-primary">
            Safety &amp; Reports
          </h1>
          <p className="text-sm text-text-secondary">
            Report bugs, security vulnerabilities, or account issues directly to f0undr Admins.
          </p>
        </div>

        <ReportsClient initialReports={(reports as UserReportItem[]) ?? []} />
      </main>
    </div>
  );
}
