import * as F from './fisica.js';
import * as R from './regras.js';
import { criar3d } from './cena3d.js';
const { W, H, N } = F, $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ls = { get: (k) => { try { return JSON.parse(localStorage.getItem('peteleco:' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('peteleco:' + k, JSON.stringify(v)); } catch {} } };
const COR = ['#ffb51f', '#25c2b4'], TINTA = '#22252d', GIZ = '#f3efe4';

let G = null, modo = null, raw = null, net = { sala: '', tok: '', v: 0, timer: 0, falhas: 0 }, desl = 0, rttMin = 1e9;
let anim = null, replay = null, jogado = 0, mirando = [], pod = null, arr = null, travado = false, faseN = '', zoaV = 0, pensa = null, part = [], treme = 0;
let bot = { nivel: 'normal', gols: 3 }, som = ls.get('som') !== false;
const agora = () => (modo === 'net' ? Date.now() + desl : Date.now());

// ---------- som ----------
let ac; function toca(t, f = 1) {
  if (!som) return; try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const n = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
    const osc = (h, a, d, v, tp = 'triangle', h2) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = tp; o.frequency.setValueAtTime(h, n + a); if (h2) o.frequency.exponentialRampToValueAtTime(h2, n + a + d); q.gain.setValueAtTime(v, n + a); q.gain.exponentialRampToValueAtTime(0.0001, n + a + d); o.connect(q); q.connect(g); o.start(n + a); o.stop(n + a + d); };
    const ruido = (d, fr, v) => { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), w = ac.createGain(); q.type = 'lowpass'; q.frequency.value = fr; w.gain.value = v; s.buffer = b; s.connect(q); q.connect(w); w.connect(g); s.start(); };
    if (t === 'tac') osc(900 + Math.random() * 500, 0, 0.05, 0.16 * f, 'square', 300); else if (t === 'boom') ruido(0.7, 500, 0.8); else if (t === 'gol') { ruido(1.8, 1500, 0.3); [523, 659, 784, 1047].forEach((h, i) => osc(h, i * 0.1, 0.35, 0.16)); } else if (t === 'ruim') [330, 277, 220].forEach((h, i) => osc(h, i * 0.17, 0.35, 0.16, 'sawtooth')); else if (t === 'apito') osc(2100, 0, 0.22, 0.09, 'square'); else if (t === 'pega') [660, 990].forEach((h, i) => osc(h, i * 0.07, 0.15, 0.13)); else if (t === 'tique') osc(1000, 0, 0.04, 0.08, 'square');
  } catch {}
}
function aviso(m) { const d = document.createElement('div'); d.textContent = m; $('#avisos').append(d); setTimeout(() => d.remove(), 3200); }
function grito(t, s = '', ms = 1500) { const g = $('#grito'); g.innerHTML = `<span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span>`; clearTimeout(grito.t); grito.t = setTimeout(() => (g.innerHTML = ''), ms); }

// ---------- câmera: cada um se vê à esquerda (ou embaixo, no celular em pé) ----------
const cv = $('#cv'), cx = cv.getContext('2d'); let K = 1, pe = false, fundo = null, DPR = 1;
const MX = 82, MY = 16;
function mede() {
  const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; DPR = Math.min(2, devicePixelRatio || 1); cv.width = r.width * DPR; cv.height = r.height * DPR; pe = r.height > r.width * 0.95;
  K = pe ? Math.min(r.width / (H + 2 * MY), r.height / (W + 2 * MX)) : Math.min(r.width / (W + 2 * MX), r.height / (H + 2 * MY)); fundo = null; D3?.mede(r.width, r.height, DPR);
}
let D3 = null, tAnt = 0, fpOn = ls.get('cam') !== 'cima', sel = 0, yaw = [0, 0, 0, 0], yAnim = 0;
const fp = () => !!D3 && fpOn && !!G && ((G.fase === 'mira' && !!G.pos) || !!anim); // olhando pelos olhos da tampinha
const angBola = (p, b) => Math.atan2(b[1] - p[1], b[0] - p[0]), menor = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // sem WebGL, o jogo continua no desenho 2D
new ResizeObserver(mede).observe(cv);
const vira = () => (G?.me === 1 ? -1 : 1);
function transf() { // campo -> tela
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.translate(cv.width / DPR / 2, cv.height / DPR / 2); cx.scale(K, K); if (pe) cx.rotate(-Math.PI / 2); if (vira() < 0) cx.rotate(Math.PI); cx.translate(-W / 2, -H / 2);
}
function doPonto(e) { // tela -> campo
  const r = cv.getBoundingClientRect(); if (D3) return D3.ponto(e.clientX - r.left, e.clientY - r.top); let x = (e.clientX - r.left - r.width / 2) / K, y = (e.clientY - r.top - r.height / 2) / K; if (pe) [x, y] = [-y, x]; if (vira() < 0) { x = -x; y = -y; } return [x + W / 2, y + H / 2];
}
const giro = () => (pe ? Math.PI / 2 : 0) + (vira() < 0 ? -Math.PI : 0); // deixa rostos e ícones em pé

// ---------- desenho ----------
function asfalto() {
  const c = document.createElement('canvas'), k = 1.4; c.width = (W + 2 * MX) * k; c.height = (H + 2 * MY) * k; const x = c.getContext('2d'); x.scale(k, k); x.translate(MX, MY);
  x.fillStyle = '#3a3e4a'; x.beginPath(); x.roundRect(-MX, -MY, W + 2 * MX, H + 2 * MY, 26); x.fill(); x.save(); x.clip();
  for (let i = 0; i < 5200; i++) { x.fillStyle = Math.random() < 0.5 ? '#ffffff12' : '#00000022'; const s = 1 + Math.random() * 2.4; x.fillRect(-MX + Math.random() * (W + 2 * MX), -MY + Math.random() * (H + 2 * MY), s, s); } x.restore();
  x.strokeStyle = GIZ; x.lineCap = 'round'; const giz = (f) => { for (const [w, a] of [[7, 0.28], [4, 0.6]]) { x.lineWidth = w; x.globalAlpha = a; x.beginPath(); f(); x.stroke(); } x.globalAlpha = 1; };
  giz(() => x.rect(0, 0, W, H)); giz(() => { x.moveTo(W / 2, 0); x.lineTo(W / 2, H); }); giz(() => x.arc(W / 2, H / 2, 92, 0, 7)); giz(() => x.rect(0, H / 2 - 170, 128, 340)); giz(() => x.rect(W - 128, H / 2 - 170, 128, 340)); return c;
}
function chinelo(x, y, c, lado) { cx.save(); cx.translate(x, y); cx.scale(lado, 1); cx.fillStyle = c; cx.strokeStyle = TINTA; cx.lineWidth = 3; cx.beginPath(); cx.roundRect(-50, -11, 58, 22, [9, 13, 13, 9]); cx.fill(); cx.stroke(); cx.lineWidth = 4; cx.strokeStyle = '#fff'; cx.beginPath(); cx.moveTo(1, 0); cx.lineTo(-24, -8); cx.moveTo(1, 0); cx.lineTo(-24, 8); cx.stroke(); cx.restore(); }
function gols(g, muro) { for (const t of [0, 1]) { const X = t * W, s = t ? 1 : -1; if (muro[t]) { for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { cx.fillStyle = '#c4603c'; cx.strokeStyle = TINTA; cx.lineWidth = 3; cx.fillRect(X + (t ? 2 + j * 20 : -22 - j * 20), H / 2 - 108 + i * 36, 20, 36); cx.strokeRect(X + (t ? 2 + j * 20 : -22 - j * 20), H / 2 - 108 + i * 36, 20, 36); } continue; }
  cx.fillStyle = COR[t] + '55'; cx.fillRect(t ? W : -58, H / 2 - g[t], 58, g[t] * 2); chinelo(X, H / 2 - g[t], COR[t], -s); chinelo(X, H / 2 + g[t], COR[t], -s); } }
