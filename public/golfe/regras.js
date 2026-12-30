// Partida de golfe em tempo real: cada jogador simula a própria bola e avisa a tacada; os outros repetem a mesma simulação.
import { BURACOS } from './curso.js';
import { EF } from './fisica.js';
const erro = (m) => { const e = new Error(m); e.game = true; throw e; };
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const ZOA = ['😂', '😭', '🔥', '🤡', '👏', '😴'], MAXT = 12, COR = ['#ff5a3c', '#3a6cf0', '#ffc928', '#a24bd8'];
export const CURSO = { praia: ['Praia', 'praia'], vulcao: ['Vulcão', 'vulcao'], tudo: ['Os dois (12 buracos)', ''] }, NIVEIS = { facil: ['Fácil', 6], normal: ['Normal', 12], dificil: ['Difícil', 60] };
const limpo = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || 'Jogador', vet = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x) && Math.abs(x) < 1e4);
export const nova = () => ({ v: 1, fase: 'lobby', cfg: { curso: 'praia', tempo: 90, pod: true, bots: 0, nivel: 'normal' }, pl: [], zoa: [], zn: 0, ate: 0 });
export function entra(g, nome, bot = false) { if (g.fase !== 'lobby') erro('Essa partida já começou.'); if (g.pl.length >= 4) erro('A sala está cheia (máximo de 4).'); g.pl.push({ nome: limpo(nome), bot, vit: 0 }); return g.pl.length - 1; }
export function config(g, me, c) { if (me !== 0) erro('Só quem criou a sala muda as regras.'); if (g.fase !== 'lobby') erro('A partida já começou.'); if (own(CURSO, c?.curso)) g.cfg.curso = c.curso; if ([60, 90, 150].includes(c?.tempo)) g.cfg.tempo = c.tempo; if ([0, 1, 2, 3].includes(c?.bots)) g.cfg.bots = c.bots; if (own(NIVEIS, c?.nivel)) g.cfg.nivel = c.nivel; if (typeof c?.pod === 'boolean') g.cfg.pod = c.pod; }
export function comeca(g, now) {
  if (g.fase !== 'lobby') erro('A partida já começou.'); if (g.pl.length + g.cfg.bots < 1) erro('Ninguém na sala.'); for (const n of ['Bot Zé', 'Bot Bia', 'Bot Tuta'].slice(0, g.cfg.bots)) if (g.pl.length < 4) entra(g, n, true);
  const t = CURSO[g.cfg.curso][1]; g.bs = BURACOS.map((_, i) => i).filter((i) => !t || BURACOS[i].tema === t); g.bi = -1; g.hist = g.pl.map(() => []); g.mao = g.pl.map(() => null); buraco(g, now);
}
function buraco(g, now) { const T = (x) => g.pl.map(() => x); g.bi++; g.fase = 'jogo'; g.ini = now + 3200; g.ate = g.ini + g.cfg.tempo * 1000; Object.assign(g, { tac: T(0), fora: T(0), pos: T(0).map(() => [...BURACOS[g.bs[g.bi]].tee]), tiro: T(null), ef: T(null), pegos: [] }); }
export const total = (g, i) => g.hist[i].reduce((a, b) => a + b, 0);
export const proximo = (g) => (g.fase === 'jogo' || g.fase === 'placar' ? g.ate : Infinity);
export function avanca(g, now) {
  if (proximo(g) > now) return false; if (g.fase === 'jogo') { g.pl.forEach((_, i) => g.hist[i].push(g.fora[i] === 1 ? g.tac[i] : MAXT)); g.fase = 'placar'; g.ate = now + 7000; return true; }
  if (g.bi + 1 < g.bs.length) buraco(g, now); else { g.fase = 'fim'; const m = Math.min(...g.pl.map((_, i) => total(g, i))); g.pl.forEach((p, i) => { if (total(g, i) === m) p.vit++; }); } return true;
}
export function age(g, eu, a, now) {
  if (a.t === 'zoa') { if (!ZOA[a.i]) erro('Reação inválida.'); g.zoa.push({ n: ++g.zn, p: eu, i: a.i }); g.zoa = g.zoa.slice(-6); return; }
  if (a.t === 'rev') { if (g.fase !== 'fim') erro('A partida ainda não acabou.'); if (eu !== 0) erro('Só quem criou a sala pode recomeçar.'); g.pl = g.pl.filter((p) => !p.bot); g.fase = 'lobby'; return; }
  if (g.fase !== 'jogo' || a.b !== g.bi) return; let i = eu; if (Number.isInteger(a.como)) { if (eu !== 0 || !g.pl[a.como]?.bot) erro('Jogada inválida.'); i = a.como; } // os bots rodam no aparelho de quem criou a sala
  if (a.t === 'tiro') { if (g.fora[i] || a.n !== g.tac[i] + 1 || !vet(a.p) || !vet(a.v) || !Number.isInteger(a.k0) || a.k0 < 0) return; g.tac[i] = a.n; const ef = g.ef[i] && a.ef === g.ef[i] ? g.ef[i] : null; g.tiro[i] = { n: a.n, k0: a.k0, p: a.p, v: a.v, ef }; if (ef) g.ef[i] = null; } // se o aparelho ainda não sabia do efeito, ele vale na próxima tacada
  else if (a.t === 'parou') {
    if (a.n !== g.tac[i] || !a.n || g.fora[i] || !vet(a.p)) return; g.pos[i] = a.p; if (a.dentro === true) g.fora[i] = 1; else if (a.n >= MAXT) g.fora[i] = 2;
    if (g.cfg.pod && Number.isInteger(a.pego) && a.pego >= 0 && !g.pegos.includes(i + '-' + a.pego)) { g.pegos.push(i + '-' + a.pego); if (!g.mao[i] && g.pl.length > 1) g.mao[i] = Object.keys(EF)[Math.floor(Math.random() * 4)]; }
    if (g.fora.every(Boolean)) g.ate = Math.min(g.ate, now + 2600);
  } else if (a.t === 'poder') { if (!g.mao[i] || !g.pl[a.alvo] || a.alvo === i || g.fora[a.alvo]) erro('Escolha um rival que ainda está jogando.'); g.ef[a.alvo] = g.mao[i]; g.ult = { n: (g.ult?.n || 0) + 1, de: i, em: a.alvo, id: g.mao[i] }; g.mao[i] = null; }
  else erro('Ação desconhecida.');
}
export function visao(g, me) { const o = JSON.parse(JSON.stringify(g)); o.me = me; return o; }
