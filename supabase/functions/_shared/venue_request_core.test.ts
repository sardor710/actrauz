// "Connect my venue" in the bot, with the store, Telegram and the clock faked.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { beforeEach, test } from 'node:test';
import { botTexts, languages } from './bot_texts.ts';
import type { Language } from './bot_texts.ts';
import { handleUpdate, startLogin } from './login_core.ts';
import type { Deps, LoginToken, TelegramUpdate } from './login_core.ts';
import { venuePhone } from './venue_request_core.ts';
import type { VenueRequest } from './venue_request_core.ts';

const ADMIN = 9000;
let clock: Date;
let tokens: Map<string, LoginToken>;
let rows: (VenueRequest & { sent_at: string | null; updated_at: string })[];
let admins: { chatId: number; language: Language }[];
let sent: { chatId: number; text: string; markup: any }[];
let failFor: Set<number>;
let deps: Deps;

beforeEach(() => {
  clock = new Date('2026-12-30T10:00:00Z');
  tokens = new Map();
  rows = [];
  admins = [{ chatId: ADMIN, language: 'ru' }];
  sent = [];
  failFor = new Set();
  let n = 0;
  deps = {
    botUsername: 'actra_test_bot',
    now: () => clock,
    randomToken: () => `tok${String(++n).padStart(29, '0')}`,
    sha256: async (t) => createHash('sha256').update(t).digest('hex'),
    tokens: {
      insert: async (row) => void tokens.set(row.token, { ...row }),
      get: async (t) => tokens.get(t) ?? null,
      transition: async (t, from, patch) => {
        const row = tokens.get(t);
        if (!row || !from.includes(row.status)) return false;
        Object.assign(row, patch);
        return true;
      },
      findAwaiting: async (id, nowIso) =>
        [...tokens.values()].find((r) => r.telegram_user_id === id && r.status === 'awaiting_contact' && r.expires_at > nowIso) ?? null,
      purgeExpired: async () => {},
    },
    users: {
      findByPhone: async () => null,
      create: async () => ({ userId: 'u' }),
      linkTelegram: async () => {},
      issueSessionToken: async () => 's',
    },
    telegram: {
      sendMessage: async (chatId, text, markup) => {
        if (failFor.has(chatId)) throw new Error('blocked');
        sent.push({ chatId, text, markup });
      },
      setMenuButton: async () => {},
    },
    owners: { byTelegram: async () => null },
    panelUrl: '',
    venueRequests: {
      start: async (row) => {
        rows = rows.filter((r) => r.telegram_user_id !== row.telegram_user_id || r.step === 'sent');
        rows.push({ ...row, id: `r${++n}`, step: 'name', venue_name: null, city: null, phone: null, sent_at: null, updated_at: clock.toISOString() });
      },
      findOpen: async (id, sinceIso) => rows.find((r) => r.telegram_user_id === id && r.step !== 'sent' && r.updated_at > sinceIso) ?? null,
      advance: async (id, from, patch) => {
        const row = rows.find((r) => r.id === id && r.step === from);
        if (!row) return null;
        Object.assign(row, patch, { updated_at: clock.toISOString() });
        return { ...row };
      },
      cancel: async (id) => void (rows = rows.filter((r) => r.telegram_user_id !== id || r.step === 'sent')),
      countSent: async (id, sinceIso) => rows.filter((r) => r.telegram_user_id === id && r.step === 'sent' && r.sent_at! > sinceIso).length,
      admins: async () => admins,
    },
  };
});

const say = (from: number, text: string, language_code = 'en', username?: string): TelegramUpdate => ({
  message: { chat: { id: from, type: 'private' }, from: { id: from, language_code, username }, text },
});
const share = (from: number, phone: string, user_id: number | undefined = from): TelegramUpdate => ({
  message: { chat: { id: from, type: 'private' }, from: { id: from, language_code: 'en' }, contact: { phone_number: phone, user_id } },
});
const last = (chat: number) => sent.filter((m) => m.chatId === chat).at(-1)!;
async function fill(from: number, name = 'Padel Club', city = 'Tashkent', phone = '+998901234567') {
  for (const t of ['/start venue_en', name, city, phone]) await handleUpdate(deps, say(from, t, 'en', 'aziz'));
}

