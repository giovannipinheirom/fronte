// Física determinística: servidor e navegadores calculam exatamente a mesma jogada.
// Só usa + - * / e raiz quadrada, que dão o mesmo resultado em qualquer aparelho.
export const W = 1160, H = 690, RP = 36, RB = 21, FPS = 120, VMAX = 1680, TRAVE = 9, N = 4, RI = 24;
export const PODER = {
  turbo: ['Turbo', 'Suas tampinhas saem 50% mais fortes.'],
  gigante: ['Gigante', 'Suas tampinhas crescem e ficam pesadas.'],
  muro: ['Muro', 'Fecha o seu gol nesta jogada.'],
  golzao: ['Golzão', 'O gol do rival fica escancarado.'],
  bomba: ['Bomba', 'Sua tampinha da frente explode na primeira batida.'],
  ladeira: ['Ladeira', 'A rua desce para o gol do rival.'],
  ima: ['Ímã', 'A bola é puxada pelas suas tampinhas.'],
  bolao: ['Bolão', 'A bola fica enorme e pesada.'],
  bolinha: ['Bolinha', 'A bola fica minúscula e muito rápida.'],
  gelo: ['Gelo', 'Todo mundo escorrega.'],
  mola: ['Mola', 'Bateu, voltou com mais força.'],
  furacao: ['Furacão', 'Um redemoinho no meio gira tudo.'],
};
export const FORMA = {
  losango: ['Losango', [[128, 345], [313, 172], [313, 518], [452, 345]]],
  quadrado: ['Quadrado', [[174, 230], [174, 460], [406, 218], [406, 471]]],
  onibus: ['Ônibus', [[104, 247], [104, 345], [104, 443], [418, 345]]],
  blitz: ['Blitz', [[151, 345], [452, 184], [476, 345], [452, 506]]],
  flecha: ['Flecha', [[116, 345], [267, 345], [418, 247], [418, 443]]],
};
export const CONES = [[W / 2, 120], [W / 2, H - 120]], RC = 26;
export const saida = (fa, fb) => [...FORMA[fa][1], ...FORMA[fb][1].map(([x, y]) => [W - x, H - y]), [W / 2, H / 2]].map((p) => [...p]);
// pod = [poder do time 0 ou null, poder do time 1 ou null]
const tem = (pod, id) => pod[0] === id || pod[1] === id;
export const raioP = (pod, t) => (pod[t] === 'gigante' ? 54 : RP);
export const raioB = (pod) => { const g = tem(pod, 'bolao'), p = tem(pod, 'bolinha'); return g === p ? RB : g ? 46 : 12; };
export const meioGol = (pod, t, seca) => (pod[t] === 'muro' ? 0 : Math.min(280, 112 + (pod[1 - t] === 'golzao' ? 85 : 0) + Math.max(0, seca - 5) * 16));

