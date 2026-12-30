// Drives the Flutter web build: serves it, opens it in Chrome and finds
// controls through Flutter's accessibility tree (the app itself is a canvas).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repo = path.resolve(here, '../..');
export const build = path.join(repo, 'app/build/web-player');

const TYPES = {
  '.js': 'text/javascript',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

export async function serveApp() {
  const server = createServer(async (req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(build, name === '/' ? 'index.html' : name);
    try {
      if (!file.startsWith(build)) throw new Error('outside the build');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

/** The app's texts in one language, by key, so buttons are found by meaning. */
export const texts = async (lang) => JSON.parse(await readFile(path.join(repo, `app/lib/l10n/app_${lang}.arb`), 'utf8'));

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export class App {
  constructor(page, url, t) {
    Object.assign(this, { page, url, t });
  }

  /** Opens the app signed in as the sample player, at `now` (an ISO time). */
  static async open(browser, url, { lang, city, name, now }) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      locale: lang,
      timezoneId: 'Asia/Tashkent',
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    // Only the clock is fixed, timers run: animations still play to their end.
    await page.clock.setFixedTime(new Date(now));
    // CanvasKit from the build itself instead of Google's server.
    await page.route('https://www.gstatic.com/flutter-canvaskit/**', async (route) => {
      const file = route.request().url().replace(/^.*?flutter-canvaskit\/[^/]+\//, '');
      await route.fulfill({
        body: await readFile(path.join(build, 'canvaskit', file)),
        contentType: TYPES[path.extname(file)],
        headers: { 'access-control-allow-origin': '*' },
      });
    });
    await page.addInitScript(
      (saved) => {
        for (const [key, value] of Object.entries(saved)) localStorage.setItem(`flutter.${key}`, JSON.stringify(value));
      },
      // The one-time "Pick your sports" offer counts as seen.
      { lang, city, user_name: name, sports_prompted: true },
    );
    page.on('pageerror', (e) => console.error(`  [${lang}] page error: ${e.message}`));
    await page.goto(`${url}#/home`);
    await page.waitForSelector('flt-semantics-placeholder', { state: 'attached', timeout: 60_000 });
    await page.evaluate(() => document.querySelector('flt-semantics-placeholder').click());
    const app = new App(page, url, await texts(lang));
    await app.settle();
    return app;
  }

  /** Waits until the screen has not changed for a moment. */
  async settle(quiet = 2) {
    // Fallback fonts (Kazakh letters) load after the first frame that needs them.
    await this.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    let last;
    for (let same = 0, i = 0; same < quiet && i < 40; i++) {
      await this.page.waitForTimeout(150);
      const shot = await this.page.screenshot({ type: 'jpeg', quality: 40 });
      same = last?.equals(shot) ? same + 1 : 0;
      last = shot;
    }
  }

  /** Goes to a route without reloading: the sample data lives in memory. */
  async go(route) {
    await this.page.evaluate((r) => {
      location.hash = `#${r}`;
    }, route);
    await this.page.waitForTimeout(250);
    await this.settle();
  }

  size(width = 390, height = 844) {
    return this.page.setViewportSize({ width, height }).then(() => this.settle());
  }

  setTime(iso) {
    return this.page.clock.setFixedTime(new Date(iso));
  }

  /** A control by role and name: an app text key, or a pattern. */
  control(role, name) {
    const pattern = name instanceof RegExp ? name : new RegExp(`^${escape(this.t[name] ?? name)}$`);
    return this.page.getByRole(role, { name: pattern });
  }

  /** A card or list row whose text starts with `text`. */
  row(text) {
    const label = this.page.locator(`flt-semantics[aria-label^="${text}"]`);
    return label.or(this.page.getByRole('button', { name: new RegExp(`^${escape(text)}`) })).first();
  }

  async tap(target, { nth = 0, settle = true } = {}) {
    const locator = typeof target === 'string' || target instanceof RegExp ? this.control('button', target) : target;
    await locator.nth(nth).click({ timeout: 8000 });
    if (settle) await this.settle();
  }

  async type(locator, text) {
    await locator.click({ timeout: 8000 });
    await this.page.waitForTimeout(120);
    await this.page.keyboard.press('Control+A');
    await this.page.keyboard.type(text);
    await this.page.waitForTimeout(80);
  }

  async scroll(dy, x = 195, y = 500) {
    await this.page.mouse.move(x, y);
    await this.page.mouse.wheel(0, dy);
    await this.settle();
  }

  /** A tap on the dimmed strip above a sheet closes it. */
  async closeSheet() {
    await this.page.mouse.click(195, 12);
    await this.settle();
  }

  /** Scrolls until the text of a key sits `top` pixels below the screen's top. */
  async bringUp(key, top) {
    const text = this.page.getByText(new RegExp(escape(this.t[key]), 'i')).first();
    for (let i = 0; i < 25; i++) {
      const box = await text.boundingBox().catch(() => null);
      const left = box ? box.y - top : 300;
      if (Math.abs(left) < 6) return;
      await this.scroll(Math.max(-300, Math.min(300, left)));
    }
  }

  /** No caret, focus ring or hover left over, and the scrollbar faded out. */
  async calm() {
    await this.page.evaluate(() => document.activeElement?.blur());
    await this.page.mouse.move(2, 420);
    await this.page.waitForTimeout(1200);
    await this.settle();
  }

  tree() {
    return this.page.evaluate(() =>
      [...document.querySelectorAll('flt-semantics,flt-semantics input,flt-semantics textarea')]
        .map((e) => {
          const own = [...e.childNodes].filter((n) => n.nodeType === 3 || n.tagName === 'SPAN').map((n) => n.textContent).join('');
          return [e.tagName === 'FLT-SEMANTICS' ? '' : e.tagName, e.getAttribute('role'), e.getAttribute('aria-label'), own].filter(Boolean).join(' | ');
        })
        .filter(Boolean)
        .join('\n'),
    );
  }
}
