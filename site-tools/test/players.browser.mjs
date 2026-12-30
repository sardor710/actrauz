import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { open } from './helpers.mjs';
import { storyTests, toChapter } from './story.mjs';
let o;
before(async () => { o = await open(); });
after(() => o.close());
storyTests(() => o, 'players', ['home', 'venue', 'slots', 'game', 'profile', 'leaderboard', 'bracket']);

test('players: choosing a time changes the summary', async () => {
  const p = await o.page();
  await p.goto(`${o.url}/players#en`);
  await toChapter(p, 2);
  const picked = p.locator('#picked');
  assert.match(await picked.innerText(), /19:00–20:30/);
  await p.locator('#times button', { hasText: '22:00' }).click();
  assert.match(await picked.innerText(), /22:00–23:30/);
  assert.equal(await p.locator('#times [aria-pressed=true]').count(), 1);
  await p.context().close();
});
