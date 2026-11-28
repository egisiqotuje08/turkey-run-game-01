// A tiny static server for game/ so the entry can be played without a build
// step: `node serve.ts` serves game/ on http://localhost:8080 (--port N to pick
// another port). It sends the MIME types a browser game needs, refuses any path
// outside game/, and does nothing else: a development convenience, not a web
// server for the internet. Node 22, standard library only.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** The port to listen on: --port N when it names a usable port, else 8080. */
function portFromArgs(args) {
  const at = args.indexOf('--port');
  const asked = at === -1 ? Number.NaN : Number(args[at + 1]);
  return Number.isInteger(asked) && asked > 0 && asked < 65536 ? asked : 8080;
}

/** The file a request path names, or null when it climbs out of game/. */
function fileFor(pathname) {
  const wanted = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  const file = resolve(join(root, normalize(wanted)));
  if (file !== root && !file.startsWith(root + sep)) return null;
  return file;
}

createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  } catch {
    response.writeHead(400, { 'content-type': 'text/plain' }).end('bad request');
    return;
  }
  const file = fileFor(pathname);
  if (file === null) {
    response.writeHead(403, { 'content-type': 'text/plain' }).end('forbidden');
    return;
  }
  let size;
  try {
    const stats = statSync(file);
    if (!stats.isFile()) throw new Error('not a file');
    size = stats.size;
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
    return;
  }
  response.writeHead(200, {
    'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': size,
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(response);
}).listen(portFromArgs(process.argv.slice(2)), '127.0.0.1', function ready() {
  console.log(`game/ is on http://localhost:${this.address().port}`);
});
