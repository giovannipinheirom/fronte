// Física do golfe: esfera contra caixas orientadas, 240 passos por segundo.
import { BURACOS } from './curso.js';
export const RB = 0.5, RH = 1, FPS = 240, VMAX = 46, G = 38, FUNDO = -9;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], T2 = Math.PI * 2;
// Onde está uma peça móvel no passo k, e a velocidade dela num ponto
export function pose(s, k) {
  const m = s.mov; if (!m) return s; const x = ((k + m.fase) % m.per) / m.per;
  if (m.t === 'vai') { const o = Math.sin(x * T2) * m.a, v = Math.cos(x * T2) * m.a * (T2 / m.per) * FPS; return { ...s, c: [s.c[0] + m.e[0] * o, s.c[1] + m.e[1] * o, s.c[2] + m.e[2] * o], vel: [m.e[0] * v, m.e[1] * v, m.e[2] * v] }; }
  const c = Math.cos(x * T2), n = Math.sin(x * T2), w = (T2 / m.per) * FPS, mix = (a, b, p, q) => [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
  return m.eixo === 'y' ? { ...s, r: mix(s.r, s.f, c, n), f: mix(s.f, s.r, c, -n), giro: [s.u, -w] } : { ...s, r: mix(s.r, s.u, c, n), u: mix(s.u, s.r, c, -n), giro: [s.f, -w] };
}
const caixa = new Map(); // limites de cada peça fixa, para testar só o que está perto
function perto(s, p) { if (s.mov || s.zona) return true; let b = caixa.get(s); if (!b) { b = s.cil ? [s.cil + 1, s.hy + 1, s.cil + 1] : [0, 1, 2].map((i) => Math.abs(s.r[i]) * s.h[0] + Math.abs(s.u[i]) * s.h[1] + Math.abs(s.f[i]) * s.h[2] + 1); caixa.set(s, b); } return Math.abs(p[0] - s.c[0]) < b[0] && Math.abs(p[1] - s.c[1]) < b[1] && Math.abs(p[2] - s.c[2]) < b[2]; }
export const EF = { mel: ['Mel', 'A próxima tacada do rival sai grudenta.'], gelo: ['Gelo', 'A bola do rival não para de deslizar.'], pena: ['Bola pesada', 'A próxima tacada do rival sai fraca.'], cubo: ['Cubo', 'A bola do rival vira um cubo e rola torto.'] };

export const nova = (b, p, v, k0, ef = null) => ({ b, p: [...p], v: ef === 'pena' ? v.map((x) => x * 0.55) : [...v], de: [...p], k: 0, k0, ef, par: 0, ar: 0, chao: false, dentro: false, caiu: false, hits: [], pego: -1 });
export function passo(q) { // devolve false quando a bola parou, caiu ou entrou
  const H = BURACOS[q.b], dt = 1 / FPS, { p, v } = q; q.hits.length = 0; q.k++; q.ar++; v[1] -= G * dt; for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
  let atr = null, cs = [];
  for (const s0 of H.s) { if (!perto(s0, p)) continue; const c = toca(pose(s0, q.k0 + q.k), p); if (c) cs.push(c); }
  cs.sort((a, b) => b.prof - a.prof);
  for (let c of cs) { // o contato mais fundo primeiro; os outros são refeitos com a posição já corrigida
    if (c !== cs[0]) { c = toca(c.s, p); if (!c) continue; } const { n, s } = c;
    if (s.zona) { const f = s.forca * dt; for (let i = 0; i < 3; i++) v[i] += s.f[i] * f; if (q.k % 14 === 0) q.hits.push(['acelera', ...p, 1]); continue; }
    for (let i = 0; i < 3; i++) p[i] += n[i] * c.prof; let w = [0, 0, 0]; if (s.vel) w = s.vel; else if (s.giro) { const [e, o] = s.giro, r = [c.q[0] - s.c[0], c.q[1] - s.c[1], c.q[2] - s.c[2]]; w = [(e[1] * r[2] - e[2] * r[1]) * o, (e[2] * r[0] - e[0] * r[2]) * o, (e[0] * r[1] - e[1] * r[0]) * o]; }
    const vn = (v[0] - w[0]) * n[0] + (v[1] - w[1]) * n[1] + (v[2] - w[2]) * n[2];
    if (n[1] > 0.45 || s.k === 'loop') { q.ar = 0; atr = s.k; }
    if (s.giro3) { const vf = dot(v, s.f), e = (vf * s.giro3 - dot(v, s.r)) * Math.min(1, dt * 14); for (let i = 0; i < 3; i++) v[i] += s.r[i] * e; } // o anel guia a bola para o lado certo
    if (vn < 0) { let e = n[1] > 0.45 || s.k === 'loop' ? (vn < -4 ? 0.36 : 0) : s.mole ? 0.1 : 0.72; if (s.k === 'mola') e = 0.9; for (let i = 0; i < 3; i++) v[i] -= (1 + e) * vn * n[i]; if (s.k === 'mola') { for (let i = 0; i < 3; i += 2) v[i] += n[i] * 9; } if (vn < -2.5) q.hits.push([s.k, ...c.q, -vn]); }
  }
  const s2 = dot(v, v), sp = Math.sqrt(s2);
  if (atr) { let a = atr === 'gelo' ? 0.7 : atr === 'loop' ? 1 : 4.6, k = atr === 'gelo' ? 0.05 : atr === 'loop' ? 0.05 : 0.42; if (q.ef === 'mel') { a *= 3; k *= 3; } else if (q.ef === 'gelo') { a *= 0.25; k *= 0.3; } else if (q.ef === 'cubo') { a *= 1.7; if (sp > 3 && q.k % 26 === 0) { const g = Math.sin(q.k0 + q.k * 1.7) * 0.16; const x = v[0], z = v[2]; v[0] = x - z * g; v[2] = z + x * g; v[1] += sp * 0.07; } } const m = Math.max(0, sp - (a + k * sp) * dt) / (sp || 1); v[0] *= m; v[1] *= m; v[2] *= m; }
  const d = [H.buraco[0] - p[0], H.buraco[2] - p[2]], r2 = d[0] * d[0] + d[1] * d[1], dy = p[1] - RB - H.buraco[1];
  if (r2 < RH * RH && dy > -0.4 && dy < 0.35) { if (sp < 17) { q.dentro = true; p[0] = H.buraco[0]; p[2] = H.buraco[2]; q.hits.push(['buraco', ...p, 1]); return false; } v[0] += d[0] * 60 * dt; v[2] += d[1] * 60 * dt; }
  if (q.pego < 0) for (let i = 0; i < H.poder.length; i++) { const o = H.poder[i]; if ((o[0] - p[0]) ** 2 + (o[1] - p[1]) ** 2 + (o[2] - p[2]) ** 2 < 2.6) { q.pego = i; q.hits.push(['poder', ...o, 1]); } }
  if (p[1] < H.min - 5) { q.caiu = true; q.hits.push(['agua', ...p, 1]); return false; }
  q.par = atr && sp < 0.42 ? q.par + 1 : 0; return q.par < 40 && q.k < FPS * 16;
}
function toca(s, p) { // contato da bola com uma peça: { n: normal, prof: quanto entrou, q: ponto }
  const d = [p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]];
  if (s.zona) { const x = dot(d, s.r), z = dot(d, s.f); return Math.abs(x) < s.zona[0] && Math.abs(z) < s.zona[1] && d[1] > 0 && d[1] < 0.9 ? { s, n: [0, 1, 0], prof: 0 } : null; }
  if (s.cil) { if (Math.abs(d[1]) > s.hy + RB) return null; const r = Math.sqrt(d[0] * d[0] + d[2] * d[2]) || 1e-4, pr = s.cil + RB - r; return pr > 0 ? { s, n: [d[0] / r, 0, d[2] / r], prof: pr, q: [s.c[0] + (d[0] / r) * s.cil, p[1], s.c[2] + (d[2] / r) * s.cil] } : null; }
  const A = [s.r, s.u, s.f], l = A.map((a) => dot(d, a)), c = l.map((x, i) => Math.max(-s.h[i], Math.min(s.h[i], x))), e = l.map((x, i) => x - c[i]), q2 = e[0] * e[0] + e[1] * e[1] + e[2] * e[2]; if (q2 >= RB * RB) return null;
  let n, pr; if (q2 > 1e-10) { const q = Math.sqrt(q2); n = e.map((x) => x / q); pr = RB - q; } else { let k = 0, m = 1e9; for (let i = 0; i < 3; i++) { const o = s.h[i] - Math.abs(l[i]); if (o < m) { m = o; k = i; } } n = [0, 0, 0]; n[k] = l[k] < 0 ? -1 : 1; pr = m + RB; }
  return { s, prof: pr, n: [0, 1, 2].map((i) => A[0][i] * n[0] + A[1][i] * n[1] + A[2][i] * n[2]), q: [0, 1, 2].map((i) => s.c[i] + A[0][i] * c[0] + A[1][i] * c[1] + A[2][i] * c[2]) };
}
for (const H of BURACOS) { H.min = Math.min(...H.s.filter((s) => s.h).map((s) => s.c[1])); H.comp = [0]; for (let i = 1; i < H.via.length; i++) { const a = H.via[i - 1], b = H.via[i]; H.comp.push(H.comp[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } }
export function falta(b, p) { // distância até o buraco pelo caminho da pista
  const H = BURACOS[b], n = H.via.length; let m = 1e9; for (let i = 1; i < n; i++) { const a = H.via[i - 1], c = H.via[i], d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = dot(d, d) || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - RB - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / L)), e = Math.hypot(p[0] - a[0] - d[0] * t, (p[1] - RB - a[1] - d[1] * t) * 2, p[2] - a[2] - d[2] * t), v = H.comp[n - 1] - (H.comp[i - 1] + t * Math.sqrt(L)) + e * 2.2; if (v < m) m = v; } return m;
}
export function* pensa(b, p, k0, tent, ef) { // bot: testa tacadas e fica com a melhor
  let best = null; const H = BURACOS[b], d0 = Math.atan2(H.buraco[2] - p[2], H.buraco[0] - p[0]); let prox = H.via.findIndex((_, i) => H.comp[H.via.length - 1] - H.comp[i] < falta(b, p) - 1.5); if (prox < 0) prox = H.via.length - 1; const a0 = Math.atan2(H.via[prox][2] - p[2], H.via[prox][0] - p[0]);
  for (let i = 0; i < tent; i++) { const r = Math.random(), a = r < 0.25 ? d0 + (Math.random() - 0.5) * 0.25 : r < 0.7 ? a0 + (Math.random() - 0.5) * 0.5 : Math.random() * 6.2832, f = 0.12 + Math.random() * 0.88, v = [Math.cos(a) * f * VMAX, 0, Math.sin(a) * f * VMAX], q = nova(b, p, v, k0, ef); while (passo(q)); const s = q.dentro ? -100 : q.caiu ? falta(b, p) + 6 : falta(b, q.p); if (!best || s < best.s) best = { s, v }; yield best; }
}
