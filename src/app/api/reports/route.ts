import { readFields } from '@/lib/requestBody';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const ALLOWED_CATEGORIES = new Set([
  'bug',
  'abuse',
  'security',
  'account_issue',
  'other',
]);

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('reports')
    .select('id, category, subject, description, status, admin_notes, created_at, updated_at')
    .eq('reporter_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ reports: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await readFields(request, { category: 'string', subject: 'string', description: 'string' });
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });

  const category = body.category ?? 'other';
  const subject = (body.subject ?? '').trim();
  const description = (body.description ?? '').trim();

  if (!ALLOWED_CATEGORIES.has(category)) {
    return NextResponse.json({ error: 'Invalid report category.' }, { status: 400 });
  }
  if (subject.length < 3 || subject.length > 140) {
    return NextResponse.json(
      { error: 'Subject must be between 3 and 140 characters.' },
      { status: 400 }
    );
  }
  if (description.length < 10 || description.length > 2000) {
    return NextResponse.json(
      { error: 'Description must be between 10 and 2000 characters.' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('reports')
    .insert({
      reporter_id: user.id,
      category,
      subject,
      description,
    })
    .select('id, category, subject, status, created_at')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, report: data }, { status: 201 });
}
