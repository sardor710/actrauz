// How people really use the site: Back, turning the phone, big text, slow lines.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './helpers.mjs';
import { toChapter } from './story.mjs';
let o;
before(async () => { o = await open(); });
after(() => o.close());
const go = async (view, to) => { const p = await o.page(view); await p.goto(o.url + to, { waitUntil: 'load' }); return p; };
const active = (p) => p.evaluate(() => document.querySelector('[data-story]').dataset.active);

test('Back keeps the language the visitor chose', async () => {
  const p = await go({ width: 1280, height: 800 }, '/#ru');
  await p.locator('#menu a[data-page=players]').click();
  await p.waitForURL(/players/);
  await p.locator('[data-lang=en]').click();
  await p.goBack();
  await p.waitForTimeout(400);
  assert.equal(await p.getAttribute('html', 'lang'), 'en');
  await p.reload();
  assert.equal(await p.getAttribute('html', 'lang'), 'en');
  await p.context().close();
});

for (const page of ['players', 'owners', 'about']) test(`${page}: turning the phone and back keeps the chapter`, async () => {
  const p = await go({}, `/${page}#ru`);
  for (const i of page === 'about' ? [1, 2] : [1, 2, 4]) {
    await p.setViewportSize({ width: 390, height: 844 });
    await toChapter(p, i);
    const was = await active(p);
    for (const size of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
      await p.setViewportSize(size);
      await p.waitForTimeout(600);
      assert.equal(await active(p), was, `chapter ${i}, ${size.width}`);
    }
  }
  await p.context().close();
});

test('upright tablets: the text stands under the phone, and the line made for wide screens is off', async () => {
  for (const view of [{ width: 834, height: 1194 }, { width: 1024, height: 1366 }, { width: 1080, height: 1920 }]) for (const page of ['players', 'owners']) {
    const p = await go(view, `/${page}#ru`);
    await toChapter(p, 4);
    const r = await p.evaluate(() => ({ wide: getComputedStyle(document.querySelector('.stage .line.wide')).display, say: document.querySelector('.on .say').getBoundingClientRect().top, phone: document.querySelector('.stage .phone').getBoundingClientRect().bottom }));
    assert.equal(r.wide, 'none');
    assert.ok(r.say >= r.phone - 1, JSON.stringify(r));
    await p.context().close();
  }
});

test('a phone on its side: no line behind the text', async () => {
  const p = await go({ width: 844, height: 390 }, '/players#kk');
  assert.equal(await p.locator('.stage .line:visible').count(), 0);
  await p.context().close();
});

test('a short phone on its side: every language can be reached in the menu', async () => {
  const p = await go({ width: 667, height: 320 }, '/players#ru');
  await p.locator('#menu-button').click();
  await p.locator('[data-lang=en]').click({ timeout: 3000 });
  const b = await p.locator('[data-lang=en]').boundingBox();
  assert.ok(b.y >= 0 && b.y + b.height <= 320, JSON.stringify(b));
  assert.equal(await p.getAttribute('html', 'lang'), 'en');
  await p.context().close();
});

test('without scripts: the header is a plain row that covers nothing', async () => {
  const p = await go({ javaScriptEnabled: false }, '/players');
  assert.equal(await p.locator('.head').evaluate((e) => getComputedStyle(e).position), 'static');
  assert.equal(await p.locator('.langs').isVisible(), false);
  assert.ok(await p.locator('.pages a').last().isVisible());
  await p.context().close();
});

test('Kazakh on the smallest phone: the two answers are whole', async () => {
  const p = await go({ width: 320, height: 568 }, '/owners#kk');
  await toChapter(p, 2);
  for (const e of await p.locator('.both b, .both span').all()) assert.ok(await e.evaluate((x) => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().height < 50 && x.closest('dd').scrollWidth <= x.closest('dd').clientWidth + 1 && x.closest('.both').getBoundingClientRect().right <= innerWidth - 15 && x.getBoundingClientRect().right <= x.closest('dd').getBoundingClientRect().right + 1), await e.innerText());
  await p.context().close();
});

test('browser text twice as large: the time buttons do not overlap', async () => {
  const p = await go({}, '/players#ru');
  await p.addStyleTag({ content: 'html{font-size:200%}' });
  const fit = await p.locator('#times button').evaluateAll((all) => all.every((b) => b.scrollWidth <= b.clientWidth + 1));
  assert.ok(fit);
  await p.context().close();
});

test('a slow line: the phone says what is coming', async () => {
  const p = await o.page();
  await p.route('**/assets/screens/**', async (r) => { await new Promise((ok) => setTimeout(ok, 5000)); r.continue().catch(() => {}); });
  await p.goto(`${o.url}/players#ru`, { waitUntil: 'domcontentloaded' });
  await toChapter(p, 0);
  assert.ok(await p.locator('.stage .screen.on .lost').isVisible());
  await p.context().close();
});

test('zoomed in: headings stay below the bar, and a tiny window gets the calm page', async () => {
  const p = await go({ width: 640, height: 360 }, '/owners#kk');
  for (const i of [2, 3]) { await toChapter(p, i); assert.ok(await p.locator('.on .say h2').evaluate((e) => e.getBoundingClientRect().top >= 60), `chapter ${i}`); }
  await p.context().close();
  const q = await go({ width: 320, height: 256 }, '/about#ru');
  assert.equal(await q.locator('.stage').count(), 0);
  assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await q.context().close();
});

test('about: animations off: the map is still there', async () => {
  const p = await go({ reduced: true }, '/about#ru');
  assert.ok(await p.locator('.map').isVisible());
  await p.context().close();
});

test('about: the first message is there when the scene stops', async () => {
  const p = await go({}, '/about#ru');
  await p.evaluate(() => scrollTo(0, document.querySelector('.talk').offsetTop));
  await p.waitForTimeout(400);
  assert.equal(await p.locator('.bubbles li').first().evaluate((e) => getComputedStyle(e).opacity), '1');
  await p.context().close();
});