test('the whole flow: the button, three answers, and the admin gets the request', async () => {
  await handleUpdate(deps, say(5, '/start venue_uz', 'en', 'aziz'));
  assert.equal(last(5).text, botTexts.uz.venueAskName, 'the language of the page wins');
  await handleUpdate(deps, say(5, '  Padel \n Club  '));
  assert.equal(last(5).text, botTexts.uz.venueAskCity);
  assert.deepEqual(last(5).markup.keyboard, botTexts.uz.venueCities.map((text) => [{ text }]));
  await handleUpdate(deps, say(5, 'Toshkent'));
  assert.equal(last(5).text, botTexts.uz.venueAskPhone);
  assert.equal(last(5).markup.keyboard[0][0].request_contact, true);
  assert.equal(last(ADMIN), undefined, 'nothing is sent before the end');
  await handleUpdate(deps, share(5, '998901234567'));
  assert.equal(last(5).text, botTexts.uz.venueThanks);
  assert.deepEqual(last(5).markup, { remove_keyboard: true });

  const note = last(ADMIN).text;
  for (const part of [botTexts.ru.venueNew, 'Padel Club', 'Toshkent', '+998901234567', '@aziz']) assert.ok(note.includes(part), part);
  assert.equal(rows[0].step, 'sent');
  assert.equal(tokens.size, 0);
});

test('/venue starts it too, in the language of Telegram', async () => {
  await handleUpdate(deps, say(5, '/venue', 'kk'));
  assert.equal(last(5).text, botTexts.kk.venueAskName);
  await handleUpdate(deps, say(6, '/start venue', 'en'));
  assert.equal(last(6).text, botTexts.en.venueAskName);
});

test('a typed phone number works, and nonsense is asked again', async () => {
  await fill(5, 'Club', 'Samarkand', 'call me');
  assert.equal(last(5).text, botTexts.en.venueBadPhone);
  assert.equal(last(ADMIN), undefined);
  await handleUpdate(deps, say(5, '90 123 45 67'));
  assert.equal(last(5).text, botTexts.en.venueThanks);
  assert.ok(last(ADMIN).text.includes('+998901234567'));
});

test('local ways of writing a number', () => {
  assert.equal(venuePhone('90 123-45-67'), '+998901234567');
  assert.equal(venuePhone('+998 90 123 45 67'), '+998901234567');
  assert.equal(venuePhone('8 701 123 45 67'), '+77011234567');
  assert.equal(venuePhone('701 123 45 67'), '+77011234567');
  assert.equal(venuePhone('+7 701 123 45 67'), '+77011234567');
  assert.equal(venuePhone('123'), null);
  assert.equal(venuePhone('Padel 24/7 club 1234567 open'), null);
  assert.equal(venuePhone(undefined), null);
});

test('empty, too long, a photo or a command: the question is asked again', async () => {
  await handleUpdate(deps, say(5, '/start venue_en'));
  for (const text of ['x', 'y'.repeat(101), '/help']) {
    await handleUpdate(deps, say(5, text));
    assert.equal(last(5).text, botTexts.en.venueAskName);
  }
  await handleUpdate(deps, { message: { chat: { id: 5, type: 'private' }, from: { id: 5 } } });
  assert.equal(last(5).text, botTexts.en.venueAskName);
  assert.equal(rows[0].step, 'name');
});

test('/cancel drops the draft', async () => {
  await handleUpdate(deps, say(5, '/start venue_en'));
  await handleUpdate(deps, say(5, '/cancel'));
  assert.equal(last(5).text, botTexts.en.venueCancelled);
  assert.equal(rows.length, 0);
  await handleUpdate(deps, say(5, 'Club'));
  assert.equal(last(5).text, botTexts.en.openApp);
});

