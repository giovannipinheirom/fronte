// Regras da partida. O tempo avança quando alguém consulta a sala.
import { ARMA, MAPA, W, H, FPS, simula, podeArmar, caminho } from './fisica.js';
const erro = (m) => { const e = new Error(m); e.game = true; throw e; };
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const ZOA = ['😂', '😭', '🔥', '🤡', '👏', '😴'], MAXT = 8, FOLGA = 900;
export const NIVEIS = { facil: ['Fácil', 9], normal: ['Normal', 40], dificil: ['Difícil', 130] };
const limpo = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || 'Jogador';

export const nova = () => ({ v: 1, fase: 'lobby', cfg: { mapa: 'sorteio', rod: 5, tempo: 12, bots: 0, nivel: 'normal' }, pl: [], zoa: [], zn: 0, n: 0, ate: 0 });
export function entra(g, nome, bot = false) { if (g.fase !== 'lobby') erro('Essa partida já começou.'); if (g.pl.length >= 4) erro('A sala está cheia (máximo de 4).'); g.pl.push({ nome: limpo(nome), bot, vit: 0 }); return g.pl.length - 1; }
export function config(g, me, c) {
  if (me !== 0) erro('Só quem criou a sala muda as regras.'); if (g.fase !== 'lobby') erro('A partida já começou.');
  if (c?.mapa === 'sorteio' || own(MAPA, c?.mapa)) g.cfg.mapa = c.mapa; if ([3, 5, 7].includes(c?.rod)) g.cfg.rod = c.rod; if ([8, 12, 20].includes(c?.tempo)) g.cfg.tempo = c.tempo; if ([0, 1, 2, 3].includes(c?.bots)) g.cfg.bots = c.bots; if (own(NIVEIS, c?.nivel)) g.cfg.nivel = c.nivel;
}
export function comeca(g, now) {
  if (g.fase !== 'lobby') erro('A partida já começou.'); const nomes = ['Bot Zé', 'Bot Bia', 'Bot Tuta'];
  if (g.pl.length + g.cfg.bots < 2) erro('Espere um amigo entrar ou coloque um bot.');
  for (let i = 0; i < g.cfg.bots && g.pl.length < 4; i++) entra(g, nomes[i], true);
  const l = Object.keys(MAPA).filter((m) => m !== g.mapa), P = g.pl.length;
  Object.assign(g, { mapa: g.cfg.mapa === 'sorteio' ? l[Math.floor(Math.random() * l.length)] : g.cfg.mapa, rod: 0, arm: [], pts: Array(P).fill(0), hist: g.pl.map(() => []), sujo: Array(P).fill(0), trouxa: Array(P).fill(0), jog: null, k0: 0 });
  rodada(g, now + 1500);
}
const todos = (g, f) => g.pl.map((_, i) => f(i));
function rodada(g, now) { // cada um escolhe uma de três armadilhas
  g.rod++; g.fase = 'arma'; g.esc = todos(g, () => null); g.ok = todos(g, () => false); g.ate = now + 25000; g.bolas = saida(g); g.tac = todos(g, () => 0); g.fora = todos(g, () => false);
  const ids = Object.keys(ARMA); g.ops = todos(g, () => { const l = [...ids], o = []; while (o.length < 3) o.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return o; });
  g.pl.forEach((p, i) => { if (p.bot) { g.esc[i] = botArma(g, i); g.ok[i] = true; } });
}
const saida = (g) => { const [x, y] = MAPA[g.mapa].ini; return todos(g, (i) => [x, y + (i - (g.pl.length - 1) / 2) * 30]); };
function mira(g, now) { g.fase = 'mira'; g.n++; g.tiros = todos(g, () => null); g.ok = [...g.fora]; g.ate = now + g.cfg.tempo * 1000; g.pl.forEach((p, i) => { if (p.bot && !g.fora[i]) { g.tiros[i] = botTiro(g, i); g.ok[i] = true; } }); }
const prontos = (g) => g.ok?.every(Boolean);
export const proximo = (g) => (g.fase === 'arma' || g.fase === 'mira' ? (prontos(g) ? 0 : g.ate + FOLGA) : g.fase === 'anima' || g.fase === 'placar' ? g.ate : Infinity);
export const pontos = (t, unico) => (t ? 9 - t + (unico ? 2 : 0) : 0);
export function avanca(g, now) { // uma etapa por vez
  if (proximo(g) > now) return false;
  if (g.fase === 'arma') { g.novas = []; g.esc.forEach((a, i) => { if (a) { g.novas.push(g.arm.length); g.arm.push({ ...a, por: i }); } }); mira(g, now + (g.novas.length ? 2200 : 0)); }
  else if (g.fase === 'mira') {
    g.jog = { n: g.n, mapa: g.mapa, arm: g.arm, bolas: g.bolas.map((b, i) => (g.fora[i] ? null : b)), tiros: g.tiros, k0: g.k0 }; const r = simula(g.jog); g.jog.k = r.k; g.k0 = (g.k0 + r.k) % 1440;
    todos(g, (i) => { if (!g.fora[i]) g.tac[i]++; }); for (const b of r.b) { g.bolas[b.i] = [b.x, b.y]; if (b.dentro) g.fora[b.i] = true; }
    const ja = new Set(); for (const e of r.ev) if (e[0] === 'arm') { const d = g.arm[e[2]].por, c = e[1] + '-' + e[2]; if (ja.has(c)) continue; ja.add(c); if (d === e[1]) g.trouxa[d]++; else g.sujo[d]++; }
    g.fase = 'anima'; g.ate = now + (r.k / FPS) * 1000 + 700;
  } else if (g.fase === 'anima') {
    if (g.fora.some((f, i) => !f && g.tac[i] < MAXT)) { g.fora = g.fora.map((f, i) => f || g.tac[i] >= MAXT && (g.tac[i] = 0, true)); mira(g, now); return true; }
    g.fora.forEach((f, i) => { if (!f) g.tac[i] = 0; }); const v = g.tac.filter(Boolean), m = Math.min(...v), un = v.filter((x) => x === m).length === 1;
    g.tac.forEach((t, i) => { const p = pontos(t, un && t === m); g.pts[i] += p; g.hist[i].push([t, p]); }); g.fase = 'placar'; g.ate = now + 6000;
  } else if (g.rod >= g.cfg.rod) { g.fase = 'fim'; const m = Math.max(...g.pts); g.pl.forEach((p, i) => { if (g.pts[i] === m) p.vit++; }); } else rodada(g, now);
  return true;
}
export function age(g, me, a, now) {
  if (a.t === 'arma') {
    if (g.fase !== 'arma' || a.rod !== g.rod) erro('O tempo acabou.'); if (g.ok[me]) erro('Você já colocou.');
    if (a.pula !== true) { if (!g.ops[me].includes(a.id)) erro('Você não tem essa armadilha.'); const x = Math.round(a.x), y = Math.round(a.y); if (!Number.isFinite(x) || !Number.isFinite(y) || ![0, 1, 2, 3, 4, 5, 6, 7].includes(a.d)) erro('Posição inválida.'); const q = { id: a.id, x, y, d: a.d }, m = podeArmar(g.mapa, g.arm, q); if (m) erro(m); g.esc[me] = q; }
    g.ok[me] = true;
  } else if (a.t === 'tiro') {
    if (g.fase !== 'mira' || a.n !== g.n) erro('O tempo acabou.'); if (g.ok[me]) erro('Você já tacou.'); const v = a.v; if (!Array.isArray(v) || v.length !== 2 || !v.every(Number.isFinite)) erro('Tacada inválida.');
    const d = Math.sqrt(v[0] * v[0] + v[1] * v[1]), f = d > 1 ? 1 / d : 1; g.tiros[me] = [Math.round(v[0] * f * 1000) / 1000, Math.round(v[1] * f * 1000) / 1000]; if (a.ok === true) g.ok[me] = true;
  } else if (a.t === 'zoa') { if (!ZOA[a.i]) erro('Reação inválida.'); g.zoa.push({ n: ++g.zn, p: me, i: a.i }); g.zoa = g.zoa.slice(-6); return; }
  else if (a.t === 'rev') { if (g.fase !== 'fim') erro('A partida ainda não acabou.'); if (me !== 0) erro('Só quem criou a sala pode recomeçar.'); g.pl = g.pl.filter((p) => !p.bot); g.fase = 'lobby'; return; }
  else erro('Ação desconhecida.');
  if (prontos(g)) avanca(g, now);
}
export function visao(g, me) { // armadilha e tacada dos outros são segredo até todo mundo terminar
  const o = JSON.parse(JSON.stringify(g)); o.me = me; const so = (l) => l.map((x, i) => (i === me ? x : null));
  if (o.fase === 'arma') { o.esc = so(o.esc); o.ops = so(o.ops); } if (o.fase === 'mira') o.tiros = so(o.tiros); return o;
}

