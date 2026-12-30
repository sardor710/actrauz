// Makes site/assets/fonts/Onest.woff2: only the letters the site can need.
// `node fonts.mjs` downloads the original (OFL) from the google/fonts repository.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import { siteRoot } from './serve.mjs';

const dir = path.join(siteRoot, 'assets/fonts');
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');
export const letters = range(0x20, 0x7e) + range(0xa0, 0xff) + range(0x410, 0x44f) + 'ЁёәғқңөұүһіӘҒҚҢӨҰҮҺІʻʼ‘’“”„«»–—…→←↑↓•·×−₸№';

/** Code points in a TrueType font. */
export function codePoints(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const found = new Set();
  let cmap = 0;
  for (let i = 0; i < v.getUint16(4); i++) if (v.getUint32(12 + i * 16) === 0x636d6170) cmap = v.getUint32(20 + i * 16);
  for (let i = 0; i < v.getUint16(cmap + 2); i++) {
    const t = cmap + v.getUint32(cmap + 8 + i * 8);
    if (v.getUint16(t) === 12) {
      for (let g = 0; g < v.getUint32(t + 12); g++) for (let c = v.getUint32(t + 16 + g * 12); c <= v.getUint32(t + 20 + g * 12); c++) found.add(c);
    } else if (v.getUint16(t) === 4) {
      const n = v.getUint16(t + 6) / 2;
      for (let s = 0; s < n; s++) {
        const [end, start, delta, at] = [t + 14 + s * 2, t + 16 + n * 2 + s * 2, t + 16 + n * 4 + s * 2, t + 16 + n * 6 + s * 2];
        for (let c = v.getUint16(start); c <= v.getUint16(end) && c < 0xffff; c++) {
          const off = v.getUint16(at);
          const g = off ? v.getUint16(at + off + (c - v.getUint16(start)) * 2) : c;
          if (g && ((g + v.getUint16(delta)) & 0xffff)) found.add(c);
        }
      }
    }
  }
  return found;
}

export const fontFamilies = {
  Onest: async () => codePoints(await subsetFont(await readFile(path.join(dir, 'Onest.woff2')), letters, { targetFormat: 'truetype' })),
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = 'https://raw.githubusercontent.com/google/fonts/main/ofl/onest/';
  const [font, licence] = await Promise.all(['Onest%5Bwght%5D.ttf', 'OFL.txt'].map(async (f) => {
    const r = await fetch(base + f);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  }));
  const small = await subsetFont(font, letters, { targetFormat: 'woff2', variationAxes: { wght: { min: 400, max: 900 } } });
  await writeFile(path.join(dir, 'Onest.woff2'), small);
  await writeFile(path.join(dir, 'Onest-OFL.txt'), licence);
  console.log(`Onest.woff2 ${(small.length / 1024).toFixed(1)} KB`);
}
