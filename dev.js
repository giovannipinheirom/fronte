// Servidor local, só para testar no computador: npm run dev
process.env.FRONTE_LOCAL ||= '1';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { default: api } = await import('./api/game.js');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const port = process.env.PORT || 3000;
http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/api/game') {
    let b = ''; for await (const c of req) b += c;
    req.body = b;
    res.status = (n) => { res.statusCode = n; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    return api(req, res);
  }
  const f = path.join(root, p === '/' ? 'index.html' : path.normalize(p));
  try { const d = await readFile(f); res.setHeader('Content-Type', (types[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8'); res.end(d); } catch { res.statusCode = 404; res.end('404'); }
}).listen(port, () => console.log('Fronte em http://localhost:' + port));