const dentes = new Path2D(); for (let i = 0; i < 42; i++) { const a = (i / 42) * Math.PI * 2, q = i % 2 ? 1 : 0.9; dentes[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } dentes.closePath();
function tampa(q, bx, by, humor, pavio, craque) {
  cx.save(); cx.translate(q.x, q.y); cx.fillStyle = '#0005'; cx.beginPath(); cx.arc(4, 5, q.r, 0, 7); cx.fill(); cx.rotate(giro()); const r = q.r;
  cx.save(); cx.scale(r, r); cx.fillStyle = COR[q.t]; cx.strokeStyle = TINTA; cx.lineWidth = 3.5 / r; cx.lineJoin = 'round'; cx.fill(dentes); cx.stroke(dentes); cx.restore();
  cx.strokeStyle = '#0003'; cx.lineWidth = 3; cx.beginPath(); cx.arc(0, 0, r * 0.73, 0, 7); cx.stroke();
  let dx = bx - q.x, dy = by - q.y; const d = Math.hypot(dx, dy) || 1, g = -giro(); [dx, dy] = [(dx * Math.cos(g) - dy * Math.sin(g)) / d, (dx * Math.sin(g) + dy * Math.cos(g)) / d]; // os olhos seguem a bola
  const susto = d < r * 3.4 ? 1.25 : 1; cx.lineWidth = 2.4; cx.strokeStyle = TINTA;
  for (const s of [-1, 1]) { cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(s * r * 0.28, -r * 0.13, r * 0.2 * susto, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = TINTA; cx.beginPath(); cx.arc(s * r * 0.28 + dx * r * 0.09, -r * 0.13 + dy * r * 0.09, r * 0.1, 0, 7); cx.fill(); }
  cx.lineWidth = 3; cx.lineCap = 'round'; cx.beginPath(); if (humor > 0) { cx.fillStyle = TINTA; cx.arc(0, r * 0.2, r * 0.27, 0, Math.PI); cx.closePath(); cx.fill(); } else if (humor < 0) { cx.arc(0, r * 0.52, r * 0.23, Math.PI * 1.15, Math.PI * 1.85); cx.stroke(); } else if (susto > 1) { cx.fillStyle = TINTA; cx.arc(0, r * 0.36, r * 0.12, 0, 7); cx.fill(); } else { cx.arc(0, r * 0.1, r * 0.3, Math.PI * 0.2, Math.PI * 0.8); cx.stroke(); }
  if (craque) { cx.fillStyle = '#ffe04d'; cx.strokeStyle = TINTA; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-17, -r * 0.82); cx.lineTo(-19, -r - 17); cx.lineTo(-8, -r - 6); cx.lineTo(0, -r - 21); cx.lineTo(8, -r - 6); cx.lineTo(19, -r - 17); cx.lineTo(17, -r * 0.82); cx.closePath(); cx.fill(); cx.stroke(); }
  if (pavio) { cx.strokeStyle = '#d9c9a0'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(0, -r); cx.quadraticCurveTo(8, -r - 16, 17, -r - 15); cx.stroke(); cx.fillStyle = Math.random() < 0.5 ? '#ff5d4d' : '#ffe04d'; cx.beginPath(); cx.arc(18, -r - 15, 6 + Math.random() * 4, 0, 7); cx.fill(); } cx.restore();
}
let rodaB = 0;
function bola(q) { rodaB += Math.hypot(q.vx || 0, q.vy || 0) / 5000; cx.save(); cx.translate(q.x, q.y); cx.fillStyle = '#0005'; cx.beginPath(); cx.arc(4, 6, q.r, 0, 7); cx.fill(); cx.rotate(rodaB); cx.fillStyle = '#fff'; cx.strokeStyle = TINTA; cx.lineWidth = 3.5; cx.beginPath(); cx.arc(0, 0, q.r, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = TINTA; for (let i = 0; i < 6; i++) { const a = (i / 5) * 6.2832, d = i === 5 ? 0 : q.r * 0.72; cx.beginPath(); cx.arc(Math.cos(a) * d, Math.sin(a) * d, q.r * (i === 5 ? 0.27 : 0.17), 0, 7); cx.fill(); } cx.restore(); }
const IC = { // ícones 40x40 centrados em 0
  turbo: 'M3 -14L-9 3H-1L-4 14L9 -4H1Z', gigante: 'M0 -14L10 -4H4V4H10L0 14L-10 4H-4V-4H-10Z', muro: 'M-13 -10H-1V-2H-13ZM2 -10H13V-2H2ZM-13 1H-7V9H-13ZM-4 1H7V9H-4ZM10 1H13V9H10Z', golzao: 'M-14 10V-10H14V10H10V-6H-10V10ZM-5 10V0H5V10Z', bomba: 'M-10 4A9.5 9.5 0 1 0 9 4A9.5 9.5 0 0 0 5 -4L8 -8L11 -7L12 -10L7 -12L2 -6A9.5 9.5 0 0 0 -10 4Z', ladeira: 'M-14 11H14V-10Z', ima: 'M-12 -11H-5V2A5 5 0 0 0 5 2V-11H12V2A12 12 0 0 1 -12 2Z', bolao: 'M-13 0A13 13 0 1 0 13 0A13 13 0 1 0 -13 0Z', bolinha: 'M-4.5 0A4.5 4.5 0 1 0 4.5 0A4.5 4.5 0 1 0 -4.5 0Z', gelo: 'M-2 -14H2V-3.500L11 -8.700L13 -5.300L4 0L13 5.300L11 8.700L2 3.500V14H-2V3.500L-11 8.700L-13 5.300L-4 0L-13 -5.300L-11 -8.700L-2 -3.500Z', mola: 'M-11 -13H11V-9L-5 -6L11 -2V2L-5 5L11 9V13H-11V9H3L-11 5V1L5 -2L-11 -6Z', furacao: 'M-14 -12H14V-8H-14ZM-10 -5H11V-1H-10ZM-5 2H8V6H-5ZM-1 9H5V13H-1Z' };
const icone = (id) => `<svg viewBox="-20 -20 40 40"><circle r="19" fill="#fff"/><path d="${IC[id]}" fill="${TINTA}"/></svg>`, PI = Object.fromEntries(Object.entries(IC).map(([k, d]) => [k, new Path2D(d)]));
function item([x, y, id], t) { cx.save(); cx.translate(x, y); cx.rotate(giro()); const s = 1 + Math.sin(t / 260 + x) * 0.06; cx.scale(s, s); cx.fillStyle = '#fff'; cx.strokeStyle = '#e8488a'; cx.lineWidth = 5; cx.beginPath(); cx.arc(0, 0, F.RI, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = TINTA; cx.fill(PI[id]); cx.restore(); }
function cone([x, y]) { cx.save(); cx.translate(x, y); cx.fillStyle = '#ff7a2f'; cx.strokeStyle = TINTA; cx.lineWidth = 3.5; cx.beginPath(); cx.roundRect(-F.RC, -F.RC, F.RC * 2, F.RC * 2, 9); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 17, 0, 7); cx.fill(); cx.fillStyle = '#ff7a2f'; cx.beginPath(); cx.arc(0, 0, 9, 0, 7); cx.fill(); cx.restore(); }
function flecha(p, a, r, c) {
  const f = Math.hypot(...a); if (f < 0.04) return; const ux = a[0] / f, uy = a[1] / f, L = r + 18 + f * 190, x = p[0] + ux * L, y = p[1] + uy * L;
  for (const [w, k] of [[17, TINTA], [10, c]]) { cx.strokeStyle = cx.fillStyle = k; cx.lineWidth = w; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.beginPath(); cx.moveTo(p[0] + ux * (r + 6), p[1] + uy * (r + 6)); cx.lineTo(x, y); cx.stroke(); cx.beginPath(); cx.moveTo(x - ux * 14 - uy * 17, y - uy * 14 + ux * 17); cx.lineTo(x + ux * 13, y + uy * 13); cx.lineTo(x - ux * 14 + uy * 17, y - uy * 14 - ux * 17); cx.stroke(); }
}
function solta(x, y, c, n, v) { if (D3) return D3.solta(x, y, c, n, v); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = Math.random() * v; part.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, c: Array.isArray(c) ? c[i % c.length] : c, t: 1, s: 3 + Math.random() * 6 }); } }

