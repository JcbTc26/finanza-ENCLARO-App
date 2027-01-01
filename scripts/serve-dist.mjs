/*
 * Local server for the built site, with the headers of netlify.toml. Used by the
 * PWA tests and for the phone (localhost counts as a secure context).
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';

const port = Number(process.argv[2] ?? 4322);
const root = resolve('dist');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

const rules = readFileSync('netlify.toml', 'utf8')
  .split('[[headers]]')
  .slice(1)
  .map((block) => ({
    prefix: /for = "([^"]+)\*"/.exec(block)[1],
    headers: [...block.matchAll(/^\s+([\w-]+) = "(.*)"$/gm)].map((m) => [
      m[1],
      m[2],
    ]),
  }));

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  for (const { prefix, headers } of rules) {
    if (!pathname.startsWith(prefix)) continue;
    for (const [name, value] of headers) response.setHeader(name, value);
  }
  let file = join(root, decodeURIComponent(pathname));
  if (file !== root && !file.startsWith(root + sep)) file = root;
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!pathname.endsWith('/')) {
      response.writeHead(301, { Location: `${pathname}/` }).end();
      return;
    }
    file = join(file, 'index.html');
  }
  const found = existsSync(file);
  if (!found) file = join(root, '404.html');
  response.writeHead(found ? 200 : 404, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
  });
  response.end(readFileSync(file));
}).listen(port, '127.0.0.1');
