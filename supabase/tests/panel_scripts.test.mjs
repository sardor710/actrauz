// The owner panel scripts' pure parts (scripts/panel-lib.mjs and
// app/tool/inject_telegram_script.mjs). No database, no network: every
// outside effect is a stub, and the static server runs on a loopback port.

import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { botTexts, languages } from '../functions/_shared/bot_texts.ts';
import { verifyInitData } from '../functions/_shared/webapp_login_core.ts';
import {
  applyPanelUrl,
  jobSettingsAction,
  servePanelOptions,
  COMMAND_LANGUAGES,
  createPanelServer,
  mergeCommands,
  panelBaseUrl,
  parseTunnelUrl,
  signInitData,
} from '../scripts/panel-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, '..', '..', 'app');
const { injectTelegramScript, TELEGRAM_SCRIPT } = await import(
  new URL(`file:///${path.join(appDir, 'tool', 'inject_telegram_script.mjs').replaceAll('\\', '/')}`).href
);

// ---------------------------------------------------------------------------

test('panelBaseUrl keeps https base URLs and refuses anything else', () => {
  assert.equal(panelBaseUrl('https://abc-def.trycloudflare.com'), 'https://abc-def.trycloudflare.com/');
  assert.equal(panelBaseUrl(' https://panel.example.uz/owner/?x=1#frag '), 'https://panel.example.uz/owner/');
  assert.throws(() => panelBaseUrl('http://panel.example.uz/'), /https/);
  assert.throws(() => panelBaseUrl('javascript:alert(1)'), /https/);
  assert.throws(() => panelBaseUrl('panel.example.uz'), /Not a URL/);
  assert.throws(() => panelBaseUrl(''), /Not a URL/);
  assert.throws(() => panelBaseUrl('https://user:pw@panel.example.uz/'), /user name or password/);
});

test('parseTunnelUrl finds the quick tunnel address, never api.trycloudflare.com', () => {
  const ok = [
    '2026-11-28T10:00:00Z INF Requesting new quick Tunnel on trycloudflare.com...',
    '2026-11-28T10:00:02Z INF +--------------------------------------------------------------------------------------------+',
    '2026-11-28T10:00:02Z INF |  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |',
    '2026-11-28T10:00:02Z INF |  https://Clever-Words-Here-1234.trycloudflare.com                                          |',
  ].join('\n');
  assert.equal(parseTunnelUrl(ok), 'https://clever-words-here-1234.trycloudflare.com');
  const failed = '2026-11-28T10:00:01Z ERR Error unmarshaling QuickTunnel response: ... url=https://api.trycloudflare.com/tunnel';
  assert.equal(parseTunnelUrl(failed), null);
  assert.equal(parseTunnelUrl(`${failed}\n${ok}`), 'https://clever-words-here-1234.trycloudflare.com');
  assert.equal(parseTunnelUrl('http://plain.trycloudflare.com'), null);
  assert.equal(parseTunnelUrl(''), null);
});

test('signInitData round-trips through the real verifier; stale, tampered or foreign data fails', async () => {
  const botToken = '123456:TEST-token-for-unit-tests';
  const user = { id: 9001234567, first_name: 'E2E', language_code: 'uz' };
  const now = new Date('2026-11-28T12:00:00Z');
  const authDate = Math.floor(now.getTime() / 1000) - 60;
  const fresh = signInitData({ botToken, user, authDate, extra: { query_id: 'AAE1' } });

  assert.deepEqual(await verifyInitData(fresh, botToken, now), user);
  assert.equal(await verifyInitData(fresh, '999:other-bot', now), null);
  const tampered = fresh.replace(encodeURIComponent('"id":9001234567'), encodeURIComponent('"id":9001234568'));
  assert.notEqual(tampered, fresh);
  assert.equal(await verifyInitData(tampered, botToken, now), null);
  const stale = signInitData({ botToken, user, authDate: authDate - 2 * 86400 });
  assert.equal(await verifyInitData(stale, botToken, now), null);
  const edge = signInitData({ botToken, user, authDate: Math.floor(now.getTime() / 1000) - 86400 });
  assert.deepEqual(await verifyInitData(edge, botToken, now), user, 'exactly 24 h old is still accepted');
});

