import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { languages, open } from './helpers.mjs';
import { toChapter } from './story.mjs';
let o;
before(async () => { o = await open(); });
after(() => o.close());

for (const [size, view] of [['small phone', { width: 360, height: 640 }], ['phone on its side', { width: 844, height: 390 }], ['tablet', { width: 768, height: 1024 }], ['computer', { width: 1280, height: 720 }]]) {
  test(`about ${size}: each city lights up on the map and no text covers it`, async () => {
    await Promise.all(languages.map(async (l) => {
      const p = await o.page(view);
      await p.goto(`${o.url}/about#${l}`);
      for (let i = 0; i < 3; i++) {
        await toChapter(p, i);
        // The colour fades in; a busy computer may draw it late.
        await p.waitForFunction((n) => { const c = [...document.querySelectorAll('.stage .map .city circle')].map((e) => getComputedStyle(e).fill); return c[n] !== c[(n + 1) % 3]; }, i, { timeout: 5000 });
        const r = await p.evaluate((n) => {
          const say = document.querySelectorAll('[data-chapter] .say')[n], s = say.getBoundingClientRect(), m = document.querySelector('.stage .map').getBoundingClientRect();
          const last = [...say.children].at(-1).getBoundingClientRect();
          return { active: document.querySelector('[data-story]').dataset.active, apart: s.right <= m.left + 1 || s.top >= m.bottom - 1, fits: s.top >= 0 && Math.max(s.bottom, last.bottom) <= innerHeight + 1 };
        }, i);
        assert.equal(r.active, String(i));
        assert.ok(r.apart && r.fits, `${l} ${i}: ${JSON.stringify(r)}`);
      }
      await p.context().close();
    }));
  });

  test(`about ${size}: the messages are readable one by one and end as one game`, async () => {
    await Promise.all(languages.map(async (l) => {
      const p = await o.page(view);
      await p.goto(`${o.url}/about#${l}`);
      const at = (s) => p.evaluate(async (k) => {
        const t = document.querySelector('.talk'); scrollTo(0, t.offsetTop + (t.offsetHeight - innerHeight) * k);
        await new Promise((r) => setTimeout(r, 300));
        const box = (e) => e.getBoundingClientRect(), text = box(document.querySelector('.talk h2').parentElement);
        const all = [...document.querySelectorAll('.bubbles li')].map((e) => ({ o: +getComputedStyle(e).opacity, b: box(e) })), card = document.querySelector('.game');
        const clear = (b) => b.left >= text.right - 1 || b.top >= text.bottom - 1;
        return { shown: all.filter((x) => x.o === 1).length, card: +getComputedStyle(card).opacity, ok: [...all.map((x) => x.b), box(card)].every((b) => b.bottom <= innerHeight && b.top >= 60 && b.right <= innerWidth && clear(b)) };
      }, s);
      const middle = await at(0.62), end = await at(1);
      assert.equal(middle.shown, 6, l); assert.equal(middle.card, 0); assert.ok(middle.ok, `${l}: messages fit and leave the text free`);
      assert.equal(end.shown, 0); assert.equal(end.card, 1); assert.ok(end.ok);
      await p.context().close();
    }));
  });
}

test('about: animations off: messages, cities, sports and promises are all in the page', async () => {
  const p = await o.page({ reduced: true });
  await p.goto(`${o.url}/about#en`);
  assert.equal(await p.locator('.stage').count(), 0);
  for (const s of ['.bubbles li', '.game', '[data-chapter] h2', '[data-chapter] img', '.sports li', '.promises li']) {
    const all = await p.locator(s).all();
    assert.ok(all.length);
    for (const e of all) { await e.scrollIntoViewIfNeeded(); assert.equal(await e.evaluate((x) => getComputedStyle(x).opacity), '1', s); assert.ok(await e.isVisible()); }
  }
  assert.equal(await p.locator('.sports li').count(), 5);
  assert.ok(await p.locator('.shut a[href^="https://t.me/actraapp"]').isVisible());
  await p.context().close();
});
