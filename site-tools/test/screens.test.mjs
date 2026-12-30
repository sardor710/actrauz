// The app screens: all there, each a different picture, in the right size,
// light enough.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../../site/assets/screens/', import.meta.url);
const MAX_BYTES = 70_000;
const LANGS = ['uz', 'ru', 'kk', 'en'];
// The ones the pages show. The capture script can take more of them.
const NAMES = ['home', 'venue', 'slots', 'game', 'profile', 'leaderboard', 'bracket', 'calendar', 'walkin', 'prices', 'dashboard'];

/** Width and height from a WebP header (lossy, lossless or extended). */
function webpSize(b) {
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', 'not a WebP file');
  switch (b.toString('latin1', 12, 16)) {
    case 'VP8 ':
      return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    case 'VP8L': {
      const bits = b.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
    case 'VP8X':
      return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    default:
      throw new Error('unknown WebP format');
  }
}

for (const lang of LANGS) {
  test(`${lang}: 16 different screens, 780x1688, at most 70 KB`, async () => {
    const files = (await readdir(new URL(`${lang}/`, root))).sort();
    assert.deepEqual(files, NAMES.map((n) => `${n}.webp`).sort());
    const seen = new Map();
    for (const file of files) {
      const body = await readFile(new URL(`${lang}/${file}`, root));
      assert.deepEqual(webpSize(body), [780, 1688], `${lang}/${file} size`);
      assert.ok(body.length <= MAX_BYTES, `${lang}/${file} is ${body.length} bytes`);
      // Two equal files mean the capture never reached one of the screens.
      const hash = createHash('sha256').update(body).digest('hex');
      assert.ok(!seen.has(hash), `${lang}/${file} is the same picture as ${seen.get(hash)}`);
      seen.set(hash, file);
    }
  });
}
