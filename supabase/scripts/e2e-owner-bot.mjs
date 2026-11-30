// End-to-end check of the owner panel's backend (Telegram Mini App sign-in
// and the weekly report) against the hosted project, with real sessions:
//
//   1. Two throw-away accounts sign in (each linked to a fake Telegram id):
//      an admin and an owner. The admin creates a throw-away venue with one
//      court and assigns the owner.
//   2. initData signed with the bot token, as Telegram signs it, for the
//      owner's Telegram id: telegram-webapp-login says "owner"; its hash
//      becomes a session that reads the calendar and adds a walk-in.
//   3. A stranger's Telegram id is a "visitor"; a 2-day-old auth_date and a
//      tampered user field are "invalid".
//   4. owner-weekly-report as a dry run for this owner only: the preview
//      names the venue, nothing is sent. A wrong cron secret is refused.
//   5. Everything made here is deleted.
//
// Never messages a real owner: the report call is always
// {dry_run: true, only_owner: <the throw-away owner>}.
//
//   node scripts/e2e-owner-bot.mjs

import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';
import { call, createdUsersSql, env, removeAccounts, rpc, saveProfile, signIn } from './e2e-lib.mjs';
import { requireEnv, sql, step } from './env.mjs';
import { signInitData } from './panel-lib.mjs';

requireEnv(env, ['TELEGRAM_BOT_TOKEN', 'OWNER_REPORT_SECRET', 'SUPABASE_ACCESS_TOKEN']);

