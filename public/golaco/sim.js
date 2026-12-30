// Futebol de arena em tempo real. Roda 60 vezes por segundo no aparelho de quem criou a sala; os outros só preveem o próprio jogador.
export const DT = 1 / 60, RB = 0.24, TETO = 7.5, ARENA = { 1: { L: 17, W: 10, gw: 2.3, gh: 2.3, ax: 5.6, az: 4.8 }, 2: { L: 22, W: 13, gw: 2.8, gh: 2.5, ax: 6.8, az: 5.8 } };
export const B = { corre: 1, chuta: 2, passa: 4, bote: 8, finta: 16, roleta: 32, chapeu: 64, caneta: 128, elastico: 256 }, TUDO = 511,
  DRIBLE = { fin: { b: 16, t: 0.3, st: 20, cd: 1.0 }, rol: { b: 32, t: 0.52, st: 26, cd: 1.35 }, cha: { b: 64, t: 0.34, st: 24, cd: 1.3 }, can: { b: 128, t: 0.38, st: 24, cd: 1.3 }, ela: { b: 256, t: 0.42, st: 24, cd: 1.25 } }, NIVEIS = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
export const TGOL = 6.4;
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), hip = Math.hypot, aprox = (a, b, d) => (a < b ? Math.min(b, a + d) : Math.max(b, a - d)), dAng = (a, b) => { let d = (b - a) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return d; };
const lado = (t) => (t ? 1 : -1); // o time 0 defende o gol de x negativo
export const naArea = (A, p) => p.x * lado(p.time) > A.L - A.ax && Math.abs(p.z) < A.az;

// Durante o drible o carrinho passa direto; depois dele há uma pausa em que a bola fica exposta.
export function nova(cfg, elenco) { // elenco: [{ nome, time, bot }]
  const S = { n: cfg.n, dur: cfg.tempo, niv: cfg.nivel, fase: 'conta', ft: 3.2, rel: cfg.tempo, gols: [0, 0], ouro: false, b: {}, j: [], ev: [], en: 0, ult: null, t: 0 };
  S.j = elenco.map((e) => ({ nome: e.nome, time: e.time, bot: !!e.bot, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, st: 100, e: '', et: 0, dx: 0, dz: 0, cd: 0, bl: 0, ch: 0, tb: 0, tc: 0, ant: 0, mao: 0, q: 0, sg: 0, sa: 0, sd: 0, sr: 0, ia: null, ro: 0, dr: 0 })); saida(S, -1); return S;
}
function saida(S, t) { // t = time que tomou o gol e sai com a bola (-1: bola no meio, de ninguém)
  const A = ARENA[S.n], c = [0, 0], q = t < 0 ? -1 : Math.max(S.j.findIndex((p) => p.time === t && !p.bot), -1), dono = t < 0 ? null : S.j[q] || S.j.find((p) => p.time === t); for (const p of [...S.j].sort((a, b) => (b === dono) - (a === dono))) { const k = c[p.time]++, s = lado(p.time); Object.assign(p, { x: s * (k ? A.L * 0.62 : p === dono ? 1 : 5.5), z: k ? 1.5 : 0, vx: 0, vz: 0, yaw: p.time ? Math.PI : 0, st: 100, e: '', et: 0, cd: 0, bl: 0, ch: 0, tb: 0, mao: 0, ia: null, ro: 0, dr: 0 }); }
  S.b = { x: 0, y: 1.6, z: 0, vx: 0, vy: 0, vz: 0, d: -1, ut: -1, pen: -1, im: 0, can: 0, ef: 0 }; if (dono) { const k = S.j.indexOf(dono); Object.assign(S.b, { x: dono.x - lado(t) * 0.72, y: RB, d: k, ut: k }); }
}
const ev = (S, t, x, y, z, i = -1, f = 1) => { S.ev.push([++S.en, t, +x.toFixed(1), +y.toFixed(1), +z.toFixed(1), i, +f.toFixed(1)]); if (S.ev.length > 14) S.ev.shift(); };

