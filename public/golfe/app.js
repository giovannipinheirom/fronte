import * as F from './fisica.js';
import * as R from './regras.js';
const { W, H, RB } = F, $ = (s) => document.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ls = { get: (k) => { try { return JSON.parse(localStorage.getItem('golfe:' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('golfe:' + k, JSON.stringify(v)); } catch {} } };
const COR = ['#ff5a3c', '#3a6cf0', '#ffc928', '#a24bd8'], T = '#1f3a2a', CR = '#fff6df';
let G = null, modo = null, raw = null, net = { sala: '', tok: '', v: 0, timer: 0, falhas: 0 }, desl = 0, rttMin = 1e9;
let anim = null, jogado = 0, tiro = [0, 0], arr = null, travado = false, faseN = '', zoaV = 0, part = [], letras = [], treme = 0, arma = null, novasAte = 0, esperaAte = 0;
let solo = { bots: 2, nivel: 'normal', mapa: 'sorteio', rod: 5 }, som = ls.get('som') !== false;
const agora = () => (modo === 'net' ? Date.now() + desl : Date.now());

// ---------- som ----------
let ac; function toca(t, f = 1) {
  if (!som) return; try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const n = ac.currentTime;
    const o = (h, a, d, v, tp = 'triangle', h2) => { const x = ac.createOscillator(), q = ac.createGain(); x.type = tp; x.frequency.setValueAtTime(h, n + a); if (h2) x.frequency.exponentialRampToValueAtTime(h2, n + a + d); q.gain.setValueAtTime(v, n + a); q.gain.exponentialRampToValueAtTime(0.0001, n + a + d); x.connect(q); q.connect(ac.destination); x.start(n + a); x.stop(n + a + d); };
    const r = (d, fr, v) => { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), w = ac.createGain(); q.type = 'lowpass'; q.frequency.value = fr; w.gain.value = v; s.buffer = b; s.connect(q); q.connect(w); w.connect(ac.destination); s.start(); };
    ({ toc: () => o(700 + Math.random() * 300, 0, 0.06, 0.14 * f, 'triangle', 260), taco: () => { o(420, 0, 0.09, 0.22, 'square', 130); r(0.08, 3000, 0.2); }, boom: () => r(0.7, 500, 0.8), canhao: () => r(0.4, 900, 0.6), portal: () => o(300, 0, 0.3, 0.13, 'sine', 1300), agua: () => { r(0.5, 1100, 0.4); o(500, 0.05, 0.3, 0.1, 'sine', 120); }, buraco: () => [523, 659, 784, 1047].forEach((h, i) => o(h, i * 0.08, 0.25, 0.15)), tique: () => o(1000, 0, 0.04, 0.07, 'square'), poe: () => o(240, 0, 0.12, 0.2, 'square', 420), mu: () => o(190, 0, 0.5, 0.16, 'sawtooth', 120) })[t]?.();
  } catch {}
}
function aviso(m) { const d = document.createElement('div'); d.textContent = m; $('#avisos').append(d); setTimeout(() => d.remove(), 3000); }
function grito(t, s = '', ms = 1700) { const g = $('#grito'); g.innerHTML = `<span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span>`; clearTimeout(grito.t); grito.t = setTimeout(() => (g.innerHTML = ''), ms); }

// ---------- câmera ----------
const cv = $('#cv'); let cx = cv.getContext('2d'), K = 1, pe = false, DPR = 1, fundo = null, fundoId = '';
const M = 16;
function mede() { const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; DPR = Math.min(2, devicePixelRatio || 1); cv.width = r.width * DPR; cv.height = r.height * DPR; pe = r.height > r.width * 0.95; K = pe ? Math.min(r.width / (H + 2 * M), r.height / (W + 2 * M)) : Math.min(r.width / (W + 2 * M), r.height / (H + 2 * M)); fundo = null; }
new ResizeObserver(mede).observe(cv);
const giro = () => (pe ? Math.PI / 2 : 0);
function transf() { cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.translate(cv.width / DPR / 2, cv.height / DPR / 2); cx.scale(K, K); if (pe) cx.rotate(-Math.PI / 2); cx.translate(-W / 2, -H / 2); }
function doPonto(e) { const r = cv.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / K, y = (e.clientY - r.top - r.height / 2) / K; if (pe) [x, y] = [-y, x]; return [x + W / 2, y + H / 2]; }

