import { chromium } from 'playwright-core';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { serve, siteRoot } from '../serve.mjs';

export const languages = ['uz', 'ru', 'kk', 'en'];
export const pages = { home: 'index.html', players: 'players.html', owners: 'owners.html', about: 'about.html' };
export const addressOf = (page) => (page === 'home' ? '/' : `/${page}`);
export const badRoot = path.join(import.meta.dirname, 'bad');
export const read = (rel) => readFile(path.join(siteRoot, rel), 'utf8');

/** All texts a page can use: { uz: {key: text}, ... }. */
export async function texts(page) {
  const all = Object.fromEntries(languages.map((l) => [l, {}]));
  const Actra = { add: (d) => languages.forEach((l) => Object.assign(all[l], d[l])) };
  for (const f of ['common', page]) vm.runInNewContext(await read(`assets/i18n/${f}.js`), { Actra, window: { Actra } });
  return all;
}

/** A browser and a server on a free port; `close()` ends both. */
export async function open(options = {}) {
  const site = await serve(options.root ? { root: options.root } : {});
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  return {
    url: site.url,
    browser,
    async page({ width = 390, height = 844, locale = 'ru-RU', reduced = false, scale = 1, ...rest } = {}) {
      const context = await browser.newContext({
        viewport: { width, height }, locale, deviceScaleFactor: scale, reducedMotion: reduced ? 'reduce' : 'no-preference', ...rest,
      });
      const page = await context.newPage();
      page.problems = [];
      page.on('pageerror', (e) => page.problems.push(String(e)));
      page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()));
      return page;
    },
    async close() { await browser.close(); await site.close(); },
  };
}