// Movimento de um jogador (também usado na previsão do convidado). i = { mx, mz, yaw, pit, b }
export function move(p, i, A, com, livre, bola) { // bola: posição da bola, para o bote sair na direção dela
  const dt = DT, ap = i.b & ~p.ant, m = hip(i.mx, i.mz), mx = m > 1 ? i.mx / m : i.mx, mz = m > 1 ? i.mz / m : i.mz; p.cd = Math.max(0, p.cd - dt); p.bl = Math.max(0, p.bl - dt); let novo = '';
  if (livre && !p.e) {
    if (ap & B.bote && p.cd <= 0 && !com) { const g = naArea(A, p); let a = m > 0.2 ? Math.atan2(mz, mx) : i.yaw; if (bola && !g) { const x = bola.x + (bola.rx || 0) * 0.1 - p.x, z = bola.z + (bola.rz || 0) * 0.1 - p.z, q = Math.atan2(z, x); if (hip(x, z) < 3.4 && Math.abs(dAng(a, q)) < 1.35) a = q; } p.dr = 0; p.e = g ? 'def' : 'car'; p.et = g ? 0.52 : 0.5; p.dx = Math.cos(a); p.dz = Math.sin(a); p.cd = g ? 0.95 : 0.95; p.st = Math.max(0, p.st - 10); p.ch = 0; novo = p.e; }
    else if (p.cd <= 0 && !p.mao) for (const k in DRIBLE) { const D = DRIBLE[k]; if (!(ap & D.b) || p.st < D.st || (!com && k !== 'fin')) continue; let a = m > 0.2 ? Math.atan2(mz, mx) : i.yaw; if (k === 'ela') a = i.yaw + (m > 0.2 && dAng(i.yaw, a) < -0.1 ? -0.8 : 0.8); p.e = novo = k; p.et = D.t; p.dx = Math.cos(a); p.dz = Math.sin(a); p.cd = D.cd; p.st -= D.st; p.ch = 0; break; }
  }
  let vx = 0, vz = 0, ac = 40;
  if (p.e) { p.et -= dt; const k = { car: 14 * Math.max(0.3, p.et / 0.5), def: 10.5 * Math.max(0.2, p.et / 0.52), fin: 11.5, rol: 6.8, cha: 8.6, can: 10, ela: 9.5, lev: 0, tonto: 0 }[p.e] ?? 0; let dx = p.dx, dz = p.dz; if (p.e === 'ela' && p.et > 0.24) { const a = 2 * i.yaw - Math.atan2(dz, dx); dx = Math.cos(a) * 0.75; dz = Math.sin(a) * 0.75; } else if (p.e === 'can') { const a = Math.atan2(dz, dx) + (p.et > 0.17 ? 0.75 : -0.6); dx = Math.cos(a); dz = Math.sin(a); } vx = dx * k; vz = dz * k; ac = p.e === 'tonto' ? 16 : p.e === 'lev' ? 30 : 160; if (p.et <= 0) { if (p.e === 'car' || p.e === 'def') { p.et = p.e === 'def' ? 0.26 : 0.22; p.e = 'lev'; } else p.e = ''; } }
  else if (livre) { const co = i.b & B.corre && p.st > 1 && m > 0.3 && !p.mao; let v = co ? 8.9 : 6.1; if (com) v *= co ? 0.87 : 0.94; if (i.b & B.chuta) v *= 0.75; if (co) p.st = Math.max(0, p.st - 21 * dt); vx = mx * v; vz = mz * v; const va = hip(p.vx, p.vz), al = va > 1 ? (p.vx * mx + p.vz * mz) / va : m; ac = m < 0.1 ? 34 : va > 6.6 ? (al > 0.7 ? 26 : 32) : al > 0 ? 34 : 44; if (!co) p.st = Math.min(100, p.st + (i.b & B.corre && m > 0.3 ? 6 : 17) * dt); }
  p.vx = aprox(p.vx, vx, ac * dt); p.vz = aprox(p.vz, vz, ac * dt); p.x = lim(p.x + p.vx * dt, -A.L + 0.45, A.L - 0.45); p.z = lim(p.z + p.vz * dt, -A.W + 0.45, A.W - 0.45);
  const al = p.e === 'car' || p.e === 'def' || DRIBLE[p.e] ? Math.atan2(p.dz, p.dx) : i.b & (B.chuta | B.passa) ? i.yaw : m > 0.15 ? Math.atan2(mz, mx) : p.yaw; if (livre) p.yaw += dAng(p.yaw, al) * Math.min(1, dt * 15); return novo;
}
// Efeito: segurar para o lado na hora de soltar abre o chute e a bola volta fazendo curva.
export const PERF = [0.78, 0.93], FORCA = (c) => 12.5 + 16.5 * c + (c >= PERF[0] && c <= PERF[1] ? 3.5 : 0), ABRE = 0.2, CURVA = 0.62;
const elev = (pit, c) => lim(pit * 1.05 + 0.05 + c * 0.05, 0, 0.95), lat = (i) => lim(-i.mx * Math.sin(i.yaw) + i.mz * Math.cos(i.yaw), -1, 1);
export function voo(b, yaw, pit, c, la, n) { const P = [], v = FORCA(c), el = elev(pit, c), a = yaw - la * ABRE; let x = b.x, y = Math.max(RB, b.y), z = b.z, vx = Math.cos(a) * Math.cos(el) * v, vz = Math.sin(a) * Math.cos(el) * v, vy = Math.sin(el) * v, ef = la * CURVA; for (let k = 0; k < n * 3; k++) { const h = 1 / 60; vy -= 19 * h; const q = vx; vx -= vz * ef * h; vz += q * ef * h; ef *= 1 - 0.35 * h; x += vx * h; y += vy * h; z += vz * h; if (y < RB) { y = RB; vy = 0; } if (k % 3 === 2) P.push([x, y, z]); } return P; }
function chuta(S, k, i, v, el, tipo, ef = 0) { S.b.ef = ef; const b = S.b, p = S.j[k], c = Math.cos(el); b.d = -1; b.vx = Math.cos(i.yaw) * c * v; b.vz = Math.sin(i.yaw) * c * v; b.vy = Math.sin(el) * v; b.y = Math.max(b.y, RB); if (b.ut >= 0 && S.j[b.ut].time === p.time && b.ut !== k) b.pen = b.ut; else if (b.ut >= 0 && S.j[b.ut].time !== p.time) b.pen = -1; b.ut = k; p.bl = 0.32; p.mao = 0; p.tb = 0; p.yaw = i.yaw; ev(S, tipo, b.x, b.y, b.z, k, v); }

