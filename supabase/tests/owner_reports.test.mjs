// Weekly owner report (Milestone 9): the numbers the Monday Telegram report
// carries, the claim/sent log that keeps it to one report per owner per
// week, and the service-only wrappers the edge function calls.

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { asUser, createUser, errorOf, freshDb } from './helpers/db.mjs';
import { addAdmin, addCourt, addOwner, addPhone, addVenue, at, tashkent } from './helpers/fixtures.mjs';

let db;
let pool;
let ali;
let phoneSeq = 0;

const week = '2026-11-23'; // Monday
const weekEnd = '2026-11-29';
const prevWeek = '2026-11-16';
const prevWeekEnd = '2026-11-22';
// Before every booking below, so none of them is in the past.
const now = tashkent('2026-11-16', 6);

before(async () => {
  db = await freshDb('owner_reports');
  pool = db.pool;
  ali = await createUser(pool, 'Ali');
});
after(() => db.end());

const one = (sql, params) => pool.query(sql, params).then((r) => r.rows[0]);

/** A user with a phone and, unless telegram is null, a Telegram id. */
async function person(name, { telegram = true, language = null } = {}) {
  const id = await createUser(pool, name);
  phoneSeq += 1;
  await addPhone(pool, id, `+99890${String(1000000 + phoneSeq)}`);
  if (telegram) await pool.query(`update profile_contacts set telegram_user_id = $2 where user_id = $1`, [id, 700000 + phoneSeq]);
  if (language) await pool.query(`update profiles set language = $2 where id = $1`, [id, language]);
  return id;
}

async function ownerWithVenue(name, opts = {}) {
  const owner = await person(name, opts);
  const venue = await addVenue(pool, { name: `${name} venue`, cityId: opts.cityId ?? 'tashkent' });
  await addOwner(pool, venue, owner);
  const court = await addCourt(pool, venue);
  return { owner, venue, court };
}

const report = async (weekStart = week) => (await one(`select app.owner_weekly_report($1::date) as r`, [weekStart])).r;
const reportFor = async (owner, weekStart = week) => (await report(weekStart)).find((o) => o.owner_id === owner);

const dashboard = (user, venue, from, to) =>
  one(`select app.owner_dashboard($1, $2, null, $3::date, $4::date) as d`, [user, venue, from, to]).then((r) => r.d);

const claim = (owner, weekStart = week) =>
  one(`select app.owner_report_claim($1, $2::date) as won`, [owner, weekStart]).then((r) => r.won);
const finish = (owner, status, detail = null, weekStart = week) =>
  one(`select app.owner_report_finish($1, $2::date, $3, $4) as moved`, [owner, weekStart, status, detail]).then((r) => r.moved);

const book = async (courtId, starts) => {
  const held = await one(`select b.* from app.hold_slots($1, $2, $3::timestamp[], $4) b`, [ali, courtId, starts, now]);
  await pool.query(`select app.confirm_booking($1, $2, null, null, $3)`, [ali, held.id, now]);
  return held.id;
};
const walkIn = async (owner, courtId, starts) =>
  (
    await one(`select (app.owner_create_walk_in($1, $2, $3::timestamp[], 'Guest', null, null, 'cash', $4)).id`, [
      owner,
      courtId,
      starts,
      now,
    ])
  ).id;
const setStatus = (id, status, paymentStatus = 'unpaid') =>
  pool.query(`update bookings set status = $2, payment_status = $3 where id = $1`, [id, status, paymentStatus]);

// ---------------------------------------------------------------------------
// Report data
// ---------------------------------------------------------------------------

test('report numbers equal owner_dashboard for the same weeks', async () => {
  const { owner, venue, court } = await ownerWithVenue('Numbers', { language: 'uz' });
  // This week: paid app booking, confirmed walk-in, unverified walk-in, cancelled walk-in.
  await setStatus(await book(court, [at(week, 7)]), 'paid', 'paid');
  await walkIn(owner, court, [at(week, 10)]);
  await setStatus(await walkIn(owner, court, [at('2026-11-24', 17, 30)]), 'unverified');
  await setStatus(await walkIn(owner, court, [at('2026-11-25', 7)]), 'cancelled_by_venue');
  // The Monday after is outside both weeks.
  await setStatus(await walkIn(owner, court, [at('2026-11-30', 7)]), 'paid', 'paid');
  // Week before: a paid walk-in and a confirmed app booking.
  await setStatus(await walkIn(owner, court, [at(prevWeek, 7)]), 'paid', 'paid');
  await book(court, [at(prevWeekEnd, 20, 30)]);

  const r = await reportFor(owner);
  assert.ok(r, 'owner is listed');
  assert.equal(r.language, 'uz');
  assert.equal(typeof r.telegram_user_id, 'number');
  assert.equal(r.venues.length, 1);
  const v = r.venues[0];

  const cur = await dashboard(owner, venue, week, weekEnd);
  const prev = await dashboard(owner, venue, prevWeek, prevWeekEnd);
  assert.deepEqual(
    [v.venue_id, v.currency, v.bookings, v.revenue, v.prev_bookings, v.prev_revenue],
    [venue, cur.currency, cur.bookings_app + cur.bookings_walk_in, cur.revenue_paid, prev.bookings_app + prev.bookings_walk_in, prev.revenue_paid],
  );
  // And the values themselves: cancelled left out, unverified counted but not revenue.
  assert.deepEqual([v.currency, v.bookings, v.revenue, v.prev_bookings, v.prev_revenue], ['UZS', 3, 180000, 2, 180000]);
  assert.equal(v.name_en, 'Numbers venue');
  assert.ok('name_uz' in v && 'name_ru' in v);
});

