import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import templates from '../../supabase/email-templates.json';
import { createAdminClient } from '@/lib/supabase/admin';
import { getClientIp, hashRateLimitIdentifier } from '@/lib/serverSecurity';

export const directMail = Boolean(process.env.RESEND_API_KEY && process.env.ACCOUNTS_EMAIL_FROM);
const base = 'https://accounts.f0undrteam.site';

export async function allowMail(request: Request, email: string, scope = 'account-mail') {
  const admin = createAdminClient();
  const limits = await Promise.all([[email, 5], [getClientIp(request.headers), 20]].map(([value, limit]) =>
    admin.rpc('record_login_attempt', {
      p_identifier_hash: hashRateLimitIdentifier(scope, String(value)),
      p_success: false,
      p_max_attempts: Number(limit),
    })
  ));
  return limits.every(({ error, data }) => !error && data?.[0]?.locked === false);
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function renderMail(name: string, values: Record<string, string>) {
  if(name === "backup" && /^\d{6}$/.test(values.Token||""))return {
    subject: "Verify your backup email for f0undr Accounts",
    html: '<div style="max-width:460px;margin:auto;padding:28px;font:15px/1.6 Arial,sans-serif;border:1px solid #ddd;border-radius:16px"><strong>f0undr Accounts</strong><h2>Verify your backup email</h2><p>Enter this code in account settings within 10 minutes.</p><p style="font-size:30px;letter-spacing:5px">'+values.Token+'</p><p>Never share this code. If you did not request it, ignore this email.</p></div>'
  };
  const entries = templates as Record<string, unknown>;
  const subject = entries['mailer_subjects_' + name];
  const template = entries['mailer_templates_' + name + '_content'];
  if (typeof subject !== 'string' || typeof template !== 'string') throw Error('Unknown account email');
  const html = template.replace(/{{\s*\.(\w+)\s*}}/g, (_, field: string) => {
    if (!Object.hasOwn(values, field) || !values[field]) throw Error('Missing email field');
    if (field === 'ConfirmationURL' && new URL(values[field]).origin !== base) throw Error('Invalid email destination');
    return escapeHtml(values[field]);
  });
  return { subject, html };
}

export async function sendMail(to: string, name: string, values: Record<string, string>, id?: string) {
  if (!directMail || to.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to)) throw Error('Email unavailable');
  const message = renderMail(name, values);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      'Content-Type': 'application/json',
      ...(id ? { 'Idempotency-Key': id } : {}),
    },
    body: JSON.stringify({ from: process.env.ACCOUNTS_EMAIL_FROM, to: [to], ...message }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error('Email delivery failed');
}

function signature(receipt: string, id: string, email: string, code: string) {
  const secret = process.env.RATE_LIMIT_SALT;
  if (!secret) throw Error('Verification unavailable');
  return createHmac('sha256', secret).update(JSON.stringify(['password', receipt, id, email, code])).digest('hex');
}

export function validReceipt(value: string, id: string, email: string, code: string) {
  const [expiry, nonce, mac, extra] = value.split('.');
  if (!/^\d{13}$/.test(expiry) || Number(expiry) <= Date.now() || !nonce || !/^[a-f0-9]{64}$/.test(mac) || extra !== undefined) return false;
  const expected = signature(expiry + '.' + nonce, id, email, code);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(mac));
}

type Link = { type: 'signup'; password: string; displayName: string } |
  { type: 'recovery' | 'resend' } | { type: 'password'; userId: string };

export async function deliverLink(email: string, purpose: Link, next = '/profile') {
  const admin = createAdminClient().auth.admin;
  const result = await admin.generateLink(purpose.type === 'signup'
    ? { type: 'signup', email, password: purpose.password, options: { data: { display_name: purpose.displayName, name: purpose.displayName } } }
    : { type: purpose.type === 'recovery' ? 'recovery' : 'magiclink', email });
  if (result.error || !result.data?.properties) return false;
  const { properties, user } = result.data;
  if (user.email?.toLowerCase() !== email.toLowerCase()) return false;
  if (purpose.type === 'password') {
    if (user.id !== purpose.userId) return false;
    const receipt = (Date.now() + 600000) + '.' + randomUUID();
    const mac = signature(receipt, user.id, email, properties.email_otp);
    await sendMail(email, 'reauthentication', { Token: properties.email_otp });
    return receipt + '.' + mac;
  } else {
    const url = new URL('/auth/confirm', base);
    url.searchParams.set('type', properties.verification_type);
    url.searchParams.set('token_hash', properties.hashed_token);
    url.searchParams.set('next', purpose.type === 'recovery' ? '/reset-password' : next || '/profile');
    await sendMail(email, purpose.type === 'recovery' ? 'recovery' : 'confirmation', { ConfirmationURL: url.href });
  }
  return true;
}
