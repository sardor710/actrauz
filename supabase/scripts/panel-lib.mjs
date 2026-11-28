// Pure helpers for the owner panel scripts (panel-url.mjs, serve-panel.mjs,
// e2e-owner-bot.mjs). Nothing here reads supabase/.env or talks to the
// network on import; every outside effect arrives as an argument, so the
// tests in supabase/tests/panel_scripts.test.mjs can run them with stubs.

import { createHmac } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { createGzip } from 'node:zlib';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { botTexts, pickLanguage } from '../functions/_shared/bot_texts.ts';

// ---------------------------------------------------------------------------
// Panel URL
// ---------------------------------------------------------------------------

/**
 * The panel's base URL: https only, no credentials, query or fragment (the
 * bot always opens the base URL, never a deep link). Throws otherwise.
 */
export function panelBaseUrl(input) {
  let url;
  try {
    url = new URL(String(input ?? '').trim());
  } catch {
    throw new Error(`Not a URL: ${JSON.stringify(input)}`);
  }
  if (url.protocol !== 'https:') throw new Error(`The panel URL must start with https:// (Telegram opens Mini Apps over HTTPS only), got ${url.protocol}`);
  if (url.username || url.password) throw new Error('The panel URL must not contain a user name or password');
  url.search = '';
  url.hash = '';
  return url.toString();
}

/** The public https://<name>.trycloudflare.com URL in cloudflared's output, or null. */
export function parseTunnelUrl(text) {
  for (const match of String(text).matchAll(/https:\/\/([a-z0-9-]+)\.trycloudflare\.com\b/gi)) {
    // api.trycloudflare.com is the service cloudflared asks for a tunnel, and
    // shows up in its error lines; it is never the tunnel itself.
    if (match[1].toLowerCase() !== 'api') return match[0].toLowerCase();
  }
  return null;
}

// ---------------------------------------------------------------------------
// Script arguments
// ---------------------------------------------------------------------------

/**
 * What deploy.mjs does to the Monday owner report job (app.job_settings):
 * 'arm' or 'disarm' only when `jobs` is named explicitly, else null (the
 * default run and `functions` never arm it).
 */
export function jobSettingsAction(args) {
  const disarm = args.includes('--disarm');
  if (!args.includes('jobs')) {
    if (disarm) throw new Error('--disarm goes with jobs: node scripts/deploy.mjs jobs --disarm');
    return null;
  }
  return disarm ? 'disarm' : 'arm';
}

/**
 * serve-panel.mjs options: { port, tunnel, pointBot }, or { error }. The bot
 * (every owner's menu button) is re-pointed only with an explicit --point-bot,
 * which needs the tunnel.
 */
export function servePanelOptions(args) {
  const usage = 'Usage: node scripts/serve-panel.mjs [--port 5690] [--no-tunnel | --point-bot]';
  const portAt = args.indexOf('--port');
  const port = portAt === -1 ? 5690 : Number(args[portAt + 1]);
  const flags = new Set(['--no-tunnel', '--point-bot', '--port']);
  const unknown = args.filter((a, i) => !flags.has(a) && !(portAt !== -1 && i === portAt + 1));
  if (unknown.length || !Number.isInteger(port) || port < 1 || port > 65535) return { error: usage };
  const tunnel = !args.includes('--no-tunnel');
  const pointBot = args.includes('--point-bot');
  if (pointBot && !tunnel) return { error: `--point-bot needs the tunnel (drop --no-tunnel).\n${usage}` };
  return { port, tunnel, pointBot };
}

// ---------------------------------------------------------------------------
// Bot command menu and owners' menu buttons
// ---------------------------------------------------------------------------

/** setMyCommands targets: the default list (no language_code, Russian text) and one per language. */
export const COMMAND_LANGUAGES = [null, 'uz', 'ru', 'kk', 'en'];

export const panelCommandFor = (languageCode) => ({
  command: 'panel',
  description: botTexts[pickLanguage(languageCode)].panelCommand,
});

