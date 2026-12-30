// The checks themselves must be able to fail.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { audit } from './a11y.mjs';
import { badRoot, open } from './helpers.mjs';
import { weigh } from './weight.mjs';
import { motion } from './motion.mjs';
let o;
const big = path.join(badRoot, 'big.svg');
before(async () => { await writeFile(big, `<svg xmlns="http://www.w3.org/2000/svg"><!--${'x'.repeat(1.6 * 1024 * 1024)}--></svg>`); o = await open({ root: badRoot }); });
after(async () => { await o.close(); await rm(big); });
test('a heavy page that calls another server fails the weight check', async () => {
  const r = await weigh(o, '/heavy');
  assert.equal(r.ok, false);
  assert.ok(r.bytes > 1.5 * 1024 * 1024);
  assert.equal(r.outside.length, 1);
});
test('pale text and a missing image description fail the accessibility check', async () => {
  const found = (await audit(o, '/heavy')).join();
  assert.match(found, /color-contrast/);
  assert.match(found, /image-alt/);
});
test('a page that blocks while scrolling fails the motion check', async () => {
  const r = await motion(o, '/slow', { seconds: 2 });
  assert.ok(r.fps < 50, String(r.fps));
});