// Mede a fluidez: em aparelho fraco baixa a qualidade em duas etapas e, no limite, volta ao 2D
const flu = { n: 0, t0: 0, nivel: 0 };
function mediu(t) {
  if (!D3 || document.hidden) return (flu.t0 = 0); if (!flu.t0 || t - flu.ult > 700) { flu.t0 = t; flu.n = 0; } flu.ult = t; flu.n++; if (t - flu.t0 < 2500) return; const fps = (flu.n / (t - flu.t0)) * 1000; flu.t0 = 0; if (fps > (flu.nivel === 2 ? 14 : 26)) return;
  if (++flu.nivel < 3) D3.economiza(flu.nivel); else { D3.fim(); D3 = null; $('#c3').remove(); fundo = null; }
}
function quadro(t) {
  requestAnimationFrame(quadro); mediu(t); if (!K || !cv.width) return; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); transf();
  if (D3) { D3.lado(G?.me || 0); if (treme) D3.treme(treme); treme = 0; setas3 = []; aneis3 = []; }
  if (treme > 0) { cx.translate((Math.random() - 0.5) * treme, (Math.random() - 0.5) * treme); treme *= 0.88; if (treme < 0.4) treme = 0; }
  if (!D3) fundo ??= asfalto(); if (!D3) cx.drawImage(fundo, -MX, -MY, W + 2 * MX, H + 2 * MY);
  const A = anim || replay;
  if (A) roda(A, t); const s = A?.s;
  if (s) cena(s.b, s.g, s.pod, s.itens, s.cones, t, s.gol, s.bomba, s.k);
  else if (G?.pos) {
    const pd = [null, null]; if (G.fase === 'mira') pd[G.me] = pod; const sc = G.fase === 'mira' ? G.seca : 0, b = G.pos.map(([x, y], i) => { const tm = i < N ? 0 : i < 2 * N ? 1 : -1; return { x, y, t: tm, i, r: tm < 0 ? F.raioB(pd) : F.raioP(pd, tm) }; });
    let bm = [-1, -1]; if (pd[G.me] === 'bomba') bm = F.criar({ pos: G.pos, aims: [[], []], pod: pd, seca: 0, itens: [] }).bomba;
    if (D3 && G.fase === 'mira') for (let i = 0; i < N; i++) { const p = G.pos[G.me * N + i], q = b[G.me * N + i]; if (!travado && Math.hypot(...mirando[i]) < 0.04) if (!fp()) if (G.ctl.includes(i)) aneis3.push({ p, r: q.r + 13, o: 0.5 + 0.4 * Math.sin(t / 220) }); setas3.push({ p, a: mirando[i], r: q.r, c: travado || !G.ctl.includes(i) ? '#a9a79f' : '#fff' }); }
    cena(b, [F.meioGol(pd, 0, sc), F.meioGol(pd, 1, sc)], pd, G.itens || [], G.cfg.cones, t, G.fase === 'fim' ? G.seq.p : -1, bm, 0);
    if (!D3 && G.fase === 'mira') for (let i = 0; i < N; i++) { const p = G.pos[G.me * N + i], q = b[G.me * N + i]; if (!travado && G.ctl.includes(i) && Math.hypot(...mirando[i]) < 0.04) { cx.strokeStyle = '#fff'; cx.globalAlpha = 0.35 + 0.35 * Math.sin(t / 220); cx.lineWidth = 4; cx.beginPath(); cx.arc(p[0], p[1], q.r + 9, 0, 7); cx.stroke(); cx.globalAlpha = 1; } flecha(p, mirando[i], q.r, travado || !G.ctl.includes(i) ? '#cfccc2' : '#fff'); }
  } else cena(F.saida(...[0, 1].map((x) => (G?.form && x === G.me && G.form[x]) || 'losango')).filter((_, i) => !G || i === 2 * N || (i < N ? 0 : 1) === G.me).map(([x, y], i, l) => (l.length > 5 ? [x, y, i] : [x, y, i === N ? 2 * N : G.me * N + i])).map(([x, y, i]) => ({ x, y, t: i < N ? 0 : i < 2 * N ? 1 : -1, r: i < 2 * N ? F.RP : F.RB })), [112, 112], [null, null], [], false, t, -1, [-1, -1], 0);
  for (const p of part) { p.x += p.vx / 60; p.y += p.vy / 60; p.vx *= 0.95; p.vy *= 0.95; p.t -= 0.022; cx.globalAlpha = Math.max(0, p.t); cx.fillStyle = p.c; cx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } cx.globalAlpha = 1; part = part.filter((p) => p.t > 0);
  if (replay && !anim) { cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.font = '400 26px "Titan One","Arial Black",sans-serif'; cx.fillStyle = '#ff5d4d'; if (t % 1000 < 650) { cx.beginPath(); cx.arc(27, 30, 9, 0, 7); cx.fill(); } cx.fillStyle = '#fff'; cx.fillText('Replay', 45, 39); }
  relogio();
}
function plano(b, g, pd, itens, cones, t, gol, bomba) { // versão 2D
  const tem = (x) => pd[0] === x || pd[1] === x;
  if (tem('gelo')) { cx.fillStyle = '#a9e4f755'; cx.fillRect(0, 0, W, H); }
  if (tem('furacao')) { cx.strokeStyle = '#ffffff66'; cx.lineWidth = 6; for (let i = 1; i < 5; i++) { cx.beginPath(); cx.arc(W / 2, H / 2, i * 62, t / 260 + i, t / 260 + i + 4); cx.stroke(); } }
  for (const p of [0, 1]) if (pd[p] === 'ladeira') { cx.strokeStyle = COR[p] + '88'; cx.lineWidth = 9; const s = p ? -1 : 1; for (let i = 0; i < 7; i++) { const x = (((i * 190 + (t / 6) * 1) % (W + 140)) - 60) * s + (s < 0 ? W : 0); for (const y of [H * 0.25, H * 0.75]) { cx.beginPath(); cx.moveTo(x, y - 24); cx.lineTo(x + 24 * s, y); cx.lineTo(x, y + 24); cx.stroke(); } } }
  gols(g, [pd[0] === 'muro', pd[1] === 'muro']); if (cones) F.CONES.forEach(cone); itens.forEach((i) => item(i, t)); const bl = b[b.length - 1];
  for (const q of b) q.t < 0 ? bola(q) : tampa(q, bl.x, bl.y, gol < 0 ? 0 : gol === q.t ? 1 : -1, bomba.includes(q.i) && q.i !== undefined, ficha(q)?.craque);
}
let setas3 = [], aneis3 = [];
const socio = (t) => (G?.gente || []).filter((p) => p.t === t).length > 1, dono = (t, i) => G.gente[G.dono[t][i]], ap = (n) => esc(n); // times com mais de uma pessoa
function visao1(b, dt, gol) { // qual tampinha e para onde ela olha
  if (!fp()) return null; const i = G.me * N + sel; if (!anim) { yAnim = yaw[sel]; return { i, a: yaw[sel], cola: !!arr }; }
  const q = b[i], bl = b[2 * N], d = Math.hypot(bl.x - q.x, bl.y - q.y); if (d > 45) yAnim += menor(angBola([q.x, q.y], [bl.x, bl.y]) - yAnim) * Math.min(1, dt * (d < 150 ? 3.5 : 6)); return { i, a: yAnim, cola: true }; // segue a bola com os olhos
}
function radar(b, itens, setas) { // minimapa da primeira pessoa
  const L = cv.width / DPR, w = Math.min(L < 640 ? 128 : 218, (cv.height / DPR) * 0.36 * (W / H)), k = w / W, h = H * k, x0 = L - w - 10, y0 = 10; cx.save(); cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.translate(x0, y0); cx.fillStyle = '#22252dd9'; cx.beginPath(); cx.roundRect(-5, -5, w + 10, h + 10, 9); cx.fill(); cx.translate(w / 2, h / 2); if (vira() < 0) cx.rotate(Math.PI); cx.scale(k, k); cx.translate(-W / 2, -H / 2);
  cx.strokeStyle = '#f3efe499'; cx.lineWidth = 6; cx.strokeRect(0, 0, W, H); cx.beginPath(); cx.moveTo(W / 2, 0); cx.lineTo(W / 2, H); cx.stroke(); for (const t of [0, 1]) { cx.fillStyle = COR[t]; cx.fillRect(t ? W - 12 : 0, H / 2 - 112, 12, 224); }
  const e = b[G.me * N + sel], a = anim ? yAnim : yaw[sel]; cx.fillStyle = '#ffffff33'; cx.beginPath(); cx.moveTo(e.x, e.y); cx.arc(e.x, e.y, 330, a - 0.55, a + 0.55); cx.fill(); cx.lineCap = 'round'; for (const s of setas) { if (Math.hypot(...s.a) < 0.04) continue; cx.strokeStyle = '#fff'; cx.lineWidth = 13; cx.beginPath(); cx.moveTo(...s.p); cx.lineTo(s.p[0] + s.a[0] * 230, s.p[1] + s.a[1] * 230); cx.stroke(); }
  for (const q of itens) { cx.fillStyle = '#e8488a'; cx.beginPath(); cx.arc(q[0], q[1], 24, 0, 7); cx.fill(); } for (const q of b) { cx.fillStyle = q.t < 0 ? '#fff' : COR[q.t]; cx.beginPath(); cx.arc(q.x, q.y, q.t < 0 ? 24 : 36, 0, 7); cx.fill(); if (q === e) { cx.strokeStyle = '#fff'; cx.lineWidth = 11; cx.stroke(); } } cx.restore();
  if (!anim && !travado) { const f = Math.hypot(...mirando[sel]), X = L / 2, Y = cv.height / DPR - 26, B = Math.min(300, L * 0.6); cx.save(); cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.fillStyle = '#22252dcc'; cx.beginPath(); cx.roundRect(X - B / 2 - 4, Y - 4, B + 8, 20, 10); cx.fill(); if (f > 0.03) { cx.fillStyle = f < 0.45 ? '#fff' : f < 0.8 ? '#ffd23f' : '#ff5d4d'; cx.beginPath(); cx.roundRect(X - B / 2, Y, Math.max(12, B * f), 12, 6); cx.fill(); } cx.font = '800 16px "Nunito Sans",system-ui,sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = TINTA; cx.fillStyle = '#fff'; const tx = f > 0.03 ? `Força ${Math.round(f * 100)}%` : 'Puxe para baixo para dar força'; cx.strokeText(tx, X, Y - 10); cx.fillText(tx, X, Y - 10); cx.restore(); }
}
function cena(b, g, pd, itens, cones, t, gol, bomba, k) {
  if (D3) { const dt = Math.min(0.05, (t - tAnt) / 1000 || 0.016); tAnt = t; teclas(dt); D3.quadro({ b, g, pd, itens, cones, t, gol, bomba, craque: (q) => ficha(q)?.craque, fp: visao1(b, dt, gol), setas: setas3, aneis: aneis3, replay: replay && !anim ? replay.j : null }, dt); }
  else plano(b, g, pd, itens, cones, t, gol, bomba);
  cx.textAlign = 'center'; cx.lineJoin = 'round';
  if (G?.cfg.conf && G.fase !== 'lobby') for (const q of b) if (q.t >= 0 && !(fp() && q.i === G.me * N + sel)) { const c = ficha(q); if (c) escreve(c.nome, q.x, q.y, q.r + 19, 19, '#fff'); }
  if (G && !G.cfg.conf && G.gente.length > 2 && G.fase !== 'lobby') for (const q of b) if (q.t >= 0 && q.i !== undefined && socio(q.t) && !(fp() && q.i === G.me * N + sel)) { const d = dono(q.t, q.i % N); if (d) escreve(d === G.gente[G.eu] ? 'Você' : d.nome, q.x, q.y, q.r + 19, 17, '#fff'); }
  for (const l of letras) escreve(l.s, l.x, l.y, -44 - (1 - l.t) * 40, 27, l.c, Math.min(1, l.t * 2)); for (const l of letras) l.t -= 0.016; letras = letras.filter((l) => l.t > 0);
  if (fp()) radar(b, itens, setas3);
}
let letras = []; const ficha = (q) => (G?.cfg.conf && q.i !== undefined ? G.time[q.t]?.[q.i % N] : null);
function escreve(s, x, y, dy, tam, c, a = 1) { cx.save(); if (D3) { const p3 = D3.tela(x, y, fp() ? 46 : dy < 0 ? 40 : 0); if (!p3) return cx.restore(); const [X, Y, k] = p3, e = fp() ? Math.max(0.72, Math.min(1.25, k)) : Math.max(k * 1.12, 0.62); if (fp() && dy > 0) dy = -14; cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.translate(X, Y); cx.scale(e, e); if (dy > 0) dy *= 0.95; } else { cx.translate(x, y); cx.rotate(giro()); } cx.globalAlpha = a; cx.font = `800 ${tam}px "Nunito Sans",system-ui,sans-serif`; cx.strokeStyle = TINTA; cx.lineWidth = 6; cx.strokeText(s, 0, dy); cx.fillStyle = c; cx.fillText(s, 0, dy); cx.restore(); }
const LANCE = { def: 'Defesa!', pan: 'Pancada!', ass: 'Assistência!' };
function roda(A, t) {
  if (!A.t0) A.t0 = t - 16; let n = Math.min(8, Math.floor(((t - A.t0) / 1000) * F.FPS * A.vel) - A.feito); const s = A.s;
  while (n-- > 0 && !A.fim) {
    const pg = s.pegou.length, gl = s.gol, eg = s.ev.length; if (!F.passo(s)) A.fim = t; A.feito++;
    for (const [x, y, v] of s.hits) { if (v === 9999) { toca('boom'); treme = 26; solta(x, y, ['#ff5d4d', '#ffe04d', '#fff'], 60, 900); } else if (v > 60) { if (!A.rep) toca('tac', Math.min(1, v / 900)); solta(x, y, GIZ, Math.min(9, v / 110), v * 0.4); if (v > 900) treme = Math.max(treme, 7); } }
    for (const [k, i] of s.ev.slice(eg)) if (LANCE[k] && !A.rep) letras.push({ s: LANCE[k], x: s.b[i].x, y: s.b[i].y, t: 1, c: k === 'pan' ? '#ffb199' : '#fff' });
    if (s.pegou.length > pg && !A.rep) { toca('pega'); for (const p of s.pegou.slice(pg)) solta(s.b[2 * N].x, s.b[2 * N].y, COR[p[0]], 1, 10); }
    if (gl < 0 && s.gol >= 0) { const b = s.b[2 * N]; solta(b.x, b.y, [COR[s.gol], '#fff', '#e8488a'], 90, 1100); treme = 16; if (!A.rep) { toca(s.gol === G.me ? 'gol' : 'ruim'); { const f = s.toque >= 0 && G.cfg.conf ? G.time[s.toque < N ? 0 : 1][s.toque % N].nome : ''; grito(A.j.contra ? 'Gol contra!' : 'Gooool!', f || G.pl[s.gol].nome, 1900); } } }
  }
  if (A.feito < ((t - A.t0) / 1000) * F.FPS * A.vel - 60) A.t0 = t - (A.feito / F.FPS / A.vel) * 1000; // aba voltou do fundo
  if (A.fim && t - A.fim > (A.rep ? 900 : s.gol >= 0 ? 700 : 150)) { if (A.rep) replay = G.fase === 'forma' && !G.ok[G.me] ? fazReplay() : null; else { const j = A.j; anim = null; if (j.gol >= 0 && G.fase === 'forma') replay = fazReplay(); pinta(); } }
}
function fazReplay() { if (!G.jog || G.jog.gol < 0) return null; const s = F.criar(G.jog), ate = Math.max(0, G.jog.k - 80 - 190); while (s.k < ate) F.passo(s); return { s, j: G.jog, vel: 0.42, feito: 0, rep: true }; }

// ---------- mira ----------
const podeMirar = () => G?.fase === 'mira' && !anim && !travado && agora() < G.ate;
cv.addEventListener('pointerdown', (e) => {
  if (!podeMirar()) return; if (fp()) { const f = Math.hypot(...mirando[sel]); arr = { i: sel, id: e.pointerId, x: e.clientX, y: e.clientY, a: yaw[sel], f, fp: true }; try { cv.setPointerCapture(e.pointerId); } catch {} return; }
  const p = doPonto(e); let best = -1, d = 78; for (const i of G.ctl) { const q = G.pos[G.me * N + i], k = Math.hypot(q[0] - p[0], q[1] - p[1]); if (k < d) { d = k; best = i; } }
  if (best < 0) return; arr = { i: best, p, id: e.pointerId, antes: mirando[best] }; try { cv.setPointerCapture(e.pointerId); } catch {}
});
cv.addEventListener('pointermove', (e) => { if (!arr || e.pointerId !== arr.id) return; if (!podeMirar()) return (arr = null); if (arr.fp) { const h = cv.clientHeight; yaw[sel] = arr.a + (e.clientX - arr.x) * (cv.clientWidth < 640 ? 0.0062 : 0.0042); let v = e.clientY - arr.y; v = Math.abs(v) < 14 ? 0 : v - Math.sign(v) * 14; poeMira(arr.f + v / (h * 0.36)); return; } const p = doPonto(e), dx = arr.p[0] - p[0], dy = arr.p[1] - p[1], d = Math.hypot(dx, dy), f = d < 12 ? 0 : Math.min(1, d / 200) / d; mirando[arr.i] = [dx * f, dy * f]; });
const largou = (e) => { if (!arr || e.pointerId !== arr.id) return; arr = null; toca('tique'); if (podeMirar()) { pe2(); manda(false); } }; cv.addEventListener('pointerup', largou); cv.addEventListener('pointercancel', largou);
function poeMira(f) { f = Math.max(0, Math.min(1, f)); if (f < 0.04) f = 0; mirando[sel] = [Math.cos(yaw[sel]) * f, Math.sin(yaw[sel]) * f]; }
function escolhe(i) { if (!G.ctl.includes(i)) return; sel = i; arr = null; toca('tique'); pe2(); }
const tecla = {}; addEventListener('keydown', (e) => { // teclado na primeira pessoa
  if (/INPUT|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || !podeMirar()) return; const k = e.key.toLowerCase();
  if (k === 'c' && D3) return A.camera(); if (!fp()) return; if ('1234'.includes(k)) return G.ctl[+k - 1] !== undefined && escolhe(G.ctl[+k - 1]); if (['a', 'd', 'w', 's', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) { tecla[k] = true; e.preventDefault(); }
}); addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (tecla[k]) { delete tecla[k]; if (!Object.keys(tecla).length && podeMirar()) { pe2(); manda(false); } } }); addEventListener('blur', () => { for (const k in tecla) delete tecla[k]; });
function teclas(dt) { if (!Object.keys(tecla).length || !fp() || !podeMirar()) return; const g = (tecla.d || tecla.arrowright ? 1 : 0) - (tecla.a || tecla.arrowleft ? 1 : 0), v = (tecla.w || tecla.arrowup ? 1 : 0) - (tecla.s || tecla.arrowdown ? 1 : 0); yaw[sel] += g * dt * 1.5; const f = Math.hypot(...mirando[sel]); poeMira((v > 0 ? Math.max(f, 0.041) : f) + v * dt * 0.75); }
function manda(ok) { if (ok) travado = true; age({ t: 'mira', n: G.n, aims: mirando, ok }); if (ok) pe2(); }