/** The existing commands with /panel added or replaced at the end. */
export function mergeCommands(existing, panel) {
  return [...(existing ?? []).filter((c) => c.command !== panel.command), panel];
}

/**
 * Every venue owner with a linked Telegram id whose account is not deleted
 * (the owners of app.owner_weekly_report, without the log or venue checks).
 */
export const OWNERS_SQL = `select distinct pc.telegram_user_id::text as telegram_user_id, p.language
from public.profiles p
join public.profile_contacts pc on pc.user_id = p.id
where pc.telegram_user_id is not null
  and p.deleted_at is null
  and exists (select 1 from public.venue_owners o where o.user_id = p.id)
order by 1`;

export const menuButtonFor = (url, language) => ({
  type: 'web_app',
  text: botTexts[pickLanguage(language)].panelButton,
  web_app: { url },
});

/**
 * Points everything at a new panel URL. deps:
 *   saveEnvValue(name, value)   writes supabase/.env
 *   setSecrets({name: value})   sets Supabase function secrets
 *   telegram(method, body)      Bot API call, resolves to the result
 *   owners()                    rows of OWNERS_SQL
 *   log(line)
 * With dryRun, only owners() is called (a read), and only when skipOwners is
 * not set; nothing is written anywhere.
 */
export async function applyPanelUrl(deps, input, { dryRun = false, skipOwners = false } = {}) {
  const url = panelBaseUrl(input);
  const log = deps.log ?? (() => {});
  const summary = { url, dryRun, commands: 0, owners: null, buttonsSet: 0, buttonsFailed: 0 };
  if (skipOwners && !dryRun) throw new Error('--skip-owners is only allowed with --dry-run');

  log(`Panel URL: ${url}${dryRun ? '   (dry run: nothing is written)' : ''}`);

  if (dryRun) log('Would save OWNER_PANEL_URL to supabase/.env and set it as a function secret');
  else {
    deps.saveEnvValue('OWNER_PANEL_URL', url);
    log('Saved OWNER_PANEL_URL to supabase/.env');
    await deps.setSecrets({ OWNER_PANEL_URL: url });
    log('Set the OWNER_PANEL_URL function secret');
  }

  // setMyCommands replaces the whole list, so keep what is already there. A
  // language's own list replaces the default one for its users, so a
  // language with no list yet starts from the default list. That list is a
  // frozen copy: a later change to the default list (in BotFather or by
  // setMyCommands) does not reach the languages. Nothing else in this repo
  // calls setMyCommands today; re-running panel-url merges again.
  const defaultCommands = dryRun ? [] : ((await deps.telegram('getMyCommands', {})) ?? []);
  for (const code of COMMAND_LANGUAGES) {
    const panel = panelCommandFor(code);
    const where = code ? `language ${code}` : 'default';
    const scope = code ? { language_code: code } : {};
    if (dryRun) log(`Would add /panel to the bot's commands (${where}): "${panel.description}"`);
    else {
      const own = code ? ((await deps.telegram('getMyCommands', scope)) ?? []) : defaultCommands;
      const commands = mergeCommands(own.length ? own : defaultCommands, panel);
      await deps.telegram('setMyCommands', { ...scope, commands });
      log(`Commands (${where}): ${commands.map((c) => `/${c.command}`).join(' ')}`);
    }
    summary.commands++;
  }

  if (skipOwners) {
    log('Owners were not looked up (--skip-owners)');
    return summary;
  }
  const owners = await deps.owners();
  summary.owners = owners.length;
  if (dryRun) {
    log(`Would re-set the menu button for ${owners.length} owner chat(s)`);
    return summary;
  }
  for (const owner of owners) {
    try {
      // Telegram ids fit in a double (< 2^53); the SQL returns them as text.
      await deps.telegram('setChatMenuButton', { chat_id: Number(owner.telegram_user_id), menu_button: menuButtonFor(url, owner.language) });
      summary.buttonsSet++;
    } catch (e) {
      // A chat that blocked the bot or never started it: log it and go on.
      summary.buttonsFailed++;
      log(`  menu button not set for chat ${owner.telegram_user_id}: ${e.message}`);
    }
  }
  log(`Menu buttons: ${summary.buttonsSet} set, ${summary.buttonsFailed} failed (of ${owners.length} owners)`);
  return summary;
}

