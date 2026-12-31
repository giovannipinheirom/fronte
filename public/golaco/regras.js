// Sala do futebol: quem está, em que time, e a troca de sinais para ligar os aparelhos direto um no outro. O jogo em si roda no aparelho do dono da sala.
import { limpaPerfil } from './perfil.js';
const erro = (m) => { const e = new Error(m); e.game = true; throw e; };
const limpo = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || 'Jogador';
export const nova = () => ({ v: 1, fase: 'lobby', np: 0, cfg: { n: 1, tempo: 180, nivel: 'normal', tipo: 'jogo', gk: true, cen: 'laje' }, pl: [], ids: 0 });
const cabe = (g, t) => g.pl.filter((p) => p.time === t).length < g.cfg.n;
export function entra(g, nome, pf) { if (g.pl.length >= g.cfg.n * 2) { if (g.cfg.n === 1 && g.pl.length < 4 && g.fase === 'lobby') { g.cfg.n = 2; g.cfg.gk = false; } else erro('A sala está cheia.'); } g.pl.push({ id: ++g.ids, nome: limpo(nome), pf: limpaPerfil(pf), time: cabe(g, 1) && g.pl.filter((p) => p.time === 1).length < g.pl.filter((p) => p.time === 0).length ? 1 : cabe(g, 0) ? 0 : 1, of: null, an: null }); return g.pl.length - 1; }
export function sai(g, me, quem) { const q = quem === undefined ? me : quem; if (!g.pl[q] || (q !== me && me !== 0)) erro('Jogada inválida.'); if (q === 0) erro('O dono não sai da sala.'); g.pl.splice(q, 1); return q; }
export function config(g, me, c) { if (me !== 0) erro('Só quem criou a sala muda as regras.'); if (g.fase !== 'lobby') erro('A partida já começou.'); if ([1, 2].includes(c?.n)) { if (c.n === 1 && g.pl.length > 2) erro('Com mais de 2 pessoas, só dá 2x2.'); if (g.cfg.n !== c.n) g.cfg.gk = c.n === 1; g.cfg.n = c.n; if (c.n === 1 && g.pl.length === 2) { g.pl[0].time = 0; g.pl[1].time = 1; } } if ([120, 180, 300].includes(c?.tempo)) g.cfg.tempo = c.tempo; if (['facil', 'normal', 'dificil'].includes(c?.nivel)) g.cfg.nivel = c.nivel; if (['jogo', 'penal', 'falta', 'caos'].includes(c?.tipo)) g.cfg.tipo = c.tipo; if (['laje', 'viaduto', 'estadio'].includes(c?.cen)) g.cfg.cen = c.cen; if (typeof c?.gk === 'boolean') g.cfg.gk = c.gk; }
export function comeca(g) { if (g.fase !== 'lobby') erro('A partida já começou.'); g.fase = 'jogo'; g.np++; }
export const proximo = () => Infinity, avanca = () => false;
export function age(g, me, a) {
  const sdp = (x) => x && typeof x.sdp === 'string' && x.sdp.length < 12000 && Number.isInteger(x.n);
  if (a.t === 'of') { if (me === 0 || !sdp(a)) erro('Sinal inválido.'); g.pl[me].of = { n: a.n, sdp: a.sdp }; g.pl[me].an = null; }
  else if (a.t === 'an') { if (me !== 0 || !sdp(a) || !g.pl[a.para]) erro('Sinal inválido.'); if (g.pl[a.para].of?.n === a.n) { g.pl[a.para].an = { n: a.n, sdp: a.sdp }; g.pl[a.para].of = { n: a.n, sdp: '' }; } }
  else if (a.t === 'time') { if (g.fase !== 'lobby') erro('A partida já começou.'); const q = Number.isInteger(a.p) && me === 0 && g.pl[a.p] ? a.p : me, p = g.pl[q], t = 1 - p.time; if (cabe(g, t)) p.time = t; else { const o = g.pl.find((x) => x.time === t); o.time = p.time; p.time = t; } }
  else if (a.t === 'pf') g.pl[me].pf = limpaPerfil(a.pf);
  else if (a.t === 'lobby') { if (me !== 0) erro('Só o dono da sala.'); g.fase = 'lobby'; }
  else erro('Ação desconhecida.');
}
export function visao(g, me) { return { ...g, me, pl: g.pl.map((p, i) => ({ id: p.id, nome: p.nome, pf: p.pf, time: p.time, of: me === 0 ? p.of : null, an: i === me ? p.an : null })) }; }
// ---------- rivalidade: placar guardado entre as mesmas pessoas, em qualquer sala ----------
export function lados(g, dids) { const L = [0, 1].map((t) => g.pl.map((p, i) => (p.time === t ? dids[i] : null)).filter(Boolean).sort().join('+')); return L[0] && L[1] && g.pl.every((_, i) => dids[i]) ? L : null; } // null: falta gente de um lado
export function somaRiv(r, inv, gols, tipo) { // inv: o time amarelo é o segundo da chave
  r ??= { v: [0, 0], e: 0, g: [0, 0], sq: [-1, 0], ms: [-1, 0], u: [] }; const a = inv ? [gols[1], gols[0]] : gols, w = a[0] === a[1] ? -1 : a[0] > a[1] ? 0 : 1; if (tipo === 'jogo' || tipo === 'caos') { r.g[0] += a[0]; r.g[1] += a[1]; } if (w < 0) { r.e++; r.sq = [-1, 0]; } else { r.v[w]++; r.sq = r.sq[0] === w ? [w, r.sq[1] + 1] : [w, 1]; if (r.sq[1] > r.ms[1]) r.ms = [...r.sq]; } r.u = [...r.u, [a[0], a[1], tipo]].slice(-6); return r;
}
export const viraRiv = (r, inv) => (!r ? null : !inv ? r : { ...r, v: [r.v[1], r.v[0]], g: [r.g[1], r.g[0]], sq: [r.sq[0] < 0 ? -1 : 1 - r.sq[0], r.sq[1]], ms: [r.ms[0] < 0 ? -1 : 1 - r.ms[0], r.ms[1]], u: r.u.map(([a, b, t]) => [b, a, t]) });