// ---------- bots ----------
function botArma(g, me) {
  const d = caminho(g.mapa), tot = d(...MAPA[g.mapa].ini); let best = null;
  for (let k = 0; k < 60; k++) { const id = g.ops[me][Math.floor(Math.random() * 3)], a = { id, x: Math.round(40 + Math.random() * (W - 80)), y: Math.round(40 + Math.random() * (H - 80)), d: Math.floor(Math.random() * 8) }; if (podeArmar(g.mapa, g.arm, a)) continue; const f = d(a.x, a.y) / tot, s = -Math.abs(f - 0.45) + Math.random() * 0.35; if (!best || s > best.s) best = { s, a }; }
  return best?.a || null;
}
function botTiro(g, me) {
  const d = caminho(g.mapa), p = g.bolas[me], fim = MAPA[g.mapa].fim, dx = fim[0] - p[0], dy = fim[1] - p[1], L = Math.sqrt(dx * dx + dy * dy) || 1; let best = null; const er = g.cfg.nivel === 'facil' ? 0.12 : g.cfg.nivel === 'normal' ? 0.03 : 0;
  for (let k = 0; k < NIVEIS[g.cfg.nivel][1]; k++) {
    let v; if (k < 4) { const f = Math.min(1, (L * (1 + k * 0.12) + 60) / 1640); v = [(dx / L) * f, (dy / L) * f]; } else { const a = Math.random() * 2 - 1, b = Math.random() * 2 - 1, m = Math.sqrt(a * a + b * b) || 1, f = 0.2 + Math.random() * 0.8; v = [(a / m) * f, (b / m) * f]; }
    const r = simula({ mapa: g.mapa, arm: g.arm, k0: g.k0, bolas: g.pl.map((_, i) => (i === me ? p : null)), tiros: g.pl.map((_, i) => (i === me ? v : null)) }).b[0], s = r.dentro ? -1000 : d(r.x, r.y); if (!best || s < best.s) best = { s, v };
  }
  return best.v.map((x) => Math.round(Math.max(-1, Math.min(1, x + (Math.random() - 0.5) * er)) * 1000) / 1000);
}
