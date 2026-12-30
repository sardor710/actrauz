// Captures the app screens for the website from the app's sample data.
//
//   cd app && flutter build web --release -o build/web-player   (no --dart-define)
//   cd site-tools && node capture/capture.mjs [languages] [screens]
//   e.g. node capture/capture.mjs kk,ru home,walkin
//
// Writes site/assets/screens/<lang>/<name>.webp, 780x1688, at most 70 KB.
// Needs Chrome and ffmpeg. The owner screens are the same in the app and in
// the Telegram mini app, so one build is enough.
import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';
import { App, build, repo, serveApp } from './driver.mjs';
import { APP_WEEK, BLOCKED, KAZAKH, LANGS, MATCH_DAY, START, WEEK, WEEK_END } from './sample.mjs';

const run = promisify(execFile);
const out = path.join(repo, 'site/assets/screens');
const MAX_BYTES = 70_000;

export const SCREENS = [
  'home', 'venues', 'venue', 'slots', 'summary', 'game', 'request', 'profile',
  'score', 'leaderboard', 'tournament', 'bracket', 'calendar', 'walkin', 'prices', 'dashboard',
];

const pick = (arg, all) => {
  const chosen = arg && arg !== 'all' ? arg.split(',') : all;
  const unknown = chosen.filter((c) => !all.includes(c));
  if (unknown.length) throw new Error(`Unknown: ${unknown.join(', ')}. Choose from ${all.join(', ')}`);
  return chosen;
};

/** The build must run on sample data: no live project address in it. */
async function checkBuild(dir = build) {
  for (const entry of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !/\.(js|json|html)$/.test(entry.name)) continue;
    const file = path.join(entry.parentPath, entry.name);
    if ((await readFile(file, 'utf8')).includes('supabase.co')) throw new Error(`${file} names a live project`);
  }
}

