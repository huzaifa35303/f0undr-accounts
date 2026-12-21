import { allowMail, deliverLink, directMail } from '@/lib/accountMail';
import { readFields } from '@/lib/requestBody';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  try {
    const body = await readFields(request, { email: 'string' });
    if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    const email = (body.email ?? '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Enter the email address you signed up with.' },
        { status: 400 }
      );
    }

    if (directMail) {
      if (!await allowMail(request, email)) return Response.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
      const admin = createAdminClient().auth.admin;
      for (let page = 1; ; page++) {
        const { data, error } = await admin.listUsers({ page, perPage: 200 });
        if (error) throw error;
        const existing = data.users.find(u => u.email?.toLowerCase() === email);
        if (existing && !existing.email_confirmed_at) {
          if (!await deliverLink(email, { type: 'resend' })) throw Error('Confirmation unavailable');
        }
        if (existing || !data.nextPage) break;
      }
      return Response.json({ ok: true });
    }
    if (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY) {
      try {
        const admin = createAdminClient();
        const { data: listData } = await admin.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        });
        const existing = (listData?.users ?? []).find(
          (u) => (u.email ?? '').toLowerCase() === email
        );
        if (existing?.email_confirmed_at) {
          return NextResponse.json(
            { error: 'This email is already verified. You can log in directly.' },
            { status: 400 }
          );
        }
      } catch {
      }
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const supabase = await createClient();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${siteUrl.replace(/\/$/, '')}/auth/callback`,
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error && /Missing NEXT_PUBLIC_SUPABASE/i.test(err.message)
        ? 'Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.'
        : 'Could not resend verification email.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
