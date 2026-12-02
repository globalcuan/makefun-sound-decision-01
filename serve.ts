// A tiny static file server for local play: `node serve.ts`, then open the printed URL.
// It serves this repository's root, maps directories to their index.html, and refuses paths
// that try to climb out of the repository.

import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const PORT = 8080;
const GAME_URL = `http://localhost:${PORT}/game/`;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
};

function send(res: ServerResponse, status: number, body: string): void {
  if (res.headersSent) return;
  res.writeHead(status, {
    'content-type': 'text/plain; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  });
  res.end(body);
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('allow', 'GET, HEAD');
    send(res, 405, 'Method not allowed\n');
    return;
  }

  const rawUrl = req.url ?? '/';
  const cut = rawUrl.search(/[?#]/);
  let pathname: string;
  try {
    pathname = decodeURIComponent(cut < 0 ? rawUrl : rawUrl.slice(0, cut));
  } catch {
    send(res, 400, 'Bad request\n');
    return;
  }
  if (pathname.includes('\0')) {
    send(res, 400, 'Bad request\n');
    return;
  }

  // Resolve against the root and verify the result is still inside it; '..' in the URL
  // cannot escape because the resolved path must keep the root as its own prefix.
  let filePath = resolve(ROOT, '.' + (pathname.startsWith('/') ? pathname : `/${pathname}`));
  if (filePath !== ROOT && !filePath.startsWith(ROOT + sep)) {
    send(res, 403, 'Forbidden\n');
    return;
  }

  let info;
  try {
    info = await stat(filePath);
    if (info.isDirectory()) {
      filePath = join(filePath, 'index.html');
      info = await stat(filePath);
    }
  } catch {
    send(res, 404, 'Not found\n');
    return;
  }
  if (!info.isFile()) {
    send(res, 404, 'Not found\n');
    return;
  }

  const type = MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, {
    'content-type': type,
    'content-length': info.size,
    'cache-control': 'no-store',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(filePath)
    .on('error', () => send(res, 500, 'Read error\n'))
    .pipe(res);
}

createServer((req, res) => {
  void handle(req, res).catch(() => send(res, 500, 'Server error\n'));
}).listen(PORT, () => {
  console.log(`SOUND DECISION is at ${GAME_URL}`);
});
