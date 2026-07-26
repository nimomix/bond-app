// Minimal static file server for the built `dist/` output, used by the
// accessibility smoke tests. Mirrors the site's deployed layout: files are
// served under the `base` path from astro.config.mjs so that absolute
// asset URLs (/bond-app/_astro/..., /bond-app/fonts/..., ...) resolve.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST_DIR = fileURLToPath(new URL('../../dist/', import.meta.url));
export const BASE = '/bond-app';
export const PORT = Number(process.env.A11Y_PORT) || 4331;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/vnd.microsoft.icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

async function resolveFile(urlPath) {
  let relPath = urlPath.startsWith(BASE) ? urlPath.slice(BASE.length) : urlPath;
  relPath = relPath.split('?')[0].split('#')[0];
  if (relPath === '' || relPath === '/') relPath = '/index.html';

  const safePath = normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = join(DIST_DIR, safePath);

  try {
    const s = await stat(filePath);
    if (s.isDirectory()) filePath = join(filePath, 'index.html');
  } catch {
    // Not a real path on disk; if it looks like a directory route, try index.html.
    if (!extname(filePath)) filePath = join(filePath, 'index.html');
  }

  return filePath;
}

export function createDistServer() {
  return createServer(async (req, res) => {
    const filePath = await resolveFile(req.url ?? '/');
    try {
      const body = await readFile(filePath);
      res.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(filePath)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      try {
        const notFound = await readFile(join(DIST_DIR, '404.html'));
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(notFound);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    }
  });
}

// Allow running standalone: `node tests/a11y/serve.mjs`
if (import.meta.url === `file://${process.argv[1]}`) {
  createDistServer().listen(PORT, () => {
    console.log(`Serving dist/ at http://127.0.0.1:${PORT}${BASE}/`);
  });
}
