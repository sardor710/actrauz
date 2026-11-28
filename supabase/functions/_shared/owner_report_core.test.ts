// Weekly owner report: formatting and sending, with the database and
// Telegram faked. Run by `npm test`.

import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { changeLabel, formatOwnerReport, previousWeekStart, reportPanelUrl, runOwnerReport } from './owner_report_core.ts';
import { botTexts } from './bot_texts.ts';
import type { ReportDeps, ReportOwner, ReportVenue } from './owner_report_core.ts';
import { handleOwnerReportRequest } from './http.ts';

const venue = (over: Partial<ReportVenue> = {}): ReportVenue => ({
  venue_id: 'v1',
  name_uz: 'Markaz maydoni',
  name_ru: 'Центральная арена',
  name_kk: 'Орталық алаң',
  name_en: 'Central Arena',
  currency: 'UZS',
  bookings: 12,
  revenue: 1250000,
  prev_bookings: 10,
  prev_revenue: 1116000,
  ...over,
});
const owner = (venues: ReportVenue[], over: Partial<ReportOwner> = {}): ReportOwner => ({
  owner_id: 'o1',
  telegram_user_id: 111,
  language: 'ru',
  venues,
  ...over,
});
const THIN = ' ';

test('changeLabel', () => {
  assert.equal(changeLabel(120, 100, 'en'), '+20%');
  assert.equal(changeLabel(95, 100, 'en'), '−5%');
  assert.equal(changeLabel(5, 0, 'en'), 'new');
  assert.equal(changeLabel(5, 0, 'ru'), 'впервые');
  assert.equal(changeLabel(5, 0, 'uz'), 'yangi');
  assert.equal(changeLabel(5, 0, 'kk'), 'жаңа');
  assert.equal(changeLabel(0, 0, 'en'), '–');
  assert.equal(changeLabel(0, 100, 'en'), '−100%');
});

test('formats one venue in each of uz/ru/kk/en', () => {
  const o = owner([venue()]);
  const week = '2026-11-23';
  const uz = formatOwnerReport(o, week, 'uz');
  assert.match(uz, /Haftalik hisobot/);
  assert.match(uz, /23\.11\.2026/);
  assert.match(uz, /29\.11\.2026/);
  assert.match(uz, /Markaz maydoni/);
  assert.match(uz, new RegExp(`1${THIN}250${THIN}000 UZS \\(\\+12%\\)`));
  assert.match(uz, /12 \(\+20%\)/);
  assert.doesNotMatch(uz, /Jami/);
  const ru = formatOwnerReport(o, week, 'ru');
  assert.match(ru, /Недельный отчёт/);
  assert.match(ru, /Центральная арена/);
  assert.match(ru, /Брони/);
  assert.match(ru, /Выручка/);
  assert.doesNotMatch(ru, /Итого/);
  const kk = formatOwnerReport(o, week, 'kk');
  assert.match(kk, /Апталық есеп/);
  assert.match(kk, /Орталық алаң/);
  assert.match(kk, /Түсім/);
  assert.match(kk, /Брондаулар:/);
  assert.doesNotMatch(kk, /Барлығы/);
  const en = formatOwnerReport(o, week, 'en');
  assert.match(en, /Weekly report/);
  assert.match(en, /Central Arena/);
  assert.match(en, /Bookings/);
  assert.match(en, /Revenue/);
  assert.doesNotMatch(en, /Total/);
});

test('venue name falls back across languages', () => {
  const o = owner([venue({ name_kk: null, name_ru: null, name_en: 'Only English' })]);
  assert.match(formatOwnerReport(o, '2026-11-23', 'kk'), /Only English/);
  const o2 = owner([venue({ name_kk: null })]);
  assert.match(formatOwnerReport(o2, '2026-11-23', 'kk'), /Центральная арена/);
});

test('two venues same currency -> one total line', () => {
  const o = owner([venue(), venue({ venue_id: 'v2', name_en: 'B', name_ru: 'Б', bookings: 8, revenue: 750000, prev_bookings: 0, prev_revenue: 0 })]);
  const en = formatOwnerReport(o, '2026-11-23', 'en');
  assert.equal(en.match(/Total/g)?.length, 1);
  assert.match(en, new RegExp(`2${THIN}000${THIN}000 UZS`));
  assert.match(en, /20 \(\+100%\)/);
  assert.match(en, /\(\+79%\)/);
});