// ---------- barra de cima e de baixo ----------
let ultT = -1;
function relogio() {
  const el = $('#rel i'); if (!el || !G) return; const vivo = !anim && (G.fase === 'mira' || G.fase === 'forma'), tot = G.fase === 'mira' ? G.cfg.tempo * 1000 : 9000, f = vivo ? Math.max(0, Math.min(1, (G.ate - agora()) / tot)) : 1; el.style.transform = `scaleX(${f})`;
  const s = Math.ceil((G.ate - agora()) / 1000); $('#rel').classList.toggle('q', vivo && s <= 3); if (vivo && G.fase === 'mira' && s !== ultT && s <= 3 && s > 0 && !travado) toca('tique'); ultT = s;
  if (vivo && G.fase === 'mira' && s <= 0 && !travado) { arr = null; manda(true); }
}
const mao = (t) => (G.mao?.[t] || []).map((p) => F.PODER[p][0]).join(' e ');
function pinta() {
  if (!G || G.fase === 'lobby') return; const e = G.me, r = 1 - e; $('#topo').hidden = $('#pe').hidden = false;
  $('#topo').innerHTML = `<div class="pl ${e ? 'b' : 'a'}" style="text-align:left">${esc(G.pl[e].nome)}<small>${G.hist[e]} ${G.hist[e] === 1 ? 'vitória' : 'vitórias'}</small></div><div class="plac">${G.plac[e]} : ${G.plac[r]}</div><div class="pl ${r ? 'b' : 'a'}" style="text-align:right">${esc(G.pl[r].nome)}<small>${mao(r) ? 'Tem ' + mao(r) : `${G.hist[r]} ${G.hist[r] === 1 ? 'vitória' : 'vitórias'}`}</small></div><div class="rel" id="rel"><i></i></div>`;
  pe2(); tela(G.fase === 'fim' && !anim ? fim() : '');
}
const zo = () => `<span class="zo">${R.ZOA.map((z, i) => `<button data-a="zoa" data-i="${i}" aria-label="Mandar ${z}">${z}</button>`).join('')}</span>`;
function pe2() {
  let h = ''; const r = 1 - G.me;
  if (G.fase === 'mira' && !anim) {
    const m = G.mao[G.me];
    h = travado ? `<span class="dica" style="width:auto">${G.ok[r] ? 'Valendo!' : `Esperando ${ap(G.falta.join(' e '))}`}</span>${modo === 'net' ? zo() : ''}` : `${m.map((p, i) => `<button class="pod ${pod === p && podI === i ? 'on' : ''}" data-a="pod" data-v="${p}" data-i="${i}" title="${F.PODER[p][1]}">${icone(p)}<span>${F.PODER[p][0]}<small>${F.PODER[p][1]}</small></span></button>`).join('')}${fp() ? `<span class="tcs">${G.ctl.map((i) => [mirando[i], i]).map(([v, i]) => `<button class="tc ${sel === i ? 'on' : ''}" data-a="sel" data-i="${i}"><b>${G.cfg.conf ? esc(G.time[G.me][i].nome) : 'Nº ' + (i + 1)}</b><i><u style="width:${Math.round(Math.hypot(...v) * 100)}%"></u></i></button>`).join('')}</span>` : ''}${D3 ? `<button class="bt g cam" data-a="camera">${fpOn ? 'Ver de cima' : 'Primeira pessoa'}</button>` : ''}<button class="bt p" data-a="ok">Pronto!</button>${G.n <= 2 && !m.length ? `<p class="dica">${fp() ? `Arraste para os lados para virar e para baixo para dar força. ${G.ctl.length > 1 ? `Depois troque de tampinha: você controla ${G.ctl.length}.` : 'Esta é a sua tampinha.'}` : 'Puxe cada tampinha sua para trás, como um estilingue.'}</p>` : ''}`;
  } else if (G.fase === 'forma' && !anim) h = G.ok[G.me] ? `<span class="dica">Esperando ${ap(G.falta.join(' e '))}</span>${modo === 'net' ? zo() : ''}` : `<p class="dica">${G.plac[0] + G.plac[1] ? '' : 'Quem chega a ' + G.cfg.gols + (G.cfg.gols > 1 ? ' gols' : ' gol') + ' primeiro vence. '}${socio(G.me) ? 'Combinem a formação do time (vale a última escolha)' : 'Escolha sua formação'}</p><div class="fms">${Object.entries(F.FORMA).map(([k, f]) => `<button data-a="forma" data-v="${k}" class="${G.form[G.me] === k ? 'on' : ''}"><svg viewBox="0 0 590 690"><rect x="6" y="6" width="640" height="678" rx="20" fill="none" stroke="currentColor" stroke-width="9" opacity=".4"/>${f[1].map(([x, y]) => `<circle cx="${x + 20}" cy="${y}" r="44" fill="currentColor"/>`).join('')}</svg>${f[0]}</button>`).join('')}</div>`;
  else h = modo === 'net' ? zo() : `<button class="bt g" data-a="sair">Sair do treino</button>`;
  $('#pe').innerHTML = h;
}
let podI = -1;
// troca a tela sem perder o que está sendo digitado
function tela(h) { const el = $('#tela'), a = document.activeElement, id = a?.id, v = a?.value, sel = a?.selectionStart, y = el.scrollTop; if (h && el.dataset.h === h && el.innerHTML) return; el.innerHTML = h; el.dataset.h = h; el.scrollTop = y; if (id && a.tagName === 'INPUT' && a.type !== 'checkbox') { const n = document.getElementById(id); if (n) { n.value = v; n.focus(); try { n.setSelectionRange(sel, sel); } catch {} } } }
const DIZ = { gol: ['gol', 'gols'], ass: ['assistência', 'assistências'], def: ['defesa', 'defesas'], pan: ['pancada', 'pancadas'], pod: ['poder', 'poderes'], con: ['gol contra', 'gols contra'] };
const feitos = (st) => Object.keys(DIZ).filter((k) => st[k]).map((k) => `${st[k]} ${DIZ[k][st[k] === 1 ? 0 : 1]}`).join(', ');
function elenco(t) {
  const m = t === G.me, livre = G.raca[t];
  return `<section class="tm" style="--c:${COR[t]}"><h3>${m ? 'Seu time' : esc(G.pl[t].nome || 'Bot')}</h3>${m && livre ? `<p class="lv">${livre} ${livre === 1 ? 'ponto livre' : 'pontos livres'}: use em qualquer tampinha</p>` : ''}${G.time[t].map((c, i) => `<div class="tp"><b class="ov" title="Geral">${R.geral(c)}</b><div class="mi"><div class="nm">${m ? `<input id="nm${i}" data-n="${i}" maxlength="10" value="${esc(c.nome)}" aria-label="Nome da tampinha ${i + 1}" autocomplete="off">` : `<span>${esc(c.nome)}</span>`}${c.craque ? '<span class="cq">Craque</span>' : ''}${socio(t) ? `<span class="dn">${t === G.me && G.dono[t][i] === G.eu ? 'você' : esc(dono(t, i).nome)}</span>` : ''}${m && i ? `<button class="sb" data-a="sobe" data-i="${i}" aria-label="Recuar ${esc(c.nome)}" title="Joga mais atrás">▲</button>` : ''}</div>${c.nota !== null ? `<p class="ft"><b>${c.nota.toFixed(1).replace('.', ',')}</b> ${feitos(c.st) || 'apagada em campo'}${c.ganhou ? ` <em>+${c.ganhou} ${c.ganhou === 1 ? 'ponto' : 'pontos'}</em>` : ''}</p>` : ''}
  <div class="at">${Object.entries(F.ATR).map(([k, a]) => { const pode = m && (c.pts || livre) && c[k] < F.NIVEL; return `<${pode ? `button data-a="upar" data-i="${i}" data-k="${k}"` : 'span'} class="ab" title="${a[1]}"><span>${a[0]}${pode ? ' +' : ''}</span><i>${'<u class="x"></u>'.repeat(c[k])}${'<u></u>'.repeat(F.NIVEL - c[k])}</i></${pode ? 'button' : 'span'}>`; }).join('')}</div>${m && c.pts ? `<p class="lv">${c.pts} ${c.pts === 1 ? 'ponto' : 'pontos'} para evoluir</p>` : ''}</div></div>`).join('')}</section>`;
}
const times = () => `<div class="tms">${elenco(G.me)}${G.time[1 - G.me] ? elenco(1 - G.me) : ''}</div>`;
function fim() { const v = G.seq.p === G.me, r = 1 - G.me; return `<div class="cx${G.cfg.conf ? ' lg' : ''}"><h1 style="${v ? '' : 'color:#ff5d4d'}">${v ? 'Venceu!' : 'Perdeu!'}</h1><p class="sub" style="font-size:20px">${G.plac[G.me]} a ${G.plac[r]} contra ${esc(G.pl[r].nome)}. ${G.seq.n > 1 ? `${v ? (socio(G.me) ? 'Seu time' : 'Você') : esc(G.pl[r].nome)} já ganhou ${G.seq.n} seguidas.` : ''}<br>${G.cfg.conf ? 'Confronto' : 'No total'}: ${G.hist[G.me]} a ${G.hist[r]}.</p>${G.cfg.conf ? times() : ''}<div class="li"><button class="bt p" data-a="rev" ${G.rev[G.me] ? 'disabled' : ''}>${G.rev[G.me] ? `Esperando ${ap(G.falta.join(' e '))}` : G.rev[r] ? (G.cfg.conf ? 'Jogar a próxima' : 'Aceitar revanche') : G.cfg.conf ? 'Próxima partida' : 'Revanche'}</button>${modo === 'net' && G.eu === 0 ? '<button class="bt" data-a="volta">Mudar times</button>' : ''}<button class="bt g" data-a="sair">Sair</button></div>${modo === 'net' ? `<div style="margin-top:12px">${zo()}</div>` : ''}</div>`; }