// ---------- desenho ----------
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); };
function pista(id) {
  const c = document.createElement('canvas'), k = 1.5, mp = F.MAPA[id]; c.width = (W + 2 * M) * k; c.height = (H + 2 * M) * k; const x = c.getContext('2d'); x.scale(k, k); x.translate(M, M);
  x.fillStyle = '#b9743d'; x.strokeStyle = T; x.lineWidth = 4; x.beginPath(); x.roundRect(-M + 2, -M + 2, W + 2 * M - 4, H + 2 * M - 4, 16); x.fill(); x.stroke();
  x.save(); x.beginPath(); x.roundRect(0, 0, W, H, 6); x.clip(); for (let i = 0; i < 11; i++) { x.fillStyle = i % 2 ? '#7cc45c' : '#72ba52'; x.fillRect(i * 100, 0, 100, H); }
  for (let i = 0; i < 260; i++) { const a = Math.random() * W, b = Math.random() * H; x.strokeStyle = '#5aa33f88'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 2, b - 7); x.moveTo(a + 4, b); x.lineTo(a + 7, b - 6); x.stroke(); }
  const forma = (q, f) => { x.beginPath(); q.length === 3 ? x.arc(q[0], q[1], q[2] + f, 0, 7) : x.roundRect(q[0] - f, q[1] - f, q[2] + 2 * f, q[3] + 2 * f, 10 + f); };
  for (const q of mp.s) { x.fillStyle = '#d6b563'; forma(q, 4); x.fill(); x.fillStyle = '#f2d98c'; forma(q, 0); x.fill(); x.save(); forma(q, 0); x.clip(); x.fillStyle = '#cfae5e'; const w = q[3] ? q[2] : q[2] * 2, h = q[3] || q[2] * 2, a = q[3] ? q[0] : q[0] - q[2], b = q[3] ? q[1] : q[1] - q[2]; for (let i = 0; i < 90; i++) x.fillRect(a + Math.random() * w, b + Math.random() * h, 3, 3); x.restore(); }
  x.fillStyle = '#4f9a3c'; for (const q of mp.a) { forma(q, 7); x.fill(); } x.fillStyle = '#3fa9e0'; for (const q of mp.a) { forma(q, 0); x.fill(); } x.save(); x.beginPath(); for (const q of mp.a) q.length === 3 ? (x.moveTo(q[0] + q[2], q[1]), x.arc(q[0], q[1], q[2], 0, 7)) : x.rect(...q); x.clip(); x.strokeStyle = '#a9def7'; x.lineWidth = 4; x.lineCap = 'round'; for (let i = 0; i < 130; i++) { const a = Math.random() * W, b = Math.random() * H; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 9, b - 7, a + 18, b); x.stroke(); } x.restore();
  x.restore(); x.fillStyle = '#5aa33f'; x.beginPath(); x.roundRect(mp.ini[0] - 26, mp.ini[1] - 66, 52, 132, 12); x.fill(); x.strokeStyle = '#ffffff99'; x.lineWidth = 3; x.setLineDash([8, 7]); x.stroke(); x.setLineDash([]);
  x.lineCap = 'round'; const mur = (w, cr, dy = 0) => { x.strokeStyle = cr; for (const m of mp.m) { x.lineWidth = m[4] * 2 + w; x.beginPath(); x.moveTo(m[0], m[1] + dy); x.lineTo(m[2] + 0.01, m[3] + dy); x.stroke(); } };
  x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); mur(4, '#0003', 7); mur(4, T); mur(-3, '#d08a4c'); mur(-13, '#e3a266'); x.restore();
  x.fillStyle = '#5aa33f'; circ(x, ...mp.fim, F.RH + 10); x.fill(); x.fillStyle = '#14251b'; circ(x, ...mp.fim, F.RH - 2); x.fill(); return c;
}
function bandeira(t) { const [x, y] = F.MAPA[G.mapa].fim; cx.save(); cx.translate(x, y); cx.rotate(giro()); cx.lineCap = 'round'; cx.strokeStyle = T; cx.lineWidth = 7; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(0, -72); cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = 3.5; cx.stroke(); const s = Math.sin(t / 240) * 5; cx.fillStyle = '#ff5a3c'; cx.strokeStyle = T; cx.lineWidth = 3; cx.lineJoin = 'round'; cx.beginPath(); cx.moveTo(1, -72); cx.quadraticCurveTo(22, -72 + s, 42, -57 + s); cx.quadraticCurveTo(20, -50 - s, 1, -42); cx.closePath(); cx.fill(); cx.stroke(); cx.restore(); }
function ponta(x, y, dx, dy, s, c) { cx.fillStyle = c; cx.beginPath(); cx.moveTo(x + dx * s, y + dy * s); cx.lineTo(x - dy * s * 0.8, y + dx * s * 0.8); cx.lineTo(x + dy * s * 0.8, y - dx * s * 0.8); cx.closePath(); cx.fill(); }
function desArma(a, k, t, mini, explodiu) {
  const D = F.DIR[a.d ?? 0]; cx.save(); cx.lineJoin = cx.lineCap = 'round'; cx.strokeStyle = T; cx.lineWidth = 3.5; const { x, y } = a, R = F.RAIO;
  const caixa = (c, s = 20) => { cx.fillStyle = c; cx.beginPath(); cx.roundRect(-s, -s, 2 * s, 2 * s, 8); cx.fill(); cx.stroke(); };
  if (a.id === 'cola') { cx.fillStyle = '#f3f0d6'; cx.beginPath(); for (let i = 0; i <= 40; i++) { const g = (i / 40) * 6.2832, r = R.cola * (0.93 + 0.09 * Math.sin(g * 5 + 1)); cx[i ? 'lineTo' : 'moveTo'](x + Math.cos(g) * r, y + Math.sin(g) * r); } cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; circ(cx, x - 18, y - 16, 10); cx.fill(); circ(cx, x + 14, y + 20, 6); cx.fill(); }
  else if (a.id === 'oleo') { cx.fillStyle = '#2e2a44'; cx.beginPath(); for (let i = 0; i <= 40; i++) { const g = (i / 40) * 6.2832, r = R.oleo * (0.92 + 0.1 * Math.sin(g * 3)); cx[i ? 'lineTo' : 'moveTo'](x + Math.cos(g) * r, y + Math.sin(g) * r); } cx.fill(); cx.lineWidth = 5; for (const [c, r] of [['#7ad3ff', 40], ['#d884ff', 29], ['#ffd86b', 18]]) { cx.strokeStyle = c + 'aa'; cx.beginPath(); cx.arc(x, y, r, t / 900 + r, t / 900 + r + 2.2); cx.stroke(); } }
  else if (a.id === 'ventilador') { if (!mini) for (let i = 0; i < 9; i++) { const f = ((t / 420 + i / 9) % 1), l = 30 + f * 235, o = ((i * 37) % 90) - 45; cx.strokeStyle = '#ffffff'; cx.globalAlpha = (1 - f) * 0.8; cx.lineWidth = 4; const px = x + D[0] * l - D[1] * o, py = y + D[1] * l + D[0] * o; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px + D[0] * 24, py + D[1] * 24); cx.stroke(); } cx.globalAlpha = 1; cx.strokeStyle = T; cx.lineWidth = 3.5; cx.translate(x, y); cx.fillStyle = '#e8eef2'; circ(cx, 0, 0, 23); cx.fill(); cx.stroke(); cx.save(); cx.rotate(mini ? 0 : t / 60); cx.fillStyle = '#3a9ad9'; for (let i = 0; i < 3; i++) { cx.rotate(2.0944); cx.beginPath(); cx.ellipse(0, -11, 6, 10, 0.5, 0, 7); cx.fill(); } cx.restore(); ponta(D[0] * 29, D[1] * 29, D[0], D[1], 11, '#ff5a3c'); }
  else if (a.id === 'trampolim') { cx.fillStyle = '#ff5a3c'; circ(cx, x, y, R.trampolim); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; circ(cx, x, y, 18); cx.fill(); cx.fillStyle = '#ff5a3c'; circ(cx, x, y, 10); cx.fill(); }
  else if (a.id === 'portal') { const p = (X, Y, c, s) => { cx.save(); cx.translate(X, Y); cx.rotate((t / 400) * s); cx.fillStyle = c; circ(cx, 0, 0, 25); cx.fill(); cx.stroke(); cx.strokeStyle = '#ffffffcc'; cx.lineWidth = 4; for (let i = 0; i < 3; i++) { cx.rotate(2.0944); cx.beginPath(); cx.arc(0, 0, 14, 0, 1.3); cx.stroke(); } cx.restore(); }; if (!mini) { const [X, Y] = F.saidaPortal(a); cx.setLineDash([5, 12]); cx.strokeStyle = '#ffffffbb'; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(X, Y); cx.stroke(); cx.setLineDash([]); cx.strokeStyle = T; p(X, Y, '#ff9d2e', -1); } p(x, y, '#5b4be0', 1); }
  else if (a.id === 'canhao') { cx.translate(x, y); cx.rotate(Math.atan2(D[1], D[0])); cx.fillStyle = '#454b57'; cx.beginPath(); cx.roundRect(-14, -13, 46, 26, 6); cx.fill(); cx.stroke(); cx.fillStyle = '#8a4f22'; circ(cx, -3, 0, 20); cx.fill(); cx.stroke(); cx.fillStyle = '#d08a4c'; circ(cx, -3, 0, 9); cx.fill(); cx.stroke(); }
  else if (a.id === 'vaca') { let X = x, Y = y, s = 1; if (!mini) { [X, Y, s] = F.vacaEm(a, k); cx.setLineDash([3, 11]); cx.strokeStyle = '#ffffffbb'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(x - D[0] * 90, y - D[1] * 90); cx.lineTo(x + D[0] * 90, y + D[1] * 90); cx.stroke(); cx.setLineDash([]); cx.strokeStyle = T; cx.lineWidth = 3.5; } cx.translate(X, Y); cx.rotate(giro()); if (mini) cx.scale(0.72, 0.72); cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(0, 4, 34, 26, 0, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = T; for (const [a1, b1, c1, d1] of [[-19, 8, 9, 7], [16, 17, 10, 6], [21, -4, 7, 6]]) { cx.beginPath(); cx.ellipse(a1, b1, c1, d1, 0.4, 0, 7); cx.fill(); } cx.fillStyle = '#fff'; for (const e of [-1, 1]) { cx.beginPath(); cx.ellipse(e * 20, -19, 9, 6, e * 0.4, 0, 7); cx.fill(); cx.stroke(); } cx.beginPath(); cx.roundRect(-15, -30, 30, 34, 13); cx.fill(); cx.stroke(); cx.fillStyle = '#ffb3b0'; cx.beginPath(); cx.roundRect(-16, -10, 32, 17, 9); cx.fill(); cx.stroke(); cx.fillStyle = T; for (const e of [-1, 1]) { circ(cx, e * 6, -18, 3); cx.fill(); circ(cx, e * 6, -2, 2.4); cx.fill(); } }
  else if (a.id === 'moinho') { cx.fillStyle = '#d08a4c'; const p = F.pasEm(mini ? 20 : k), L = mini ? 24 : R.moinho; for (const [w, c] of [[16, T], [10, '#fff3c9']]) { cx.lineWidth = mini ? w * 0.6 : w; cx.strokeStyle = c; for (const [c1, s1] of p) { cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + c1 * L, y + s1 * L); cx.stroke(); } } cx.lineWidth = 3.5; cx.strokeStyle = T; cx.fillStyle = '#ff5a3c'; circ(cx, x, y, mini ? 8 : 14); cx.fill(); cx.stroke(); }
  else if (a.id === 'ima') { if (!mini) { cx.strokeStyle = '#ff5a3c'; cx.lineWidth = 3; for (let i = 0; i < 3; i++) { const f = 1 - ((t / 1400 + i / 3) % 1); cx.globalAlpha = 0.5 * (1 - f) + 0.08; circ(cx, x, y, 24 + f * (R.ima - 24)); cx.stroke(); } cx.globalAlpha = 1; } cx.translate(x, y); cx.rotate(giro()); for (const [w, c] of [[19, T], [12, '#e2352b']]) { cx.lineCap = 'butt'; cx.lineWidth = w; cx.strokeStyle = c; cx.beginPath(); cx.moveTo(-13, -18 - (w > 15 ? 3 : 0)); cx.lineTo(-13, 2); cx.arc(0, 2, 13, Math.PI, 0, true); cx.lineTo(13, -18 - (w > 15 ? 3 : 0)); cx.stroke(); } cx.fillStyle = '#e8eef2'; cx.fillRect(-19, -18, 12, 9); cx.fillRect(7, -18, 12, 9); }
  else if (a.id === 'falso') { cx.fillStyle = '#5aa33f'; circ(cx, x, y, 33); cx.fill(); cx.fillStyle = '#14251b'; circ(cx, x, y, 21); cx.fill(); cx.save(); cx.translate(x, y); cx.rotate(giro()); cx.lineWidth = 5; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(0, mini ? -26 : -44); cx.stroke(); cx.fillStyle = '#ffc928'; cx.lineWidth = 3; const h = mini ? -26 : -44; cx.beginPath(); cx.moveTo(0, h); cx.lineTo(26, h + 9); cx.lineTo(0, h + 19); cx.closePath(); cx.fill(); cx.stroke(); cx.restore(); }
  else if (a.id === 'mina') { cx.fillStyle = explodiu ? '#6b5a48' : '#39404c'; for (let i = 0; i < 8; i++) { const g = (i / 8) * 6.2832; cx.beginPath(); cx.moveTo(x + Math.cos(g) * 15, y + Math.sin(g) * 15); cx.lineTo(x + Math.cos(g) * 25, y + Math.sin(g) * 25); cx.lineWidth = 6; cx.stroke(); } cx.lineWidth = 3.5; circ(cx, x, y, 18); cx.fill(); cx.stroke(); if (!explodiu) { cx.fillStyle = t % 900 < 450 ? '#ff5a3c' : '#7a2418'; circ(cx, x, y, 7); cx.fill(); } }
  cx.restore();
}
function bola(b, i, alpha = 1) { cx.save(); cx.globalAlpha = alpha; cx.fillStyle = '#0004'; circ(cx, b[0] + 4, b[1] + 6, RB); cx.fill(); cx.fillStyle = COR[i]; cx.strokeStyle = T; cx.lineWidth = 3; circ(cx, b[0], b[1], RB); cx.fill(); cx.stroke(); cx.fillStyle = '#fffd'; circ(cx, b[0] - 4, b[1] - 4, 4); cx.fill(); cx.restore(); }
function escreve(s, x, y, dy, tam, c, a = 1) { cx.save(); cx.translate(x, y); cx.rotate(giro()); cx.globalAlpha = a; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.font = `800 ${tam}px Figtree,system-ui,sans-serif`; cx.strokeStyle = T; cx.lineWidth = 6; cx.strokeText(s, 0, dy); cx.fillStyle = c; cx.fillText(s, 0, dy); cx.restore(); }
function solta(x, y, c, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = Math.random() * v; part.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, c: Array.isArray(c) ? c[i % c.length] : c, t: 1, s: 4 + Math.random() * 6 }); } }