test('a phone shared for a venue never confirms a sign-in', async () => {
  const login = await startLogin(deps, { language: 'en' });
  await handleUpdate(deps, say(5, `/start ${login.token}`));
  await fill(5, 'Club', 'Almaty', '-');
  await handleUpdate(deps, share(5, '77011234567'));
  assert.equal(last(5).text, botTexts.en.venueThanks);
  assert.equal(tokens.get(login.token)!.status, 'awaiting_contact');
});

test('starting a sign-in drops an unfinished request, so the contact goes to the sign-in', async () => {
  await handleUpdate(deps, say(5, '/start venue_en'));
  const login = await startLogin(deps, { language: 'en' });
  await handleUpdate(deps, say(5, `/start ${login.token}`));
  await handleUpdate(deps, share(5, '998901234567'));
  assert.equal(last(5).text, botTexts.en.done);
  assert.equal(tokens.get(login.token)!.status, 'verified');
  assert.equal(rows.length, 0);
});

test('sign-in still works when the request store is down', async () => {
  const down = async () => { throw new Error('no table'); };
  Object.assign(deps.venueRequests, { findOpen: down, cancel: down });
  const login = await startLogin(deps, { language: 'en' });
  await handleUpdate(deps, say(5, `/start ${login.token}`));
  await handleUpdate(deps, share(5, '998901234567'));
  assert.equal(last(5).text, botTexts.en.done);
});

test('an unfinished request is forgotten after a day', async () => {
  await handleUpdate(deps, say(5, '/start venue_en'));
  clock = new Date(clock.getTime() + 25 * 3600_000);
  await handleUpdate(deps, say(5, 'Club'));
  assert.equal(last(5).text, botTexts.en.openApp);
});

test('at most three requests a day from one person', async () => {
  for (let i = 0; i < 3; i++) await fill(5);
  assert.equal(sent.filter((m) => m.chatId === ADMIN).length, 3);
  await handleUpdate(deps, say(5, '/start venue_en'));
  assert.equal(last(5).text, botTexts.en.venueTooMany);
  await fill(6);
  assert.equal(sent.filter((m) => m.chatId === ADMIN).length, 4, 'others are not affected');
});

test('one admin who blocked the bot does not stop the others or the thanks', async () => {
  admins = [{ chatId: 9001, language: 'en' }, { chatId: ADMIN, language: 'ru' }];
  failFor.add(9001);
  await fill(5);
  assert.ok(last(ADMIN));
  assert.equal(last(5).text, botTexts.en.venueThanks);
  assert.equal(rows[0].step, 'sent');
});

test('the same last answer delivered twice notifies once', async () => {
  await fill(5, 'Club', 'Almaty', '-');
  await Promise.all([handleUpdate(deps, share(5, '77011234567')), handleUpdate(deps, share(5, '77011234567'))]);
  assert.equal(sent.filter((m) => m.chatId === ADMIN).length, 1);
});

test('nothing happens in groups', async () => {
  await handleUpdate(deps, { message: { chat: { id: -1, type: 'group' }, from: { id: 5 }, text: '/venue' } });
  assert.equal(sent.length, 0);
});

test('every language has the venue texts, and openApp mentions /venue', () => {
  for (const l of languages) {
    const t = botTexts[l];
    for (const k of ['venueAskName', 'venueAskCity', 'venueAskPhone', 'venueSharePhone', 'venueBadPhone', 'venueThanks', 'venueTooMany', 'venueCancelled', 'venueNew', 'venueName', 'venueCity', 'venuePhone'] as const) assert.ok(t[k], `${l}.${k}`);
    assert.equal(t.venueCities.length, 3);
    assert.ok(t.openApp.includes('/venue'), l);
  }
});