export function passo(S, ins) { // ins[k] = comando de cada jogador (bots são decididos aqui)
  const A = ARENA[S.n], dt = DT, b = S.b; S.t += dt; S.ft -= dt; const vale = S.fase === 'jogo' || S.fase === 'gol', livre = vale;
  if (S.fase === 'conta' && S.ft <= 0) { S.fase = 'jogo'; ev(S, 'apito', 0, 0, 0); }
  if (S.fase === 'gol' && S.ft <= 0) { if (S.ouro || Math.abs(S.gols[0] - S.gols[1]) >= 4) return acaba(S); saida(S, 1 - S.ult.t); S.fase = 'conta'; S.ft = 2.2; }
  if (S.fase === 'fim') return;
  if (S.fase === 'jogo' && !S.ouro) { S.rel -= dt; if (S.rel <= 0) { S.rel = 0; if (S.gols[0] !== S.gols[1]) return acaba(S); S.ouro = true; ev(S, 'ouro', 0, 0, 0); } }
  S.j.forEach((p, k) => {
    const i = p.bot ? cerebro(S, k, A) : ins[k] || { mx: 0, mz: 0, yaw: p.yaw, pit: 0, b: 0 }, com = b.d === k, ap = i.b & ~p.ant, sol = ~i.b & p.ant, n = move(p, i, A, com, livre, b); if (n) { ev(S, n, p.x, 0.3, p.z, k); if (n === 'cha' || n === 'can') toque(S, k, n); }
    if (vale && !p.e) {
      if (i.b & B.chuta) p.ch = Math.min(1, p.ch + dt / 0.75); if (sol & B.chuta) { p.tb = 0.3; p.tc = p.ch; p.ch = 0; } if (!(i.b & B.chuta) && !(sol & B.chuta)) p.ch = 0; p.tb = Math.max(0, p.tb - dt);
      const d = hip(b.x - p.x, b.z - p.z), al = com || (b.d < 0 && d < 1.6 && b.y < 2.75 && p.bl <= 0);
      if (p.tb > 0 && al) { const alto = !com && b.y > 1.3, vol = !com && b.y > 0.5, costas = Math.abs(dAng(p.yaw, i.yaw)) > 1.5 || (b.x - p.x) * Math.cos(i.yaw) + (b.z - p.z) * Math.sin(i.yaw) < -0.25, tipo = alto && costas ? 'bicicleta' : b.y > 1.45 && !com ? 'cabeca' : vol ? 'voleio' : 'chute', pf = p.tc >= PERF[0] && p.tc <= PERF[1], la = tipo === 'cabeca' ? 0 : lat(i), er = p.tc > 0.97 ? (Math.random() - 0.5) * 0.16 : 0;
        chuta(S, k, { ...i, yaw: i.yaw - la * ABRE + er }, tipo === 'cabeca' ? 14 + 5 * p.tc : tipo === 'bicicleta' ? 21 + 7 * p.tc : FORCA(p.tc) + (vol ? 2.5 : 0), tipo === 'cabeca' || tipo === 'bicicleta' ? lim(i.pit - 0.12, -0.35, 0.6) : elev(i.pit, p.tc) + (er ? 0.05 : 0), tipo, la * CURVA); if (pf && tipo !== 'cabeca') ev(S, 'perfeito', b.x, b.y, b.z, k); }
      else if (ap & B.passa && al) { const am = S.j.map((q, o) => [q, o]).filter(([q, o]) => o !== k && q.time === p.time).map(([q]) => { const t = hip(q.x - b.x, q.z - b.z) / 16, x = q.x + q.vx * t, z = q.z + q.vz * t; return [Math.abs(dAng(i.yaw, Math.atan2(z - b.z, x - b.x))), Math.atan2(z - b.z, x - b.x), hip(x - b.x, z - b.z)]; }).filter((q) => q[0] < 0.65).sort((x, y) => x[0] - y[0])[0]; chuta(S, k, am ? { ...i, yaw: am[1] } : i, am ? lim(9 + am[2] * 0.62, 11, 21) : 13.5, i.pit > 0.3 ? i.pit : 0.03, 'passe'); }
    } else p.ch = 0;
    p.ant = i.b; p.q = i.q || p.q; if (p.mao) { p.mao = Math.max(0, p.mao - dt); if (b.d !== k || !naArea(A, p)) p.mao = 0; }
  });
  for (let a = 0; a < S.j.length; a++) for (let c = a + 1; c < S.j.length; c++) { const p = S.j[a], q = S.j[c], dx = q.x - p.x, dz = q.z - p.z, d = hip(dx, dz) || 0.01; if (d < 0.85 && !['can', 'rol', 'cha'].includes(p.e) && !['can', 'rol', 'cha'].includes(q.e)) { const o = (0.85 - d) / 2; p.x -= (dx / d) * o; p.z -= (dz / d) * o; q.x += (dx / d) * o; q.z += (dz / d) * o; } }
  bola(S, A, vale);
}
function toque(S, k, n) { // chapéu (por cima) e caneta (por baixo): a bola sai do pé e os rivais não alcançam por um instante
  const b = S.b, p = S.j[k], v = n === 'cha' ? 8 : 11.5; b.d = -1; b.ut = k; b.vx = p.dx * v; b.vz = p.dz * v; b.vy = n === 'cha' ? 8.5 : 0; b.y = RB; b.im = n === 'cha' ? 0.6 : 0.42; b.can = n === 'can' ? 1 : 0; p.bl = n === 'cha' ? 0.4 : 0.3;
}
function acaba(S) { S.fase = 'fim'; S.ft = 0; ev(S, 'fim', 0, 0, 0); }
function toma(S, k, ma) { const b = S.b, p = S.j[k]; if (b.ut !== k) b.pen = b.ut >= 0 && S.j[b.ut].time === p.time ? b.ut : -1; b.d = k; b.ut = k; b.vx = b.vy = b.vz = 0; b.im = b.can = b.ef = 0; for (const q of S.j) q.ro = 0; p.mao = ma ? 4 : 0; }
function rouba(S, k, tonto) { const b = S.b, p = S.j[k], o = S.j[b.d]; o.e = 'tonto'; o.et = tonto; o.dx = o.dz = 0; o.bl = tonto + 0.1; o.ch = 0; p.sr++; p.e = ''; p.et = 0; p.ro = 0; p.cd = Math.min(p.cd, 0.35); ev(S, 'roubo', b.x, 0.4, b.z, k); toma(S, k, false); }
function bola(S, A, vale) {
  const b = S.b, dt = DT; if (S.fase === 'conta') { b.y = RB + 0.02; return; }
  b.im = Math.max(0, b.im - dt); const seu = b.ut >= 0 ? S.j[b.ut].time : -1, longe = (p) => b.im > 0 && p.time !== seu; // bola em chapéu ou caneta
  if (vale && b.can && b.im > 0) S.j.forEach((p, k) => { if (p.time !== seu && p.e !== 'tonto' && p.e !== 'def' && hip(b.x - p.x, b.z - p.z) < 0.75) { p.e = 'tonto'; p.et = 0.42; p.dx = p.dz = 0; ev(S, 'caneta', b.x, 0.3, b.z, b.ut, k); } });
  if (vale && b.d >= 0) { const o = S.j[b.d]; S.j.forEach((p, k) => { // chegar junto e encostar na bola também rouba, sem precisar de carrinho
    if (p.time === o.time) return; if (p.e || p.bl > 0 || o.mao || DRIBLE[o.e] || hip(b.x - p.x, b.z - p.z) > (p.bot ? 0.95 : 1.2)) return (p.ro = Math.max(0, p.ro - dt)); p.ro += dt; if (b.d >= 0 && p.ro > (p.bot ? { facil: 0.75, normal: 0.5, dificil: 0.35 }[S.niv] : 0.22)) rouba(S, k, 0.25); }); }
  // disputas: carrinho e defesa
  if (vale) S.j.forEach((p, k) => {
    if (p.e !== 'car' && p.e !== 'def') return; const gk = p.e === 'def', al = gk ? 1.5 : p.bot ? 1.05 : 1.4, px = p.x + p.dx * (gk ? 0.5 : 0.45), pz = p.z + p.dz * (gk ? 0.5 : 0.45), d = hip(b.x - px, b.z - pz); if (d > al || b.y > (gk ? 2.45 : 0.9) || b.d === k || p.bl > 0 || (longe(p) && !gk)) return;
    if (b.d >= 0) { const o = S.j[b.d]; if (o.time === p.time || o.mao) return; if (DRIBLE[o.e]) { if (!p.dr) { p.dr = 1; ev(S, 'drible', b.x, 0.4, b.z, b.d, k); } return; } rouba(S, k, 0.5); return; }
    const v = hip(b.vx, b.vy, b.vz), cont = b.ut >= 0 && S.j[b.ut].time !== p.time; if (gk) { const amea = cont && v > 9; if (amea) { p.sd++; ev(S, 'defesa', b.x, b.y, b.z, k, v); } if (v < 25) toma(S, k, true); else { b.vx = -b.vx * 0.35 + p.dx * 3; b.vz = p.dz * 7 + b.vz * 0.2; b.vy = 4; b.ut = k; p.bl = 0.4; } } else if (v < 13) toma(S, k, false); else { b.vx = -b.vx * 0.3 + p.dx * 5; b.vz = -b.vz * 0.3 + p.dz * 5; b.vy = 3; b.ut = k; p.bl = 0.35; ev(S, 'bloqueio', b.x, b.y, b.z, k, v); }
  });
  if (b.d < 0 && vale) { let m = 1e9, q = -1; S.j.forEach((p, k) => { const d = hip(b.x - p.x, b.z - p.z); if (!longe(p) && !p.e && p.bl <= 0 && p.tb <= 0 && b.y < 1.5 && d < 0.95 && d < m) { m = d; q = k; } }); if (q >= 0) { const p = S.j[q], v = hip(b.vx - p.vx, b.vz - p.vz), cont = b.ut >= 0 && S.j[b.ut].time !== p.time; if (v < 21 || !cont) toma(S, q, false); else { b.vx *= -0.28; b.vz = b.vz * -0.2 + (Math.random() - 0.5) * 7; b.vy = 3.5; b.ut = q; p.bl = 0.3; ev(S, 'bloqueio', b.x, b.y, b.z, q, v); } } }
  if (b.d >= 0) { const p = S.j[b.d]; if (p.e === 'tonto' || p.e === 'lev') { if (p.e === 'tonto') { b.d = -1; return; } } const ve = hip(p.vx, p.vz), fa = (p.tq = ((p.tq || 0) + (ve * dt * 2) / (1.5 + ve * 0.235)) % 1), l = p.mao || p.e === 'rol' ? 0.5 : 0.6 + lim((ve - 3) / 5, 0, 1) * 0.16 + Math.sin(fa * 3.1416) * lim(ve / 8, 0, 1) * 0.62, tx = p.x + Math.cos(p.yaw) * l, tz = p.z + Math.sin(p.yaw) * l, k = Math.min(1, dt * 22), ax = b.x, az = b.z; b.x = lim(b.x + (tx - b.x) * k, -A.L + RB, A.L - RB); b.z = lim(b.z + (tz - b.z) * k, -A.W + RB, A.W - RB); b.y += ((p.mao ? 1.15 : RB) - b.y) * k; b.rx = (b.x - ax) / dt; b.rz = (b.z - az) / dt; return; }
  for (let s = 0; s < 2; s++) { const h = dt / 2; b.vy -= 19 * h; if (b.ef) { const q = b.vx; b.vx -= b.vz * b.ef * h; b.vz += q * b.ef * h; b.ef *= 1 - (b.y < RB + 0.03 ? 1.6 : 0.35) * h; } b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; colide(S, A, b); } const f = 1 - 0.12 * dt; b.vx *= f; b.vz *= f; if (b.y < RB + 0.03) { const v = hip(b.vx, b.vz), n = Math.max(0, v - (2.6 + v * 0.22) * dt) / (v || 1); b.vx *= n; b.vz *= n; }
}
function colide(S, A, b) {
  if (b.y < RB) { b.y = RB; if (b.vy < -2) { if (b.vy < -4) ev(S, 'quica', b.x, 0, b.z, -1, -b.vy); b.vy *= -0.58; } else b.vy = 0; } if (b.y > TETO - RB) { b.y = TETO - RB; b.vy = -Math.abs(b.vy) * 0.5; }
  const s = b.x < 0 ? -1 : 1, X = b.x * s, dentro = Math.abs(b.z) < A.gw && b.y < A.gh; if (X > A.L + 0.02) { // dentro do gol
    if (S.fase === 'jogo' && X > A.L + RB) { const t = s < 0 ? 1 : 0; S.gols[t]++; S.fase = 'gol'; S.ft = TGOL; let a = b.ut; const c = a >= 0 && S.j[a].time !== t; if (c) { const o = S.j.map((p, k) => k).filter((k) => S.j[k].time === t); S.ult = { t, k: a, c: 1, de: o[0] }; } else { if (a >= 0) { S.j[a].sg++; if (b.pen >= 0 && b.pen !== a && S.j[b.pen].time === t) { S.j[b.pen].sa++; } } S.ult = { t, k: a, c: 0 }; } ev(S, 'gol', b.x, b.y, b.z, a); for (const p of S.j) p.mao = 0; }
    if (X > A.L + 1.6 - RB) { b.x = s * (A.L + 1.6 - RB); b.vx *= -0.15; b.vz *= 0.5; } if (Math.abs(b.z) > A.gw - RB) { b.z = Math.sign(b.z) * (A.gw - RB); b.vz *= -0.2; } if (b.y > A.gh - RB) { b.y = A.gh - RB; b.vy = -Math.abs(b.vy) * 0.2; } return;
  }
  if (X > A.L - RB) { // linha de fundo: trave, gol ou parede
    const pz = Math.abs(b.z), dt1 = hip(X - A.L, pz - A.gw), dt2 = hip(X - A.L, b.y - A.gh), raio = RB + 0.08; if (dt1 < raio && b.y < A.gh + 0.1) return trave(S, b, s, (X - A.L) / (dt1 || 1), ((pz - A.gw) / (dt1 || 1)) * Math.sign(b.z || 1), 0, raio - dt1); if (dt2 < raio && pz < A.gw + 0.1) return trave(S, b, s, (X - A.L) / (dt2 || 1), 0, (b.y - A.gh) / (dt2 || 1), raio - dt2);
    if (!dentro) { b.ef = 0; b.x = s * (A.L - RB); if (b.vx * s > 6) ev(S, 'parede', b.x, b.y, b.z, -1, b.vx * s); b.vx = -s * Math.abs(b.vx) * 0.72; }
  }
  if (Math.abs(b.z) > A.W - RB) { const w = Math.sign(b.z); b.ef = 0; b.z = w * (A.W - RB); if (b.vz * w > 6) ev(S, 'parede', b.x, b.y, b.z, -1, b.vz * w); b.vz = -w * Math.abs(b.vz) * 0.74; }
}
function trave(S, b, s, nx, nz, ny, o) { b.ef = 0; nx *= s; b.x += nx * o; b.z += nz * o; b.y += ny * o; const v = b.vx * nx + b.vz * nz + b.vy * ny; if (v < 0) { b.vx -= 1.7 * v * nx; b.vz -= 1.7 * v * nz; b.vy -= 1.7 * v * ny; if (v < -4) ev(S, 'trave', b.x, b.y, b.z, -1, -v); } }

