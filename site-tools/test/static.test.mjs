// What can be checked without a browser: texts, links, fonts, shared parts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fontFamilies } from '../fonts.mjs';
import { resolvePath, siteRoot } from '../serve.mjs';
import { languages, pages, read, texts } from './helpers.mjs';

const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const keysIn = (s) => [...all(s, /data-t(?:-alt|-label)?="([^"]+)"/g), ...all(s, /\bt\('([^']+)'\)/g)];

for (const [page, file] of Object.entries(pages)) {
  test(`${page}: every text exists in four languages, none is unused`, async () => {
    const html = await read(file);
    const dict = await texts(page);
    const used = new Set([...keysIn(html), 'title', 'desc']);
    for (const l of languages) {
      for (const k of used) assert.ok(dict[l][k]?.trim(), `${l} ${k}`);
      assert.deepEqual(Object.keys(dict[l]).sort(), Object.keys(dict.ru).sort(), `${l} has other keys than ru`);
    }
    const js = (await Promise.all((await readdir(path.join(siteRoot, 'assets/js'))).map((f) => read(`assets/js/${f}`)))).join('\n');
    const inJs = new Set(keysIn(js));
    for (const k of Object.keys(dict.ru)) assert.ok(used.has(k) || inJs.has(k), `unused text: ${k}`);
  });

  test(`${page}: the Russian text in the page is the Russian text in the dictionary`, async () => {
    const html = await read(file);
    const { ru } = await texts(page);
    for (const [, k, inner] of html.matchAll(/data-t="([^"]+)"[^>]*>([^<]*)</g)) assert.equal(inner, ru[k], k);
    assert.ok(html.includes(`<title>${ru.title}</title>`));
  });

  test(`${page}: local links and files exist, nothing loads from another server`, async () => {
    const html = await read(file);
    for (const u of [...all(html, /(?:href|src|poster)="([^"]+)"/g), ...all(html, /srcset="([^"]+)"/g).flatMap((s) => s.split(',').map((x) => x.trim().split(' ')[0]))]) {
      if (u.startsWith('data:') || u.startsWith('#')) continue;
      if (/^https?:/.test(u)) { assert.match(u, /^https:\/\/t\.me\/actraapp(\?|$)/); continue; }
      assert.ok(await resolvePath(siteRoot, `/${u.replace(/^\//, '').split(/[?#]/)[0]}`), `missing: ${u}`);
    }
  });
}

test('menu and footer are the same on every page', async () => {
  const parts = await Promise.all(Object.values(pages).map(async (f) => {
    const h = (await read(f)).replace(/ aria-current="page"/g, '');
    return [h.match(/<header[\s\S]*?<\/header>/)[0], h.match(/<footer[\s\S]*?<\/footer>/)[0]].join('\n');
  }));
  for (const p of parts) assert.equal(p, parts[0]);
});

test('styles load nothing from another server and every file they name exists', async () => {
  for (const f of await readdir(path.join(siteRoot, 'assets/css'))) for (const u of all(await read(`assets/css/${f}`), /url\("?([^")]+)"?\)/g)) {
    if (u.startsWith('data:') || u.startsWith('#')) continue;
    assert.doesNotMatch(u, /^(https?:)?\/\//);
    assert.ok(await stat(path.join(siteRoot, 'assets/css', u)), u);
  }
});

test('the font has every character of every text', async () => {
  const has = await fontFamilies.Onest();
  for (const page of Object.keys(pages)) for (const [l, d] of Object.entries(await texts(page))) for (const c of Object.values(d).join('')) {
    if (c.charCodeAt(0) > 32) assert.ok(has.has(c.codePointAt(0)), `${page} ${l}: ${c} U+${c.codePointAt(0).toString(16)}`);
  }
  assert.ok((await stat(path.join(siteRoot, 'assets/fonts/Onest.woff2'))).size <= 90 * 1024);
});

test('no other company is named', async () => {
  for (const f of await readdir(siteRoot, { recursive: true })) if (/\.(html|css|js|md)$/.test(f)) {
    assert.doesNotMatch(await readFile(path.join(siteRoot, f), 'utf8'), /playo\b|hudle|playtomic|playspots/i, f);
  }
});

test('every page allows the page change in its own head: from a stylesheet Chrome often reads it too late', async () => {
  for (const f of Object.values(pages)) assert.match((await read(f)).split('<link rel="stylesheet"')[0], /prefers-reduced-motion:no-preference\)\{@view-transition\{navigation:auto\}\}/, f);
});