const demo = [{ id: 'moinho', x: 545, y: 300, d: 0 }, { id: 'vaca', x: 850, y: 250, d: 2 }, { id: 'cola', x: 230, y: 330, d: 0 }, { id: 'ventilador', x: 610, y: 590, d: 6 }];
function quadro(t) {
  requestAnimationFrame(quadro); if (!cv.width) return; const id = G?.mapa || 'quintal'; if (!fundo || fundoId !== id) { fundo = pista(id); fundoId = id; }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); transf(); if (treme > 0.4) { cx.translate((Math.random() - 0.5) * treme, (Math.random() - 0.5) * treme); treme *= 0.88; }
  cx.drawImage(fundo, -M, -M, W + 2 * M, H + 2 * M); if (anim) roda(t);
  const s = anim?.s, jog = G && G.fase !== 'lobby', k = s ? s.k0 + s.k : jog ? G.k0 : Math.floor(t / 8.33), arm = jog ? G.arm : demo; arm.forEach((a, i) => desArma(a, k, t, false, s?.minas[i]));
  if (jog) {
    if (t < novasAte && !s) for (const i of G.novas || []) { const a = G.arm[i]; if (!a) continue; cx.strokeStyle = '#fff'; cx.lineWidth = 5; circ(cx, a.x, a.y, 44 + Math.sin(t / 90) * 5); cx.stroke(); escreve(a.por === G.me ? `${F.ARMA[a.id][0]} (sua)` : `${F.ARMA[a.id][0]} de ${G.pl[a.por].nome}`, a.x, a.y, -56, 23, '#fff'); }
    const bs = s ? s.b.filter((q) => !q.dentro).map((q) => [q.i, [q.x, q.y]]) : G.fase === 'arma' ? [] : G.bolas.map((b, i) => [i, b]).filter(([i]) => !G.fora[i]);
    for (const [i, b] of bs) if (i !== G.me) bola(b, i); const eu = bs.find(([i]) => i === G.me); if (eu) bola(eu[1], G.me); if (!s) for (const [i, b] of bs) if (i !== G.me && !bs.some(([j, q]) => j !== i && Math.hypot(q[0] - b[0], q[1] - b[1]) < 70)) escreve(G.pl[i].nome, b[0], b[1], 34, 18, '#fff', 0.9);
    if (G.fase === 'mira' && !s && eu) {
      const b = eu[1]; if (!travado && !arr) { cx.strokeStyle = '#fff'; cx.lineWidth = 4; cx.globalAlpha = 0.5 + 0.4 * Math.sin(t / 200); circ(cx, b[0], b[1], RB + 10); cx.stroke(); cx.globalAlpha = 1; }
      const f = Math.hypot(...tiro); if (f > 0.03) { const ux = tiro[0] / f, uy = tiro[1] / f, L = 34 + f * 215, c = f < 0.4 ? '#fff' : f < 0.75 ? '#ffd23f' : '#ff5a3c'; for (const [w, q] of [[13, T], [7, travado ? '#d8dccb' : c]]) { cx.strokeStyle = q; cx.lineWidth = w; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(b[0] + ux * 24, b[1] + uy * 24); cx.lineTo(b[0] + ux * L, b[1] + uy * L); cx.stroke(); } ponta(b[0] + ux * (L + 3), b[1] + uy * (L + 3), ux, uy, 22, T); ponta(b[0] + ux * (L + 2), b[1] + uy * (L + 2), ux, uy, 15, travado ? '#d8dccb' : c); }
    }
    if (G.fase === 'arma' && arma?.x !== undefined && !G.ok[G.me]) { const m = F.podeArmar(G.mapa, G.arm, arma); cx.globalAlpha = 0.85; desArma(arma, 0, t); cx.globalAlpha = 1; cx.strokeStyle = m ? '#e2352b' : '#fff'; cx.lineWidth = 5; cx.setLineDash([10, 8]); circ(cx, arma.x, arma.y, 46); cx.stroke(); cx.setLineDash([]); if (m) escreve(m, arma.x, arma.y, -58, 21, '#fff'); }
    if (G.fase === 'arma' && G.esc[G.me]) { const a = G.esc[G.me]; desArma(a, 0, t); escreve('Sua armadilha', a.x, a.y, -52, 21, '#fff'); }
    bandeira(t);
  }
  for (const p of part) { p.x += p.vx / 60; p.y += p.vy / 60; p.vx *= 0.94; p.vy *= 0.94; p.t -= 0.022; cx.globalAlpha = Math.max(0, p.t); cx.fillStyle = p.c; cx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } cx.globalAlpha = 1; part = part.filter((p) => p.t > 0);
  for (const l of letras) { escreve(l.s, l.x, l.y, -26 - (1 - l.t) * 36, 23, l.c, Math.min(1, l.t * 2)); l.t -= 0.013; } letras = letras.filter((l) => l.t > 0); relogio();
}
const FRASE = { cola: 'Grudou!', oleo: 'Escorregou!', ventilador: 'Vuuush!', trampolim: 'Boing!', portal: 'Sumiu!', canhao: 'Fogo!', vaca: 'Muuu!', moinho: 'Pá!', ima: 'Puxou!', falso: 'De volta ao começo!', mina: 'Bum!' };
function roda(t) {
  const A = anim, s = A.s; if (!A.t0) A.t0 = t - 16; let n = Math.min(10, Math.floor(((t - A.t0) / 1000) * F.FPS) - A.feito);
  while (n-- > 0 && !A.fim) {
    const e0 = s.ev.length; if (!F.passo(s)) A.fim = t; A.feito++;
    for (const [x, y, v] of s.hits) { if (v === 9999) { toca('boom'); treme = 24; solta(x, y, ['#ff5a3c', '#ffd23f', '#5b4a35'], 60, 800); } else if (v === 8888) { toca('canhao'); treme = 9; solta(x, y, '#ffffffcc', 16, 300); } else if (v === 7777) { toca('portal'); solta(x, y, ['#5b4be0', '#ff9d2e'], 14, 260); } else if (v === 6666) { toca('agua'); solta(x, y, ['#a9def7', '#fff'], 30, 420); } else if (v === 5555) { toca('buraco'); solta(x, y, [...COR, '#fff'], 60, 700); } else { toca('toc', Math.min(1, v / 700)); if (v > 500) solta(x, y, '#e8f7dc', 6, v * 0.3); } }
    for (const e of s.ev.slice(e0)) {
      const q = s.b.find((b) => b.i === e[1]), c = COR[e[1]];
      if (e[0] === 'arm') { const a = s.arm[e[2]], ch = e[1] + '-' + e[2]; if (A.ja.has(ch)) continue; A.ja.add(ch); if (a.id === 'vaca') toca('mu'); letras.push({ s: FRASE[a.id], x: a.x, y: a.y, t: 1, c: '#fff' }); if (a.por === e[1] && ['falso', 'mina', 'cola', 'canhao'].includes(a.id)) grito(e[1] === G.me ? 'Caiu na própria!' : `${G.pl[e[1]].nome} caiu na própria!`, '', 1500); }
      else if (e[0] === 'agua') letras.push({ s: 'Splash!', x: s.b.find((b) => b.i === e[1]).ox, y: q.oy, t: 1, c: '#d3f1ff' });
      else if (e[0] === 'buraco') { const tk = G.tac[e[1]] || A.tac[e[1]]; grito(tk === 1 ? 'Na primeira!' : e[1] === G.me ? 'Embocou!' : `${G.pl[e[1]].nome} embocou`, `${tk} ${tk === 1 ? 'tacada' : 'tacadas'}`, 1500); letras.push({ s: 'Dentro!', x: q.x, y: q.y, t: 1, c }); }
    }
  }
  if (A.feito < ((t - A.t0) / 1000) * F.FPS - 90) A.t0 = t - (A.feito / F.FPS) * 1000;
  if (A.fim && t - A.fim > 250) { anim = null; pinta(); }
}

