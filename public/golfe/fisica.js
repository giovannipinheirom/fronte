// Física determinística: servidor e navegadores calculam exatamente a mesma jogada.
// Só usa + - * / e raiz quadrada, que dão o mesmo resultado em qualquer aparelho.
export const W = 1100, H = 680, RB = 13, RH = 23, FPS = 120, VMAX = 1800;
const Q = 0.7071067811865476;
export const DIR = [[1, 0], [Q, Q], [0, 1], [-Q, Q], [-1, 0], [-Q, -Q], [0, -1], [Q, -Q]];
const GIRO = [[1, 0]]; for (let i = 1; i < 360; i++) { const [c, s] = GIRO[i - 1]; GIRO.push([c * 0.9998476951563913 - s * 0.01745240643728351, c * 0.01745240643728351 + s * 0.9998476951563913]); }

export const ARMA = { // [nome, descrição, usa direção?]
  ventilador: ['Ventilador', 'Sopra as bolas na direção da seta.', true],
  cola: ['Cola', 'Poça grudenta: a bola quase para.', false],
  oleo: ['Óleo', 'A bola desliza sem perder velocidade.', false],
  trampolim: ['Trampolim', 'Bateu, voou para longe.', false],
  portal: ['Portal', 'Engole a bola e cospe na ponta da seta.', true],
  canhao: ['Canhão', 'Pega a bola e atira na direção da seta.', true],
  vaca: ['Vaca', 'Passeia de um lado para o outro e não sai da frente.', true],
  moinho: ['Moinho', 'As pás giram e rebatem tudo.', false],
  ima: ['Ímã', 'Puxa as bolas que passam perto.', false],
  falso: ['Buraco falso', 'Caiu, volta para o começo.', false],
  mina: ['Mina', 'Explode na primeira bola que encostar, a cada tacada.', false],
};
const PORTAL = 290, AR = { cola: 58, oleo: 74, trampolim: 27, vaca: 34, ima: 165, falso: 23, mina: 20, portal: 25, canhao: 27, moinho: 76 };
export const RAIO = AR;