test('UZS + KZT venues -> two total lines, no mixed sum', () => {
  const o = owner([venue(), venue({ venue_id: 'v2', currency: 'KZT', bookings: 3, revenue: 90000, prev_bookings: 3, prev_revenue: 90000 })]);
  const en = formatOwnerReport(o, '2026-11-23', 'en');
  assert.equal(en.match(/Total/g)?.length, 2);
  assert.match(en, /Total · UZS/);
  assert.match(en, /Total · KZT/);
  assert.doesNotMatch(en, new RegExp(`1${THIN}340${THIN}000`));
});

test('escapes HTML in venue names', () => {
  const o = owner([venue({ name_ru: '<b>A&B</b>' })]);
  const ru = formatOwnerReport(o, '2026-11-23', 'ru');
  assert.match(ru, /&lt;b&gt;A&amp;B&lt;\/b&gt;/);
  assert.doesNotMatch(ru, /<b>A&B/);
});

test('previousWeekStart uses the UTC+5 wall clock', () => {
  assert.equal(previousWeekStart(new Date('2026-11-30T04:00:00Z')), '2026-11-23');
  assert.equal(previousWeekStart(new Date('2026-11-29T18:59:00Z')), '2026-11-16');
  assert.equal(previousWeekStart(new Date('2026-11-29T19:00:00Z')), '2026-11-23');
});

// ---- runOwnerReport ----

let owners: ReportOwner[];
let claimed: Set<string>;
let sends: { chatId: number; html: string; panelUrl: string; buttonText: string }[];
let finishes: { ownerId: string; weekStart: string; status: string; detail?: string }[];
let menus: { chatId: number; text: string; url: string }[];
let sendResult: { ok: true } | { ok: false; permanent: boolean; detail: string };
let reportedWeeks: string[];
let deps: ReportDeps;

beforeEach(() => {
  owners = [owner([venue()]), owner([venue({ venue_id: 'v9' })], { owner_id: 'o2', telegram_user_id: 222, language: 'en' })];
  claimed = new Set();
  sends = [];
  finishes = [];
  menus = [];
  reportedWeeks = [];
  sendResult = { ok: true };
  deps = {
    report: async (w) => (reportedWeeks.push(w), owners),
    claim: async (o, w) => {
      const k = `${o}|${w}`;
      if (claimed.has(k)) return false;
      claimed.add(k);
      return true;
    },
    finish: async (ownerId, weekStart, status, detail) => (finishes.push({ ownerId, weekStart, status, detail }), true),
    telegram: {
      sendReport: async (chatId, html, panelUrl, buttonText) => (sends.push({ chatId, html, panelUrl, buttonText }), sendResult),
      setMenuButton: async (chatId, text, url) => void menus.push({ chatId, text, url }),
    },
    panelUrl: 'https://panel.example/owner',
    now: () => new Date('2026-11-30T05:00:00Z'),
  };
});

test('runOwnerReport sends once per owner and finishes as sent', async () => {
  const r = await runOwnerReport(deps, {});
  assert.deepEqual(r, { sent: 2, sentUnconfirmed: 0, failed: 0, skipped: 0, retrying: 0 });
  assert.deepEqual(reportedWeeks, ['2026-11-23']);
  assert.equal(sends.length, 2);
  assert.equal(sends[0].chatId, 111);
  assert.match(sends[0].html, /Недельный отчёт/);
  assert.equal(sends[0].buttonText, 'Открыть панель площадки');
  assert.equal(sends[0].panelUrl, 'https://panel.example/owner');
  assert.match(sends[1].html, /Weekly report/);
  assert.deepEqual(finishes.map((f) => [f.ownerId, f.status]), [['o1', 'sent'], ['o2', 'sent']]);
});

test('second run sends nothing', async () => {
  await runOwnerReport(deps, {});
  sends.length = 0;
  const r = await runOwnerReport(deps, {});
  assert.deepEqual([r.sent, r.failed, r.skipped, r.retrying], [0, 0, 2, 0]);
  assert.equal(sends.length, 0);
});