// ---------- entrada ----------
const podeTacar = () => G?.fase === 'mira' && !anim && !travado && !G.fora[G.me] && agora() < G.ate, podeArmar2 = () => G?.fase === 'arma' && !anim && !G.ok[G.me] && agora() < G.ate;
cv.addEventListener('pointerdown', (e) => { const p = doPonto(e); if (podeArmar2() && arma) { arma.x = p[0]; arma.y = p[1]; arr = { id: e.pointerId, arma: true }; limita(); pe2(); } else if (podeTacar()) arr = { id: e.pointerId, p }; else return; try { cv.setPointerCapture(e.pointerId); } catch {} });
const limita = () => { arma.x = Math.round(Math.max(20, Math.min(W - 20, arma.x))); arma.y = Math.round(Math.max(20, Math.min(H - 20, arma.y))); };
cv.addEventListener('pointermove', (e) => { if (!arr || arr.id !== e.pointerId) return; const p = doPonto(e); if (arr.arma) { if (!arma) return; arma.x = p[0]; arma.y = p[1]; limita(); return; } if (!podeTacar()) return (arr = null); const dx = arr.p[0] - p[0], dy = arr.p[1] - p[1], d = Math.hypot(dx, dy), f = d < 10 ? 0 : Math.min(1, d / 230) / d; tiro = [dx * f, dy * f]; });
const largou = (e) => { if (!arr || arr.id !== e.pointerId) return; const a = arr; arr = null; if (a.arma) return pe2(); if (podeTacar()) { pe2(); if (Math.hypot(...tiro) > 0.03) age({ t: 'tiro', n: G.n, v: tiro }); } }; cv.addEventListener('pointerup', largou); cv.addEventListener('pointercancel', largou);