// m = muros [x1,y1,x2,y2,raio]; a = água e s = areia: [x,y,r] ou [x,y,w,h]
export const MAPA = {
  quintal: { nome: 'Quintal', ini: [105, 585], fim: [990, 105], m: [[370, 680, 370, 290, 11], [720, 0, 720, 390, 11], [530, 540, 590, 540, 11]], a: [], s: [[545, 170, 75], [900, 470, 80]] },
  praia: { nome: 'Praia', ini: [100, 340], fim: [1000, 340], m: [[330, 180, 330, 300, 11], [330, 390, 330, 510, 11], [800, 240, 800, 440, 11]], a: [[560, 340, 118], [560, 0, 70], [560, 680, 70]], s: [[930, 130, 85], [930, 550, 85], [200, 110, 70]] },
  corredor: { nome: 'Corredor', ini: [100, 110], fim: [1000, 580], m: [[0, 222, 830, 222, 11], [270, 455, 1100, 455, 11]], a: [[1048, 338, 40]], s: [[560, 110, 60], [130, 580, 80]] },
  fliper: { nome: 'Fliperama', ini: [95, 340], fim: [1005, 340], m: [[300, 170, 300, 170, 32], [300, 510, 300, 510, 32], [460, 340, 460, 340, 38], [620, 180, 620, 180, 32], [620, 500, 620, 500, 32], [780, 340, 780, 340, 38], [890, 150, 940, 250, 10], [890, 530, 940, 430, 10]], a: [], s: [[460, 90, 55], [460, 590, 55]] },
  ilha: { nome: 'Ilha', ini: [100, 590], fim: [640, 330], m: [[250, 680, 250, 430, 11], [960, 120, 960, 300, 11]], a: [[460, 160, 50, 340], [510, 160, 60, 50], [715, 160, 115, 50], [780, 210, 50, 290], [510, 450, 50, 50], [720, 450, 60, 50]], s: [[300, 130, 85], [960, 560, 90]] },
};
const naArea = (l, x, y) => l.some((q) => (q.length === 3 ? (x - q[0]) * (x - q[0]) + (y - q[1]) * (y - q[1]) < q[2] * q[2] : x > q[0] && x < q[0] + q[2] && y > q[1] && y < q[1] + q[3]));
export const naAgua = (mp, x, y) => naArea(mp.a, x, y);
function perto(m, x, y) { const dx = m[2] - m[0], dy = m[3] - m[1], L = dx * dx + dy * dy; let t = L ? ((x - m[0]) * dx + (y - m[1]) * dy) / L : 0; if (t < 0) t = 0; else if (t > 1) t = 1; return [m[0] + dx * t, m[1] + dy * t]; }
const dist = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); };
const livre = (mp, x, y, f) => x > f && x < W - f && y > f && y < H - f && !mp.m.some((m) => { const p = perto(m, x, y); return dist(x, y, p[0], p[1]) < m[4] + f; });
export const saidaPortal = (a) => [a.x + DIR[a.d][0] * PORTAL, a.y + DIR[a.d][1] * PORTAL];
export function podeArmar(mapa, arm, a) { // devolve '' se pode, ou o motivo
  const mp = MAPA[mapa]; if (!livre(mp, a.x, a.y, 24)) return 'Muito perto de um muro.'; if (naAgua(mp, a.x, a.y)) return 'Na água não dá.';
  if (dist(a.x, a.y, ...mp.fim) < 88) return 'Muito perto do buraco.'; if (dist(a.x, a.y, ...mp.ini) < 105) return 'Muito perto da saída.';
  if (arm.some((b) => dist(a.x, a.y, b.x, b.y) < 64)) return 'Já tem uma armadilha aí.';
  if (a.id === 'portal') { const [x, y] = saidaPortal(a); if (!livre(mp, x, y, 20) || naAgua(mp, x, y)) return 'A saída do portal precisa de espaço livre.'; }
  return '';
}
export function vacaEm(a, k) { const c = k % 480, f = c < 120 ? c : c < 360 ? 240 - c : c - 480, s = c < 120 || c >= 360 ? 1 : -1; return [a.x + DIR[a.d][0] * f * 0.75, a.y + DIR[a.d][1] * f * 0.75, s]; }
export const pasEm = (k) => { const [c, s] = GIRO[k % 360]; return [[c, s], [-s, c], [-c, -s], [s, -c]]; };

