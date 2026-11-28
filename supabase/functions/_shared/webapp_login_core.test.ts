// Mini app sign-in with the database faked; initData is signed exactly as Telegram signs it.
// Run by `npm test` (node --test strips the TypeScript types).

import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { beforeEach, test } from 'node:test';
import { handleWebAppLoginRequest } from './http.ts';
import { constantTimeEqual, INIT_DATA_MAX_AGE_SECONDS, verifyInitData, webAppLogin } from './webapp_login_core.ts';
import type { WebAppDeps } from './webapp_login_core.ts';

const BOT = '123456:TEST-bot-token';
const NOW = new Date('2026-11-28T10:00:00Z');
const nowSeconds = Math.floor(NOW.getTime() / 1000);

/** Signs `fields` the way Telegram does and returns the query string. */
function sign(fields: Record<string, string>, botToken = BOT): string {
  const check = Object.entries(fields)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = createHmac('sha256', secret).update(check).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}

const userField = (u: object) => JSON.stringify(u);
const fresh = (user: object = { id: 42, language_code: 'uz', first_name: 'Ali' }, authDate = nowSeconds) => ({
  auth_date: String(authDate),
  query_id: 'AAH',
  user: userField(user),
});

test('verifyInitData accepts a correctly signed payload', async () => {
  const user = await verifyInitData(sign(fresh()), BOT, NOW);
  assert.deepEqual(user, { id: 42, language_code: 'uz', first_name: 'Ali' });
});

test('verifyInitData rejects a wrong hash', async () => {
  const params = new URLSearchParams(sign(fresh()));
  params.set('hash', '0'.repeat(64));
  assert.equal(await verifyInitData(params.toString(), BOT, NOW), null);
});

test('verifyInitData rejects a missing hash', async () => {
  const params = new URLSearchParams(sign(fresh()));
  params.delete('hash');
  assert.equal(await verifyInitData(params.toString(), BOT, NOW), null);
});

test('verifyInitData rejects a tampered user field', async () => {
  const params = new URLSearchParams(sign(fresh()));
  params.set('user', userField({ id: 43, language_code: 'uz' }));
  assert.equal(await verifyInitData(params.toString(), BOT, NOW), null);
});

test('verifyInitData rejects auth_date older than 86400 s', async () => {
  assert.equal(INIT_DATA_MAX_AGE_SECONDS, 86400);
  const stale = sign(fresh(undefined, nowSeconds - 86401));
  assert.equal(await verifyInitData(stale, BOT, NOW), null);
  const edge = sign(fresh(undefined, nowSeconds - 86400));
  assert.notEqual(await verifyInitData(edge, BOT, NOW), null);
});

test('verifyInitData rejects auth_date more than 60 s in the future', async () => {
  assert.equal(await verifyInitData(sign(fresh(undefined, nowSeconds + 61)), BOT, NOW), null);
  assert.equal(await verifyInitData(sign(fresh(undefined, nowSeconds + 86400)), BOT, NOW), null);
  assert.notEqual(await verifyInitData(sign(fresh(undefined, nowSeconds + 60)), BOT, NOW), null, 'small clock skew is fine');
});

test('constantTimeEqual', () => {
  assert.equal(constantTimeEqual('abc', 'abc'), true);
  assert.equal(constantTimeEqual('abc', 'abd'), false);
  assert.equal(constantTimeEqual('abc', 'abcd'), false);
  assert.equal(constantTimeEqual('', ''), true);
});

test('verifyInitData rejects a payload signed with another bot token', async () => {
  assert.equal(await verifyInitData(sign(fresh(), '999:OTHER'), BOT, NOW), null);
});

test('verifyInitData rejects a missing auth_date or user', async () => {
  const { auth_date: _a, ...noDate } = fresh();
  assert.equal(await verifyInitData(sign(noDate), BOT, NOW), null);
  const { user: _u, ...noUser } = fresh();
  assert.equal(await verifyInitData(sign(noUser), BOT, NOW), null);
  assert.equal(await verifyInitData(sign({ ...fresh(), user: 'not json' }), BOT, NOW), null);
  assert.equal(await verifyInitData('', BOT, NOW), null);
});

// ---- webAppLogin ----

type Found = { userId: string; phone: string; language: string | null; fullName: string | null } | null;
let found: Found;
let owns: boolean;
let issued: { userId: string; phone: string }[];
let deps: WebAppDeps;

beforeEach(() => {
  found = { userId: 'u1', phone: '+998901234567', language: 'kk', fullName: 'Ali Valiev' };
  owns = true;
  issued = [];
  deps = {
    botToken: BOT,
    now: () => NOW,
    findByTelegram: async (id) => (id === 42 ? found : null),
    ownsVenue: async () => owns,
    issueSessionToken: async (userId, phone) => {
      issued.push({ userId, phone });
      return 'hash-1';
    },
  };
});

test('webAppLogin returns owner with token_hash and profile language', async () => {
  const result = await webAppLogin(deps, sign(fresh({ id: 42, language_code: 'en' })));
  assert.deepEqual(result, { status: 'owner', token_hash: 'hash-1', language: 'kk', full_name: 'Ali Valiev' });
  assert.deepEqual(issued, [{ userId: 'u1', phone: '+998901234567' }]);
});

test('webAppLogin falls back to the Telegram language_code, then ru', async () => {
  found = { ...found!, language: null };
  const uz = await webAppLogin(deps, sign(fresh({ id: 42, language_code: 'uz' })));
  assert.equal((uz as any).language, 'uz');
  const de = await webAppLogin(deps, sign(fresh({ id: 42, language_code: 'de' })));
  assert.equal((de as any).language, 'ru');
});

test('webAppLogin returns visitor for an unlinked Telegram id', async () => {
  const result = await webAppLogin(deps, sign(fresh({ id: 7, language_code: 'uz' })));
  assert.deepEqual(result, { status: 'visitor', language: 'uz' });
  assert.equal(issued.length, 0);
});

test('webAppLogin returns visitor for a linked account with no venue', async () => {
  owns = false;
  const result = await webAppLogin(deps, sign(fresh({ id: 42, language_code: 'en' })));
  assert.deepEqual(result, { status: 'visitor', language: 'kk' });
  assert.equal(issued.length, 0);
});

test('webAppLogin returns invalid for bad initData', async () => {
  assert.deepEqual(await webAppLogin(deps, 'user=x&hash=y'), { status: 'invalid' });
  assert.equal(issued.length, 0);
});

// ---- HTTP ----

const post = (body: string) => new Request('http://x/', { method: 'POST', body });

test('handleWebAppLoginRequest answers 200 with the result and 400 for a non-JSON body', async () => {
  const ok = await handleWebAppLoginRequest(deps, post(JSON.stringify({ init_data: sign(fresh()) })));
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal(((await ok.json()) as any).status, 'owner');

  const missing = await handleWebAppLoginRequest(deps, post(JSON.stringify({})));
  assert.deepEqual(await missing.json(), { status: 'invalid' });

  const bad = await handleWebAppLoginRequest(deps, post('not json'));
  assert.equal(bad.status, 400);
  assert.deepEqual(await bad.json(), { error: 'bad_request' });

  assert.equal((await handleWebAppLoginRequest(deps, new Request('http://x/', { method: 'OPTIONS' }))).status, 200);
  assert.equal((await handleWebAppLoginRequest(deps, new Request('http://x/', { method: 'GET' }))).status, 405);
});
