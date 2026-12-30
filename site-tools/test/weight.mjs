// Bytes a page needs for its first view, and any other server it contacts.
import { addressOf, open, pages } from './helpers.mjs';
export const LIMIT = 1.5 * 1024 * 1024;

export async function weigh(o, address, view = {}) {
  const page = await o.page({ scale: 2, ...view });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  let bytes = 0;
  const outside = [];
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
  page.on('request', (r) => !r.url().startsWith(o.url) && !r.url().startsWith('data:') && outside.push(r.url()));
  await page.goto(o.url + address, { waitUntil: 'networkidle' });
  await page.context().close();
  return { bytes, outside, ok: bytes <= LIMIT && !outside.length };
}

if (process.argv[1]?.endsWith('weight.mjs')) {
  const o = await open();
  let bad = 0;
  for (const p of Object.keys(pages)) for (const [name, view] of [['phone', {}], ['computer', { width: 1440, height: 900 }]]) {
    const r = await weigh(o, `${addressOf(p)}#kk`, view);
    if (!r.ok) bad++;
    console.log(`${r.ok ? 'ok ' : 'BAD'} ${p} ${name} ${(r.bytes / 1024).toFixed(0)} KB${r.outside.length ? ` outside: ${r.outside}` : ''}`);
  }
  await o.close();
  process.exit(bad ? 1 : 0);
}