async function ok(session, name, params = {}) {
  const res = await rpc(session, name, params);
  assert.ok(res.status === 200 || res.status === 204, `${name} failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const nowSeconds = () => Math.floor(Date.now() / 1000);
const initData = (user, authDate = nowSeconds()) =>
  signInitData({ botToken: env.TELEGRAM_BOT_TOKEN, user, authDate, extra: { query_id: `e2e${randomInt(1_000_000)}` } });
const webAppLogin = (init_data) => call('/functions/v1/telegram-webapp-login', { body: { init_data } });

/** Always a dry run, always for one owner: this script never sends a report. */
async function reportPreview(onlyOwner, secret = env.OWNER_REPORT_SECRET) {
  assert.ok(typeof onlyOwner === 'string' && onlyOwner.length > 0, 'only_owner must be set');
  return call('/functions/v1/owner-weekly-report', {
    body: { dry_run: true, only_owner: onlyOwner },
    headers: { 'x-actra-cron-secret': secret },
  });
}

let venueId = null;
let adminId = null;
let failed = false;
try {
  step('Signing in an admin and an owner');
  const suffix = String(randomInt(10_000_000)).padStart(7, '0');
  const admin = await signIn('admin', `+99805${suffix}`);
  adminId = admin.userId;
  const owner = await signIn('owner', `+99806${suffix}`);
  const tag = [...suffix].map((d) => 'abcdefghij'[d]).join('');
  const ownerName = `E2E Owner ${tag}`;
  const venueName = `E2E test venue ${tag}`;
  await saveProfile(admin, `E2E Admin ${tag}`);
  await saveProfile(owner, ownerName);
  assert.ok(owner.telegramId, 'signIn returns the linked Telegram id');

  step('The admin creates a venue with one court and assigns the owner');
  await sql(env, `insert into public.app_admins (user_id) values ('${admin.userId}')`, { write: true });
  venueId = await ok(admin, 'admin_save_venue', {
    p_venue: { city_id: 'tashkent', name_en: venueName, address_en: 'Nowhere 1', district_en: 'Test', phone: '+998710000000', amenities: [] },
  });
  const courtId = await ok(admin, 'admin_save_court', {
    p_court: { venue_id: venueId, sport_id: 'padel', name_en: 'Court 1', slot_minutes: 60, base_price: 100000, indoor: true },
  });
  await ok(admin, 'admin_set_owner', { p_venue_id: venueId, p_user_id: owner.userId, p_assigned: true });
  console.log(`  venue ${venueId}, court ${courtId}`);

  step('Mini App sign-in with the owner\'s Telegram id');
  const signedIn = await webAppLogin(initData({ id: owner.telegramId, first_name: 'E2E', language_code: 'ru' }));
  assert.equal(signedIn.status, 200, JSON.stringify(signedIn.data));
  assert.equal(signedIn.data.status, 'owner', JSON.stringify(signedIn.data));
  assert.equal(signedIn.data.language, 'en', 'the profile language wins over Telegram\'s');
  assert.equal(signedIn.data.full_name, ownerName);
  assert.ok(signedIn.data.token_hash, 'a one-time session hash');
  const verified = await call('/auth/v1/verify', { body: { type: 'magiclink', token_hash: signedIn.data.token_hash } });
  assert.equal(verified.status, 200, `session exchange failed: ${JSON.stringify(verified.data)}`);
  assert.equal(verified.data.user.id, owner.userId);
  const panel = { jwt: verified.data.access_token, userId: owner.userId };
  console.log('  owner -> a session for the same account');

  step('That session reads the calendar and adds a walk-in');
  const today = (await sql(env, `select app.to_local(now(), 300)::date::text as d`))[0].d;
  const day = addDays(today, 2);
  const calendar = await ok(panel, 'owner_calendar', { p_court_id: courtId, p_from: day, p_days: 1 });
  assert.ok(calendar.slots.length > 0, 'the calendar has slots');
  const walkIn = await ok(panel, 'owner_create_walk_in', {
    p_court_id: courtId, p_starts: [calendar.slots[0].starts_local], p_name: 'E2E Guest', p_phone: null, p_players: 2, p_payment_method: 'cash',
  });
  assert.equal(walkIn.source, 'walk_in');
  assert.equal(walkIn.status, 'confirmed');
  console.log(`  walk-in at ${calendar.slots[0].starts_local}`);

  step('A stranger is a visitor; stale or tampered initData is invalid');
  let strangerId;
  do {
    strangerId = 9_100_000_000 + randomInt(1_000_000);
  } while ((await sql(env, `select 1 from public.profile_contacts where telegram_user_id = ${strangerId}`)).length);
  const stranger = await webAppLogin(initData({ id: strangerId, language_code: 'kk' }));
  assert.deepEqual(stranger.data, { status: 'visitor', language: 'kk' });
  const stale = await webAppLogin(initData({ id: owner.telegramId }, nowSeconds() - 2 * 86400));
  assert.deepEqual(stale.data, { status: 'invalid' });
  const genuine = initData({ id: strangerId });
  const tampered = genuine.replace(encodeURIComponent(`"id":${strangerId}`), encodeURIComponent(`"id":${owner.telegramId}`));
  assert.notEqual(tampered, genuine, 'the user field was changed');
  assert.equal((await webAppLogin(genuine)).data.status, 'visitor', 'the untouched copy is accepted');
  assert.deepEqual((await webAppLogin(tampered)).data, { status: 'invalid' });
  console.log('  visitor, invalid (2 days old), invalid (tampered user)');

  step('Weekly report: a dry run for this owner only');
  assert.equal((await reportPreview(owner.userId, 'wrong-secret')).status, 401);
  const report = await reportPreview(owner.userId);
  assert.equal(report.status, 200, JSON.stringify(report.data));
  assert.equal(report.data.sent, 0, 'a dry run sends nothing');
  assert.equal(report.data.failed, 0);
  assert.equal(report.data.previews?.length, 1, JSON.stringify(report.data));
  assert.ok(report.data.previews[0].includes(venueName), `the preview names the venue:\n${report.data.previews[0]}`);
  const logged = await sql(env, `select count(*)::int as n from app.owner_report_log where owner_id = '${owner.userId}'`);
  assert.equal(logged[0].n, 0, 'a dry run claims nothing');
  console.log(`  preview:\n${report.data.previews[0].replace(/^/gm, '    ')}`);

  console.log('\nOWNER BOT END TO END: PASSED');
} catch (e) {
  failed = true;
  console.error(`\nOWNER BOT END TO END: FAILED\n${e.stack ?? e}`);
} finally {
  step('Cleaning up the throw-away venue and accounts');
  const users = createdUsersSql();
  await removeAccounts({
    before: [
      ...(venueId
        ? [`delete from public.bookings where venue_id = '${venueId}'`, `delete from public.venues where id = '${venueId}'`]
        : []),
      ...(users
        ? [`delete from public.audit_log where actor_id in (${users})`, `delete from public.app_admins where user_id in (${users})`]
        : []),
    ],
  });
  const byHand = `venue ${venueId ?? '-'} (with its bookings), app_admins row for ${adminId ?? '-'}, users ${users || '-'}`;
  try {
    const left = await sql(
      env,
      `select (select count(*) from public.venues where name_en like 'E2E test venue%') as venues,
              (select count(*) from public.profiles where full_name like 'E2E %') as profiles,
              (select count(*) from public.venues where id = ${venueId ? `'${venueId}'` : 'null'}) as this_venue,
              (select count(*) from public.app_admins where user_id = ${adminId ? `'${adminId}'` : 'null'}) as this_admin`,
    );
    console.log(`  left behind: ${left[0].venues} test venues, ${left[0].profiles} test profiles`);
    if (Number(left[0].this_venue) || Number(left[0].this_admin)) console.error(`  NOT fully cleaned up; remove by hand: ${byHand}`);
  } catch (e) {
    console.error(`  could not check the cleanup (${e.message}); if anything is left, remove by hand: ${byHand}`);
  }
}
process.exit(failed ? 1 : 0);