// ---------- barras ----------
let ultT = -1;
function relogio() {
  const el = $('#rel i'); if (!el || !G) return; const v = !anim && (G.fase === 'mira' || G.fase === 'arma'), tot = G.fase === 'mira' ? G.cfg.tempo * 1000 : 25000, f = v ? Math.max(0, Math.min(1, (G.ate - agora()) / tot)) : 1; el.style.transform = `scaleX(${f})`;
  const s = Math.ceil((G.ate - agora()) / 1000); $('#rel').classList.toggle('q', v && s <= 3); if (v && s !== ultT && s <= 3 && s > 0 && !G.ok[G.me]) toca('tique'); ultT = s;
  if (v && s <= 0 && !G.ok[G.me] && !travado && Date.now() > esperaAte) { esperaAte = Date.now() + 3000; arr = null; if (G.fase === 'mira') taca(); else if (arma?.x !== undefined && !F.podeArmar(G.mapa, G.arm, arma)) poe(); else age({ t: 'arma', rod: G.rod, pula: true }); }
}
function pinta() {
  if (!G || G.fase === 'lobby') return; $('#topo').hidden = $('#pe').hidden = false; const f = G.fase === 'arma' || G.fase === 'mira';
  $('#topo').innerHTML = `${G.pl.map((p, i) => `<div class="jg ${f && G.ok[i] && !anim ? 'ok' : ''}" style="--c:${COR[i]}"><i></i><b>${i === G.me ? 'Você' : esc(p.nome)}</b><em>${G.pts[i]}</em>${G.tac[i] || G.fora[i] ? `<small>${G.fora[i] ? (G.tac[i] ? `embocou em ${G.tac[i]}` : 'estourou') : `${G.tac[i]} ${G.tac[i] === 1 ? 'tacada' : 'tacadas'}`}</small>` : ''}</div>`).join('')}<span class="rd">${esc(F.MAPA[G.mapa].nome)}, rodada ${G.rod} de ${G.cfg.rod}</span><div class="rel" id="rel"><i></i></div>`;
  pe2(); tela(!anim && G.fase === 'placar' ? placar() : !anim && G.fase === 'fim' ? fim() : '');
}
const zo = () => (modo === 'net' ? `<span class="zo">${R.ZOA.map((z, i) => `<button data-a="zoa" data-i="${i}" aria-label="Mandar ${z}">${z}</button>`).join('')}</span>` : '');
const falta = () => G.pl.filter((_, i) => !G.ok[i]).map((p) => esc(p.nome)).join(' e ');
function pe2() {
  let h = '';
  if (G.fase === 'arma' && !anim) {
    if (G.ok[G.me]) h = `<span class="dica" style="width:auto">${falta() ? `Esperando ${falta()}` : 'Tudo pronto'}</span>${zo()}`;
    else { const pos = arma?.x !== undefined; h = `${G.ops[G.me].map((id) => `<button class="ar ${arma?.id === id ? 'on' : ''}" data-a="arma" data-v="${id}"><canvas width="100" height="100" data-m="${id}"></canvas><span>${F.ARMA[id][0]}<small>${F.ARMA[id][1]}</small></span></button>`).join('')}${pos && F.ARMA[arma.id][2] ? '<button class="bt" data-a="gira">Girar</button>' : ''}${pos ? `<button class="bt p" data-a="poe" ${F.podeArmar(G.mapa, G.arm, arma) ? 'disabled' : ''}>Colocar</button>` : `<p class="dica">${arma ? 'Toque na pista para colocar.' : 'Escolha uma armadilha. Ela fica até o fim da partida, para todo mundo.'}</p>`}`; }
  } else if (G.fase === 'mira' && !anim) h = G.fora[G.me] ? `<span class="dica" style="width:auto">Você já terminou. Seque o resto!</span>${zo()}` : travado || G.ok[G.me] ? `<span class="dica" style="width:auto">Esperando ${falta() || 'a tacada'}</span>${zo()}` : `<button class="bt p" data-a="taca" ${Math.hypot(...tiro) > 0.03 ? '' : 'disabled'}>Tacar!</button>${G.rod === 1 ? '<p class="dica">Arraste para trás em qualquer lugar da pista. Quanto mais longe, mais forte.</p>' : ''}`;
  else h = zo() || '<button class="bt" data-a="sair">Sair do treino</button>';
  $('#pe').innerHTML = h; document.querySelectorAll('canvas[data-m]').forEach((c) => { const o = cx, q = c.getContext('2d'), p = pe; cx = q; pe = false; q.translate(50, 50); const k = { cola: 0.72, oleo: 0.58 }[c.dataset.m] || 1.55; q.scale(k, k); if (c.dataset.m === 'falso') q.translate(-3, 7); desArma({ id: c.dataset.m, x: 0, y: 0, d: 7 }, 0, 0, true); cx = o; pe = p; });
}
function taca() { if (travado) return; travado = true; toca('tique'); age({ t: 'tiro', n: G.n, v: tiro, ok: true }); pe2(); }
function poe() { toca('poe'); const a = arma; age({ t: 'arma', rod: G.rod, id: a.id, x: a.x, y: a.y, d: a.d }); }
function tabela() { const R0 = [...Array(G.cfg.rod).keys()]; return `<div class="tb"><table><tr><th>Tacadas</th>${R0.map((i) => `<th>${i + 1}</th>`).join('')}<th>Pontos</th></tr>${G.pl.map((p, i) => [p, i]).sort((a, b) => G.pts[b[1]] - G.pts[a[1]]).map(([p, i]) => `<tr><td><i style="--c:${COR[i]}"></i>${i === G.me ? 'Você' : esc(p.nome)}</td>${R0.map((r) => { const q = G.hist[i][r]; return `<td>${q ? q[0] || '✗' : ''}</td>`; }).join('')}<td>${G.pts[i]}</td></tr>`).join('')}</table></div>`; }
function placar() { return `<div class="cx"><h2>Fim da rodada ${G.rod}</h2>${tabela()}<p class="sub" style="margin:12px 0 0">${G.rod < G.cfg.rod ? 'As armadilhas ficam. Já vem mais uma.' : 'Vem aí o resultado.'}</p></div>`; }
function fim() {
  const m = Math.max(...G.pts), v = G.pl.map((_, i) => i).filter((i) => G.pts[i] === m), eu = v.includes(G.me), n = (i) => (i === G.me ? 'Você' : esc(G.pl[i].nome)), topo = (l) => { const x = Math.max(...l); return x ? [l.indexOf(x), x] : null; }, s = topo(G.sujo), t = topo(G.trouxa);
  return `<div class="cx"><h1>${eu ? (v.length > 1 ? 'Empate!' : 'Venceu!') : 'Perdeu!'}</h1>${eu ? '' : `<p class="sub" style="margin-bottom:0">${v.map(n).join(' e ')} ganhou essa.</p>`}${tabela()}<div class="pr">${s ? `<p><b>Mais sujo:</b> ${n(s[0])}, com ${s[1]} ${s[1] === 1 ? 'vítima' : 'vítimas'} nas armadilhas</p>` : ''}${t ? `<p><b>Mais trouxa:</b> ${n(t[0])}, pego ${t[1]} ${t[1] === 1 ? 'vez' : 'vezes'} pela própria armadilha</p>` : ''}</div><div class="li" style="margin-top:18px">${modo === 'bot' || G.me === 0 ? '<button class="bt p" data-a="rev">Jogar de novo</button>' : '<p style="align-self:center">Esperando o dono da sala</p>'}<button class="bt" data-a="sair">Sair</button></div>${zo()}</div>`;
}
function tela(h) { const el = $('#tela'); if (el.dataset.h === h && el.innerHTML) return; const a = document.activeElement?.id; el.innerHTML = h; el.dataset.h = h; if (a) document.getElementById(a)?.focus(); }