// ---------------------------------------------------------------------------
// Telegram Mini App initData (as Telegram signs it)
// ---------------------------------------------------------------------------

/**
 * initData for `user`, signed with the bot token: secret =
 * HMAC_SHA256(key "WebAppData", bot_token); hash = hex HMAC_SHA256(secret,
 * the sorted key=value lines except hash, joined by \n).
 */
export function signInitData({ botToken, user, authDate = Math.floor(Date.now() / 1000), extra = {} }) {
  const fields = { auth_date: String(authDate), user: JSON.stringify(user), ...extra };
  const check = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = createHmac('sha256', secret).update(check).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}

// ---------------------------------------------------------------------------
// Static server for the Flutter web build
// ---------------------------------------------------------------------------

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

export const contentTypeFor = (file) => types[path.extname(file).toLowerCase()] ?? 'application/octet-stream';

/**
 * Where a request path points inside root: { file, spa } (spa = a path with
 * no extension, which falls back to index.html when missing), or { status }
 * for a path that is malformed or leaves root.
 */
export function resolveRequest(root, rawUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(rawUrl, 'http://panel.invalid').pathname);
  } catch {
    return { status: 400 };
  }
  if (pathname.includes('\0')) return { status: 400 };
  const file = path.resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + path.sep)) return { status: 404 };
  return { file, spa: path.extname(pathname) === '' };
}

const isFile = async (file) => (await stat(file).catch(() => null))?.isFile() ?? false;

/** An http.Server for the build in `root`: no directory listing, SPA fallback, GET/HEAD only. */
export function createPanelServer(root) {
  const base = path.resolve(root);
  const index = path.join(base, 'index.html');
  return http.createServer(async (req, res) => {
    const send = (status, text) => {
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : text);
    };
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method not allowed');
      const target = resolveRequest(base, req.url ?? '/');
      if (target.status) return send(target.status, target.status === 400 ? 'Bad request' : 'Not found');

      let file = null;
      if (await isFile(target.file)) file = target.file;
      else if (target.spa) file = index; // also "/" and any folder: never a listing
      if (!file || !(await isFile(file))) return send(404, 'Not found');

      const { size, mtimeMs } = await stat(file);
      const type = contentTypeFor(file);
      // "no-cache" = revalidate every open; the ETag lets a phone that already
      // has the file get a 304 instead of downloading 3 MB again.
      const etag = `"${size.toString(16)}-${Math.floor(mtimeMs).toString(16)}"`;
      const headers = {
        'Content-Type': type,
        // Rebuilds and new tunnel URLs should show at once in Telegram's web view.
        'Cache-Control': 'no-cache',
        ETag: etag,
        Vary: 'Accept-Encoding',
        'X-Content-Type-Options': 'nosniff',
      };
      if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, headers);
        return res.end();
      }
      // Text assets (main.dart.js is ~3.4 MB) shrink ~70% with gzip, which
      // matters through a home-upload tunnel on a phone.
      const gzip = /^(text\/|application\/(javascript|json|wasm)|font\/)/.test(type)
        && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
      if (gzip) headers['Content-Encoding'] = 'gzip';
      else headers['Content-Length'] = size;
      res.writeHead(200, headers);
      if (req.method === 'HEAD') return res.end();
      const body = createReadStream(file).on('error', () => res.destroy());
      if (gzip) body.pipe(createGzip({ level: 6 })).on('error', () => res.destroy()).pipe(res);
      else body.pipe(res);
    } catch {
      if (!res.headersSent) send(500, 'Server error');
      else res.destroy();
    }
  });
}
