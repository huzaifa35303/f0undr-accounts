import { allowMail, deliverLink, directMail, sendMail, validReceipt } from '@/lib/accountMail';
import { createClient as createVerifier } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { validatePasswordStrength } from '@/lib/security';
import { readFields } from '@/lib/requestBody';

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = await readFields(request, { action: 'string', password: 'string', code: 'string', receipt: 'string' });
  if (!body || (body.action !== 'send' && body.action !== 'save')) return fail('Invalid request.');
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user?.email) return fail('Sign in again to continue.', 401);
  const { data: level, error: levelError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (levelError || !level || (level.nextLevel === 'aal2' && level.currentLevel !== 'aal2')) {
    return fail('Verify your authenticator code first.', 403);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return fail('Email verification is unavailable.', 503);
  const verifier = createVerifier(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  if (body.action === 'send') {
    if (directMail) {
      try {
        if (!await allowMail(request, user.email)) return fail('Too many requests. Try again later.', 429);
        const delivered = await deliverLink(user.email, { type: 'password', userId: user.id });
        if (typeof delivered !== 'string') return fail('Could not send the verification email.', 503);
        return Response.json({ sent: true, receipt: delivered }, { headers: { "Cache-Control": "no-store" } });
      } catch {
        return fail('Could not send the verification email.', 503);
      }
    }
    const sent = await verifier.auth.signInWithOtp({ email: user.email, options: { shouldCreateUser: false } });
    if (sent.error) return fail('Could not send a code. Wait a minute and try again.', sent.error.status === 429 ? 429 : 400);
    return Response.json({ sent: true });
  }

  const password = body.password ?? '';
  const strength = validatePasswordStrength(password);
  if (!strength.valid) return fail(strength.reason || 'Choose a stronger password.');
  if (!body.code || !/^[0-9]{6,10}$/.test(body.code)) return fail('Enter the code from your email.');
  if (directMail) {
    if (!await allowMail(request, user.email, 'account-password-check')) return fail('Too many attempts. Try again later.', 429);
    if (!validReceipt(body.receipt ?? '', user.id, user.email, body.code)) return fail('Incorrect or expired email code.');
  }
  const proof = await verifier.auth.verifyOtp({ type: 'email', email: user.email, token: body.code });
  if (proof.error || !proof.data.session) return fail('Incorrect or expired email code.');
  try {
    if (proof.data.user?.id !== user.id || proof.data.user.email !== user.email) {
      return fail('Email verification failed.', 403);
    }
    const updated = await client.auth.updateUser({ password });
    if (updated.error) return fail(updated.error.message + ' Request a new email code.');
    if (directMail) {
      await sendMail(user.email, 'password_changed_notification', { Email: user.email })
        .catch(() => console.error('Password notification delivery failed'));
    }
    return Response.json({ ok: true });
  } finally {
    await verifier.auth.signOut({ scope: 'local' });
  }
}