// ---------------------------------------------------------------------------

test('every language has a /panel command description Telegram accepts', () => {
  for (const language of languages) {
    const d = botTexts[language].panelCommand;
    assert.ok(typeof d === 'string' && d.length >= 1 && d.length <= 256, `${language}: ${d}`);
  }
});

test('mergeCommands keeps existing commands and replaces an old /panel', () => {
  const panel = { command: 'panel', description: 'new' };
  assert.deepEqual(mergeCommands(undefined, panel), [panel]);
  assert.deepEqual(
    mergeCommands([{ command: 'start', description: 's' }, { command: 'panel', description: 'old' }, { command: 'help', description: 'h' }], panel),
    [{ command: 'start', description: 's' }, { command: 'help', description: 'h' }, panel],
  );
});

/** Deps that record calls; writes throw when `readOnly`. */
function stubDeps({ owners = [], readOnly = false, refuseChats = [] } = {}) {
  const calls = [];
  const lines = [];
  const write = (name) => (...args) => {
    calls.push([name, ...args]);
    if (readOnly) throw new Error(`write in a dry run: ${name}`);
  };
  return {
    calls,
    lines,
    deps: {
      saveEnvValue: write('saveEnvValue'),
      setSecrets: async (values) => write('setSecrets')(values),
      telegram: async (method, body) => {
        calls.push(['telegram', method, body]);
        if (readOnly) throw new Error(`Telegram call in a dry run: ${method}`);
        if (method === 'getMyCommands') {
          if (body.language_code === 'ru') return [{ command: 'start', description: 'Старт' }, { command: 'panel', description: 'old' }];
          return body.language_code ? [] : [{ command: 'start', description: 'Start' }];
        }
        if (method === 'setChatMenuButton' && refuseChats.includes(String(body.chat_id))) throw new Error('Telegram setChatMenuButton failed: Forbidden: bot was blocked by the user');
        return true;
      },
      owners: async () => {
        calls.push(['owners']);
        return owners;
      },
      log: (line) => lines.push(line),
    },
  };
}

test('applyPanelUrl --dry-run reads the owners and writes nothing', async () => {
  const { deps, calls, lines } = stubDeps({ owners: [{ telegram_user_id: '1', language: 'uz' }, { telegram_user_id: '2', language: null }], readOnly: true });
  const summary = await applyPanelUrl(deps, 'https://abc.trycloudflare.com', { dryRun: true });
  assert.deepEqual(calls, [['owners']]);
  assert.equal(summary.owners, 2);
  assert.equal(summary.commands, COMMAND_LANGUAGES.length);
  assert.equal(summary.buttonsSet, 0);
  assert.ok(lines.some((l) => l.includes('Would re-set the menu button for 2 owner chat(s)')), lines.join('\n'));

  const offline = stubDeps({ readOnly: true });
  const skipped = await applyPanelUrl(offline.deps, 'https://abc.trycloudflare.com', { dryRun: true, skipOwners: true });
  assert.deepEqual(offline.calls, [], '--skip-owners makes no call at all');
  assert.equal(skipped.owners, null);
});

test('applyPanelUrl refuses a non-https URL before doing anything', async () => {
  const { deps, calls } = stubDeps();
  await assert.rejects(applyPanelUrl(deps, 'http://abc.trycloudflare.com'), /https/);
  await assert.rejects(applyPanelUrl(deps, 'https://abc.trycloudflare.com', { skipOwners: true }), /only allowed with --dry-run/);
  assert.deepEqual(calls, []);
});