// ---------- estado novo ----------
function recebe(g) {
  const antes = G; G = g; if (g.fase === 'lobby') { anim = null; faseN = ''; return telaSala(); } if (!antes || antes.fase === 'lobby') { tela(''); jogado = g.fase === 'anima' ? g.jog.n - 1 : g.jog?.n || 0; anim = null; mede(); }
  if (antes && antes.fase !== 'lobby' && g.jog && g.jog.n > jogado) { jogado = g.jog.n; anim = { s: F.criar(g.jog), feito: 0, ja: new Set(), tac: g.tac.map((x, i) => x || antes.tac?.[i] + 1 || 1) }; toca('taco'); } else if (g.jog && g.jog.n > jogado) { jogado = g.jog.n; anim = { s: F.criar(g.jog), feito: 0, ja: new Set(), tac: g.tac }; }
  const f = g.fase + g.n + '-' + g.rod; if (f !== faseN) { faseN = f; esperaAte = 0; arr = null; if (g.fase === 'mira') { tiro = g.tiros[g.me] || [0, 0]; travado = g.ok[g.me]; if (antes?.fase === 'arma') { $('#grito').innerHTML = ''; novasAte = performance.now() + 3200; if (g.novas?.length) toca('poe'); } } if (g.fase === 'arma') { arma = null; if (!anim) grito(`Rodada ${g.rod}`, 'Coloque uma armadilha', 1600); } }
  for (const z of g.zoa) if (z.n > zoaV) { zoaV = z.n; if (antes) { const d = document.createElement('div'); d.className = 'bal'; d.innerHTML = `<span>${R.ZOA[z.i]}</span>${z.p === g.me ? 'Você' : esc(g.pl[z.p]?.nome)}`; $('#bals').append(d); setTimeout(() => d.remove(), 2400); } }
  pinta();
}

