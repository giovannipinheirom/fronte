import { randomBytes, randomInt } from 'node:crypto';
import { store } from '../lib/store2.js';
import * as R from '../public/peteleco/regras.js';
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const err = (m, status = 400) => Object.assign(new Error(m), { game: true, status });
const pack = (room, me) => ({ v: room.g.v, agora: Date.now(), g: R.visao(room.g, me) });
const prox = (g) => Math.min(R.proximo(g), 9e15);
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST.' });
  if (!store) return res.status(503).json({ semBanco: true, erro: 'O banco de dados ainda não foi conectado na Vercel.' });
  try { return res.status(200).json(await run((typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {})); }
  catch (e) { if (e.game) return res.status(e.status || 400).json({ erro: e.message }); console.error(e); return res.status(500).json({ erro: 'Erro no servidor. Tente de novo.' }); }
}
async function run(b) {
  if (b.op === 'criar') {
    const g = R.nova(), tok = randomBytes(16).toString('hex'); R.entra(g, b.nome); const room = { toks: [tok], g };
    for (let k = 0; k < 6; k++) { const sala = Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); if (await store.put(sala, 0, 1, room, prox(g))) return { sala, tok, ...pack(room, 0) }; }
    throw err('Não consegui criar a sala. Tente de novo.');
  }
  const sala = String(b.sala || '').toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(sala)) throw err('Código de sala inválido.');
  const quem = (room) => (typeof b.tok === 'string' ? room.toks.indexOf(b.tok) : -1);
  if (b.op === 'ver') {
    const room = await store.peek(sala, Number(b.v) || 0, Date.now());
    if (room === 'igual') return { igual: true, agora: Date.now() };
    if (!room) throw err('Sala não encontrada. Ela pode ter expirado.', 404);
    const me = quem(room); if (me < 0) throw err('Você não está nessa sala.', 403);
    const old = room.g.v; R.migra(room.g);
    if (R.avanca(room.g, Date.now())) { room.g.v = old + 1; if (!(await store.put(sala, old, old + 1, room, prox(room.g)))) { const r = await store.get(sala); if (r) { R.migra(r.g); return pack(r, me); } } }
    return pack(room, me);
  }
  for (let k = 0; k < 12; k++) {
    const room = await store.get(sala); if (!room) throw err('Sala não encontrada. Ela pode ter expirado.', 404);
    const g = R.migra(room.g), old = g.v; let me = quem(room), tok;
    if (b.op === 'entrar') { if (me >= 0) return { sala, tok: b.tok, ...pack(room, me) }; me = R.entra(g, b.nome); tok = randomBytes(16).toString('hex'); room.toks.push(tok); }
    else {
      if (me < 0) throw err('Você não está nessa sala.', 403);
      if (b.op === 'config') R.config(g, me, b.cfg);
      else if (b.op === 'comecar') { if (me !== 0) throw err('Só quem criou a sala pode começar.'); R.comeca(g, Date.now()); }
      else if (b.op === 'agir') R.age(g, me, b.a || {}, Date.now());
      else throw err('Operação desconhecida.');
    }
    g.v = old + 1; if (await store.put(sala, old, old + 1, room, prox(g))) return { ...(tok ? { sala, tok } : {}), ...pack(room, me) };
    await dorme(10 + Math.random() * 40 * (k + 1));
  }
  throw err('Muitos cliques ao mesmo tempo. Tente de novo.', 409);
}