// j = { mapa, arm, bolas: [[x,y] ou null], tiros: [[dx,dy] ou null], k0 }
export function criar(j) {
  const b = j.bolas.map((p, i) => (p ? { i, x: p[0], y: p[1], ox: p[0], oy: p[1], vx: (j.tiros[i]?.[0] || 0) * VMAX, vy: (j.tiros[i]?.[1] || 0) * VMAX, cd: 0, dentro: false, toc: -1 } : null)).filter(Boolean);
  return { b, mp: MAPA[j.mapa], arm: j.arm, k0: j.k0, k: 0, par: 0, minas: {}, hits: [], ev: [] };
}
function rebate(s, q, x, y, R, e, svx = 0, svy = 0) { // colisão da bola com um ponto (muro, pá, vaca)
  const dx = q.x - x, dy = q.y - y, d2 = dx * dx + dy * dy; if (d2 >= R * R) return false;
  const d = Math.sqrt(d2) || 0.001, nx = d2 ? dx / d : 1, ny = d2 ? dy / d : 0; q.x = x + nx * R; q.y = y + ny * R; const v = (q.vx - svx) * nx + (q.vy - svy) * ny;
  if (v < 0) { q.vx -= (1 + e) * v * nx; q.vy -= (1 + e) * v * ny; if (v < -40) s.hits.push([x + nx * (R - RB), y + ny * (R - RB), -v]); } return true;
}
const caiu = (s, q, i) => s.ev.push(['arm', q.i, i]);
export function passo(s) { // devolve false quando todas as bolas pararam
  const dt = 1 / FPS, mp = s.mp, kt = s.k0 + s.k; s.hits = []; s.k++; let mexe = false; const vento = s.k < 540;
  for (const q of s.b) {
    if (q.dentro) continue; let at = 0.95, seco = 65, na = -1; if (naArea(mp.s, q.x, q.y)) { at = 3.6; seco = 190; }
    for (let i = 0; i < s.arm.length; i++) {
      const a = s.arm[i], dx = a.x - q.x, dy = a.y - q.y, d2 = dx * dx + dy * dy, D = DIR[a.d];
      if (a.id === 'cola') { if (d2 < AR.cola * AR.cola) { at = 9; seco = 320; na = i; } }
      else if (a.id === 'oleo') { if (d2 < AR.oleo * AR.oleo) { at = 0; seco = 6; na = i; } }
      else if (a.id === 'ventilador') { const l = -(dx * D[0] + dy * D[1]), t = -(-dx * D[1] + dy * D[0]); if (vento && l > 0 && l < 270 && t < 58 && t > -58) { const f = 1150 * (1 - l / 360) * dt; q.vx += D[0] * f; q.vy += D[1] * f; na = i; } }
      else if (a.id === 'ima') { if (vento && d2 < AR.ima * AR.ima && d2 > 60) { const d = Math.sqrt(d2), f = 1300 * (1 - d / 190) * dt; q.vx += (dx / d) * f; q.vy += (dy / d) * f; na = i; } }
      else if (a.id === 'mina') { const R = AR.mina + RB; if (!s.minas[i] && d2 < R * R) { s.minas[i] = true; s.hits.push([a.x, a.y, 9999]); caiu(s, q, i); for (const o of s.b) { if (o.dentro) continue; let ex = o.x - a.x, ey = o.y - a.y, e = Math.sqrt(ex * ex + ey * ey); if (e > 190) continue; if (e < 1) { ex = 1; ey = 0; e = 1; } const f = 1500 * (1 - e / 260); o.vx = o.vx * 0.3 + (ex / e) * f; o.vy = o.vy * 0.3 + (ey / e) * f; } } }
      else if (s.k > q.cd && (a.id === 'portal' || a.id === 'canhao' || a.id === 'falso')) {
        if (d2 >= AR[a.id] * AR[a.id]) continue; caiu(s, q, i); s.hits.push([a.x, a.y, a.id === 'canhao' ? 8888 : 7777]);
        if (a.id === 'portal') { [q.x, q.y] = saidaPortal(a); q.cd = s.k + 25; s.hits.push([q.x, q.y, 7777]); }
        else if (a.id === 'canhao') { q.x = a.x; q.y = a.y; q.vx = D[0] * 1350; q.vy = D[1] * 1350; q.cd = s.k + 45; }
        else { q.x = mp.ini[0]; q.y = mp.ini[1] + (q.i - 1.5) * 28; q.vx = q.vy = 0; q.cd = s.k + 20; }
      }
    }
    if (na !== q.toc) { if (na >= 0) caiu(s, q, na); q.toc = na; }
    const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy);
    if (v > 0) { let u = Math.min(2300, v * (1 - at * dt) - seco * dt); if (u < 7) u = 0; q.vx *= u / v; q.vy *= u / v; if (u) mexe = true; }
    q.x += q.vx * dt; q.y += q.vy * dt;
  }
  for (let i = 0; i < s.b.length; i++) for (let j = i + 1; j < s.b.length; j++) { // bola com bola
    const a = s.b[i], b = s.b[j]; if (a.dentro || b.dentro) continue; const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, R = RB * 2; if (d2 >= R * R) continue;
    const d = Math.sqrt(d2) || 0.001, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : 1, p = (R - d) / 2; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (v > 0) { const J = v * 0.96; a.vx -= J * nx; a.vy -= J * ny; b.vx += J * nx; b.vy += J * ny; if (v > 40) s.hits.push([(a.x + b.x) / 2, (a.y + b.y) / 2, v]); if (v > 250) s.ev.push(['bola', a.i, b.i]); }
  }
  const pas = pasEm(kt);
  for (const q of s.b) {
    if (q.dentro) continue;
    for (let i = 0; i < s.arm.length; i++) {
      const a = s.arm[i];
      if (a.id === 'trampolim') { if (rebate(s, q, a.x, a.y, AR.trampolim + RB, 1.0)) { const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy) || 1, u = Math.min(1700, v * 1.15 + 420); q.vx *= u / v; q.vy *= u / v; caiu(s, q, i); } }
      else if (a.id === 'vaca') { const [x, y, sg] = vacaEm(a, kt); if (rebate(s, q, x, y, AR.vaca + RB, 0.7, DIR[a.d][0] * 90 * sg, DIR[a.d][1] * 90 * sg)) caiu(s, q, i); }
      else if (a.id === 'moinho') { rebate(s, q, a.x, a.y, 13 + RB, 0.8); for (const [c, n] of pas) { const p = perto([a.x, a.y, a.x + c * AR.moinho, a.y + n * AR.moinho], q.x, q.y); if (rebate(s, q, p[0], p[1], 6 + RB, 0.8, -(p[1] - a.y) * 2.09, (p[0] - a.x) * 2.09)) { caiu(s, q, i); break; } } }
    }
    for (const m of mp.m) { const p = perto(m, q.x, q.y); rebate(s, q, p[0], p[1], m[4] + RB, 0.78); }
    const e = 0.78, bt = (v) => { if (v > 40 || v < -40) s.hits.push([q.x, q.y, v < 0 ? -v : v]); };
    if (q.x < RB) { q.x = RB; if (q.vx < 0) { bt(q.vx); q.vx *= -e; } } else if (q.x > W - RB) { q.x = W - RB; if (q.vx > 0) { bt(q.vx); q.vx *= -e; } }
    if (q.y < RB) { q.y = RB; if (q.vy < 0) { bt(q.vy); q.vy *= -e; } } else if (q.y > H - RB) { q.y = H - RB; if (q.vy > 0) { bt(q.vy); q.vy *= -e; } }
    if (naAgua(mp, q.x, q.y)) { s.hits.push([q.x, q.y, 6666]); s.ev.push(['agua', q.i]); q.x = q.ox; q.y = q.oy; q.vx = q.vy = 0; continue; }
    const dx = mp.fim[0] - q.x, dy = mp.fim[1] - q.y, d2 = dx * dx + dy * dy, v2 = q.vx * q.vx + q.vy * q.vy;
    if (d2 < RH * RH) { if (v2 < 820 * 820) { q.dentro = true; q.x = mp.fim[0]; q.y = mp.fim[1]; s.hits.push([q.x, q.y, 5555]); s.ev.push(['buraco', q.i]); } else { q.vx += dx * 9 * dt * 10; q.vy += dy * 9 * dt * 10; } }
  }
  s.par = mexe ? 0 : s.par + 1;
  return s.b.some((q) => !q.dentro) && s.par < 12 && s.k < 1300;
}
export function simula(j) { const s = criar(j); while (passo(s)); return { k: s.k, ev: s.ev, b: s.b.map((q) => ({ i: q.i, x: q.x, y: q.y, dentro: q.dentro })) }; }

// ---------- caminho até o buraco (usado pelos bots) ----------
const C = 20, NX = W / C, NY = H / C, mapas = {};
export function caminho(id) {
  if (mapas[id]) return mapas[id]; const mp = MAPA[id], d = new Float64Array(NX * NY).fill(1e6), ok = (i, j) => { const x = i * C + 10, y = j * C + 10; return livre(mp, x, y, RB) && !naAgua(mp, x, y); }, ini = Math.floor(mp.fim[1] / C) * NX + Math.floor(mp.fim[0] / C);
  d[ini] = 0; const f = [ini]; // relaxação simples: o mapa é pequeno
  while (f.length) { const c = f.shift(), i = c % NX, j = (c - i) / NX; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = i + a, y = j + b; if ((!a && !b) || x < 0 || y < 0 || x >= NX || y >= NY || !ok(x, y)) continue; const n = y * NX + x, w = d[c] + (a && b ? 28.3 : 20); if (w < d[n] - 0.01) { d[n] = w; f.push(n); } } }
  return (mapas[id] = (x, y) => { let m = 1e6; const i = Math.floor(x / C), j = Math.floor(y / C); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < NX && v < NY) m = Math.min(m, d[v * NX + u] + (a || b ? 20 : 0)); } return m; });
}