// ---------- jogadas e rede ----------
let filaR = Promise.resolve(), mandando = 0;
function age(a) {
  if (modo === 'bot') { try { R.age(raw, 0, a, Date.now()); } catch (e) { if (!e.game) throw e; travado = false; return aviso(e.message); } return recebe(R.visao(raw, 0)); }
  const sala = net.sala; mandando++; filaR = filaR.then(async () => { const r = net.sala === sala && (await api({ op: 'agir', a }, a.t === 'tiro')); mandando--; if (r && net.sala === sala) chegou(r); else if (!r && a.ok) travado = false; }).catch(console.error);
}
function chegou(r) { if (r.igual || r.v < net.v || mandando || (r.v === net.v && G)) return; net.v = r.v; recebe(r.g); }
async function api(b, quieto) {
  try {
    const t0 = Date.now(), r = await fetch('/api/golfe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sala: net.sala, tok: net.tok, ...b }) }), j = await r.json();
    if (r.ok) { net.falhas = 0; const t1 = Date.now(), rtt = t1 - t0; rttMin += 3; if (j.agora && rtt <= rttMin) { rttMin = rtt; desl = j.agora - (t0 + t1) / 2; } return j; }
    if (j.semBanco) tela('<div class="cx"><h2>Falta conectar o banco de dados</h2><p class="sub">Na Vercel, abra o projeto, vá em Storage, conecte um Upstash for Redis e faça Redeploy. O treino funciona sem isso.</p><button class="bt p" data-a="inicio">Voltar</button></div>'); else if (r.status === 404 || (r.status === 403 && b.op === 'ver')) { aviso(j.erro); inicio(); } else if (!quieto) aviso(j.erro || 'Erro no servidor.');
  } catch { if (!quieto || ++net.falhas === 4) aviso('Sem conexão. Tentando de novo.'); } return null;
}
function entra(r) { Object.assign(net, { sala: r.sala, tok: r.tok, v: r.v }); ls.set('sala:' + r.sala, r.tok); history.replaceState(null, '', '?sala=' + r.sala); modo = 'net'; raw = null; G = null; faseN = ''; zoaV = r.g.zn; recebe(r.g); ciclo(); }
function ciclo() { clearTimeout(net.timer); if (modo !== 'net') return; const s = net.sala, ms = document.hidden ? 3000 : G?.fase === 'lobby' || G?.fase === 'fim' ? 1300 : travado || G?.ok?.[G.me] ? 500 : 900; net.timer = setTimeout(async () => { if (!mandando) { const r = await api({ op: 'ver', v: net.v }, true); if (r && net.sala === s && modo === 'net') chegou(r); } if (net.sala === s) ciclo(); }, ms); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) ciclo(); });
setInterval(() => { if (modo === 'bot' && raw && !document.hidden && !(anim && raw.fase !== 'anima') && R.avanca(raw, Date.now())) recebe(R.visao(raw, 0)); }, 60);

