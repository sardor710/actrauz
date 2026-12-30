// axe on every page and language; serious and critical findings fail.
import axe from 'axe-core';
import { addressOf, languages, open, pages } from './helpers.mjs';

export async function audit(o, address, view = {}) {
  const page = await o.page(view);
  await page.goto(o.url + address, { waitUntil: 'networkidle' });
  await page.addScriptTag({ content: axe.source });
  const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
  await page.context().close();
  return violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

if (process.argv[1]?.endsWith('a11y.mjs')) {
  const only = process.argv.slice(2);
  const o = await open();
  let bad = 0;
  const jobs = Object.keys(pages).filter((p) => !only.length || only.includes(p)).flatMap((p) => [
    ...languages.map((l) => [p, l, {}]), [p, 'ru', { width: 1440, height: 900 }], [p, 'ru', { reduced: true }]]);
  await Promise.all([0, 1, 2].map(async () => {
    for (let j; (j = jobs.shift());) {
      const found = await audit(o, `${addressOf(j[0])}#${j[1]}`, j[2]);
      bad += found.length;
      console.log(`${found.length ? 'BAD' : 'ok '} ${j[0]} ${j[1]} ${JSON.stringify(j[2])}${found.map((f) => `\n    ${f}`).join('')}`);
    }
  }));
  await o.close();
  process.exit(bad ? 1 : 0);
}
