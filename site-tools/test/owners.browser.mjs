import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { languages, open } from './helpers.mjs';
import { storyTests, toChapter } from './story.mjs';
let o;
before(async () => { o = await open(); });
after(() => o.close());
storyTests(() => o, 'owners', [null, 'calendar', 'walkin', 'prices', 'dashboard', 'calendar']);

test('owners: the way to connect a venue is always one tap away', async () => {
  for (const l of languages) {
    const p = await o.page({ width: 360, height: 640 });
    await p.goto(`${o.url}/owners#${l}`);
    const seen = () => p.locator('[data-bot=venue]').evaluateAll((all) => all.filter((e) => { const b = e.getBoundingClientRect(); return getComputedStyle(e).visibility === 'visible' && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth; }).map((e) => e.href));
    const check = async (where) => assert.deepEqual(await seen(), [`https://t.me/actraapp?start=venue_${l}`], `${l} ${where}`);
    await check('opening');
    for (const i of [0, 2, 5]) { await toChapter(p, i); await check(`chapter ${i + 1}`); }
    await p.locator('.shut .btn').scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await check('end');
    // It never lies over the menu.
    await toChapter(p, 1);
    const [pill, word, menu] = await Promise.all(['.quick', '.head .word', '#menu-button'].map((s) => p.locator(s).boundingBox()));
    assert.ok(pill.x >= word.x + word.width && pill.x + pill.width <= menu.x + 8);
    await p.locator('#menu-button').click(); await p.waitForTimeout(350);
    assert.equal(await p.locator('.quick').isVisible(), false);
    await p.context().close();
  }
});

test('owners: the hour closes in the calendar and in the player’s app', async () => {
  const p = await o.page({ width: 1280, height: 800 });
  await p.goto(`${o.url}/owners#en`);
  await toChapter(p, 2);
  const taken = () => p.locator('.both .taken').evaluateAll((e) => e.map((x) => +getComputedStyle(x).opacity));
  await p.evaluate(() => scrollBy(0, innerHeight * 0.25)); await p.waitForTimeout(400);
  assert.deepEqual(await taken(), [1, 1]);
  await p.evaluate(() => scrollBy(0, -innerHeight * 0.6)); await p.waitForTimeout(400);
  assert.deepEqual(await taken(), [0, 0]);
  await p.context().close();
});