/** PNG to WebP, the best quality that fits. */
async function toWebp(png, webp) {
  for (const quality of [90, 86, 82, 78, 74, 70, 65, 60, 55, 50]) {
    await run('ffmpeg', ['-v', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-preset', 'text', '-quality', `${quality}`, '-compression_level', '6', webp]);
    const { size } = await stat(webp);
    if (size <= MAX_BYTES) return { quality, size };
  }
  throw new Error(`${webp} does not fit in ${MAX_BYTES} bytes`);
}

/** One language: a single page load, since the sample data lives in memory. */
async function captureLanguage(browser, url, lang, screens, tmp) {
  const data = LANGS[lang];
  const app = await App.open(browser, url, { lang, city: data.city, name: data.me, now: START });
  const want = (...names) => names.some((n) => screens.includes(n));

  const shoot = async (name) => {
    if (!want(name)) return;
    await app.calm();
    const png = path.join(tmp, `${lang}-${name}.png`);
    await app.page.screenshot({ path: png });
    await mkdir(path.join(out, lang), { recursive: true });
    const { quality, size } = await toWebp(png, path.join(out, lang, `${name}.webp`));
    console.log(`${lang} ${name.padEnd(12)} ${(size / 1000).toFixed(1)} KB  q${quality}`);
  };

  try {
    if (lang === 'kk') await enterKazakh(app);
    // Bookings first: the player's time picker shows them as taken.
    if (want('calendar', 'walkin', 'dashboard', 'slots', 'summary')) await fillWeek(app, data);
    if (want('calendar', 'walkin')) await ownerCalendar(app, data, shoot);
    if (want('prices')) await ownerPrices(app, data, shoot);
    if (want('home')) {
      await app.go('/home');
      await shoot('home');
    }
    if (want('venues')) {
      await app.go('/venues');
      await shoot('venues');
    }
    if (want('venue')) {
      await app.go(`/venues/${data.venue}`);
      await shoot('venue');
    }
    if (want('slots', 'summary')) await booking(app, data, shoot);
    // With a level the player can join the open game at once.
    if (want('game', 'profile', 'leaderboard')) await playerSports(app);
    if (want('game')) {
      await app.go(`/games/${data.game}`);
      await shoot('game');
    }
    if (want('request')) {
      await app.go(`/games/requests/${data.request}`);
      await shoot('request');
    }
    if (want('leaderboard')) {
      await app.go('/leaderboard/padel');
      await shoot('leaderboard');
    }
    if (want('profile')) {
      await app.go('/players/me');
      await shoot('profile');
    }
    if (want('score')) await score(app, shoot);
    if (want('tournament')) {
      await app.go(`/tournaments/${data.tournament}`);
      await shoot('tournament');
    }
    // Last, since they move the clock: the week's end, then the finals day.
    if (want('dashboard')) await bookInApp(app, data);
    if (want('dashboard')) await dashboard(app, data, shoot);
    if (want('bracket')) await bracket(app, shoot);
  } catch (error) {
    await app.page.screenshot({ path: path.join(tmp, `${lang}-failed.png`) });
    throw new Error(`${lang}: ${error.message}\nSee ${path.join(tmp, `${lang}-failed.png`)}`);
  } finally {
    await app.page.context().close();
  }
}

/** Fills the Kazakh box of the `nth` four-language field on screen. */
const kazakhBox = (app, nth, text) => app.type(app.page.getByRole('textbox', { name: 'Қазақша' }).nth(nth), text);

async function enterKazakh(app) {
  await app.size(900, 1700);
  await app.go('/admin/banners');
  await app.tap('addBanner');
  await kazakhBox(app, 0, KAZAKH.banner.title);
  await kazakhBox(app, 1, KAZAKH.banner.subtitle);
  await app.type(app.control('textbox', 'linkLabel'), 'https://actra.uz');
  await app.tap('saveLabel');
  for (const [id, texts] of Object.entries(KAZAKH.venues)) {
    // Through home: the editor keeps the last venue if only the id changes.
    await app.go('/home');
    await app.go(`/admin/venues/${id}`);
    // In the form's order: name, description, address, district.
    await kazakhBox(app, 1, texts.description);
    await kazakhBox(app, 2, texts.address);
    await kazakhBox(app, 3, texts.district);
    await app.tap('saveLabel');
    for (const [was, name] of Object.entries(texts.courts)) await rename(app, was, name);
  }
  for (const [id, texts] of Object.entries(KAZAKH.tournaments)) {
    await app.go(`/admin/tournaments/${id}`);
    await kazakhBox(app, 0, texts.title);
    await app.tap('saveLabel');
    for (const [was, name] of Object.entries(texts.categories)) await rename(app, was, name);
  }
  await app.size();
}

/** Opens the row that starts with `was` and gives it a Kazakh name. */
async function rename(app, was, name) {
  await app.row(was).click();
  await app.settle();
  // The sheet hides the page behind it, so its name field comes first.
  await kazakhBox(app, 0, name);
  await app.tap('saveLabel');
}

/** The calendar cell of a day (0 = Monday) and time; the whole week must show. */
async function cell(app, day, time) {
  const cells = app.page.getByRole('button', { name: new RegExp(`^${time}`) });
  // Monday's 07:00 is over by 09:10 and is not a button; 08:30 still runs.
  return cells.nth(time < '08:30' ? day - 1 : day);
}

async function fillWeek(app, data) {
  await app.size(1000, 1000);
  await app.go(`/owner/${data.venue}`);
  let guest = 0;
  for (const [day, time] of WEEK) {
    await (await cell(app, day, time)).click();
    await app.type(app.control('textbox', 'customerName'), data.guests[guest++ % data.guests.length]);
    await app.tap('saveBooking');
  }
  await (await cell(app, ...BLOCKED)).click();
  await app.settle();
  await app.tap(app.control('radio', 'blockTime'));
  await app.tap('blockConfirm');
  await app.size();
}

async function ownerCalendar(app, data, shoot) {
  await app.go('/home');
  await app.go(`/owner/${data.venue}`);
  await shoot('calendar');
  // Today's 19:00: Monday is the first of the visible days.
  await app.tap(app.page.getByRole('button', { name: /^19:00/ }));
  await app.type(app.control('textbox', 'customerName'), data.walkIn);
  await shoot('walkin');
  await app.closeSheet();
}

/** Bookings players make in the app, so the dashboard counts both kinds. */
async function bookInApp(app, data) {
  for (const [day, time] of APP_WEEK) {
    // A player may have three bookings ahead, so each is made on its own day.
    await app.setTime(new Date(Date.parse(START) + day * 864e5 - 4 * 36e5).toISOString());
    await app.go('/home');
    await app.go(`/venues/${data.venue}/book/${data.court}`);
    // The day chips end with the date: Monday is the 5th.
    // Twice: the list can still show yesterday first and move under the first tap.
    await app.tap(app.page.getByRole('button', { name: new RegExp(`(^|\\D)${5 + day}$`) }));
    await app.tap(app.page.getByRole('button', { name: new RegExp(`(^|\\D)${5 + day}$`) }));
    await app.tap(new RegExp(`^${time}`));
    await app.tap('continueLabel');
    await app.tap('confirmBooking');
    await app.tap('myBookings');
  }
}

async function ownerPrices(app, data, shoot) {
  await app.go(`/owner/${data.venue}/settings`);
  await app.tap('pricesTitle');
  await shoot('prices');
  await app.closeSheet();
}

async function booking(app, data, shoot) {
  await app.go(`/venues/${data.venue}/book/${data.court}`);
  await app.tap(/^19:00/);
  await shoot('slots');
  await app.tap('continueLabel');
  await shoot('summary');
  // The summary has no address of its own: leave it with its back button.
  await app.page.mouse.click(28, 28);
  await app.settle();
}

async function playerSports(app) {
  await app.go('/sports');
  const sport = app.page.getByRole('switch');
  // Football: a level. Padel: the questionnaire, then a rated game.
  await app.tap(sport, { nth: 0 });
  await app.tap(new RegExp(app.t.level.replace('{level}', '3')));
  await app.tap(sport, { nth: 1 });
  for (let question = 0; question < 5; question++) await app.tap(app.page.getByRole('dialog').getByRole('button'), { nth: 3 });
  await app.tap('doneLabel');
  await app.go('/games/gf2');
  await app.tap('scoreConfirm');
}

async function score(app, shoot) {
  await app.go('/games/gf1');
  await app.tap('scoreEnter');
  await app.tap('scoreAddSet');
  const more = app.control('button', 'scoreMoreGames');
  for (const [nth, games] of [6, 4, 6, 3].entries()) {
    for (let i = 0; i < games; i++) await app.tap(more, { nth, settle: false });
  }
  await shoot('score');
  await app.closeSheet();
}

async function bracket(app, shoot) {
  await app.size();
  await app.go('/home');
  await app.setTime(MATCH_DAY);
  await app.go('/tournaments/t1');
  // The sample cup is priced in soum, also in the Kazakh app. For this screen the app was built with both
  // sample fees (sample_data.dart, cup t1) set to 0; that edit is not kept.
  await app.bringUp('roundQuarterFinals', 205);
  await shoot('bracket');
}

async function dashboard(app, data, shoot) {
  await app.setTime(WEEK_END);
  await app.go('/home');
  await app.size(1000, 1000);
  await app.go(`/owner/${data.venue}`);
  const booked = app.page.getByRole('button', { name: /^\d\d:\d\d \S/ });
  // Everyone paid except one no-show; the closed slot has nothing to mark.
  for (let i = 0; i < (await booked.count()); i++) {
    if ((await booked.nth(i).textContent()).includes(app.t.slotFree)) continue;
    await app.tap(booked, { nth: i });
    const mark = app.control('button', i === 9 ? 'markNoShow' : 'markPaid');
    if (await mark.count()) await app.tap(mark);
    else await app.closeSheet();
  }
  await app.go(`/owner/${data.venue}/dashboard`);
  await app.size();
  await app.tap('period7');
  await app.tap(data.courtName);
  await shoot('dashboard');
}

const langs = pick(process.argv[2], Object.keys(LANGS));
const screens = pick(process.argv[3], SCREENS);
await checkBuild();
const tmp = path.join(os.tmpdir(), `actra-capture-${process.pid}`);
await mkdir(tmp, { recursive: true });
const server = await serveApp();
const browser = await chromium.launch({ channel: 'chrome' });
let failed = false;
try {
  // Two languages at a time.
  const queue = [...langs];
  const worker = async () => {
    for (let lang = queue.shift(); lang; lang = queue.shift()) {
      await captureLanguage(browser, server.url, lang, screens, tmp).catch((error) => {
        failed = true;
        console.error(error.message);
      });
    }
  };
  await Promise.all([worker(), worker()]);
} finally {
  await browser.close();
  server.close();
}
if (failed) process.exitCode = 1;
else await rm(tmp, { recursive: true, force: true });
