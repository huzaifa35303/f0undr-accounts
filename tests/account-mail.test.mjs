import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { createRequire } from 'node:module';
import * as crypto from 'node:crypto';
import { validatePasswordStrength } from '../src/lib/security.ts';
import { readFields } from '../src/lib/requestBody.ts';

const require = createRequire(import.meta.url);
const templates = require('../supabase/email-templates.json');

test('Resend account links and one-time password verification', async () => {
  const user = { email: 'sam@example.test', id: 'one' };
  const messages = [];
  let allow = true, mfa = false, consumed = false, changes = 0;
  const admin = {
    rpc: async () => ({ data: [{ locked: !allow }] }),
    auth: { admin: { generateLink: async ({ type }) => ({
      data: { user, properties: { verification_type: type, hashed_token: 'fixture', email_otp: '428715' } },
    }) } },
  };
  const client = { auth: {
    getUser: async () => ({ data: { user } }),
    mfa: { getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: mfa ? 'aal2' : 'aal1', nextLevel: 'aal2' } }) },
    updateUser: async () => { changes++; return {}; },
  } };
  const verifier = { auth: {
    verifyOtp: async ({ token }) => {
      if (consumed || token !== '428715') return { error: true };
      consumed = true;
      return { data: { session: {}, user } };
    },
    signOut: async () => ({}),
  } };
  const modules = {
    'node:crypto': crypto,
    '../../supabase/email-templates.json': templates,
    '@/lib/supabase/admin': { createAdminClient: () => admin },
    '@/lib/supabase/server': { createClient: () => client },
    '@/lib/serverSecurity': { getClientIp: () => 'test', hashRateLimitIdentifier: () => 'test' },
    '@/lib/security': { validatePasswordStrength },
    '@/lib/requestBody': { readFields },
    '@supabase/supabase-js': { createClient: () => verifier },
  };
  function load(file) {
    const exports = {};
    const code = ts.transpileModule(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    vm.runInNewContext(code, {
      require: name => modules[name], exports, URL, Response, Buffer, AbortSignal,
      process: { env: { RESEND_API_KEY: 'test', ACCOUNTS_EMAIL_FROM: 'test@example.test', RATE_LIMIT_SALT: crypto.randomUUID(), NEXT_PUBLIC_SUPABASE_URL: 'test', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test' } },
      fetch: async (url, options) => {
        assert.equal(url, 'https://api.resend.com/emails');
        messages.push(JSON.parse(options.body));
        return Response.json({ id: 'test' });
      },
    });
    return exports;
  }
  const mail = load('../src/lib/accountMail.ts');
  modules['@/lib/accountMail'] = mail;
  const { POST } = load('../src/app/api/auth/password/route.ts');
  const call = (action, code, receipt) => POST(new Request('https://example.test/api/auth/password', {
    method: 'POST', body: JSON.stringify({ action, code, receipt, password: 'SampleAccount82' }),
  }));
  for (const type of ['signup', 'recovery', 'resend']) {
    await mail.deliverLink(user.email, { type, displayName: 'Sam', password: 'SampleAccount82' });
    const html = messages.at(-1).html;
    assert.match(html, /accounts\.f0undrteam\.site\/auth\/confirm/);
    assert.doesNotMatch(html, /SampleAccount82|{{/);
  }
  assert.equal((await call('send')).status, 403);
  mfa = true;
  const { receipt } = await (await call('send')).json();
  assert.match(messages.at(-1).html, /428715/);
  assert.equal(mail.validReceipt(receipt, 'two', user.email, '428715'), false);
  assert.equal(mail.validReceipt(receipt, user.id, 'else@example.test', '428715'), false);
  assert.equal((await call('save', '428715')).status, 400);
  assert.equal((await call('save', '000000', receipt)).status, 400);
  assert.equal(changes, 0);
  assert.equal((await call('save', '428715', receipt)).status, 200);
  assert.match(messages.at(-1).html, /Password changed/);
  assert.equal((await call('save', '428715', receipt)).status, 400);
  assert.equal(changes, 1);
  allow = false;
  assert.equal((await call('send')).status, 429);
});
