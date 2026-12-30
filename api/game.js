import { randomBytes, randomInt } from 'node:crypto';
import { store } from '../lib/store.js';
import * as E from '../public/fronte/engine.js';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const err = (m, status = 400) => Object.assign(new Error(m), { game: true, status });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST.' });
  if (!store) return res.status(503).json({ semBanco: true, erro: 'O banco de dados ainda não foi conectado na Vercel.' });
  try {
    const b = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
    return res.status(200).json(await run(b));
  } catch (e) {
    if (e.game) return res.status(e.status || 400).json({ erro: e.message });
    console.error(e);
    return res.status(500).json({ erro: 'Erro no servidor. Tente de novo.' });
  }
}

const pack = (room, me) => ({ v: room.g.v, g: E.view(room.g, me) });

async function run(b) {
  if (b.op === 'criar') {
    const g = E.newLobby(), tok = randomBytes(16).toString('hex');
    E.addPlayer(g, b.nome);
    const room = { toks: [tok], g };
    for (let k = 0; k < 6; k++) {
      const sala = Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
      if (await store.put(sala, 0, 1, room)) return { sala, tok, ...pack(room, 0) };
    }
    throw err('Não consegui criar a sala. Tente de novo.');
  }

  const sala = String(b.sala || '').toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(sala)) throw err('Código de sala inválido.');
  if (b.op === 'ver' && b.v && (await store.version(sala)) === b.v) return { igual: true };

  for (let k = 0; k < 5; k++) {
    const room = await store.get(sala);
    if (!room) throw err('Sala não encontrada. Ela pode ter expirado.', 404);
    const { g } = room, old = g.v;
    let me = typeof b.tok === 'string' ? room.toks.indexOf(b.tok) : -1, tok;
    if (b.op === 'entrar') {
      if (me >= 0) return { sala, tok: b.tok, ...pack(room, me) };
      me = E.addPlayer(g, b.nome); tok = randomBytes(16).toString('hex'); room.toks.push(tok);
    } else {
      if (me < 0) throw err('Você não está nessa sala.', 403);
      if (b.op === 'ver') return pack(room, me);
      if (b.op === 'lobby') E.setLobby(g, me, b);
      else if (b.op === 'comecar') { E.start(g, me); E.runBots(g); }
      else if (b.op === 'jogar') { E.act(g, me, b.a); E.runBots(g); }
      else if (b.op === 'chat') {
        const m = String(b.m || '').trim().slice(0, 200); if (!m) throw err('Mensagem vazia.');
        g.chat.push({ n: ++g.cseq, p: me, m }); g.chat = g.chat.slice(-40);
      } else if (b.op === 'revanche') {
        if (g.fase !== 'over') throw err('A partida ainda não acabou.');
        if (me !== 0) throw err('Só quem criou a sala pode pedir revanche.');
        const n = E.newLobby(); n.cfg = g.cfg; n.chat = g.chat; n.cseq = g.cseq; n.seq = g.seq;
        g.pl.filter((p) => !p.bot).forEach((p, i) => { E.addPlayer(n, p.nome); n.pl[i].fac = null; });
        g.pl.filter((p) => !p.bot).forEach((p, i) => { n.pl[i].fac = p.fac; });
        room.g = n;
      } else throw err('Operação desconhecida.');
    }
    room.g.v = old + 1;
    if (await store.put(sala, old, old + 1, room)) return { ...(tok ? { sala, tok } : {}), ...pack(room, me) };
  }
  throw err('Muita gente jogando ao mesmo tempo. Tente de novo.', 409);
}
