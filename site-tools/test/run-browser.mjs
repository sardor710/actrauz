// npm run test:browser [page ...]: the browser tests, all or by name.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const wanted = process.argv.slice(2);
const files = readdirSync(import.meta.dirname).filter((f) => f.endsWith('.browser.mjs') && (!wanted.length || wanted.some((w) => f.startsWith(w))));
if (!files.length) throw new Error(`no browser test for ${wanted.join(', ')}`);
process.exit(spawnSync(process.execPath, ['--test', '--test-concurrency=3', ...files.map((f) => `${import.meta.dirname}/${f}`)], { stdio: 'inherit' }).status ?? 1);
