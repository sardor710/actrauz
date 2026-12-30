import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { siteRoot } from '../serve.mjs';
import { read } from './helpers.mjs';
test('every photo is light enough and listed with its source', async () => {
  const dir = path.join(siteRoot, 'assets/photos');
  const files = await readdir(dir);
  assert.ok(files.length >= 16);
  const credits = await read('assets/CREDITS.md');
  for (const f of files) {
    const [, name, width] = f.match(/^(.+)-(800|1800)\.webp$/);
    assert.ok(credits.includes(`photos/${name}-*.webp`), name);
    assert.ok((await stat(path.join(dir, f))).size <= (width === '800' ? 90 : 260) * 1024, f);
  }
});