test('owner without telegram id is left out', async () => {
  const { owner } = await ownerWithVenue('No telegram', { telegram: false });
  assert.equal(await reportFor(owner), undefined);
});

test('deleted owner is left out', async () => {
  const { owner } = await ownerWithVenue('Deleted');
  await pool.query(`update profiles set deleted_at = now() where id = $1`, [owner]);
  assert.equal(await reportFor(owner), undefined);
});

test('admin without venue_owners row is left out', async () => {
  const admin = await addAdmin(pool, await person('Admin'));
  await ownerWithVenue('Someone else');
  assert.equal(await reportFor(admin), undefined);
});

test('owner with two venues gets both, each with its own currency', async () => {
  const { owner, venue, court } = await ownerWithVenue('Two cities', { language: 'ru' });
  const kzVenue = await addVenue(pool, { name: 'Almaty venue', cityId: 'almaty' });
  await addOwner(pool, kzVenue, owner);
  const kzCourt = await addCourt(pool, kzVenue, { basePrice: 9000 });
  await setStatus(await walkIn(owner, court, [at(week, 7)]), 'paid', 'paid');
  await setStatus(await walkIn(owner, kzCourt, [at(week, 7)]), 'paid', 'paid');
  await setStatus(await walkIn(owner, kzCourt, [at(prevWeek, 8, 30)]), 'paid', 'paid');

  const r = await reportFor(owner);
  assert.equal(r.language, 'ru');
  const byId = Object.fromEntries(r.venues.map((v) => [v.venue_id, v]));
  assert.deepEqual(Object.keys(byId).sort(), [venue, kzVenue].sort());
  assert.deepEqual(
    [byId[venue].currency, byId[venue].bookings, byId[venue].revenue, byId[venue].prev_bookings, byId[venue].prev_revenue],
    ['UZS', 1, 180000, 0, 0],
  );
  assert.deepEqual(
    [byId[kzVenue].currency, byId[kzVenue].bookings, byId[kzVenue].revenue, byId[kzVenue].prev_bookings, byId[kzVenue].prev_revenue],
    ['KZT', 1, 9000, 1, 9000],
  );
});

// ---------------------------------------------------------------------------
// Claim / sent log
// ---------------------------------------------------------------------------

test('claim is won once; a second claim the same week returns false; claim after sent returns false', async () => {
  const { owner } = await ownerWithVenue('Claimer');
  assert.equal(await claim(owner), true);
  assert.equal(await claim(owner), false);
  await finish(owner, 'sent');
  assert.equal(await claim(owner), false);
  const row = await one(`select status, detail from app.owner_report_log where owner_id = $1 and week_start = $2`, [owner, week]);
  assert.deepEqual(row, { status: 'sent', detail: null });
  // A late finisher never rewrites a finished week.
  await finish(owner, 'failed', 'late');
  assert.deepEqual(
    await one(`select status, detail from app.owner_report_log where owner_id = $1 and week_start = $2`, [owner, week]),
    { status: 'sent', detail: null },
  );
  // Another week is a separate claim.
  assert.equal(await claim(owner, '2026-11-30'), true);
  // A failed report is not retried that week.
  await finish(owner, 'failed', 'chat not found', '2026-11-30');
  assert.equal(await claim(owner, '2026-11-30'), false);
  assert.equal(
    (await one(`select detail from app.owner_report_log where owner_id = $1 and week_start = '2026-11-30'`, [owner])).detail,
    'chat not found',
  );
  // Only sent or failed finish a claim.
  assert.equal(await errorOf(finish(owner, 'sending')), 'invalid_argument');
  assert.equal(await errorOf(finish(owner, 'bogus')), 'invalid_argument');
});

test('finish answers whether it moved a sending row', async () => {
  const { owner } = await ownerWithVenue('Finisher');
  assert.equal(await finish(owner, 'sent'), false, 'nothing claimed yet');
  assert.equal(await claim(owner), true);
  assert.equal(await finish(owner, 'sent'), true);
  assert.equal(await finish(owner, 'sent'), false, 'already sent');
  assert.equal(await finish(owner, 'failed', 'late'), false);
});

