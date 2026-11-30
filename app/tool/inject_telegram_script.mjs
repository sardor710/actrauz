// Adds Telegram's Mini App script to the owner panel build only:
//
//   node tool/inject_telegram_script.mjs build/owner_panel/index.html
//
// The shared web/index.html must not load it (that would give telegram.org
// script access to the main app's origin), so build_owner_panel.cmd puts it
// into the built index.html, right before flutter_bootstrap.js. Running it
// twice changes nothing. Exits 1 when the bootstrap tag is not found.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TELEGRAM_SCRIPT = '<script src="https://telegram.org/js/telegram-web-app.js"></script>';

/** The html with the Telegram script before flutter_bootstrap.js; throws when there is no such tag. */
export function injectTelegramScript(html) {
  if (html.includes(TELEGRAM_SCRIPT)) return html;
  const bootstrap = /^([ \t]*)<script\b[^>]*\bsrc="flutter_bootstrap\.js"/m.exec(html);
  if (!bootstrap) throw new Error('No <script src="flutter_bootstrap.js"> tag found');
  const indent = bootstrap[1];
  return `${html.slice(0, bootstrap.index)}${indent}${TELEGRAM_SCRIPT}\n${html.slice(bootstrap.index)}`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node tool/inject_telegram_script.mjs <build/owner_panel/index.html>');
    process.exit(2);
  }
  try {
    writeFileSync(file, injectTelegramScript(readFileSync(file, 'utf8')));
    console.log(`Telegram Mini App script added to ${file}`);
  } catch (e) {
    console.error(`ERROR: ${file}: ${e.message}`);
    process.exit(1);
  }
}
