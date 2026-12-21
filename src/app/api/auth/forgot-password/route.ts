import { allowMail, deliverLink, directMail } from '@/lib/accountMail';
import { readFields } from '@/lib/requestBody';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await readFields(request, { email: 'string' });
    if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    const email = (body.email ?? '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Enter a valid email address.' },
        { status: 400 }
      );
    }

    if (directMail) {
      if (!await allowMail(request, email)) return Response.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
      await deliverLink(email, { type: 'recovery' });
      return Response.json({ ok: true });
    }
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl.replace(/\/$/, '')}/auth/callback?next=/reset-password`,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error && /Missing NEXT_PUBLIC_SUPABASE/i.test(err.message)
        ? 'Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.'
        : 'Could not send password reset email.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