// ---------- bots ----------
const NV = { facil: { r: 0.42, e: 0.2, v: 0.78, bote: 0.35, corre: 0.5 }, normal: { r: 0.24, e: 0.1, v: 0.93, bote: 0.65, corre: 0.8 }, dificil: { r: 0.12, e: 0.045, v: 1, bote: 0.95, corre: 1 } };
function preve(b, A, t) { let x = b.x + b.vx * t * 0.85, z = b.z + b.vz * t * 0.85; if (Math.abs(z) > A.W) z = Math.sign(z) * (2 * A.W - Math.abs(z)); return [lim(x, -A.L, A.L), lim(z, -A.W, A.W)]; }
function cerebro(S, k, A) {
  const p = S.j[k], N = NV[S.niv], b = S.b, s = lado(p.time), I = (p.ia ??= { yaw: p.yaw, pit: 0, mx: 0, mz: 0, b: 0, tp: Math.random() * 0.2, ch: 0, hu: Math.random() }), o = { mx: I.mx, mz: I.mz, yaw: I.yaw, pit: I.pit, b: I.b }; if (S.fase !== 'jogo') return { ...o, mx: 0, mz: 0, b: 0 };
  const gx = -s * A.L, com = b.d === k, ami = S.j.filter((q, j) => j !== k && q.time === p.time)[0], adv = S.j.filter((q) => q.time !== p.time), dB = hip(b.x - p.x, b.z - p.z), vai = (x, z, co) => { const d = hip(x - p.x, z - p.z); I.mx = d > 0.25 ? ((x - p.x) / d) * N.v : 0; I.mz = d > 0.25 ? ((z - p.z) / d) * N.v : 0; if (co && p.st > 12 && d > 2 && Math.random() < N.corre) I.b |= B.corre; };
  if (I.ch > 0) { I.ch -= DT; o.b = I.b | B.chuta; if (!com && dB > 2) I.ch = 0; if (I.ch <= 0) o.b &= ~B.chuta; return o; } // carregando o chute
  const ini = b.d < 0 && b.vx * s > 6; // chute vindo para o meu gol
  if (ini && naArea(A, p) && !p.e && p.cd <= 0) { const t = (s * A.L - b.x) / (b.vx || 1), z = b.z + b.vz * t, y = b.y + b.vy * t - 9.5 * t * t; if (t > 0 && t < 0.62 && Math.abs(z) < A.gw + 0.7 && y < A.gh + 0.6) { I.vi = (I.vi || 0) + DT; if (I.vi > N.r * 0.8) { const dz = b.z + b.vz * Math.min(t, 0.3) - p.z, dx = Math.abs(dz) < 0.6 ? -s * 0.6 : 0, d = hip(dx, dz) || 1; I.vi = 0; return { mx: dx / d, mz: dz / d, yaw: I.yaw, pit: 0, b: B.bote }; } } } else I.vi = 0;
  I.tp -= DT; if (I.tp > 0) return { ...o, b: o.b & B.corre }; I.tp = N.r * (0.45 + Math.random() * 0.5); I.b = 0; const perto = adv.map((q) => [hip(q.x - p.x, q.z - p.z), q]).sort((x, y) => x[0] - y[0])[0] || [99, null];
  if (com) {
    const dg = hip(gx - p.x, p.z), alvos = [-1, 1].map((l) => l * A.gw * 0.72).map((z) => { const a = Math.atan2(z - p.z, gx - p.x); return [Math.min(...adv.map((q) => { const d = hip(q.x - p.x, q.z - p.z), g = Math.abs(dAng(a, Math.atan2(q.z - p.z, q.x - p.x))); return d < dg && g < 1.5 ? Math.sin(g) * d : 9; }), 9), a]; }).sort((x, y) => y[0] - x[0])[0];
    const limpo = alvos[0] > 1.1, meta = dg < 7.5 ? 1 : dg < 14 ? (limpo ? 0.8 : 0.22) : dg < 21 && limpo && alvos[0] > 2.2 ? 0.3 : 0; if (p.mao) { I.mao = (I.mao || 0) + 1; if (I.mao < 3) return { ...o, mx: 0, mz: 0, b: 0 }; I.mao = 0; I.yaw = ami ? Math.atan2(ami.z - p.z, ami.x - p.x) : Math.atan2((Math.random() - 0.5) * 12, -s * 9); I.pit = ami ? 0 : 0.35; return { mx: 0, mz: 0, yaw: I.yaw, pit: I.pit, b: B.passa }; }
    if (Math.random() < meta) { const f = lim(dg / 17, 0.3, 1); I.yaw = alvos[1] + (Math.random() - 0.5) * 2 * N.e; I.pit = Math.random() * (dg < 6 ? 0.12 : 0.1); I.ch = f * 0.75; I.mx *= 0.6; I.mz *= 0.6; I.b = B.chuta; return { ...o, yaw: I.yaw, pit: I.pit, b: B.chuta }; }
    if (ami && !p.mao && (perto[0] < 2.6 || Math.random() < 0.05)) { const da = hip(ami.x - p.x, ami.z - p.z), a = Math.atan2(ami.z - p.z, ami.x - p.x), ok = adv.every((q) => { const d = hip(q.x - p.x, q.z - p.z), g = Math.abs(dAng(a, Math.atan2(q.z - p.z, q.x - p.x))); return d > da || g > 1.4 || Math.sin(g) * d > 1.2; }); if (ok && da > 3 && Math.random() < 0.4) { I.yaw = a; I.pit = 0; return { ...o, yaw: a, pit: 0, b: B.passa }; } }
    let tx = gx, tz = p.z * 0.4; if (perto[0] < 4.5 && (perto[1].x - p.x) * -s > -0.5) { const l = perto[1].z > p.z ? -1 : 1; tx = p.x - s * 5; tz = p.z + l * (Math.abs(p.z + l * 4) > A.W ? -5 : 5); if (perto[0] < 2.3 && p.st > 30 && p.cd <= 0 && Math.random() < N.bote * 0.45) { vai(tx, tz); const f = Math.random(), fr = Math.atan2(perto[1].z - p.z, perto[1].x - p.x), reto = perto[0] > 1.3 && f > 0.6; return reto ? { mx: Math.cos(fr), mz: Math.sin(fr), yaw: fr, pit: 0, b: f > 0.8 ? B.chapeu : B.caneta } : { mx: I.mx, mz: I.mz, yaw: f < 0.2 ? fr : I.yaw, pit: 0, b: f < 0.2 ? B.elastico : f < 0.4 ? B.roleta : B.finta }; } } vai(tx, tz, perto[0] < 6 || dg > 14); I.yaw = Math.atan2(-p.z, gx - p.x); return { ...o, mx: I.mx, mz: I.mz, yaw: I.yaw, b: I.b };
  }
  const dono = b.d >= 0 ? S.j[b.d] : null, meuT = dono && dono.time === p.time, dA = ami ? hip(b.x - ami.x, b.z - ami.z) : 1e9, sou = !ami || dB < dA - (I.pri ? -1.2 : 0.4) || (!ami.bot && dB < dA + 2); I.pri = sou; I.yaw = Math.atan2(b.z - p.z, b.x - p.x);
  if (meuT) { const l = dono.z > 0 ? -1 : 1; vai(lim(dono.x - s * 6, -A.L + 3.5, A.L - 3.5), l * A.W * 0.45, true); } // abre para receber
  else if (dono && sou) { // marca quem está com a bola
    const gz = 0, d = hip(s * A.L - b.x, gz - b.z) || 1, r = lim(d * 0.35, 0.6, 4), fx = b.x + ((s * A.L - b.x) / d) * r, fz = b.z + ((gz - b.z) / d) * r, atras = (p.x - b.x) * s > 0.3; if (dB < 2.5 && atras) { if (!dono.mao && p.cd <= 0 && Math.random() < N.bote * 0.3) { const t = 0.16, x = b.x + dono.vx * t - p.x, z = b.z + dono.vz * t - p.z, q = hip(x, z) || 1; return { mx: x / q, mz: z / q, yaw: I.yaw, pit: 0, b: B.bote }; } vai(fx, fz); } else vai(atras ? fx : b.x + s * 4.5, fz, true);
  } else if (dono || !sou) vai(s * (A.L - A.ax * 0.42), lim(b.z * 0.3, -A.gw, A.gw), !naArea(A, p)); // cobre o gol
  else { let t = 0; for (; t < 1.8; t += 0.1) { const [x, z] = preve(b, A, t); if (hip(x - p.x, z - p.z) < 6.8 * N.v * t + 0.7) break; } const [x, z] = preve(b, A, t); if (ini && Math.abs(b.vx) > 13 && !naArea(A, p) && !ami) vai(s * (A.L - 1.6), lim(b.z, -A.gw, A.gw), true); else vai(x, z, true); if (dB < 2 && b.y > 0.6 && b.y < 2 && hip(gx - p.x, p.z) < 9) { I.yaw = Math.atan2(-p.z, gx - p.x); I.ch = 0.2; I.pit = 0; I.b |= B.chuta; } }
  return { mx: I.mx, mz: I.mz, yaw: I.yaw, pit: I.pit, b: I.b };
}

