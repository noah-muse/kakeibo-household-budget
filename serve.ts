// serve.ts — a small static file server for app/. Node standard library only.
//   node serve.ts              http://localhost:8080
//   node serve.ts --port 3000

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), 'app');

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function portFromArgs(argv: string[]): number {
  const i = argv.indexOf('--port');
  const raw = i >= 0 ? argv[i + 1] : argv.find((a) => a.startsWith('--port='))?.slice(7);
  const n = raw === undefined ? 8080 : Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 65535) {
    console.error(`serve.ts: --port needs a number from 1 to 65535, not ${raw}`);
    process.exit(2);
  }
  return n;
}

/** The file under ROOT a request path names, or null when it would leave ROOT. */
function fileFor(urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const full = resolve(ROOT, '.' + (decoded.startsWith('/') ? decoded : '/' + decoded));
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null;
  return full;
}

const server = createServer(async (req, res) => {
  const send = (code: number, body: string) => {
    res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('allow', 'GET, HEAD');
    return send(405, 'Method not allowed\n');
  }
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  let file = fileFor(path);
  if (file === null) return send(403, 'Forbidden\n');
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': body.length,
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    send(404, 'Not found\n');
  }
  console.log(`${res.statusCode} ${req.method} ${path}`);
});

const port = portFromArgs(process.argv.slice(2));
server.listen(port, () => console.log(`Kakeibo is being served from ${ROOT} at http://localhost:${port}`));