// ---------- estado novo ----------
function recebe(g) {
  const antes = G; G = g; if (g.fase === 'lobby') return telaSala(); if (!antes || antes.fase === 'lobby') { tela(''); jogado = g.fase === 'anima' ? (g.jog?.n || 1) - 1 : g.jog?.n || 0; anim = replay = null; mede(); }
  const f = g.fase + g.n + (g.fase === 'forma' ? g.plac.join() : '');
  if (f !== faseN) { faseN = f; if (g.fase === 'mira') { mirando = g.aims[g.me]; pod = g.pod[g.me]; podI = pod ? g.mao[g.me].indexOf(pod) : -1; travado = g.ok[g.me]; arr = null; const bl = g.pos[2 * N], ps = g.pos.slice(g.me * N, g.me * N + N); yaw = ps.map((p, i) => (Math.hypot(...mirando[i]) > 0.03 ? Math.atan2(mirando[i][1], mirando[i][0]) : angBola(p, bl))); const ds = ps.map((p) => Math.hypot(p[0] - bl[0], p[1] - bl[1])); sel = g.ctl.reduce((a, i) => (ds[i] < ds[a] ? i : a), g.ctl[0]); } replay = g.fase === 'forma' && !anim ? fazReplay() : null; }
  else if (g.fase === 'mira') { for (let i = 0; i < N; i++) if (!g.ctl.includes(i)) mirando[i] = g.aims[g.me][i]; if (g.pod[g.me] !== pod) { pod = g.pod[g.me]; podI = pod ? g.mao[g.me].indexOf(pod) : -1; } } // o que o parceiro mudou
  if (g.jog && g.jog.n > jogado) { jogado = g.jog.n; replay = null; anim = { s: F.criar(g.jog), j: g.jog, vel: 1, feito: 0 }; toca('apito'); const u = g.jog.pod.map((p, t) => p && [t, p]).filter(Boolean); if (u.length) grito(u.map(([, p]) => F.PODER[p][0]).join(' + '), u.map(([t]) => g.pl[t].nome).join(' e '), 900); }
  for (const z of g.zoa) if (z.n > zoaV) { zoaV = z.n; if (antes) { const q = g.gente[z.p], b = $('#bal' + (q?.t === g.me ? 0 : 1)); b.innerHTML = `${R.ZOA[z.i]}${g.gente.length > 2 ? `<small>${z.p === g.eu ? 'Você' : esc(q?.nome)}</small>` : ''}`; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); } }
  if (g.ok?.[g.me] && g.fase === 'forma') replay = null; pinta();
}