// ---------- telas ----------
const op = (o, v) => o.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join(''), MAPAS = [['sorteio', 'Sortear'], ...Object.entries(F.MAPA).map(([k, m]) => [k, m.nome])], NIV = Object.entries(R.NIVEIS).map(([k, v]) => [k, v[0]]), ROD = [[3, '3'], [5, '5'], [7, '7']];
const campo = (id, rot, at, o, v) => `<div class="cp"><label for="${id}">${rot}</label><select id="${id}" ${at}>${op(o, v)}</select></div>`;
function inicio() {
  modo = null; G = raw = anim = null; net.sala = ''; clearTimeout(net.timer); $('#topo').hidden = $('#pe').hidden = true; $('#grito').innerHTML = ''; $('#tela').dataset.h = ''; const c = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().slice(0, 5);
  tela(`<div class="cx"><h1>Golfe Sujo</h1><p class="sub">Cada rodada, todo mundo coloca uma armadilha na pista. Depois é só acertar o buraco. Boa sorte com isso.</p><div class="cp"><label for="nome">Seu nome</label><input id="nome" maxlength="12" value="${esc(ls.get('nome') || '')}" autocomplete="nickname"></div>
  ${c ? `<div class="li"><button class="bt p" data-a="entrar" data-v="${esc(c)}">Entrar na sala ${esc(c)}</button><button class="bt" data-a="limpa">Outras opções</button></div>` : `<div class="li"><button class="bt p" data-a="criar">Criar sala</button><button class="bt" data-a="telabot">Treinar com bots</button></div><form id="fe" class="li"><div class="cp"><input id="cod" maxlength="5" placeholder="Código da sala" aria-label="Código da sala" autocomplete="off" style="text-transform:uppercase"></div><button class="bt">Entrar</button></form>`}<hr><div class="li"><button class="bt" data-a="ajuda">Como jogar</button><button class="bt" data-a="som">${som ? 'Desligar som' : 'Ligar som'}</button></div><p style="margin-top:16px"><a href="/">Escolher outro jogo</a></p></div>`);
}
const ajuda = () => tela(`<div class="cx"><h2>Como jogar</h2><ul class="aj"><li>No começo de cada rodada, escolha uma de três armadilhas e coloque na pista. Ninguém vê a sua até todos terminarem.</li><li>As armadilhas ficam até o fim da partida e valem para todo mundo, inclusive para você.</li><li>Arraste para trás para mirar e aperte Tacar. Todas as bolas saem juntas e podem se bater.</li><li>Quanto menos tacadas, mais pontos: 8 se acertar na primeira, 7 na segunda, e assim por diante. Quem for o melhor sozinho ganha mais 2.</li><li>Depois de ${R.MAXT} tacadas sem embocar, você estoura e não pontua.</li><li>Caiu na água, volta para onde estava. Muito rápido, a bola passa por cima do buraco.</li></ul><button class="bt p" data-a="inicio" style="margin-top:14px">Entendi</button></div>`);
const telaBot = () => tela(`<div class="cx"><h2>Treinar com bots</h2><div class="g3">${campo('sb', 'Bots', 'data-b="bots"', [[1, '1 bot'], [2, '2 bots'], [3, '3 bots']], solo.bots)}${campo('sn', 'Nível', 'data-b="nivel"', NIV, solo.nivel)}${campo('sm', 'Pista', 'data-b="mapa"', MAPAS, solo.mapa)}${campo('sr', 'Rodadas', 'data-b="rod"', ROD, solo.rod)}</div><div class="li"><button class="bt p" data-a="bot">Começar</button><button class="bt" data-a="inicio">Voltar</button></div></div>`);
function telaSala() {
  $('#topo').hidden = $('#pe').hidden = true; if (modo === 'bot') return; const d = G.me === 0, c = G.cfg, n = Math.min(4, G.pl.length + c.bots);
  tela(`<div class="cx"><p style="font-weight:600">Código da sala</p><div class="li" style="align-items:center;margin-top:2px"><span class="cod">${esc(net.sala)}</span><button class="bt" data-a="copia">Copiar convite</button></div><hr><p>Na sala (até 4)</p><div class="nj">${G.pl.map((p, i) => `<span style="--c:${COR[i]}"><i></i>${esc(p.nome)}${i === G.me ? ' (você)' : ''}${p.vit ? `, ${p.vit} ${p.vit === 1 ? 'vitória' : 'vitórias'}` : ''}</span>`).join('')}</div>
  ${d ? `<div class="g3">${campo('cm', 'Pista', 'data-c="mapa"', MAPAS, c.mapa)}${campo('cr', 'Rodadas', 'data-c="rod"', ROD, c.rod)}${campo('ct', 'Tempo para tacar', 'data-c="tempo"', [[8, '8 segundos'], [12, '12 segundos'], [20, '20 segundos']], c.tempo)}${campo('cb', 'Bots', 'data-c="bots"', [[0, 'Nenhum'], [1, '1 bot'], [2, '2 bots'], [3, '3 bots']], c.bots)}${c.bots ? campo('cn', 'Nível dos bots', 'data-c="nivel"', NIV, c.nivel) : ''}</div>` : `<p class="sub">Pista: ${MAPAS.find((m) => m[0] === c.mapa)[1].toLowerCase()}. ${c.rod} rodadas, ${c.tempo} segundos por tacada${c.bots ? `, ${c.bots} ${c.bots === 1 ? 'bot' : 'bots'}` : ''}.</p>`}
  <div class="li">${d ? `<button class="bt p" data-a="comecar" ${n < 2 ? 'disabled' : ''}>${n < 2 ? 'Esperando amigos' : `Começar com ${n}`}</button>` : '<p style="align-self:center">Esperando o dono da sala começar</p>'}<button class="bt" data-a="sair">Sair</button></div></div>`);
}
const nome = () => { const n = $('#nome')?.value.trim(); if (!n) { aviso('Digite seu nome primeiro.'); $('#nome')?.focus(); return null; } ls.set('nome', n); return n; };
async function entrar(s) { s = String(s).trim().toUpperCase(); const tok = ls.get('sala:' + s), n = tok ? 'x' : nome(); if (!n) return; net.sala = s; const r = await api({ op: 'entrar', sala: s, tok, nome: n }); if (r) entra(r); }
function comecaBot() { const g = R.nova(); R.entra(g, ls.get('nome') || 'Você'); Object.assign(g.cfg, solo); g.mapa = raw?.mapa; R.comeca(g, Date.now()); raw = g; modo = 'bot'; G = null; faseN = ''; zoaV = 0; recebe(R.visao(g, 0)); }
const A = {
  criar: async () => { const n = nome(); if (!n) return; const r = await api({ op: 'criar', nome: n }); if (r) entra(r); }, entrar: (d) => entrar(d.v), limpa: () => { history.replaceState(null, '', location.pathname); inicio(); }, telabot: () => { const n = $('#nome').value.trim(); if (n) ls.set('nome', n); telaBot(); }, inicio, ajuda, bot: comecaBot,
  som: () => { som = !som; ls.set('som', som); inicio(); }, sair: () => { history.replaceState(null, '', location.pathname); inicio(); }, rev: () => (modo === 'bot' ? comecaBot() : age({ t: 'rev' })),
  copia: async () => { const u = location.origin + location.pathname + '?sala=' + net.sala; try { await navigator.clipboard.writeText(u); aviso('Convite copiado. Mande para seus amigos.'); } catch { prompt('Copie o link:', u); } }, comecar: async () => { const r = await api({ op: 'comecar' }); if (r) chegou(r); },
  arma: (d) => { if (!podeArmar2()) return; arma = { id: d.v, x: arma?.x, y: arma?.y, d: arma?.d ?? 0 }; toca('tique'); pe2(); }, gira: () => { arma.d = (arma.d + 1) % 8; toca('tique'); pe2(); }, poe: () => podeArmar2() && poe(), taca: () => podeTacar() && taca(), zoa: (d) => age({ t: 'zoa', i: +d.i }),
};
document.addEventListener('click', (e) => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset); });
document.addEventListener('change', async (e) => { const t = e.target, v = /^\d+$/.test(t.value) ? +t.value : t.value; if (t.dataset.b) solo[t.dataset.b] = v; if (t.dataset.c) { const r = await api({ op: 'config', cfg: { [t.dataset.c]: v } }); if (r) chegou(r); } });
document.addEventListener('submit', (e) => { e.preventDefault(); entrar($('#cod').value); });
inicio(); requestAnimationFrame(quadro); const s0 = (new URLSearchParams(location.search).get('sala') || '').toUpperCase(); if (s0 && ls.get('sala:' + s0)) entrar(s0);
