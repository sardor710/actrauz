// Serves site/ the way the VPS nginx does: path, path.html, path/, else 404.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};
const isFile = (p) => stat(p).then((s) => s.isFile(), () => false);

/** The file a URL path opens, or null. */
export async function resolvePath(root, urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^[\\/]+/, '');
  const base = path.join(root, clean);
  if (!base.startsWith(root) || /(^|[\\/])\./.test(clean.replace(/^\.$/, ''))) return null;
  for (const p of [base, `${base}.html`, path.join(base, 'index.html')]) if (await isFile(p)) return p;
  return null;
}

export async function serve({ port = 0, host = '127.0.0.1', root = siteRoot } = {}) {
  const server = createServer(async (req, res) => {
    try {
      const file = await resolvePath(root, new URL(req.url, 'http://x').pathname);
      if (!file) return res.writeHead(404).end('Not found');
      res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(await readFile(file));
    } catch {
      res.writeHead(400).end();
    }
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(port, host, ok));
  return {
    url: `http://${host === '0.0.0.0' ? 'localhost' : host}:${server.address().port}`,
    close: () => new Promise((ok) => { server.closeAllConnections(); server.close(ok); }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve({ port: Number(process.argv[2] ?? 5733), host: process.argv[3] ?? '127.0.0.1' });
  console.log(`site: ${s.url}`);
}
