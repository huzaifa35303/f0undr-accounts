import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { cpSync, mkdtempSync, symlinkSync, unlinkSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}

test('account HTTP flows with an isolated identity provider', async t => {
  const dir = mkdtempSync(resolve('../accounts-test-'));
  const modules = join(dir, 'node_modules');
  symlinkSync(resolve('node_modules'), modules, 'junction');
  const cleanup = [];
  t.after(async () => {
    for (const close of cleanup.reverse()) await close();
    unlinkSync(modules);
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  for (const file of ['src', 'package.json', 'tsconfig.json', 'next.config.mjs', 'postcss.config.mjs', 'tailwind.config.ts']) {
    cpSync(file, join(dir, file), { recursive: true });
  }

  const user = { id: 'test-user', email: 'test@example.org', factors: [] };
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = [encode({ alg: 'HS256' }), encode({ sub: user.id, aal: 'aal1', exp: Math.floor(Date.now()/1000) + 3600 }), encode('fixture')].join('.');
  let unavailable = false;
  const provider = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    const reply = data => res.end(JSON.stringify(data));
    if (req.url.startsWith('/rest/v1/rpc/check_login_rate_limit')) {
      if (unavailable) res.statusCode = 503;
      return reply(unavailable ? { message: 'Unavailable' } : [{ allowed: true }]);
    }
    if (req.url.startsWith('/rest/v1/rpc/record_login_attempt')) return reply([]);
    if (req.url.startsWith('/auth/v1/token')) {
      return reply({ access_token: token, refresh_token: 'fixture', expires_in: 3600, token_type: 'bearer', user });
    }
    if (req.url.startsWith('/auth/v1/user') && req.headers.authorization === 'Bearer ' + token) return reply(user);
    if (req.url.startsWith('/auth/v1/logout')) return reply({});
    res.statusCode = 404;
    reply({ message: 'Unexpected request' });
  });
  cleanup.push(() => provider.close());
  Object.assign(process.env, {
    NEXT_PUBLIC_SUPABASE_URL: await listen(provider),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service',
    RATE_LIMIT_SALT: 'test-only',
    NEXT_TELEMETRY_DISABLED: '1'
  });
  const next = require('next');
  const app = next({ dev: true, webpack: true, dir, hostname: '127.0.0.1' });
  cleanup.push(() => app.close());
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  cleanup.push(() => server.close());
  const origin = await listen(server);
  const post = (path, data, cookie = '') => fetch(origin + '/api/auth/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(data)
  });
  const credentials = { email: user.email, password: 'TestAccount42' };
  const guest = await fetch(origin + '/profile', { redirect: 'manual' });
  assert.equal(guest.status, 307);
  assert.equal(new URL(guest.headers.get('location'), origin).pathname, '/login');
  assert.equal((await post('login', { email: 123 })).status, 400);
  unavailable = true;
  assert.equal((await post('login', credentials)).status, 503);
  unavailable = false;
  const login = await post('login', credentials);
  assert.equal(login.status, 200);
  assert.equal((await login.json()).mfaRequired, false);
  const cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  assert.match(cookie, /auth-token/);
  const signedIn = await fetch(origin + '/login?next=%2Fprofile%23devices', { redirect: 'manual', headers: { cookie } });
  assert.equal(signedIn.status, 307);
  assert.equal(new URL(signedIn.headers.get('location'), origin).href, origin + '/profile#devices');
  const logout = await post('logout', {}, cookie);
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get('set-cookie') || '', /Max-Age=0/i);
});