// ---------- jogadas e rede ----------
let filaR = Promise.resolve(), mandando = 0;
function age(a) {
  if (modo === 'bot') { try { R.age(raw, 0, a, Date.now()); } catch (e) { if (!e.game) throw e; return aviso(e.message); } return recebe(R.visao(raw, 0)); }
  const sala = net.sala; mandando++; filaR = filaR.then(async () => { const r = net.sala === sala && (await api({ op: 'agir', a }, a.t === 'mira')); mandando--; if (r && net.sala === sala) chegou(r); }).catch(console.error);
}
function chegou(r) { if (r.igual || r.v < net.v || mandando) return; if (r.v === net.v && G) return; net.v = r.v; recebe(r.g); }
async function api(b, quieto) {
  try {
    const t0 = Date.now(), r = await fetch('/api/peteleco', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sala: net.sala, tok: net.tok, ...b }) }), j = await r.json();
    if (r.ok) { net.falhas = 0; const t1 = Date.now(), rtt = t1 - t0; rttMin += 3; if (j.agora && rtt <= rttMin) { rttMin = rtt; desl = j.agora - (t0 + t1) / 2; } return j; }
    if (j.semBanco) $('#tela').innerHTML = '<div class="cx"><h2>Falta conectar o banco de dados</h2><p class="sub">Na Vercel, abra o projeto, vá em Storage, conecte um Upstash for Redis e faça Redeploy. O treino funciona sem isso.</p><button class="bt p" data-a="inicio">Voltar</button></div>'; else if (r.status === 404 || (r.status === 403 && b.op === 'ver')) { aviso(j.erro); inicio(); } else if (!quieto) aviso(j.erro || 'Erro no servidor.');
  } catch { if (!quieto || ++net.falhas === 4) aviso('Sem conexão. Tentando de novo.'); } return null;
}
function entra(r) { Object.assign(net, { sala: r.sala, tok: r.tok, v: r.v }); ls.set('sala:' + r.sala, r.tok); ls.set('ultima', r.sala); history.replaceState(null, '', '?sala=' + r.sala); modo = 'net'; raw = null; G = null; faseN = ''; zoaV = r.g.zn; recebe(r.g); ciclo(); }
function ciclo() { clearTimeout(net.timer); if (modo !== 'net') return; const s = net.sala, ms = document.hidden ? 3000 : G?.fase === 'lobby' || G?.fase === 'fim' ? 1300 : travado || G?.ok?.[G.me] ? 450 : 800; net.timer = setTimeout(async () => { if (!mandando) { const r = await api({ op: 'ver', v: net.v }, true); if (r && net.sala === s && modo === 'net') chegou(r); } if (net.sala === s) ciclo(); }, ms); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) ciclo(); });
setInterval(() => { // treino
  if (modo !== 'bot' || !raw || document.hidden) return; const m = raw; if (R.avanca(raw, Date.now())) recebe(R.visao(raw, 0));
  if (raw.fase === 'forma' && !raw.ok[1]) { R.age(raw, 1, { t: 'forma', f: Object.keys(F.FORMA)[Math.floor(Math.random() * 5)] }, Date.now()); recebe(R.visao(raw, 0)); }
  if (raw.fase === 'mira' && !raw.ok[1]) { if (pensa?.n !== raw.n) pensa = { n: raw.n, it: R.botMira(raw, 1, bot.nivel) }; const t = performance.now(); while (performance.now() - t < 9) { const r = pensa.it.next(); if (r.done) { R.age(raw, 1, { t: 'mira', n: raw.n, ...r.value, ok: true }, Date.now()); if (raw === m) recebe(R.visao(raw, 0)); break; } } }
  if (raw.fase === 'fim' && !raw.rev[1]) raw.rev[1] = true;
}, 40);