// ---------- pacotes ----------
const EST = ['', 'car', 'def', 'fin', 'lev', 'tonto', 'rol', 'cha', 'can', 'ela'], FA = ['conta', 'jogo', 'gol', 'fim'], r2 = (x) => Math.round(x * 100) / 100, r1 = (x) => Math.round(x * 1000) / 1000;
export const empacota = (S) => [Math.round(S.t * 60), FA.indexOf(S.fase), r2(S.ft), r2(S.rel), S.gols, S.ouro ? 1 : 0, [S.b.x, S.b.y, S.b.z, S.b.vx, S.b.vy, S.b.vz].map(r2).concat(S.b.d), S.j.map((p) => [r1(p.x), r1(p.z), r2(p.vx), r2(p.vz), r2(p.yaw), r2(p.st), EST.indexOf(p.e), r1(p.et), r2(p.dx), r2(p.dz), r2(p.cd), r2(p.ch), p.ant, p.q, r2(p.mao), p.sg, p.sa, p.sd, p.sr]), S.ev, S.ult];
export function abre(m) { const [t, f, ft, rel, gols, ouro, b, j, ev, ult] = m; return { t, fase: FA[f], ft, rel, gols, ouro: !!ouro, b: { x: b[0], y: b[1], z: b[2], vx: b[3], vy: b[4], vz: b[5], d: b[6] }, j: j.map((a) => ({ x: a[0], z: a[1], vx: a[2], vz: a[3], yaw: a[4], st: a[5], e: EST[a[6]], et: a[7], dx: a[8], dz: a[9], cd: a[10], ch: a[11], ant: a[12], q: a[13], mao: a[14], sg: a[15], sa: a[16], sd: a[17], sr: a[18], bl: 0 })), ev, ult }; }
