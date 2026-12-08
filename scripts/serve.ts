/** Servidor local simples para dist/ (http://localhost:4321): barra final automática e 404.html. */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const DIST = join(process.cwd(), 'dist');
const PORT = Number(process.env.PORT ?? 4321);
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8', '.avif': 'image/avif', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json',
};
const isFile = async (p: string): Promise<boolean> => stat(p).then((s) => s.isFile(), () => false);

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  let path = decodeURIComponent(url.pathname);
  const safe = normalize(join(DIST, path));
  if (!safe.startsWith(DIST)) return res.writeHead(400).end();
  let file = safe;
  if (!extname(path) && !path.endsWith('/') && (await isFile(join(safe, 'index.html')))) {
    res.writeHead(307, { location: path + '/' + url.search });
    return res.end();
  }
  if (path.endsWith('/')) file = join(safe, 'index.html');
  let status = 200;
  if (!(await isFile(file))) {
    file = join(DIST, '404.html');
    status = 404;
  }
  const body = await readFile(file);
  res.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(body);
}).listen(PORT, () => console.log(`▸ http://localhost:${PORT}`));
