// Serves the owner panel build from this PC through a temporary public HTTPS
// address (a Cloudflare quick tunnel), and points the bot at it.
//
//   node scripts/serve-panel.mjs                 port 5690, tunnel, panel-url
//   node scripts/serve-panel.mjs --port 5700
//   node scripts/serve-panel.mjs --no-tunnel     only http://127.0.0.1:<port>, nothing public
//
// Build first: app\tool\build_owner_panel.cmd (writes app/build/owner_panel).
// With the tunnel it needs `cloudflared` on PATH, reads the
// https://<name>.trycloudflare.com address from its output, runs
// scripts/panel-url.mjs with it and prints it. The address changes every
// time this starts. Ctrl+C stops the server and the tunnel.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPanelServer, parseTunnelUrl } from './panel-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const buildDir = path.resolve(here, '..', '..', 'app', 'build', 'owner_panel');

const args = process.argv.slice(2);
const tunnel = !args.includes('--no-tunnel');
const portArg = args.indexOf('--port');
const port = portArg === -1 ? 5690 : Number(args[portArg + 1]);
const known = new Set(['--no-tunnel', '--port']);
const unknown = args.filter((a, i) => !known.has(a) && !(portArg !== -1 && i === portArg + 1));
if (unknown.length || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Usage: node scripts/serve-panel.mjs [--port 5690] [--no-tunnel]');
  process.exit(2);
}

if (!existsSync(path.join(buildDir, 'index.html'))) {
  console.error(`No build at ${buildDir}.\nRun app\\tool\\build_owner_panel.cmd first.`);
  process.exit(1);
}

const server = createPanelServer(buildDir);
let cloudflared = null;
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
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
      onTunnel(url);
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
  console.log(`\nPublic panel address: ${url}/\nPointing the bot at it (scripts/panel-url.mjs)...`);
  const child = spawn(process.execPath, [path.join(here, 'panel-url.mjs'), `${url}/`], { stdio: 'inherit' });
  child.on('exit', (code) => {
    if (code === 0) console.log(`\nOwner panel live at ${url}/  (Ctrl+C stops the server and the tunnel)`);
    else console.error(`\npanel-url.mjs failed (exit ${code}); the tunnel is up at ${url}/ but the bot was not updated.`);
  });
}