test('permanent refusal finishes failed', async () => {
  sendResult = { ok: false, permanent: true, detail: '403 Forbidden: bot was blocked' };
  const r = await runOwnerReport(deps, {});
  assert.deepEqual([r.sent, r.failed], [0, 2]);
  assert.equal(finishes[0].status, 'failed');
  assert.match(finishes[0].detail ?? '', /blocked/);
  assert.equal(menus.length, 0);
});

test('transient failure leaves it retryable and counts it as retrying', async () => {
  sendResult = { ok: false, permanent: false, detail: '502' };
  const r = await runOwnerReport(deps, {});
  assert.deepEqual([r.sent, r.failed, r.skipped, r.retrying], [0, 0, 0, 2]);
  assert.equal(finishes.length, 0);
});

test('a throwing send is transient and does not stop the other owners', async () => {
  let n = 0;
  deps.telegram.sendReport = async () => {
    if (n++ === 0) throw new Error('network down');
    return { ok: true };
  };
  const r = await runOwnerReport(deps, {});
  assert.deepEqual([r.sent, r.failed, r.skipped, r.retrying], [1, 0, 0, 1]);
  assert.deepEqual(finishes.map((f) => f.ownerId), ['o2']);
});

test('dryRun returns previews, calls neither claim nor send', async () => {
  let claims = 0;
  deps.claim = async () => (claims++, true);
  const r = await runOwnerReport(deps, { dryRun: true });
  assert.equal(claims, 0);
  assert.equal(sends.length, 0);
  assert.equal(finishes.length, 0);
  assert.equal(r.previews?.length, 2);
  assert.match(r.previews![1], /Weekly report/);
});

test('onlyOwner limits to one owner', async () => {
  const r = await runOwnerReport(deps, { onlyOwner: 'o2' });
  assert.equal(r.sent, 1);
  assert.deepEqual(sends.map((s) => s.chatId), [222]);
});

test('explicit weekStart is used', async () => {
  await runOwnerReport(deps, { weekStart: '2026-11-16' });
  assert.deepEqual(reportedWeeks, ['2026-11-16']);
});

test("sets the owner's menu button after a successful send, labelled as the bot's /panel does", async () => {
  await runOwnerReport(deps, {});
  assert.deepEqual(menus, [
    { chatId: 111, text: botTexts.ru.panelButton, url: 'https://panel.example/owner' },
    { chatId: 222, text: botTexts.en.panelButton, url: 'https://panel.example/owner' },
  ]);
});

test('finish throwing once after a send is retried: one send, counted sent', async () => {
  owners = [owners[0]];
  let calls = 0;
  deps.finish = async (ownerId, weekStart, status) => {
    calls++;
    if (calls === 1) throw new Error('db hiccup');
    finishes.push({ ownerId, weekStart, status });
    return true;
  };
  const r = await runOwnerReport(deps, {});
  assert.equal(sends.length, 1);
  assert.equal(calls, 2);
  assert.deepEqual(r, { sent: 1, sentUnconfirmed: 0, failed: 0, skipped: 0, retrying: 0 });
  assert.deepEqual(finishes.map((f) => f.status), ['sent']);
});

test('finish answering false is retried too', async () => {
  owners = [owners[0]];
  const answers = [false, true];
  deps.finish = async () => answers.shift()!;
  const r = await runOwnerReport(deps, {});
  assert.equal(r.sent, 1);
  assert.equal(answers.length, 0);
});

test('finish failing twice after a send: sentUnconfirmed, and a refused claim sends nothing', async () => {
  owners = [owners[0]];
  let calls = 0;
  deps.finish = async () => {
    calls++;
    if (calls === 1) throw new Error('db down');
    return false;
  };
  const r = await runOwnerReport(deps, {});
  assert.equal(calls, 2);
  assert.equal(sends.length, 1);
  assert.deepEqual(r, { sent: 0, sentUnconfirmed: 1, failed: 0, skipped: 0, retrying: 0 });
  assert.equal(menus.length, 1, 'the message went out: the menu button still follows');

  // The claim from the first run is still held: the next run sends nothing.
  const again = await runOwnerReport(deps, {});
  assert.equal(sends.length, 1);
  assert.deepEqual(again, { sent: 0, sentUnconfirmed: 0, failed: 0, skipped: 1, retrying: 0 });
});