// ---------- telas ----------
const op = (o, v) => o.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join(''), GOLS = [[1, '1 gol'], [3, '3 gols'], [5, '5 gols']];
const some = () => { $('#topo').hidden = $('#pe').hidden = true; };
function inicio() {
  modo = null; G = raw = anim = replay = null; net.sala = ''; clearTimeout(net.timer); some(); $('#grito').innerHTML = ''; const c = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().slice(0, 5), ult = ls.get('ultima'); $('#tela').dataset.h = '';
  $('#tela').innerHTML = `<div class="cx"><h1>Peteleco</h1><p class="sub">Mire suas tampinhas em segredo. Quando os dois estiverem prontos, tudo voa ao mesmo tempo.</p><div class="cp"><label for="nome">Seu nome</label><input id="nome" maxlength="14" value="${esc(ls.get('nome') || '')}" autocomplete="nickname"></div>
  ${c ? `<div class="li"><button class="bt p" data-a="entrar" data-v="${esc(c)}">Entrar na sala ${esc(c)}</button><button class="bt g" data-a="limpa">Outras opções</button></div>` : `<div class="li"><button class="bt p" data-a="criar">Criar sala</button><button class="bt" data-a="telabot">Treinar com bot</button></div><form id="fe" class="li"><div class="cp"><input id="cod" maxlength="5" placeholder="Código da sala" aria-label="Código da sala" autocomplete="off" style="text-transform:uppercase"></div><button class="bt">Entrar</button></form>${ult && ls.get('sala:' + ult) ? `<div class="li"><button class="bt g" data-a="entrar" data-v="${esc(ult)}">Voltar para a sala ${esc(ult)}</button></div>` : ''}`}<hr><div class="li"><button class="bt g" data-a="ajuda">Como jogar</button><button class="bt g" data-a="som">${som ? 'Desligar som' : 'Ligar som'}</button></div><p style="margin-top:16px"><a href="/">Escolher outro jogo</a></p></div>`;
}
function ajuda() { $('#tela').innerHTML = `<div class="cx"><h2>Como jogar</h2><ul class="aj"><li><b>Primeira pessoa:</b> você vê pelos olhos da tampinha. Arraste para os lados para virar e para baixo para dar força. Toque nos botões embaixo para passar para outra. No teclado: A e D viram, W e S mudam a força, 1 a 4 trocam de tampinha e C muda a câmera.</li><li><b>Vista de cima:</b> puxe uma tampinha para trás, como um estilingue, e solte.</li><li>Mire quantas quiser, até as quatro.</li><li><b>Times:</b> cabem até 4 pessoas na sala, divididas como quiserem. As 4 tampinhas do time são repartidas entre os parceiros, que veem a mira um do outro (setas cinza). Time vazio ganha um bot.</li><li>Aperte Pronto. O rival não vê a sua mira. Quando os dois terminam, ou o tempo acaba, tudo se mexe junto.</li><li>Passe por cima de um poder no campo para guardá-lo (até 2). Na mira, toque nele para usar naquela jogada. O rival vê o que você tem, mas não quando vai usar.</li><li>Depois de cada gol, os dois escolhem uma nova formação.</li><li><b>Confronto:</b> cada tampinha ganha nota por gols, assistências, defesas, pancadas e poderes. Nota 7 dá 1 ponto de evolução, 8 dá 2 e 9 dá 3. Quem perde ganha 1 ponto livre. A sala guarda tudo por 60 dias.</li><li>Se ninguém marca por muito tempo, os gols vão ficando maiores.</li></ul><button class="bt p" data-a="inicio" style="margin-top:14px">Entendi</button></div>`; }
function telaBot() { $('#tela').innerHTML = `<div class="cx"><h2>Treinar com bot</h2><div class="g3"><div class="cp"><label for="bn">Nível</label><select id="bn" data-b="nivel">${op(Object.entries(R.NIVEIS).map(([k, v]) => [k, v[0]]), bot.nivel)}</select></div><div class="cp"><label for="bg">Vence com</label><select id="bg" data-b="gols">${op(GOLS, bot.gols)}</select></div></div><div class="li"><button class="bt p" data-a="bot">Começar</button><button class="bt g" data-a="inicio">Voltar</button></div></div>`; }
function telaSala() {
  some(); const d = G.eu === 0, c = G.cfg, vz = [0, 1].map((t) => !G.gente.some((p) => p.t === t)), lad = (t) => { const m = G.gente.map((p, i) => [p, i]).filter(([p]) => p.t === t), rep = ['', 'controla as 4', '2 tampinhas cada', '2, 1 e 1 tampinha', '1 tampinha cada'][m.length]; return `<div class="lad" style="--c:${COR[t]}"><b>Time ${t ? 'azul' : 'amarelo'}</b>${m.map(([p, i]) => `<span>${esc(p.nome)}${i === G.eu ? ' (você)' : ''}</span>`).join('') || `<span class="vz">${G.gente.length > 1 ? 'Um bot entra aqui' : 'Vazio'}</span>`}${m.length > 1 ? `<small>${rep}</small>` : ''}${t !== G.me ? `<button class="bt" data-a="lado" data-v="${t}">Vir para este time</button>` : ''}</div>`; }; tela(`<div class="cx${c.conf ? ' lg' : ''}"><p style="font-weight:600">Código da sala</p><div class="li" style="align-items:center;margin-top:2px"><span class="cod">${esc(net.sala)}</span><button class="bt" data-a="copia">Copiar convite</button></div><hr><div class="lads">${lad(0)}${lad(1)}</div><p class="sub" style="margin:8px 0 0">Até 4 pessoas, divididas como quiserem.</p>
  ${d ? `<div class="md" role="group" aria-label="Modo"><button data-a="modo" data-v="0" class="${c.conf ? '' : 'on'}"><b>Partida avulsa</b><span>Times iguais, sem evolução.</span></button><button data-a="modo" data-v="1" class="${c.conf ? 'on' : ''}"><b>Confronto</b><span>Suas tampinhas têm nome e evoluem a cada partida nesta sala.</span></button></div>` : `<p style="margin-top:10px">Modo: ${c.conf ? 'Confronto, com tampinhas que evoluem' : 'partida avulsa'}</p>`}${c.conf ? times() + '<p class="sub" style="margin:10px 0 0">A de cima joga mais atrás. Toque nos nomes para mudar.</p>' : ''}
  ${d ? `<div class="g3"><div class="cp"><label for="cg">Vence com</label><select id="cg" data-c="gols">${op(GOLS, c.gols)}</select></div><div class="cp"><label for="ct">Tempo para mirar</label><select id="ct" data-c="tempo">${op([[10, '10 segundos'], [15, '15 segundos'], [25, '25 segundos']], c.tempo)}</select></div><label class="ck"><input type="checkbox" data-c="pod" ${c.pod ? 'checked' : ''}>Poderes no campo</label><label class="ck"><input type="checkbox" data-c="cones" ${c.cones ? 'checked' : ''}>Cones no meio</label>${vz[0] || vz[1] ? `<div class="cp"><label for="cn">Nível do bot</label><select id="cn" data-c="nivel">${op(Object.entries(R.NIVEIS).map(([k, v]) => [k, v[0]]), c.nivel)}</select></div>` : ''}</div>` : `<p class="sub">Vence quem fizer ${c.gols} ${c.gols > 1 ? 'gols' : 'gol'}. ${c.tempo} segundos para mirar, ${c.pod ? 'com' : 'sem'} poderes${c.cones ? ' e com cones' : ''}.</p>`}
  <div class="li">${d ? `<button class="bt p" data-a="comecar" ${G.gente.length < 2 ? 'disabled' : ''}>${G.gente.length < 2 ? 'Esperando amigos' : `Começar ${vz[0] || vz[1] ? 'contra o bot' : [0, 1].map((t) => G.gente.filter((p) => p.t === t).length).join(' x ')}`}</button>` : '<p style="align-self:center">Esperando o dono da sala começar</p>'}<button class="bt g" data-a="sair">Sair</button></div></div>`);
}
const nome = () => { const n = $('#nome')?.value.trim(); if (!n) { aviso('Digite seu nome primeiro.'); $('#nome')?.focus(); return null; } ls.set('nome', n); return n; };
async function entrar(s) { s = String(s).trim().toUpperCase(); const tok = ls.get('sala:' + s), n = tok ? 'x' : nome(); if (!n) return; net.sala = s; const r = await api({ op: 'entrar', sala: s, tok, nome: n }); if (r) entra(r); }
const A = {
  criar: async () => { const n = nome(); if (!n) return; const r = await api({ op: 'criar', nome: n }); if (r) entra(r); }, entrar: (d) => entrar(d.v), limpa: () => { history.replaceState(null, '', location.pathname); inicio(); }, telabot: () => { const n = $('#nome').value.trim(); if (n) ls.set('nome', n); telaBot(); }, inicio, ajuda,
  som: () => { som = !som; ls.set('som', som); inicio(); }, sair: () => { history.replaceState(null, '', location.pathname); inicio(); },
  bot: () => { const g = R.nova(); R.entra(g, ls.get('nome') || 'Você'); R.entra(g, 'Bot ' + R.NIVEIS[bot.nivel][0], true); g.solo = true; g.cfg.gols = bot.gols; R.comeca(g, Date.now()); raw = g; modo = 'bot'; G = null; faseN = ''; zoaV = 0; pensa = null; recebe(R.visao(g, 0)); },
  copia: async () => { const u = location.origin + location.pathname + '?sala=' + net.sala; try { await navigator.clipboard.writeText(u); aviso('Convite copiado. Mande para seu amigo.'); } catch { prompt('Copie o link:', u); } },
  comecar: async () => { const r = await api({ op: 'comecar' }); if (r) chegou(r); }, ok: () => podeMirar() && manda(true), forma: (d) => { toca('tique'); age({ t: 'forma', f: d.v }); }, zoa: (d) => age({ t: 'zoa', i: +d.i }), rev: () => age({ t: 'rev' }), volta: () => age({ t: 'sala' }), lado: (d) => age({ t: 'lado', lado: +d.v }),
  sel: (d) => podeMirar() && escolhe(+d.i), camera: () => { fpOn = !fpOn; ls.set('cam', fpOn ? 'fp' : 'cima'); arr = null; toca('tique'); pe2(); },
  modo: async (d) => { const r = await api({ op: 'config', cfg: { conf: d.v === '1' } }); if (r) chegou(r); }, upar: (d) => { toca('pega'); age({ t: 'upar', i: +d.i, k: d.k }); }, sobe: (d) => age({ t: 'sobe', i: +d.i }),
  pod: (d) => { if (!podeMirar()) return; const i = +d.i; if (podI === i) { podI = -1; pod = null; } else { podI = i; pod = d.v; } toca('tique'); pe2(); age({ t: 'pod', n: G.n, pod }); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset); });
document.addEventListener('change', async (e) => { const t = e.target, v = t.type === 'checkbox' ? t.checked : /^\d+$/.test(t.value) ? +t.value : t.value; if (t.dataset.n) return age({ t: 'nome', i: +t.dataset.n, nome: String(t.value) }); if (t.dataset.b) bot[t.dataset.b] = v; if (t.dataset.c) { const r = await api({ op: 'config', cfg: { [t.dataset.c]: v } }); if (r) chegou(r); } });
document.addEventListener('submit', (e) => { e.preventDefault(); entrar($('#cod').value); });
try { if (!/[?&]2d\b/.test(location.search)) D3 = criar3d($('#c3'), asfalto, MX, MY, PI); } catch (e) { console.warn('Sem 3D neste aparelho:', e.message); $('#c3').remove(); }
mede(); inicio(); requestAnimationFrame(quadro); const s0 = (new URLSearchParams(location.search).get('sala') || '').toUpperCase(); if (s0 && ls.get('sala:' + s0)) entrar(s0);
