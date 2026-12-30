import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { languages, open } from './helpers.mjs';
let o;
before(async () => { o = await open(); });
after(() => o.close());

test('home: both ways in are in the first view and lead to the right page in the same language', async () => {
  await Promise.all([{ width: 360, height: 640 }, { width: 844, height: 390 }, { width: 1440, height: 900 }].map(async (view) => {
    for (const l of languages) for (const to of ['players', 'owners']) {
      const p = await o.page(view);
      await p.goto(`${o.url}/#${l}`);
      const a = p.locator(`.choose a[data-page=${to}]`), b = await a.boundingBox();
      assert.ok(b.y >= 0 && b.y + b.height <= view.height, `${view.width} ${l} ${to}: ${JSON.stringify(b)}`);
      await a.click();
      await p.waitForURL(new RegExp(`/${to}#${l}$`));
      await p.context().close();
    }
  }));
});

test('home: city names are text, everything is visible with animations off', async () => {
  const p = await o.page({ reduced: true });
  await p.goto(`${o.url}/#ru`);
  for (const c of ['Ташкент', 'Алматы', 'Астана']) { const e = p.locator('.cities').getByText(c, { exact: true }); await e.scrollIntoViewIfNeeded(); assert.ok(await e.isVisible()); }
  for (const e of await p.locator('main img').all()) assert.equal(await e.evaluate((x) => getComputedStyle(x).opacity), '1');
  await p.context().close();
});

test('home and about: no sideways scroll at any width in any language', async () => {
  await Promise.all([360, 768, 1280, 1920].map(async (width) => {
    for (const l of languages) for (const a of ['/', '/about']) {
      const p = await o.page({ width, height: 800 });
      await p.goto(`${o.url}${a}#${l}`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 0, `${a} ${width} ${l}`);
      assert.deepEqual(p.problems, []);
      await p.context().close();
    }
  }));
});
