// Requests from venue owners through the bot: only the service role sees
// them, one unfinished request per person, gone with the account.

import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { asAnon, asUser, createUser, expectError, freshDb } from './helpers/db.mjs';
import { addPhone } from './helpers/fixtures.mjs';

let db;
let pool;
before(async () => {
  db = await freshDb('venue_requests');
  pool = db.pool;
});
after(() => db.end());
beforeEach(() => pool.query('delete from venue_requests'));

const add = (telegram, step = 'name', extra = {}) =>
  pool.query(
    `insert into venue_requests (telegram_user_id, chat_id, language, step, venue_name, city, phone, sent_at)
     values ($1, $1, 'ru', $2, $3, $4, $5, $6)`,
    [telegram, step, extra.name ?? null, extra.city ?? null, extra.phone ?? null, step === 'sent' ? new Date() : null],
  );
const full = { name: 'Club', city: 'Almaty', phone: '+77010000001' };
const count = async () => (await pool.query('select count(*)::int as n from venue_requests')).rows[0].n;

test('the app cannot read or write requests', async () => {
  await add(1);
  const ali = await createUser(pool, 'Ali');
  for (const q of ['select * from venue_requests', `insert into venue_requests (telegram_user_id, chat_id, language) values (2, 2, 'ru')`, 'delete from venue_requests']) {
    await expectError(asUser(pool, ali, (c) => c.query(q)), '42501');
    await expectError(asAnon(pool, (c) => c.query(q)), '42501');
  }
});

test('one unfinished request per person, any number of sent ones', async () => {
  await add(1);
  await expectError(add(1), '23505');
  await add(2);
  await add(1, 'sent', full);
  await add(1, 'sent', full);
  assert.equal(await count(), 4);
});

test('a sent request is complete', async () => {
  await expectError(add(1, 'sent', { name: 'Club' }), '23514');
});

test('deleting the account deletes its requests, by Telegram account and by phone', async () => {
  const user = await createUser(pool, 'Owner');
  await addPhone(pool, user, '+77010000001');
  await pool.query('update profile_contacts set telegram_user_id = 1 where user_id = $1', [user]);
  await add(1);
  await add(5, 'sent', full);
  await add(6, 'sent', { ...full, phone: '+77010000002' });
  await pool.query('select app.delete_account($1, now())', [user]);
  assert.deepEqual((await pool.query('select telegram_user_id::int as t from venue_requests')).rows, [{ t: 6 }]);
});

test('old requests are purged: unfinished after a day, sent after 180 days', async () => {
  await add(1);
  await add(2);
  await add(3, 'sent', full);
  await add(4, 'sent', full);
  await pool.query(`update venue_requests set updated_at = now() - interval '25 hours', sent_at = case when step = 'sent' then now() - interval '181 days' end where telegram_user_id in (1, 3)`);
  await pool.query('select app.purge_venue_requests(now())');
  assert.deepEqual((await pool.query('select telegram_user_id::int as t from venue_requests order by 1')).rows, [{ t: 2 }, { t: 4 }]);
});
