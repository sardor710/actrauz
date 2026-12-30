// What every scroll story must do. Used by the page tests. `screens` has one
// name per chapter; null is a chapter with a drawing instead of a screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addressOf, languages } from './helpers.mjs';

export const toChapter = (page, i) => page.evaluate(async (n) => {
  const c = document.querySelectorAll('[data-chapter]')[n], r = c.getBoundingClientRect();
  scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2);
  await new Promise((ok) => setTimeout(ok, 900));
}, i);
export const shown = (page) => page.evaluate(() => {
  const on = [...document.querySelectorAll('.stage .screen')].filter((e) => e.classList.contains('on'));
  const img = on[0]?.querySelector('img');
  return { active: document.querySelector('[data-story]').dataset.active, count: on.length, src: img?.getAttribute('src'), loaded: !!img?.naturalWidth };
});
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

export function storyTests(getO, name, screens) {
  const go = async (view, l = 'ru') => {
    const p = await getO().page(view);
    await p.goto(`${getO().url}${addressOf(name)}#${l}`, { waitUntil: 'load' });
    return p;
  };
  for (const [size, view] of [['phone', {}], ['computer', { width: 1440, height: 900 }]]) {
    test(`${name} ${size}: each chapter shows its own screen`, async () => {
      const p = await go(view, 'kk');
      assert.equal(await p.locator('[data-chapter]').count(), screens.length);
      for (const [i, s] of screens.entries()) {
        await toChapter(p, i);
        if (!s) { assert.ok(await p.locator('.stage .prop.on').isVisible()); assert.equal((await shown(p)).active, String(i)); continue; }
        assert.deepEqual(await shown(p), { active: String(i), count: 1, src: `assets/screens/kk/${s}.webp`, loaded: true });
      }
      assert.deepEqual(p.problems, []);
      await p.context().close();
    });
    test(`${name} ${size}: a jump with End and back shows the chapter in view`, async () => {
      const p = await go(view);
      await p.keyboard.press('End');
      await p.waitForTimeout(700);
      assert.equal((await shown(p)).active, String(screens.length - 1));
      await toChapter(p, 1);
      const s = await shown(p);
      assert.equal(s.active, '1');
      assert.ok(s.loaded);
      await p.context().close();
    });
  }

  for (const [size, view] of [['small phone', { width: 360, height: 640 }], ['phone', {}], ['phone on its side', { width: 844, height: 390 }], ['tablet', { width: 768, height: 1024 }], ['computer', { width: 1280, height: 720 }]]) {
    test(`${name} ${size}: text and phone do not cover each other, and the text fits`, async () => {
      await Promise.all(['ru', 'uz', 'kk', 'en'].map(async (l) => {
        const p = await go(view, l);
        for (let i = 0; i < screens.length; i++) {
          await toChapter(p, i);
          const r = await p.evaluate((n) => {
            const say = document.querySelectorAll('[data-chapter] .say')[n].getBoundingClientRect(), phone = document.querySelector('.stage .phone').getBoundingClientRect(), prop = document.querySelector('.stage .prop.on')?.getBoundingClientRect();
            const clear = (b) => say.right <= b.left + 1 || say.left >= b.right - 1 || say.top >= b.bottom - 1;
            const inner = [...document.querySelectorAll('[data-chapter] .say')[n].children].at(-1).getBoundingClientRect();
            return { apart: clear(phone) && (!prop || clear(prop)), top: say.top, bottom: Math.max(say.bottom, inner.bottom), h: innerHeight, w: phone.width };
          }, i);
          assert.ok(r.apart, `${l} chapter ${i + 1}: covered ${JSON.stringify(r)}`);
          assert.ok(r.bottom <= r.h + 1 && r.top >= 0, `${l} chapter ${i + 1}: text leaves the screen ${JSON.stringify(r)}`);
          assert.ok(r.w >= 150, 'the phone is big enough to read');
        }
        await p.context().close();
      }));
    });
  }

  test(`${name}: animations off: every chapter keeps its picture and nothing is pinned`, async () => {
    const p = await go({ reduced: true });
    assert.equal(await p.locator('.stage').count(), 0);
    const figures = p.locator('[data-chapter] figure');
    for (let i = 0; i < screens.length; i++) {
      const pic = figures.nth(i).locator(screens[i] ? 'img' : '.prop');
      await pic.scrollIntoViewIfNeeded();
      assert.ok(await pic.isVisible());
      if (screens[i]) assert.ok((await pic.getAttribute('src')).endsWith(`/${screens[i]}.webp`));
      assert.equal(await p.locator('[data-chapter] .say').nth(i).evaluate((e) => getComputedStyle(e).opacity), '1');
    }
    await p.context().close();
  });

  test(`${name}: a screen that does not load leaves its description and the text`, async () => {
    const p = await getO().page();
    await p.route('**/assets/screens/**', (r) => r.abort());
    await p.goto(`${getO().url}${addressOf(name)}#ru`, { waitUntil: 'load' });
    await toChapter(p, 1);
    assert.ok(await p.locator('.stage .screen.on .lost').isVisible());
    assert.ok((await p.locator('.stage .screen.on .lost').innerText()).length > 10);
    await p.context().close();
  });

  test(`${name}: Tab brings what it reaches into view`, async () => {
    const p = await go({ width: 1280, height: 800 });
    const total = await p.locator('main a, main button').count();
    for (let i = 0; i < total + 12; i++) {
      await p.keyboard.press('Tab');
      await p.waitForTimeout(450);
      const r = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const b = e.getBoundingClientRect(), s = e.closest('.say'); return { what: e.outerHTML.slice(0, 80), ok: b.bottom > 0 && b.top < innerHeight && (!s || getComputedStyle(s).opacity === '1') }; });
      if (r) assert.ok(r.ok, r.what);
    }
    await p.context().close();
  });

  test(`${name}: no sideways scroll at any width in any language`, async () => {
    await Promise.all([360, 768, 1280, 1920].map(async (width) => {
      for (const l of languages) { const p = await go({ width, height: 800 }, l); assert.ok((await sideways(p)) <= 0, `${width} ${l}`); await p.context().close(); }
    }));
  });
}