test('the report and the claim accept only a Monday', async () => {
  const { owner } = await ownerWithVenue('Tuesday');
  assert.equal(await errorOf(report('2026-11-24')), '22023');
  assert.equal(await errorOf(claim(owner, '2026-11-29')), '22023');
  assert.equal((await one(`select count(*)::int as n from app.owner_report_log where owner_id = $1`, [owner])).n, 0);
  assert.ok(await reportFor(owner, '2026-11-30'));
});

test('two claims at the same time: exactly one wins', async () => {
  const { owner } = await ownerWithVenue('Racer');
  const results = await Promise.all(Array.from({ length: 6 }, () => claim(owner)));
  assert.equal(results.filter(Boolean).length, 1);
});

test('stale sending row (>30 min) can be claimed again', async () => {
  const { owner } = await ownerWithVenue('Stale');
  assert.equal(await claim(owner), true);
  await pool.query(`update app.owner_report_log set updated_at = now() - interval '29 minutes' where owner_id = $1`, [owner]);
  assert.equal(await claim(owner), false);
  assert.equal(await reportFor(owner), undefined);
  await pool.query(`update app.owner_report_log set updated_at = now() - interval '31 minutes' where owner_id = $1`, [owner]);
  assert.ok(await reportFor(owner), 'a stale claim is listed again');
  assert.equal(await claim(owner), true);
  assert.equal(await claim(owner), false);
});

test('owner with a log row is not listed again', async () => {
  const { owner } = await ownerWithVenue('Logged');
  assert.ok(await reportFor(owner));
  await claim(owner);
  assert.equal(await reportFor(owner), undefined);
  await finish(owner, 'sent');
  assert.equal(await reportFor(owner), undefined);
  // The next week lists them again.
  assert.ok(await reportFor(owner, '2026-11-30'));
});

test('deleting the user removes their log rows', async () => {
  const { owner } = await ownerWithVenue('Gone');
  await claim(owner);
  await pool.query(`delete from auth.users where id = $1`, [owner]);
  assert.equal((await one(`select count(*)::int as n from app.owner_report_log where owner_id = $1`, [owner])).n, 0);
});

// ---------------------------------------------------------------------------
// Monday job
// ---------------------------------------------------------------------------

test('run_owner_report does nothing without settings or pg_net', async () => {
  await pool.query(`select app.run_owner_report()`);
  await pool.query(`insert into app.job_settings (key, value) values ('owner_report_url', 'https://example.invalid/x'), ('owner_report_secret', 's')`);
  // No pg_net on the test server: still a no-op, no error.
  await pool.query(`select app.run_owner_report()`);
  await pool.query(`delete from app.job_settings`);
});

// ---------------------------------------------------------------------------
// Who may call what
// ---------------------------------------------------------------------------

test('service wrappers are not executable by authenticated', async () => {
  const { owner } = await ownerWithVenue('Wrapped');
  const signatures = [
    ['owner_weekly_report_service', ['date']],
    ['owner_report_claim_service', ['uuid', 'date']],
    ['owner_report_finish_service', ['uuid', 'date', 'text', 'text']],
  ];
  for (const [name, types] of signatures) {
    const fn = `public.${name}(${types.join(', ')})`;
    const r = await one(
      `select has_function_privilege('anon', $1, 'execute') as anon,
              has_function_privilege('authenticated', $1, 'execute') as authed,
              has_function_privilege('service_role', $1, 'execute') as service,
              p.prosecdef as definer, p.proconfig as config
       from pg_proc p where p.oid = $1::regprocedure`,
      [fn],
    );
    assert.deepEqual(r, { anon: false, authed: false, service: true, definer: true, config: ['search_path=""'] }, fn);
    const sql = `select public.${name}(${types.map((ty, i) => `$${i + 1}::${ty}`).join(', ')})`;
    assert.equal(await errorOf(asUser(pool, owner, (c) => c.query(sql, types.map(() => null)))), '42501', fn);
  }
  for (const table of ['owner_report_log', 'job_settings']) {
    const r = await one(
      `select has_table_privilege('anon', c.oid, 'select') as anon,
              has_table_privilege('authenticated', c.oid, 'select') as authed
       from pg_class c where c.oid = ('app.' || $1)::regclass`,
      [table],
    );
    assert.deepEqual(r, { anon: false, authed: false }, table);
  }

  // As the service role the wrappers work end to end.
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query('set local role service_role');
    const listed = (await client.query(`select public.owner_weekly_report_service($1::date) as r`, [week])).rows[0].r;
    assert.ok(listed.some((o) => o.owner_id === owner));
    assert.equal((await client.query(`select public.owner_report_claim_service($1, $2::date) as w`, [owner, week])).rows[0].w, true);
    const finished = await client.query(`select public.owner_report_finish_service($1, $2::date, 'sent', null) as moved`, [owner, week]);
    assert.equal(finished.rows[0].moved, true);
    await client.query('commit');
  } finally {
    client.release();
  }
  assert.equal(await claim(owner), false);
});