test('applyPanelUrl saves, sets the secret, merges /panel per language and re-sets owner buttons', async () => {
  const owners = [
    { telegram_user_id: '111', language: 'kk' },
    { telegram_user_id: '222', language: null },
    { telegram_user_id: '333', language: 'en' },
  ];
  const { deps, calls, lines } = stubDeps({ owners, refuseChats: ['222'] });
  const summary = await applyPanelUrl(deps, 'https://abc.trycloudflare.com/?utm=x');
  const url = 'https://abc.trycloudflare.com/';

  assert.deepEqual(calls[0], ['saveEnvValue', 'OWNER_PANEL_URL', url]);
  assert.deepEqual(calls[1], ['setSecrets', { OWNER_PANEL_URL: url }]);

  const sets = calls.filter((c) => c[1] === 'setMyCommands').map((c) => c[2]);
  assert.equal(sets.length, COMMAND_LANGUAGES.length);
  assert.deepEqual(sets.find((b) => !('language_code' in b)).commands, [
    { command: 'start', description: 'Start' },
    { command: 'panel', description: botTexts.ru.panelCommand },
  ]);
  assert.deepEqual(sets.find((b) => b.language_code === 'ru').commands, [
    { command: 'start', description: 'Старт' },
    { command: 'panel', description: botTexts.ru.panelCommand },
  ]);
  // uz has no list of its own: it starts from the default one, which it would otherwise hide.
  assert.deepEqual(sets.find((b) => b.language_code === 'uz').commands, [
    { command: 'start', description: 'Start' },
    { command: 'panel', description: botTexts.uz.panelCommand },
  ]);

  const buttons = calls.filter((c) => c[1] === 'setChatMenuButton').map((c) => c[2]);
  assert.deepEqual(buttons.map((b) => b.chat_id), [111, 222, 333]);
  assert.deepEqual(buttons[0].menu_button, { type: 'web_app', text: botTexts.kk.panelButton, web_app: { url } });
  assert.equal(buttons[1].menu_button.text, botTexts.ru.panelButton, 'no profile language: Russian');
  assert.equal(buttons[2].menu_button.text, botTexts.en.panelButton);

  assert.deepEqual({ set: summary.buttonsSet, failed: summary.buttonsFailed, owners: summary.owners }, { set: 2, failed: 1, owners: 3 });
  assert.ok(lines.some((l) => l.includes('not set for chat 222')), lines.join('\n'));
});

// ---------------------------------------------------------------------------

