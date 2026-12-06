// Tiny static server for playing The Last Light of Gull Rock locally.
//
//   node serve.ts
//   then open http://localhost:8080
//
// Standard library only. It serves the game/ folder beside this file,
// refuses anything that tries to climb out of that folder, and sends
// the small set of MIME types the game actually uses.

import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(join(HERE, 'game'));
const PORT = 8080;
const HOST = '127.0.0.1';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function mimeFor(path: string): string {
  return MIME[extname(path).toLowerCase()] ?? 'application/octet-stream';
}

function send(
  res: ServerResponse,
  status: number,
  body: string | Buffer,
  type: string,
): void {
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function notFound(res: ServerResponse): void {
  send(res, 404, 'Not found. The lamp is dark here.\n', 'text/plain; charset=utf-8');
}

/**
 * Turn a request URL into a safe absolute path inside ROOT, or null
 * when the request is malformed or tries to escape the game folder.
 * Decoding happens before normalising so encoded dot segments such
 * as %2e%2e%2f are judged by the same rule as plain ../ segments.
 */
function safePath(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  let pathname: string;
  try {
    pathname = new URL(rawUrl, `http://${HOST}:${PORT}`).pathname;
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (pathname.includes('\0')) return null;
  if (pathname === '/' || pathname === '') pathname = '/index.html';
  const cleaned = normalize(pathname).replace(/^([/\\])+/, '');
  const absolute = resolve(join(ROOT, cleaned));
  if (absolute !== ROOT && !absolute.startsWith(ROOT + sep)) return null;
  return absolute;
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method not allowed.\n', 'text/plain; charset=utf-8');
    return;
  }
  const path = safePath(req.url);
  if (path === null) {
    send(res, 400, 'Bad path.\n', 'text/plain; charset=utf-8');
    return;
  }
  try {
    const info = await stat(path);
    const file = info.isDirectory() ? join(path, 'index.html') : path;
    const body = await readFile(file);
    if (req.method === 'HEAD') {
      res.writeHead(200, {
        'Content-Type': mimeFor(file),
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
      });
      res.end();
      return;
    }
    send(res, 200, body, mimeFor(file));
  } catch {
    notFound(res);
  }
}

const server = createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent) notFound(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`The Last Light of Gull Rock is lit at http://localhost:${PORT}`);
  console.log(`Serving ${ROOT} — press Ctrl+C to douse it.`);
});
