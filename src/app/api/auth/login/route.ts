import { createClient as createIsolatedClient } from '@supabase/supabase-js';
import { securityNotice } from '@/lib/securityNotice';
import { readFields } from '@/lib/requestBody';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getClientIp, hashRateLimitIdentifier } from '@/lib/serverSecurity';

interface RateLimitRow {
  allowed: boolean;
  retry_after_seconds: number;
  remaining_attempts: number;
}

interface RecordAttemptRow {
  locked: boolean;
  retry_after_seconds: number;
  remaining_attempts: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = await readFields(request, { email: 'string', password: 'string' });
    if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const ip = getClientIp(request.headers);
    const accountKey = hashRateLimitIdentifier('acct', `${email}|${ip}`);
    const ipKey = hashRateLimitIdentifier('ip', ip);

    let adminClient: ReturnType<typeof createAdminClient> | null = null;
    if (
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY) &&
      process.env.NEXT_PUBLIC_SUPABASE_URL
    ) {
      adminClient = createAdminClient();
      const [acctRes, ipRes] = await Promise.all([
        adminClient.rpc('check_login_rate_limit', {
          p_identifier_hash: accountKey,
          p_max_attempts: 5,
        }),
        adminClient.rpc('check_login_rate_limit', {
          p_identifier_hash: ipKey,
          p_max_attempts: 15,
        }),
      ]);

      const acctLimit = (Array.isArray(acctRes.data) ? acctRes.data[0] : null) as RateLimitRow | null;
      const ipLimit = (Array.isArray(ipRes.data) ? ipRes.data[0] : null) as RateLimitRow | null;
      if (acctRes.error || ipRes.error || !acctLimit || !ipLimit) {
        return NextResponse.json({ error: 'Sign-in is temporarily unavailable. Please try again.' }, { status: 503 });
      }
      const blocked =
        (acctLimit && !acctLimit.allowed ? acctLimit : null) ??
        (ipLimit && !ipLimit.allowed ? ipLimit : null);

      if (blocked) {
        return NextResponse.json(
          {
            error: `Too many failed login attempts. Try again in ${Math.ceil(
              blocked.retry_after_seconds / 60
            )} minute(s).`,
            retryAfterSeconds: blocked.retry_after_seconds,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(blocked.retry_after_seconds) },
          }
        );
      }
    }


    const driveCheck = request.headers.get('x-f0undr-login') === 'drive';
    const supabase = driveCheck
      ? createIsolatedClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)!,
          { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
        )
      : await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      let remainingAttempts: number | undefined;
      let retryAfterSeconds: number | undefined;

      if (adminClient) {
        const [acctRecRes, ipRecRes] = await Promise.all([
          adminClient.rpc('record_login_attempt', {
            p_identifier_hash: accountKey,
            p_success: false,
            p_max_attempts: 5,
          }),
          adminClient.rpc('record_login_attempt', {
            p_identifier_hash: ipKey,
            p_success: false,
            p_max_attempts: 15,
          }),
        ]);
        const acctRec = (Array.isArray(acctRecRes.data) ? acctRecRes.data[0] : null) as RecordAttemptRow | null;
        const ipRec = (Array.isArray(ipRecRes.data) ? ipRecRes.data[0] : null) as RecordAttemptRow | null;
        remainingAttempts = acctRec?.remaining_attempts;
        if (acctRec?.locked) {
          retryAfterSeconds = acctRec.retry_after_seconds;
        } else if (ipRec?.locked) {
          retryAfterSeconds = ipRec.retry_after_seconds;
        }
      }

      const isUnverified = /email not confirmed/i.test(error.message);
      if (retryAfterSeconds) {
        return NextResponse.json(
          {
            error: `Too many failed login attempts. Account sign-in temporarily locked for ${Math.ceil(
              retryAfterSeconds / 60
            )} minutes.`,
            retryAfterSeconds,
          },
          { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } }
        );
      }

      return NextResponse.json(
        {
          error: isUnverified
            ? 'Please verify your email address first. Check your inbox for the confirmation link.'
            : 'Invalid email or f0undr password.',
          code: isUnverified ? 'email_not_confirmed' : 'invalid_credentials',
          remainingAttempts,
        },
        { status: isUnverified ? 403 : 401 }
      );
    }

    if (adminClient) {
      await Promise.all([
        adminClient.rpc('record_login_attempt', {
          p_identifier_hash: accountKey,
          p_success: true,
          p_max_attempts: 5,
        }),
        adminClient.rpc('record_login_attempt', {
          p_identifier_hash: ipKey,
          p_success: true,
          p_max_attempts: 15,
        }),
      ]);
    }


    if (driveCheck) {
      try {
        const { data: level, error: levelError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!data.user?.email_confirmed_at || data.user.email?.toLowerCase() !== email || !data.session) {
          return NextResponse.json({ ok: false }, { status: 401 });
        }
        if (levelError || !level?.nextLevel || !level.currentLevel) {
          return NextResponse.json({ ok: false }, { status: 503 });
        }
        return NextResponse.json({
          ok: true,
          userId: data.user.id,
          verifiedEmail: email,
          mfaRequired: level.nextLevel !== 'aal1' || level.currentLevel !== 'aal1',
        }, { headers: { 'Cache-Control': 'no-store' } });
      } finally {
        await supabase.auth.signOut({ scope: 'local' });
      }
    }

    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const mfaRequired = Boolean(
      aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2'
    );

    const response = NextResponse.json({
      ok: true,
      mfaRequired,
      userId: data.user?.id ?? null,
    });
    if (data.user?.email_confirmed_at && data.user.email && !mfaRequired) {
      securityNotice(request,response,data.user.email,data.user.id);
    }
    return response;
  } catch (err) {
    const message =
      err instanceof Error && /Missing NEXT_PUBLIC_SUPABASE/i.test(err.message)
        ? 'Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart the server.'
        : 'Unable to process sign-in request.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
