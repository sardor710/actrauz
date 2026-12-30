// Frames per second while a page is scrolled from top to bottom on a 4x slower processor.
import { addressOf, open } from './helpers.mjs';
export const LIMIT = 50;

export async function motion(o, address, { seconds = 9, ...view } = {}) {
  const page = await o.page({ scale: 2, ...view });
  await page.goto(o.url + address, { waitUntil: 'networkidle' });
  // One pass first, so pictures are loaded: this measures movement, not the network.
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
  await page.waitForTimeout(500);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const r = await page.evaluate((ms) => new Promise((done) => {
    const end = document.documentElement.scrollHeight - innerHeight, t0 = performance.now(), gaps = [];
    let last = t0;
    requestAnimationFrame(function step(now) {
      gaps.push(now - last); last = now;
      const p = Math.min(1, (now - t0) / ms);
      scrollTo(0, end * p);
      if (p < 1) requestAnimationFrame(step);
      else done({ fps: (gaps.length / (now - t0)) * 1000, worst: Math.max(...gaps), long: gaps.filter((g) => g > 50).length });
    });
  }), seconds * 1000);
  await page.context().close();
  return r;
}

if (process.argv[1]?.endsWith('motion.mjs')) {
  const names = process.argv.slice(2);
  const o = await open();
  let bad = 0;
  for (const n of names.length ? names : ['home', 'players', 'owners', 'about']) for (const [v, view] of [['phone', {}], ['computer', { width: 1440, height: 900, scale: 1 }]]) {
    const r = await motion(o, `${addressOf(n)}#ru`, view);
    if (r.fps < LIMIT) bad++;
    console.log(`${r.fps < LIMIT ? 'BAD' : 'ok '} ${n} ${v}: ${r.fps.toFixed(0)} fps, longest pause ${r.worst.toFixed(0)} ms, pauses over 50 ms: ${r.long}`);
  }
  await o.close();
  process.exit(bad ? 1 : 0);
}
