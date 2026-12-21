import { allowMail, deliverLink, directMail } from '@/lib/accountMail';
import { readFields } from '@/lib/requestBody';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  sanitizeDisplayName,
  sanitizeNextPath,
  validatePasswordStrength,
} from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    const body = await readFields(request, { email: 'string', password: 'string', displayName: 'string', acceptedTerms: 'boolean', next: 'string' });
    if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });

    if (body.acceptedTerms !== true) {
      return NextResponse.json(
        {
          error:
            'You must confirm you are at least 13 years old and accept the Terms and Privacy Policy.',
        },
        { status: 400 }
      );
    }

    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    const displayName = sanitizeDisplayName(body.displayName ?? '');

    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Enter a valid email address.' },
        { status: 400 }
      );
    }

    if (displayName.length < 2) {
      return NextResponse.json(
        { error: 'Enter a display name (at least 2 characters).' },
        { status: 400 }
      );
    }

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.reason }, { status: 400 });
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const callbackUrl = new URL('/auth/callback', siteUrl);
    const safeNext = sanitizeNextPath(body.next, '');
    if (safeNext) {
      callbackUrl.searchParams.set('next', safeNext);
    }

    if (directMail) {
      if (!await allowMail(request, email)) return Response.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
      const sent = await deliverLink(email, { type: 'signup', password, displayName }, safeNext);
      if (!sent) return Response.json({ error: 'Could not create this account. Try signing in or request a new confirmation email.' }, { status: 400 });
      return Response.json({ ok: true, needsEmailConfirmation: true });
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: callbackUrl.toString(),
        data: {
          display_name: displayName,
          name: displayName,
        },
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            'An account with this email already exists. Log in or use Forgot password.',
        },
        { status: 409 }
      );
    }

    const needsEmailConfirmation = !data.session;
    return NextResponse.json({
      ok: true,
      needsEmailConfirmation,
    });
  } catch (err) {
    const message =
      err instanceof Error && /Missing NEXT_PUBLIC_SUPABASE/i.test(err.message)
        ? 'Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart the server.'
        : 'Unable to create account right now.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
