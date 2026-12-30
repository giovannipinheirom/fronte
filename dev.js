// Servidor local, só para testar no computador: npm run dev
process.env.FRONTE_LOCAL ||= '1';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const apis = { '/api/game': (await import('./api/game.js')).default, '/api/peteleco': (await import('./api/peteleco.js')).default, '/api/golfe': (await import('./api/golfe.js')).default, '/api/bolada': (await import('./api/bolada.js')).default, '/api/golaco': (await import('./api/golaco.js')).default };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const port = process.env.PORT || 3000;
http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (apis[p]) {
    let b = ''; for await (const c of req) b += c;
    req.body = b;
    res.status = (n) => { res.statusCode = n; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    return apis[p](req, res);
  }
  const f = path.join(root, path.normalize(p), path.extname(p) ? '' : 'index.html');
  try { const d = await readFile(f); res.setHeader('Content-Type', (types[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8'); res.end(d); } catch { res.statusCode = 404; res.end('404'); }
}).listen(port, () => console.log('Jogos em http://localhost:' + port));
