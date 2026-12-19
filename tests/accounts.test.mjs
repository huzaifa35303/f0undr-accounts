import test from 'node:test';
import assert from 'node:assert/strict';
import { readFields } from '../src/lib/requestBody.ts';
import { sanitizeNextPath, validatePasswordStrength } from '../src/lib/security.ts';

test('settings shortcuts survive sign-in', () => {
  for (const id of ['devices', 'apps', 'password', 'verification']) {
    const target = '/profile#' + id;
    assert.equal(sanitizeNextPath(target), target);
  }
});

test('external destinations return to the profile', () => {
  assert.equal(sanitizeNextPath('https://example.org'), '/profile');
});

test('password length bounds', () => {
  assert.equal(validatePasswordStrength('Abc123').valid, false);
  assert.equal(validatePasswordStrength('SampleAccount82').valid, true);
});

test('JSON field types are checked before handling requests', async () => {
  const parse = body => readFields(new Request('https://example.org', { method: 'POST', body }), { email: 'string', acceptedTerms: 'boolean' });
  for (const body of ['{', 'null', '[]', '{"email":5}', '{"acceptedTerms":"true"}']) {
    assert.equal(await parse(body), null);
  }
  assert.deepEqual(await parse('{"acceptedTerms":true}'), { acceptedTerms: true });
});