// Atributos do Confronto (nível 0 a 5) e o que cada nível muda na física
export const ATR = { f: ['Força', 'Sai mais rápido (+5% por nível).'], p: ['Peso', 'Empurra mais e é menos empurrada (+12% por nível).'], c: ['Chute', 'A bola sai mais forte quando bate nela.'] };
export const NIVEL = 5;
// j.tm = atributos dos dois times ([{f,p,c} x4] x2) ou null
// Lances contados: gol, ass(istência), def(esa), pan(cada), pod(er), con(tra)
// j = { pos, aims, pod, seca, itens: [[x,y,id]], cones }. aims em fração da força máxima
export function criar(j) {
  const pod = j.pod, rb = raioB(pod);
  const b = j.pos.map(([x, y], i) => {
    const t = i < N ? 0 : i < 2 * N ? 1 : -1, r = t < 0 ? rb : raioP(pod, t), a = t < 0 ? null : j.aims[t]?.[i - t * N], f = VMAX * (t >= 0 && pod[t] === 'turbo' ? 1.5 : 1), at = t < 0 ? null : j.tm?.[t]?.[i - t * N], F = f * (1 + 0.05 * (at?.f || 0));
    return { x, y, vx: a ? a[0] * F : 0, vy: a ? a[1] * F : 0, r, m: t < 0 ? (rb > RB ? 3 : rb < RB ? 0.5 : 1) : (r > RP ? 6 : 3) * (1 + 0.12 * (at?.p || 0)), c: at?.c || 0, t, i };
  });
  const bomba = [0, 1].map((t) => { if (pod[t] !== 'bomba') return -1; let q = -1, d = 1e9; for (let i = t * N; i < t * N + N; i++) { const dx = b[i].x - b[2 * N].x, dy = b[i].y - b[2 * N].y, e = dx * dx + dy * dy; if (e < d) { d = e; q = i; } } return q; });
  return { b, pod, g: [meioGol(pod, 0, j.seca), meioGol(pod, 1, j.seca)], cones: j.cones, itens: j.itens.map((x) => [...x]), pegou: [], ev: [], k: 0, gol: -1, toque: -1, antes: -1, desvio: -1, bomba, hits: [], fimEm: 0 };
}
function bate(s, a, b, e) {
  const dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= R * R) return;
  const d = Math.sqrt(d2) || 0.001, nx = d2 ? dx / d : 1, ny = d2 ? dy / d : 0, M = a.m + b.m, p = R - d;
  a.x -= (nx * p * b.m) / M; a.y -= (ny * p * b.m) / M; b.x += (nx * p * a.m) / M; b.y += (ny * p * a.m) / M;
  if (b.t < 0) {
    if (s.toque !== a.i) { s.antes = s.toque; s.toque = a.i; }
    s.desvio = -1;
    const S = a.t === 0 ? -1 : 1, X = a.t === 0 ? 0 : W; // defesa: a bola ia entrar no gol desta tampinha
    if (s.gol < 0 && b.vx * S > 260 && a.x * S > (W / 2) * S && s.g[a.t] > 0) { const y = b.y + (b.vy * (X - b.x)) / b.vx - H / 2; if (y < s.g[a.t] && y > -s.g[a.t]) { lance(s, 'def', a.i, 1); if (s.antes >= 0 && (s.antes < N ? 0 : 1) !== a.t) s.desvio = s.antes; } }
    e += 0.1 * a.c;
  }
  const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v <= 0) return;
  const J = ((1 + e) * v * a.m * b.m) / M; a.vx -= (J / a.m) * nx; a.vy -= (J / a.m) * ny; b.vx += (J / b.m) * nx; b.vy += (J / b.m) * ny;
  s.hits.push([(a.x + b.x) / 2, (a.y + b.y) / 2, v]);
  if (a.t >= 0 && b.t >= 0 && a.t !== b.t && v > 650) lance(s, 'pan', a.vx * a.vx + a.vy * a.vy > b.vx * b.vx + b.vy * b.vy ? b.i : a.i, 2);
  for (const t of [0, 1]) if (s.bomba[t] >= 0 && (a.i === s.bomba[t] || b.i === s.bomba[t])) explode(s, t);
}
function lance(s, k, i, max) { let n = 0; for (const e of s.ev) if (e[0] === k && e[1] === i) n++; if (n < max) s.ev.push([k, i]); }
function explode(s, t) {
  const o = s.b[s.bomba[t]]; s.bomba[t] = -1; s.hits.push([o.x, o.y, 9999]);
  for (const q of s.b) { if (q === o) continue; const dx = q.x - o.x, dy = q.y - o.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d > 420) continue; const f = (1500 * (1 - d / 420)) / (q.t < 0 ? 0.8 : 1.4); q.vx += (dx / d) * f; q.vy += (dy / d) * f; }
}
function fixo(s, q, x, y, r, e) { // trave ou cone
  const dx = q.x - x, dy = q.y - y, R = q.r + r, d2 = dx * dx + dy * dy; if (d2 >= R * R) return;
  const d = Math.sqrt(d2) || 0.001, nx = d2 ? dx / d : 1, ny = d2 ? dy / d : 0, v = q.vx * nx + q.vy * ny; q.x = x + nx * R; q.y = y + ny * R;
  if (v < 0) { q.vx -= (1 + e) * v * nx; q.vy -= (1 + e) * v * ny; s.hits.push([x, y, -v]); }
}
export function passo(s) { // devolve false quando a jogada acaba
  const dt = 1 / FPS, P = s.pod, gelo = tem(P, 'gelo'), mola = tem(P, 'mola'), at = gelo ? 0.35 : 1.25, seco = gelo ? 20 : 75; s.hits = []; s.k++;
  let mexe = false; const forca = s.k < 400; // as forças param, para a jogada terminar
  for (const q of s.b) {
    if (forca && tem(P, 'furacao')) { const dx = q.x - W / 2, dy = q.y - H / 2, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < 320) { const f = (q.t < 0 ? 900 : 420) * dt; q.vx += (-dy / d) * f - (dx / d) * f * 0.5; q.vy += (dx / d) * f - (dy / d) * f * 0.5; } }
    if (forca && q.t < 0) for (const t of [0, 1]) {
      if (P[t] === 'ladeira') q.vx += (t === 0 ? 260 : -260) * dt;
      if (P[t] === 'ima') for (let i = t * N; i < t * N + N; i++) { const p = s.b[i], dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < 300) { const f = 900 * (1 - d / 300) * dt; q.vx += (dx / d) * f; q.vy += (dy / d) * f; } }
    }
    const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy);
    if (v > 0) { let u = Math.min(2500, v * (1 - at * dt) - seco * dt); if (u < 6) u = 0; q.vx *= u / v; q.vy *= u / v; if (u) mexe = true; }
    q.x += q.vx * dt; q.y += q.vy * dt;
  }
  const e = mola ? 1.3 : 0.88, ew = mola ? 1.2 : 0.8;
  for (let i = 0; i < s.b.length; i++) for (let j = i + 1; j < s.b.length; j++) bate(s, s.b[i], s.b[j], e);
  for (const q of s.b) {
    const L = q.x < W / 2 ? 0 : 1, na = q.t < 0 && s.g[L] > 0 && Math.abs(q.y - H / 2) < s.g[L], wall = (v) => s.hits.push([q.x, q.y, v < 0 ? -v : v]);
    if (q.t < 0 && s.g[L]) for (const S of [-1, 1]) fixo(s, q, L * W, H / 2 + S * s.g[L], TRAVE, ew);
    if (s.cones) for (const c of CONES) fixo(s, q, c[0], c[1], RC, 1.15);
    if (q.y < q.r) { q.y = q.r; if (q.vy < 0) { wall(q.vy); q.vy *= -ew; } } else if (q.y > H - q.r) { q.y = H - q.r; if (q.vy > 0) { wall(q.vy); q.vy *= -ew; } }
    if (q.t >= 0 || (!na && s.gol < 0)) { if (q.x < q.r) { q.x = q.r; if (q.vx < 0) { wall(q.vx); q.vx *= -ew; } } else if (q.x > W - q.r) { q.x = W - q.r; if (q.vx > 0) { wall(q.vx); q.vx *= -ew; } } }
    if (q.t < 0) {
      if (s.gol < 0 && (q.x < -q.r * 0.4 || q.x > W + q.r * 0.4)) { s.gol = q.x < 0 ? 1 : 0; s.fimEm = s.k + 80;
        if (s.desvio >= 0) { const d = s.toque; s.ev = s.ev.filter((e) => e[0] !== 'def' || e[1] !== d); s.antes = -1; s.toque = s.desvio; } // desviou na defesa: o gol é de quem chutou
        if (s.toque >= 0) { const T = s.toque < N ? 0 : 1; if (T !== s.gol) lance(s, 'con', s.toque, 1); else { lance(s, 'gol', s.toque, 1); if (s.antes >= 0 && (s.antes < N ? 0 : 1) === T) lance(s, 'ass', s.antes, 1); } } }
      if (q.x < -60 + q.r * 0.5) { q.x = -60 + q.r * 0.5; q.vx *= -0.3; } if (q.x > W + 60 - q.r * 0.5) { q.x = W + 60 - q.r * 0.5; q.vx *= -0.3; }
    } else s.itens = s.itens.filter((it) => { const dx = it[0] - q.x, dy = it[1] - q.y, R = q.r + RI; if (dx * dx + dy * dy >= R * R) return true; s.pegou.push([q.t, it[2]]); lance(s, 'pod', q.i, 9); s.hits.push([it[0], it[1], -1]); return false; });
  }
  if (s.fimEm && s.k >= s.fimEm) return false;
  return (mexe || (s.k < 200 && ['ladeira', 'furacao', 'ima'].some((x) => tem(P, x)))) && s.k < 1080;
}
export function simula(j) {
  const s = criar(j); while (passo(s));
  return { gol: s.gol, k: s.k, pos: s.b.map((q) => [q.x, q.y]), itens: s.itens, pegou: s.pegou, ev: s.ev, contra: s.gol >= 0 && s.toque >= 0 && (s.toque < N ? 0 : 1) !== s.gol };
}
