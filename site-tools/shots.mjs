// node shots.mjs <page> <lang> <width> <height> <folder>: one picture per chapter, for looking at.
import { execFileSync } from 'node:child_process';
import { addressOf, open } from './test/helpers.mjs';
import { toChapter } from './test/story.mjs';
const [name, lang, w, h, dir] = process.argv.slice(2);
const o = await open();
const p = await o.page({ width: +w, height: +h, scale: +w < 700 ? 2 : 1 });
await p.goto(`${o.url}${addressOf(name)}#${lang}`, { waitUntil: 'networkidle' });
const files = [];
const shot = async (n) => { const f = `${dir}/${name}-${lang}-${w}-${n}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 80 }); files.push(f); };
await shot('open');
const n = await p.locator('[data-chapter]').count();
for (let i = 0; i < n; i++) { await toChapter(p, i); await p.waitForTimeout(500); await shot(i + 1); }
await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(1200); await shot('end');
await o.close();
const cols = +w < 700 ? 5 : 3, cw = +w < 700 ? 320 : 640, chh = Math.round(cw * h / w);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=${cw}:${chh}[a${i}];`).join('') + files.map((_, i) => `[a${i}]`).join('') + `xstack=inputs=${files.length}:fill=gray:layout=${files.map((_, i) => `${(i % cols) * cw}_${Math.floor(i / cols) * chh}`).join('|')}`, '-frames:v', '1', `${dir}/${name}-${lang}-${w}.jpg`]);
