// The parts every page shares: language, menu.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { addressOf, languages, open, pages, texts } from './helpers.mjs';
let o;
before(async () => { o = await open(); });
after(() => o.close());
const h1 = (p) => p.locator('h1').innerText();
const flat = (s) => s.replace(/\s+/g, ' ').trim();

for (const l of languages) test(`${l}: the address chooses the language on every page`, async () => {
  for (const name of Object.keys(pages)) {
    const p = await o.page({ locale: l === 'en' ? 'ru-RU' : 'en-US' });
    await p.goto(`${o.url}${addressOf(name)}#${l}`);
    assert.equal(await p.getAttribute('html', 'lang'), l);
    assert.equal(await p.title(), (await texts(name))[l].title);
    assert.deepEqual(p.problems, []);
    await p.context().close();
  }
});

test('the language stays the same through the menu', async () => {
  const p = await o.page({ width: 1280, height: 800 });
  await p.goto(`${o.url}/owners#kk`);
  await p.locator('#menu a[data-page=about]').click();
  await p.waitForURL(/\/about/);
  assert.equal(await p.getAttribute('html', 'lang'), 'kk');
  await p.goto(`${o.url}/players`);
  assert.equal(await p.getAttribute('html', 'lang'), 'kk', 'remembered');
  await p.context().close();
});

test('blocked storage: browser language, menu and switch still work', async () => {
  const p = await o.page({ width: 1280, height: 800, locale: 'uz-UZ' });
  await p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
  await p.goto(`${o.url}/owners`);
  assert.equal(await p.getAttribute('html', 'lang'), 'uz');
  await p.locator('[data-lang=en]').click();
  assert.equal(await p.getAttribute('html', 'lang'), 'en');
  await p.locator('#menu a[data-page=players]').click();
  await p.waitForURL(/\/players/);
  assert.equal(await p.getAttribute('html', 'lang'), 'en');
  assert.deepEqual(p.problems, []);
  await p.context().close();
});

test('an unknown browser language gets Russian', async () => {
  const p = await o.page({ locale: 'fr-FR' });
  await p.goto(`${o.url}/`);
  assert.equal(await p.getAttribute('html', 'lang'), 'ru');
  await p.context().close();
});

test('no Russian is ever painted for an Uzbek visitor, even on a slow line', async () => {
  const p = await o.page({ locale: 'uz-UZ' });
  await p.route('**/assets/i18n/**', async (r) => { await new Promise((ok) => setTimeout(ok, 250)); await r.continue(); });
  await p.addInitScript(() => {
    window.seen = [];
    const look = () => {
      const h = document.querySelector('h1');
      if (h && getComputedStyle(h).visibility === 'visible') window.seen.push(h.textContent);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await p.goto(`${o.url}/players#uz`);
  await p.waitForTimeout(400);
  const seen = await p.evaluate(() => [...new Set(window.seen.map((s) => s.trim()))]);
  assert.ok(seen.length >= 1);
  for (const s of seen) assert.doesNotMatch(s, /[а-яё]/i);
  await p.context().close();
});

test('switching keeps the page and marks the language', async () => {
  const p = await o.page({ width: 1280, height: 800 });
  await p.goto(`${o.url}/players#ru`);
  const before = await h1(p);
  await p.locator('[data-lang=uz]').click();
  assert.match(p.url(), /\/players#uz$/);
  assert.notEqual(flat(await h1(p)), flat(before));
  assert.equal(await p.locator('[data-lang][aria-current=true]').getAttribute('data-lang'), 'uz');
  await p.context().close();
});

test('phone menu: opens, marks the page, Escape closes it and returns the focus', async () => {
  const p = await o.page();
  await p.goto(`${o.url}/players#en`);
  const button = p.locator('#menu-button');
  assert.equal(await p.locator('#menu a[data-page=owners]').isVisible(), false);
  await button.click();
  assert.equal(await button.getAttribute('aria-expanded'), 'true');
  assert.equal(await p.locator('#menu a[data-page=owners]').isVisible(), true);
  assert.equal(await p.locator('#menu [aria-current=page]').getAttribute('data-page'), 'players');
  await p.keyboard.press('Escape');
  assert.equal(await button.getAttribute('aria-expanded'), 'false');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'menu-button');
  await p.context().close();
});

test('the bot link follows the language', async () => {
  const p = await o.page({ width: 1280, height: 800 });
  for (const l of languages) {
    await p.goto(`${o.url}/owners#${l}`);
    await p.reload();
    const links = await p.locator('[data-bot=venue]').evaluateAll((a) => a.map((x) => x.href));
    assert.ok(links.length);
    for (const h of links) assert.equal(h, `https://t.me/actraapp?start=venue_${l}`);
  }
  await p.context().close();
});

test('the page change is not dropped: ten in a row without an error', async () => {
  const p = await o.page({ width: 1280, height: 800 });
  await p.goto(`${o.url}/owners#en`);
  for (let i = 0; i < 10; i++) {
    const to = i % 2 ? 'owners' : 'players';
    await p.locator(`#menu a[data-page=${to}]`).click();
    await p.waitForURL(new RegExp(to));
    await p.waitForTimeout(200);
  }
  assert.deepEqual(p.problems, []);
  await p.context().close();
});