test('the panel server serves files with the right types, falls back to index.html, never lists or escapes', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'actra-panel-'));
  await writeFile(path.join(root, 'index.html'), '<!doctype html><title>panel</title>');
  await writeFile(path.join(root, 'main.dart.js'), 'console.log(1)');
  await mkdir(path.join(root, 'canvaskit'));
  await writeFile(path.join(root, 'canvaskit', 'canvaskit.wasm'), Buffer.from([0, 97, 115, 109]));
  await writeFile(path.join(root, 'manifest.json'), '{}');
  await writeFile(path.join(os.tmpdir(), 'actra-panel-outside.txt'), 'secret');

  const server = createPanelServer(root);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(root, { recursive: true, force: true });
    await rm(path.join(os.tmpdir(), 'actra-panel-outside.txt'), { force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = async (p, init) => {
    const res = await fetch(`${base}${p}`, init);
    return { status: res.status, type: res.headers.get('content-type'), body: await res.text() };
  };

  const index = await get('/');
  assert.equal(index.status, 200);
  assert.match(index.type, /^text\/html/);
  assert.match(index.body, /<title>panel<\/title>/);

  const deep = await get('/owner/0b1c/dashboard');
  assert.equal(deep.status, 200, 'a deep link gets index.html');
  assert.equal(deep.body, index.body);

  assert.match((await get('/main.dart.js')).type, /^text\/javascript/);
  assert.equal((await get('/canvaskit/canvaskit.wasm')).type, 'application/wasm');
  assert.match((await get('/manifest.json')).type, /^application\/json/);

  assert.equal((await get('/canvaskit')).body, index.body, 'a folder is never listed');
  assert.equal((await get('/missing.js')).status, 404, 'a missing asset is a 404, not index.html');
  assert.equal((await get('/..%2factra-panel-outside.txt')).status, 404);
  assert.equal((await get('/%2e%2e/actra-panel-outside.txt')).status, 404);
  assert.equal((await get('/..%5cactra-panel-outside.txt')).status, 404);
  assert.equal((await get('/%E0%A4%A')).status, 400);
  assert.equal((await get('/', { method: 'POST' })).status, 405);

  // gzip for text assets when asked; plain bytes with a length otherwise.
  const zipped = await fetch(`${base}/main.dart.js`, { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(zipped.headers.get('content-encoding'), 'gzip');
  assert.equal(await zipped.text(), 'console.log(1)', 'fetch unzips it back to the file');
  const plain = await fetch(`${base}/main.dart.js`, { headers: { 'accept-encoding': 'identity' } });
  assert.equal(plain.headers.get('content-encoding'), null);
  assert.equal(plain.headers.get('content-length'), '14');
  await plain.text();

  // A repeat open revalidates with the ETag and gets a 304 with no body.
  const etag = zipped.headers.get('etag');
  assert.ok(etag);
  const again = await fetch(`${base}/main.dart.js`, { headers: { 'if-none-match': etag } });
  assert.equal(again.status, 304);
  assert.equal(await again.text(), '');
});

// ---------------------------------------------------------------------------

test('injectTelegramScript puts the script before flutter_bootstrap.js, once', () => {
  const html = '<body>\n  <script src="flutter_bootstrap.js" async></script>\n</body>\n';
  const once = injectTelegramScript(html);
  assert.equal(once, `<body>\n  ${TELEGRAM_SCRIPT}\n  <script src="flutter_bootstrap.js" async></script>\n</body>\n`);
  assert.equal(injectTelegramScript(once), once);
  assert.throws(() => injectTelegramScript('<body></body>'), /flutter_bootstrap\.js/);
});

test('the shared web/index.html does not load telegram-web-app.js but can take it', async () => {
  const shared = await readFile(path.join(appDir, 'web', 'index.html'), 'utf8');
  assert.ok(!shared.includes('telegram-web-app.js'), 'the main app must not load Telegram\'s script');
  assert.ok(injectTelegramScript(shared).includes(TELEGRAM_SCRIPT));
});

// ---------------------------------------------------------------------------

test('deploy.mjs arms the Monday reports only when jobs is named', () => {
  assert.equal(jobSettingsAction([]), null, 'the default run never arms');
  assert.equal(jobSettingsAction(['functions']), null);
  assert.equal(jobSettingsAction(['db', 'functions', 'telegram', 'app']), null);
  assert.equal(jobSettingsAction(['jobs']), 'arm');
  assert.equal(jobSettingsAction(['functions', 'jobs']), 'arm');
  assert.equal(jobSettingsAction(['jobs', '--disarm']), 'disarm');
  assert.throws(() => jobSettingsAction(['--disarm']), /goes with jobs/);
  assert.throws(() => jobSettingsAction(['functions', '--disarm']), /goes with jobs/);
});

test('serve-panel re-points the bot only with --point-bot', () => {
  assert.deepEqual(servePanelOptions([]), { port: 5690, tunnel: true, pointBot: false });
  assert.deepEqual(servePanelOptions(['--point-bot']), { port: 5690, tunnel: true, pointBot: true });
  assert.deepEqual(servePanelOptions(['--port', '5700', '--no-tunnel']), { port: 5700, tunnel: false, pointBot: false });
  assert.match(servePanelOptions(['--no-tunnel', '--point-bot']).error, /needs the tunnel/);
  assert.match(servePanelOptions(['--port', 'abc']).error, /Usage/);
  assert.match(servePanelOptions(['--port']).error, /Usage/);
  assert.match(servePanelOptions(['--point_bot']).error, /Usage/);
});
