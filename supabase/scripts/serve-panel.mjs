// Serves the owner panel build from this PC through a temporary public HTTPS
// address (a Cloudflare quick tunnel).
//
// WARNING: --point-bot re-points the live bot at this tunnel: it runs
// scripts/panel-url.mjs, which sets OWNER_PANEL_URL (.env and the function
// secret), adds /panel to the bot's command menu and re-sets the menu button
// of EVERY real venue owner to this address. That address dies when this
// script stops. Use --point-bot only with the founder's go.
//
//   node scripts/serve-panel.mjs                 port 5690 + tunnel; prints the
//                                                address and the panel-url command,
//                                                changes nothing in the bot
//   node scripts/serve-panel.mjs --point-bot     the same, then runs panel-url.mjs
//   node scripts/serve-panel.mjs --port 5700
//   node scripts/serve-panel.mjs --no-tunnel     only http://127.0.0.1:<port>, nothing public
//
// Build first: app\tool\build_owner_panel.cmd (writes app/build/owner_panel).
// The tunnel needs `cloudflared` on PATH; the https://<name>.trycloudflare.com
// address is read from its output and changes every time this starts.
// Ctrl+C stops the server and the tunnel.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPanelServer, parseTunnelUrl, servePanelOptions } from './panel-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const buildDir = path.resolve(here, '..', '..', 'app', 'build', 'owner_panel');

const options = servePanelOptions(process.argv.slice(2));
if (options.error) {
  console.error(options.error);
  process.exit(2);
}
const { port, tunnel, pointBot } = options;

if (!existsSync(path.join(buildDir, 'index.html'))) {
  console.error(`No build at ${buildDir}.\nRun app\\tool\\build_owner_panel.cmd first.`);
  process.exit(1);
}

const server = createPanelServer(buildDir);
let cloudflared = null;
let panelUrlRunning = null; // the address panel-url.mjs is pointing the bot at
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  if (panelUrlRunning) {
    console.error(
      `\nStopped while panel-url.mjs was running: owners' menu buttons and the bot's commands may be half-updated.\n` +
        `Re-run it with the address the bot should use, e.g.:\n  node scripts/panel-url.mjs <https-url>`,
    );
  }
  if (cloudflared && cloudflared.exitCode === null) cloudflared.kill();
  server.close(() => process.exit(code));
  setTimeout(() => process.exit(code), 2000).unref();
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(signal, () => stop(0));

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use; pick another with --port.` : `Server failed: ${e.message}`);
  stop(1);
});

// Loopback only: the tunnel reaches it from this PC, nobody else can.
server.listen(port, '127.0.0.1', () => {
  console.log(`Serving ${buildDir}\n  at http://127.0.0.1:${port}/  (Ctrl+C to stop)`);
  if (tunnel) startTunnel();
});

function startTunnel() {
  console.log('Starting a Cloudflare quick tunnel...');
  // 127.0.0.1, not localhost: on Windows localhost may resolve to ::1, which
  // this server does not listen on.
  cloudflared = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`], {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  cloudflared.on('error', (e) => {
    if (e.code === 'ENOENT') {
      console.error(
        '\ncloudflared is not on PATH. Install it (ask the founder first):\n' +
          '  winget install Cloudflare.cloudflared\n' +
          'then open a new terminal and run this again. Or use --no-tunnel to serve locally only.',
      );
    } else console.error(`\nCould not start cloudflared: ${e.message}`);
    stop(1);
  });

  let found = null;
  let output = '';
  const onData = (chunk) => {
    if (found) return;
    output = (output + chunk).slice(-20_000);
    const url = parseTunnelUrl(output);
    if (url) {
      found = url;
      onTunnel(`${url}/`);
    }
  };
  // cloudflared logs to stderr; read both to be safe.
  cloudflared.stdout.on('data', onData);
  cloudflared.stderr.on('data', onData);
  cloudflared.on('exit', (code) => {
    if (stopping) return;
    console.error(`\ncloudflared stopped (exit ${code}).${found ? '' : `\nLast output:\n${output.slice(-2000)}`}`);
    stop(1);
  });
}

function onTunnel(url) {
  console.log(`\nPublic panel address: ${url}`);
  if (!pointBot) {
    console.log(
      'The bot was NOT changed. To point every owner\'s menu button at this address (founder\'s go only),\n' +
        `run in another terminal while this keeps running:\n  node scripts/panel-url.mjs ${url}`,
    );
    return;
  }
  console.log('Pointing the bot at it (--point-bot: scripts/panel-url.mjs)...');
  panelUrlRunning = url;
  const child = spawn(process.execPath, [path.join(here, 'panel-url.mjs'), url], { stdio: 'inherit' });
  child.on('exit', (code) => {
    panelUrlRunning = null;
    // Ctrl+C reaches panel-url too, so it may exit first: warn from here as well.
    if (code === 0) {
      if (!stopping) console.log(`\nOwner panel live at ${url}  (Ctrl+C stops the server and the tunnel)`);
    } else console.error(`\npanel-url.mjs failed (exit ${code}); the tunnel is up at ${url} but the bot may be only partly updated. Re-run: node scripts/panel-url.mjs ${url}`);
  });
}
