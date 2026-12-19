import { readFields } from '@/lib/requestBody';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { fetchAdminOverviewData } from '@/lib/adminData';

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || profile?.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 }) };
  }

  return { supabase, user };
}

export async function GET() {
  const auth = await requireAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const data = await fetchAdminOverviewData(auth.supabase);
  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth && auth.error) return auth.error;

  const { supabase, user } = auth;
  const body = await readFields(request, { reportId: 'string', status: 'string', adminNotes: 'string' });
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });

  if (!body.reportId || !body.status) {
    return NextResponse.json({ error: 'reportId and status are required.' }, { status: 400 });
  }

  const allowedStatuses = new Set(['open', 'investigating', 'resolved', 'dismissed']);
  if (!allowedStatuses.has(body.status)) {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('reports')
    .update({
      status: body.status,
      admin_notes: (body.adminNotes ?? '').trim().slice(0, 1000) || null,
      resolved_by: body.status === 'resolved' || body.status === 'dismissed' ? user!.id : null,
    })
    .eq('id', body.reportId)
    .select('id, status, admin_notes, updated_at')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, report: data });
}