test('reportPanelUrl keeps only an https address', () => {
  assert.equal(reportPanelUrl('https://panel.example/owner'), 'https://panel.example/owner');
  assert.equal(reportPanelUrl(' https://panel.example/ '), 'https://panel.example/');
  assert.equal(reportPanelUrl('http://panel.example/owner'), '');
  assert.equal(reportPanelUrl('panel.example'), '');
  assert.equal(reportPanelUrl(''), '');
  assert.equal(reportPanelUrl(undefined), '');
});

test('a failing menu button does not undo a sent report', async () => {
  deps.telegram.setMenuButton = async () => {
    throw new Error('menu failed');
  };
  const r = await runOwnerReport(deps, {});
  assert.equal(r.sent, 2);
  assert.equal(finishes.filter((f) => f.status === 'sent').length, 2);
});

test('without a panel url the report is still sent, no menu button', async () => {
  deps.panelUrl = '';
  const r = await runOwnerReport(deps, {});
  assert.equal(r.sent, 2);
  assert.equal(sends[0].panelUrl, '');
  assert.equal(menus.length, 0);
});

// ---- HTTP edge ----

const post = (headers: Record<string, string>, body: unknown = {}) =>
  new Request('https://x/owner-weekly-report', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('http: wrong or missing secret -> 401, unset secret -> 401', async () => {
  assert.equal((await handleOwnerReportRequest(() => deps, 's3', post({}))).status, 401);
  assert.equal((await handleOwnerReportRequest(() => deps, 's3', post({ 'x-actra-cron-secret': 'no' }))).status, 401);
  assert.equal((await handleOwnerReportRequest(() => deps, '', post({ 'x-actra-cron-secret': '' }))).status, 401);
  assert.equal(sends.length, 0);
});

test('http: right secret runs the job and answers the counts', async () => {
  const res = await handleOwnerReportRequest(() => deps, 's3', post({ 'x-actra-cron-secret': 's3' }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { sent: 2, sentUnconfirmed: 0, failed: 0, skipped: 0, retrying: 0 });
});

test('http: body options reach the job; non-POST is 405', async () => {
  const res = await handleOwnerReportRequest(() => deps, 's3', post({ 'x-actra-cron-secret': 's3' }, { dry_run: true, only_owner: 'o1', week_start: '2026-11-16' }));
  const body = await res.json();
  assert.equal(body.previews.length, 1);
  assert.deepEqual(reportedWeeks, ['2026-11-16']);
  const get = await handleOwnerReportRequest(() => deps, 's3', new Request('https://x', { method: 'GET' }));
  assert.equal(get.status, 405);
});

test('http: week_start must be a real date and a Monday, else 400 and nothing runs', async () => {
  for (const bad of ['2026-11-24', '2026-11-29', '2026-02-30', '2026-13-02', '2026-1-5', 'monday', 20261123, '']) {
    const res = await handleOwnerReportRequest(() => deps, 's3', post({ 'x-actra-cron-secret': 's3' }, { week_start: bad }));
    assert.equal(res.status, 400, String(bad));
    assert.deepEqual(await res.json(), { error: 'bad_week_start' });
  }
  assert.deepEqual(reportedWeeks, []);
  assert.equal(sends.length, 0);
  // The secret is checked first.
  assert.equal((await handleOwnerReportRequest(() => deps, 's3', post({}, { week_start: '2026-11-24' }))).status, 401);
  // A Monday passes; null or absent means the previous week.
  assert.equal((await handleOwnerReportRequest(() => deps, 's3', post({ 'x-actra-cron-secret': 's3' }, { week_start: '2026-11-30', dry_run: true }))).status, 200);
  assert.equal((await handleOwnerReportRequest(() => deps, 's3', post({ 'x-actra-cron-secret': 's3' }, { week_start: null, dry_run: true }))).status, 200);
  assert.deepEqual(reportedWeeks, ['2026-11-30', '2026-11-23']);
});
