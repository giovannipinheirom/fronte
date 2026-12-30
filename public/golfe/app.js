import * as F from './fisica.js';
import * as R from './regras.js';
import { BURACOS } from './curso.js';
import { criaCena } from './cena3d.js';
const $ = (s) => document.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ls = { get: (k) => { try { return JSON.parse(localStorage.getItem('golfe:' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('golfe:' + k, JSON.stringify(v)); } catch {} } };
const COR = R.COR, lim = (x, a, b) => Math.max(a, Math.min(b, x)), cv = $('#c3');
let G = null, modo = null, raw = null, net = { sala: '', tok: '', v: 0, timer: 0, falhas: 0 }, desl = 0, rttMin = 1e9, zoaV = 0, ultV = 0, som = ls.get('som') !== false;
let solo = { bots: 2, nivel: 'normal', curso: 'praia', tempo: 90, pod: true }, sims = [], chave = '', cam = { yaw: 0, pit: 0.42, dist: 9 }, carga = null, forca = 0, plano = [], fila = [], teclas = new Set(), zoaE = [], avisei = '';
const agora = () => (modo === 'net' ? Date.now() + desl : Date.now()), KK = () => Math.max(0, Math.round(((agora() - (G?.ini || 0)) / 1000) * F.FPS));
let C = null; try { C = criaCena(cv); } catch (e) { console.error(e); }

// ---------- som ----------
let ac; function toca(t, f = 1) {
  if (!som) return; try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const n = ac.currentTime;
    const o = (h, a, d, v, tp = 'triangle', h2) => { const x = ac.createOscillator(), q = ac.createGain(); x.type = tp; x.frequency.setValueAtTime(h, n + a); if (h2) x.frequency.exponentialRampToValueAtTime(h2, n + a + d); q.gain.setValueAtTime(v, n + a); q.gain.exponentialRampToValueAtTime(0.0001, n + a + d); x.connect(q); q.connect(ac.destination); x.start(n + a); x.stop(n + a + d); };
    const r = (d, fr, v) => { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), w = ac.createGain(); q.type = 'lowpass'; q.frequency.value = fr; w.gain.value = v; s.buffer = b; s.connect(q); q.connect(w); w.connect(ac.destination); s.start(); };
    ({ toc: () => o(700 + Math.random() * 300, 0, 0.06, 0.14 * f, 'triangle', 260), taco: () => { o(420, 0, 0.09, 0.22, 'square', 130); r(0.08, 3000, 0.2); }, boom: () => r(0.7, 500, 0.8), canhao: () => r(0.4, 900, 0.6), portal: () => o(300, 0, 0.3, 0.13, 'sine', 1300), agua: () => { r(0.5, 1100, 0.4); o(500, 0.05, 0.3, 0.1, 'sine', 120); }, buraco: () => [523, 659, 784, 1047].forEach((h, i) => o(h, i * 0.08, 0.25, 0.15)), tique: () => o(1000, 0, 0.04, 0.07, 'square'), poe: () => o(240, 0, 0.12, 0.2, 'square', 420), pulo: () => o(260, 0, 0.22, 0.2, 'sine', 900), turbo: () => o(180, 0, 0.35, 0.08, 'sawtooth', 700), poder: () => [660, 880, 1320].forEach((h, i) => o(h, i * 0.06, 0.16, 0.12, 'square')), mu: () => o(190, 0, 0.5, 0.16, 'sawtooth', 120) })[t]?.();
  } catch {}
}
function aviso(m) { const d = document.createElement('div'); d.textContent = m; $('#avisos').append(d); setTimeout(() => d.remove(), 3000); }
function grito(t, s = '', ms = 1900) { const g = $('#grito'); g.innerHTML = `<span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span>`; clearTimeout(grito.t); grito.t = setTimeout(() => (g.innerHTML = ''), ms); }
function mede() { C?.mede(innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1)); } addEventListener('resize', mede); mede();

// ---------- tacadas ----------
const nT = (i) => Math.max(G.tac[i], sims[i]?.n || 0), rolando = (i) => !!sims[i] && !sims[i].fim, bi = () => G.bs[G.bi], onde = (i) => (sims[i] ? (sims[i].fim ? sims[i].pos : sims[i].q.p) : G.pos[i]);
const saiu = (i) => G.fora[i] || (sims[i]?.fim && (sims[i].q.dentro ? 1 : sims[i].n >= R.MAXT ? 2 : 0)) || 0, posso = () => G?.fase === 'jogo' && modo && !rolando(G.me) && !saiu(G.me) && agora() >= G.ini && agora() < G.ate;
function lanca(i, n, p, v, k0, ef, avanco) { const q = F.nova(bi(), p, v, k0, ef); sims[i] = { q, n, fim: false, pos: p, viu: performance.now() }; if (avanco) { while (q.k0 + q.k < KK() && F.passo(q)); if (q.k0 + q.k < KK()) acabou(i, true); } else if (!saiu(i)) { const m = Math.hypot(...v) / F.VMAX; toca('taco'); C?.solta(p[0], p[1] - 0.3, p[2], ['#fff', COR[i]], 6 + m * 12, 3 + m * 5); } }
function taca(f) { if (!posso() || f < 0.02) return; const i = G.me, m = F.VMAX * (0.05 + 0.95 * f ** 1.5), v = [Math.cos(cam.yaw) * m, 0, Math.sin(cam.yaw) * m]; tiro(i, v, KK()); pinta(); }
function tiro(i, v, k0) { const n = nT(i) + 1, p = [...onde(i)], ef = G.ef[i]; lanca(i, n, p, v, k0, ef); G.ef[i] = null; age({ t: 'tiro', b: G.bi, n, p, v, k0, ef, ...(i !== G.me ? { como: i } : {}) }); }
function acabou(i, mudo) {
  const s = sims[i], q = s.q; s.fim = true; s.pos = q.caiu ? [...q.de] : [...q.p]; const meu = i === G.me, bot = G.pl[i].bot && G.me === 0;
  if (!mudo) { if (q.dentro) { toca('buraco'); C?.solta(q.p[0], q.p[1] + 0.6, q.p[2], ['#ffd23f', '#fff', COR[i]], 50, 9); if (meu) { const d = s.n - BURACOS[bi()].par; grito(s.n === 1 ? 'De primeira!' : d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par!' : 'Entrou!', `${s.n} ${s.n === 1 ? 'tacada' : 'tacadas'}`); } } else if (meu && q.caiu) grito(BURACOS[bi()].tema === 'praia' ? 'Na água!' : 'Na lava!', 'Volta de onde saiu', 1300); else if (meu && s.n >= R.MAXT) grito('Acabaram as tacadas', '', 1500); }
  if (meu || bot) age({ t: 'parou', b: G.bi, n: s.n, p: s.pos, dentro: q.dentro, pego: q.pego, ...(meu ? {} : { como: i }) }); pinta();
}
const TH = { acelera: 'turbo', mola: 'pulo', agua: 'agua', poder: 'poder', muro: 'toc', piso: 'toc', gelo: 'toc', loop: 'toc', obst: 'poe' };
function simula(dt) {
  if (!G || G.fase === 'lobby' || G.fase === 'fim') return; const alvo = KK();
  sims.forEach((s, i) => {
    if (!s || s.fim) return; const q = s.q, max = i === G.me ? 1e9 : Math.ceil(dt * F.FPS * 2.5); let vivo = true, n = 0;
    while (vivo && q.k0 + q.k < alvo && n++ < max) { vivo = F.passo(q); for (const [t, x, y, z, f] of q.hits) { const eu = i === G.me; if (TH[t] && (eu || t !== 'acelera')) toca(TH[t], (eu ? 1 : 0.35) * Math.min(1, f / 14)); if (t === 'agua') C?.solta(x, BURACOS[bi()].min - 4, z, BURACOS[bi()].tema === 'praia' ? ['#fff', '#a6ecfa'] : ['#ffd34d', '#ff6a1f'], 34, 11); else if (t === 'poder') { if (!G.pegos.includes(i + '-' + q.pego)) C?.solta(x, y, z, ['#ffd23f', '#8c4be0'], 26, 7); } else if (t !== 'acelera' && t !== 'buraco' && f > 6) C?.solta(x, y, z, '#fff', Math.min(9, f / 3), 3); } }
    if (!vivo) acabou(i);
  });
}
function bots() { // rodam no aparelho de quem criou a sala
  if (G?.fase !== 'jogo' || G.me !== 0) return; G.pl.forEach((p, i) => {
    if (!p.bot || rolando(i) || saiu(i) || agora() < G.ini) return (plano[i] = null); const k = KK();
    if (G.mao[i] && !fila.includes(i)) { const a = G.pl.map((_, j) => j).filter((j) => j !== i && !saiu(j)); if (a.length) { fila.push(i); setTimeout(() => { fila = fila.filter((x) => x !== i); if (G?.fase === 'jogo' && G.mao[i]) { const b = a.filter((j) => !saiu(j)); if (b.length) age({ t: 'poder', b: G.bi, alvo: b[Math.floor(Math.random() * b.length)], como: i }); } }, 1500 + Math.random() * 3000); } }
    const o = plano[i]; if (!o) { const kf = k + Math.round(F.FPS * (1.1 + Math.random() * 1.8)), ef = G.ef[i]; plano[i] = { kf, g: F.pensa(bi(), onde(i), kf, R.NIVEIS[G.cfg.nivel][1], ef), r: null, ef }; return; }
    if (!o.ok) { const x = o.g.next(); if (x.done) o.ok = true; else o.r = x.value; } else if (k >= o.kf) { plano[i] = null; const e = { facil: 0.09, normal: 0.05, dificil: 0.008 }[G.cfg.nivel], a = (Math.random() - 0.5) * 2 * e, f = 1 + (Math.random() - 0.5) * 2 * e, v = o.r.v; tiro(i, [(v[0] * Math.cos(a) - v[2] * Math.sin(a)) * f, 0, (v[0] * Math.sin(a) + v[2] * Math.cos(a)) * f], o.kf); }
  });
}

// ---------- câmera e controles ----------
let ptr = new Map(), pin = 0;
cv.addEventListener('pointerdown', (e) => {
  try { cv.setPointerCapture(e.pointerId); } catch {} const o = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; if (posso() && !ptr.size && !carga) { const t = C?.tela(onde(G.me), 0); if (t && Math.hypot(t[0] - o.x, t[1] - o.y) < Math.max(56, innerHeight * 0.085)) { o.puxa = true; carga = { t: 'puxa' }; forca = 0; } } ptr.set(e.pointerId, o); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pin = Math.hypot(a.x - b.x, a.y - b.y); if (carga?.t === 'puxa') { carga = null; forca = 0; } for (const p of ptr.values()) p.puxa = false; }
});
cv.addEventListener('pointermove', (e) => {
  const o = ptr.get(e.pointerId); if (!o) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pin) cam.dist = lim((cam.dist * pin) / d, 4, 26); pin = d; return; }
  if (o.puxa) { forca = lim((o.y - o.y0 - 12) / Math.min(300, innerHeight * 0.36), 0, 1); cam.yaw += dx * 0.0032; return barra(); } cam.yaw += dx * 0.0056; cam.pit = lim(cam.pit + dy * 0.0045, 0.08, 1.45);
});
const solta = (e) => { const o = ptr.get(e.pointerId); if (!o) return; ptr.delete(e.pointerId); pin = 0; if (o.puxa) { const f = forca; carga = null; forca = 0; if (e.type === 'pointerup') taca(f); barra(); } }; cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist = lim(cam.dist * (1 + Math.sign(e.deltaY) * 0.1), 4, 26); }, { passive: false });
const segura = () => { if (posso() && !carga) { carga = { t: 'tempo', t0: performance.now() }; forca = 0; } }, larga = () => { if (carga?.t !== 'tempo') return; const f = forca; carga = null; forca = 0; taca(f); barra(); };
addEventListener('keydown', (e) => { if (/INPUT|SELECT/.test(e.target.tagName) || !G || G.fase === 'lobby') return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) segura(); } else if (e.code === 'Escape' && carga) { carga = null; forca = 0; barra(); } else if (/^(Arrow|Key[ADWSQE])/.test(e.code)) { teclas.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', (e) => { teclas.delete(e.code); if (e.code === 'Space') larga(); }); addEventListener('blur', () => { teclas.clear(); carga = null; forca = 0; ptr.clear(); });
document.addEventListener('pointerdown', (e) => { if (e.target.closest?.('#tc')) { e.preventDefault(); segura(); } }); for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, (e) => { if (e.pointerType && !ptr.has(e.pointerId)) larga(); }); document.addEventListener('contextmenu', (e) => { if (e.target.closest('#tc,#c3')) e.preventDefault(); });
const barra = () => { const b = $('.fo'); if (b) { b.style.visibility = carga ? 'visible' : 'hidden'; b.firstChild.style.width = forca * 100 + '%'; } };

// ---------- quadro ----------
let ant = 0, lentos = 0, qual = 0, conta = 0, foco = 0, demo = 0;
function quadro(t) {
  requestAnimationFrame(quadro); const dr = (t - ant) / 1000, dt = Math.min(0.1, dr); ant = t; if (!C || document.hidden) return;
  if (dr < 0.5 && qual < 2 && t > 4000) { conta++; if (dr > 0.034) lentos++; if (conta === 90) { if (lentos > 60) C.economiza(++qual); conta = lentos = 0; } }
  if (!G || G.fase === 'lobby') { if (chave !== 'demo') { chave = 'demo'; demo = Math.random() * 12 | 0; C.monta(demo); for (let i = 0; i < 4; i++) C.bola(i, [0, 0, 0], false); C.seta(null); $('#fx').innerHTML = ''; } const H = BURACOS[demo]; return C.quadro(t, dt, { p: H.tee, k: (t / 1000) * F.FPS, voo: 0.5 + Math.sin(t / 9000) * 0.5 }); }
  const g = (a, b) => (teclas.has(a) || teclas.has(b) ? 1 : 0), lento = teclas.has('ShiftLeft') ? 0.3 : 1; cam.yaw += (g('ArrowRight', 'KeyD') - g('ArrowLeft', 'KeyA')) * dt * 1.5 * lento; cam.pit = lim(cam.pit + (g('ArrowUp', 'KeyW') - g('ArrowDown', 'KeyS')) * dt, 0.08, 1.45);
  if (carga?.t === 'tempo') { const x = ((t - carga.t0) / 1150) % 2; forca = x < 1 ? x : 2 - x; barra(); } if (carga && !posso()) { carga = null; forca = 0; barra(); }
  simula(dt); bots(); if (G.me >= 0 && saiu(G.me) && !rolando(G.me)) { if (saiu(foco) && !rolando(foco)) { const o = G.pl.map((_, i) => i).filter((i) => !saiu(i)); if (o.length) foco = o[0]; } } else foco = G.me;
  const eu = G.me, voo = agora() < G.ini ? lim(1 - (G.ini - agora()) / 2900, 0, 1) : undefined; let h = '';
  G.pl.forEach((p, i) => { const s = sims[i], pos = onde(i), ep = onde(eu), junto = i !== eu && !saiu(eu) && Math.hypot(pos[0] - ep[0], pos[1] - ep[1], pos[2] - ep[2]) < 0.8, some = junto || (saiu(i) && !rolando(i)), ef = rolando(i) ? s.q.ef : G.ef[i]; C.bola(i, pos, !some, ef === 'cubo', i !== eu); if (rolando(i) && s.q.k % 2 === 0) { const v = s.q.v; if (v[0] ** 2 + v[1] ** 2 + v[2] ** 2 > 60) C.rastro(pos, ef === 'mel' ? '#ffb02e' : ef === 'gelo' ? '#bfeeff' : COR[i]); } if (!some && i !== eu && voo === undefined) { const q = C.tela(pos); if (q) h += `<span class="nm" style="left:${q[0].toFixed(1)}px;top:${q[1].toFixed(1)}px">${esc(p.nome)}</span>`; } });
  const fx = $('#fx'); if (fx.firstChild) fx.firstChild.innerHTML = h; C.seta(posso() ? onde(eu) : null, cam.yaw, forca); C.quadro(t, dt, { p: onde(foco), yaw: cam.yaw, pit: cam.pit, dist: cam.dist, k: ((agora() - G.ini) / 1000) * F.FPS, voo }); relogio();
}
function relogio() { const el = $('#rel'); if (!el) return; const s = Math.max(0, Math.ceil((G.ate - agora()) / 1000)), x = G.fase === 'jogo' && agora() >= G.ini ? `${Math.floor(Math.min(s, G.cfg.tempo) / 60)}:${String(Math.min(s, G.cfg.tempo) % 60).padStart(2, '0')}` : '–'; if (el.textContent !== x) { el.textContent = x; const q = G.fase === 'jogo' && s <= 10; el.parentNode.classList.toggle('q', q); if (q && s > 0 && !saiu(G.me)) toca('tique'); } const p = posso() + '' + G.fase; if (p !== avisei) { avisei = p; pinta(); } }

// ---------- barras e estado ----------
const nm = (i) => (i === G.me ? 'Você' : esc(G.pl[i].nome)), zo = () => (modo === 'net' ? `<span class="zo">${R.ZOA.map((z, i) => `<button data-a="zoa" data-i="${i}" aria-label="Mandar ${z}">${z}</button>`).join('')}</span>` : '');
const troca = (el, h) => { if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } };
function pinta() {
  if (!G || G.fase === 'lobby') return; const H = BURACOS[bi()], me = G.me; for (const x of ['#topo', '#lista', '#pe']) $(x).hidden = false; const r = $('#rel')?.textContent || '–';
  troca($('#topo'), `<div><b>${G.bi + 1} de ${G.bs.length}</b><small>${esc(H.nome)}, par ${H.par}</small></div><div><b>${nT(me)}</b><small>de ${R.MAXT} tacadas</small></div><div><b id="rel"></b><small>tempo</small></div>${modo === 'bot' ? '<button data-a="sair">Sair</button>' : ''}`); if (!$('#rel').textContent) $('#rel').textContent = r;
  troca($('#lista'), G.pl.map((p, i) => `<div class="jg" style="--c:${COR[i]}"><i></i><span>${nm(i)}</span><b>${R.total(G, i) + (G.fase === 'jogo' ? nT(i) : 0)}</b><small>${saiu(i) === 1 ? `embocou em ${nT(i)}` : saiu(i) ? 'estourou' : `${nT(i)} neste buraco`}${G.ef[i] ? `, ${F.EF[G.ef[i]][0].toLowerCase()}` : ''}${G.mao[i] ? ', com poder' : ''}</small></div>`).join(''));
  let h = ''; if (G.fase === 'jogo') { const m = G.mao[me], a = m ? G.pl.map((_, i) => i).filter((i) => i !== me && !saiu(i)) : []; if (m && a.length) h += `<div class="ln">${a.map((i) => `<button class="bt po" data-a="poder" data-i="${i}">${F.EF[m][0]} em ${esc(G.pl[i].nome)}</button>`).join('')}</div>`; h += `<div class="fo" style="visibility:${carga ? 'visible' : 'hidden'}"><i style="width:${forca * 100}%"></i></div>`;
    h += saiu(me) ? `<div class="dica">${G.fora.every(Boolean) ? 'Todos terminaram' : 'Você já terminou. Assista ao resto.'}</div>` : `<div class="ln"><button class="bt p" id="tc" ${posso() ? '' : 'disabled'}>Segure para tacar</button></div>${G.bi === 0 && !nT(me) ? '<div class="dica">Arraste a tela para mirar. Segure o botão ou Espaço e solte na força certa. Também dá para puxar a bola para trás.</div>' : ''}`; } if (zo()) h += `<div class="ln">${zo()}</div>`; troca($('#pe'), h);
  tela(G.fase === 'placar' ? placar() : G.fase === 'fim' ? fim() : '');
}
function tabela() { const B = G.bs; return `<div class="tb"><table><tr><th>Buraco</th>${B.map((_, i) => `<th>${i + 1}</th>`).join('')}<th>Total</th></tr><tr><th>Par</th>${B.map((b) => `<th>${BURACOS[b].par}</th>`).join('')}<th>${B.reduce((a, b) => a + BURACOS[b].par, 0)}</th></tr>${G.pl.map((_, i) => i).sort((a, b) => R.total(G, a) - R.total(G, b)).map((i) => `<tr><td><i style="--c:${COR[i]}"></i>${nm(i)}</td>${B.map((b, k) => { const x = G.hist[i][k], p = BURACOS[b].par; return `<td class="${x === undefined ? '' : x < p ? 'bom' : x > p + 2 ? 'mal' : ''}">${x ?? ''}</td>`; }).join('')}<td>${R.total(G, i)}</td></tr>`).join('')}</table></div>`; }
const placar = () => `<div class="cx lg"><h2>${esc(BURACOS[bi()].nome)}</h2>${tabela()}<p class="sub" style="margin:12px 0 0">${G.bi + 1 < G.bs.length ? `Próximo: ${esc(BURACOS[G.bs[G.bi + 1]].nome)}` : 'Vem aí o resultado.'}</p></div>`;
function fim() { const T = G.pl.map((_, i) => R.total(G, i)), m = Math.min(...T), v = T.map((_, i) => i).filter((i) => T[i] === m), eu = v.includes(G.me), par = G.bs.reduce((a, b) => a + BURACOS[b].par, 0), d = T[G.me] - par; return `<div class="cx lg"><h1>${G.pl.length < 2 ? `${T[0]} tacadas` : eu ? (v.length > 1 ? 'Empate!' : 'Venceu!') : 'Perdeu!'}</h1><p class="sub" style="margin-bottom:0">${G.pl.length > 1 && !eu ? `${v.map(nm).join(' e ')} ganhou. ` : ''}Você ficou ${d === 0 ? 'no par da pista' : `${Math.abs(d)} ${d < 0 ? 'abaixo' : 'acima'} do par`}.</p>${tabela()}<div class="li" style="margin-top:18px">${modo === 'bot' || G.me === 0 ? '<button class="bt p" data-a="rev">Jogar de novo</button>' : '<p style="align-self:center">Esperando o dono da sala</p>'}<button class="bt" data-a="sair">Sair</button></div></div>`; }
function tela(h) { const el = $('#tela'); if (el.dataset.h === h && (el.innerHTML || !h)) return; const a = document.activeElement?.id; el.innerHTML = h; el.dataset.h = h; if (a) document.getElementById(a)?.focus(); }
function recebe(g) {
  const antes = G; G = g; if (g.fase === 'lobby') { sims = []; plano = []; return telaSala(); }
  const c = g.bi + '-' + g.ini; let novo = false; if (c !== chave) { novo = true; chave = c; sims = []; plano = []; fila = []; carga = null; forca = 0; foco = g.me; C?.monta(g.bs[g.bi]); $('#fx').innerHTML = '<div></div>'; const H = BURACOS[g.bs[g.bi]]; cam.yaw = Math.atan2(H.via[1][2] - H.tee[2], H.via[1][0] - H.tee[0]); cam.pit = 0.42; if (agora() < g.ini) grito(H.nome, `Par ${H.par}`, 2600); }
  g.tiro.forEach((s, i) => { if (s && s.n > (sims[i]?.n || 0)) lanca(i, s.n, s.p, s.v, s.k0, s.ef, novo); }); C?.caixas(g.pegos.filter((x) => +x.split('-')[0] === g.me).map((x) => +x.split('-')[1]));
  if (g.ult && g.ult.n > ultV) { if (antes && antes.fase !== 'lobby') { const u = g.ult; if (u.em === g.me) { grito(F.EF[u.id][0] + '!', `Presente de ${g.pl[u.de].nome}`); toca('mu'); } else aviso(`${u.de === g.me ? 'Você' : g.pl[u.de].nome} mandou ${F.EF[u.id][0].toLowerCase()} em ${g.pl[u.em].nome}`); } ultV = g.ult.n; }
  if (antes?.bi === g.bi && !antes.mao?.[g.me] && g.mao[g.me]) aviso(`Você pegou ${F.EF[g.mao[g.me]][0]}: ${F.EF[g.mao[g.me]][1]}`);
  for (const z of g.zoa) if (z.n > zoaV) { zoaV = z.n; if (antes) aviso(`${z.p === g.me ? 'Você' : g.pl[z.p]?.nome}: ${R.ZOA[z.i]}`); } pinta();
}

// ---------- rede ----------
let filaR = Promise.resolve(), mandando = 0;
function age(a) {
  if (modo === 'bot') { try { R.age(raw, 0, a, Date.now()); } catch (e) { if (!e.game) throw e; return aviso(e.message); } return recebe(R.visao(raw, 0)); }
  const sala = net.sala; mandando++; filaR = filaR.then(async () => { let r = null; for (let k = 0; k < 4 && !r && net.sala === sala; k++) { r = await api({ op: 'agir', a }, a.t !== 'poder'); if (!r && (a.t === 'zoa' || a.t === 'poder')) break; if (!r) await new Promise((f) => setTimeout(f, 500 * (k + 1))); } mandando--; if (r && net.sala === sala) chegou(r); }).catch(console.error);
}
function chegou(r) { if (r.igual || r.v < net.v || mandando || (r.v === net.v && G)) return; net.v = r.v; recebe(r.g); }
async function api(b, quieto) {
  try {
    const t0 = Date.now(), r = await fetch('/api/golfe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sala: net.sala, tok: net.tok, ...b }) }), j = await r.json();
    if (r.ok) { net.falhas = 0; const t1 = Date.now(), rtt = t1 - t0; rttMin += 3; if (j.agora && rtt <= rttMin) { rttMin = rtt; desl = j.agora - (t0 + t1) / 2; } return j; }
    if (j.semBanco) tela('<div class="cx"><h2>Falta conectar o banco de dados</h2><p class="sub">Na Vercel, abra o projeto, vá em Storage, conecte um Upstash for Redis e faça Redeploy. O treino funciona sem isso.</p><button class="bt p" data-a="inicio">Voltar</button></div>'); else if (r.status === 404 || (r.status === 403 && b.op === 'ver')) { aviso(j.erro); inicio(); } else if (!quieto) aviso(j.erro || 'Erro no servidor.');
  } catch { if (!quieto || ++net.falhas === 4) aviso('Sem conexão. Tentando de novo.'); } return null;
}
function entra(r) { Object.assign(net, { sala: r.sala, tok: r.tok, v: r.v }); ls.set('sala:' + r.sala, r.tok); history.replaceState(null, '', '?sala=' + r.sala); modo = 'net'; raw = null; G = null; zoaV = r.g.zn; ultV = r.g.ult?.n || 0; recebe(r.g); ciclo(); }
function ciclo() { clearTimeout(net.timer); if (modo !== 'net') return; const s = net.sala, ms = document.hidden ? 3000 : G?.fase === 'jogo' ? (G.pl.filter((p) => !p.bot).length > 1 ? 450 : 1500) : 1200; net.timer = setTimeout(async () => { if (!mandando) { const r = await api({ op: 'ver', v: net.v }, true); if (r && net.sala === s && modo === 'net') chegou(r); } if (net.sala === s) ciclo(); }, ms); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) ciclo(); });
setInterval(() => { if (modo === 'bot' && raw && !document.hidden && R.avanca(raw, Date.now())) recebe(R.visao(raw, 0)); }, 80);

// ---------- telas ----------
const op = (o, v) => o.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join(''), NIV = Object.entries(R.NIVEIS).map(([k, v]) => [k, v[0]]), CUR = Object.entries(R.CURSO).map(([k, v]) => [k, v[0]]), TEM = [[60, '1 minuto'], [90, '1 minuto e meio'], [150, '2 minutos e meio']], BOT = [[0, 'Nenhum'], [1, '1 bot'], [2, '2 bots'], [3, '3 bots']];
const campo = (id, rot, at, o, v) => `<div class="cp"><label for="${id}">${rot}</label><select id="${id}" ${at}>${op(o, v)}</select></div>`, opcoes = (c, a) => `<div class="g3">${campo('cc', 'Pista', `data-${a}="curso"`, CUR, c.curso)}${campo('ct', 'Tempo por buraco', `data-${a}="tempo"`, TEM, c.tempo)}${campo('cb', 'Bots', `data-${a}="bots"`, BOT, c.bots)}${c.bots ? campo('cn', 'Nível dos bots', `data-${a}="nivel"`, NIV, c.nivel) : '<span></span>'}<label class="ck"><input type="checkbox" data-${a}="pod" ${c.pod ? 'checked' : ''}>Caixas de poder</label></div>`;
const esconde = () => { for (const x of ['#topo', '#lista', '#pe']) $(x).hidden = true; $('#grito').innerHTML = ''; };
function inicio() {
  modo = null; G = raw = null; net.sala = ''; sims = []; clearTimeout(net.timer); esconde(); $('#tela').dataset.h = ''; const c = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().slice(0, 5);
  tela(`<div class="cx"><h1>Golfe Sujo</h1><p class="sub">Minigolfe 3D em tempo real. Todo mundo taca ao mesmo tempo, e ganha quem fizer a pista com menos tacadas.</p>${C ? '' : '<p class="sub"><b>Este navegador não abriu o modo 3D.</b> Ative a aceleração de hardware ou use outro navegador.</p>'}<div class="cp"><label for="nome">Seu nome</label><input id="nome" maxlength="12" value="${esc(ls.get('nome') || '')}" autocomplete="nickname"></div>
  ${c ? `<div class="li"><button class="bt p" data-a="entrar" data-v="${esc(c)}">Entrar na sala ${esc(c)}</button><button class="bt" data-a="limpa">Outras opções</button></div>` : `<div class="li"><button class="bt p" data-a="criar">Criar sala</button><button class="bt" data-a="telabot">Jogar sozinho</button></div><form id="fe" class="li"><div class="cp"><input id="cod" maxlength="5" placeholder="Código da sala" aria-label="Código da sala" autocomplete="off" style="text-transform:uppercase"></div><button class="bt">Entrar</button></form>`}<hr><div class="li"><button class="bt" data-a="ajuda">Como jogar</button><button class="bt" data-a="som">${som ? 'Desligar som' : 'Ligar som'}</button></div><p style="margin-top:16px"><a href="/">Escolher outro jogo</a></p></div>`);
}
const ajuda = () => tela(`<div class="cx"><h2>Como jogar</h2><ul class="aj"><li>Não tem vez: assim que a sua bola parar, pode tacar de novo.</li><li>Arraste a tela para girar a câmera. A bola sai para onde a câmera aponta.</li><li>Segure Espaço ou o botão e solte na força que quiser. Ou clique na bola e puxe para trás.</li><li>Roda do mouse ou pinça aproxima. A e D giram, W e S sobem e descem a câmera, Esc cancela a tacada.</li><li>Caiu fora da pista, a bola volta de onde saiu e a tacada conta.</li><li>São no máximo ${R.MAXT} tacadas por buraco. Quem não embocar a tempo fica com ${R.MAXT}.</li><li>A caixa roxa dá um poder para usar na próxima tacada de um rival: ${Object.values(F.EF).map((e) => e[0].toLowerCase()).join(', ')}.</li><li>As bolas dos outros não batem na sua.</li></ul><button class="bt p" data-a="inicio" style="margin-top:14px">Entendi</button></div>`);
const telaBot = () => tela(`<div class="cx"><h2>Jogar sozinho</h2>${opcoes(solo, 'b')}<div class="li"><button class="bt p" data-a="bot">Começar</button><button class="bt" data-a="inicio">Voltar</button></div></div>`);
function telaSala() {
  esconde(); if (modo === 'bot') return; const d = G.me === 0, c = G.cfg, n = Math.min(4, G.pl.length + c.bots);
  tela(`<div class="cx"><p style="font-weight:600">Código da sala</p><div class="li" style="align-items:center;margin-top:2px"><span class="cod">${esc(net.sala)}</span><button class="bt" data-a="copia">Copiar convite</button></div><hr><p>Na sala (até 4)</p><div class="nj">${G.pl.map((p, i) => `<span style="--c:${COR[i]}"><i></i>${esc(p.nome)}${i === G.me ? ' (você)' : ''}${p.vit ? `, ${p.vit} ${p.vit === 1 ? 'vitória' : 'vitórias'}` : ''}</span>`).join('')}</div>
  ${d ? opcoes(c, 'c') : `<p class="sub">Pista: ${R.CURSO[c.curso][0]}. ${TEM.find((t) => t[0] === c.tempo)[1]} por buraco, ${c.pod ? 'com' : 'sem'} caixas de poder${c.bots ? `, ${c.bots} ${c.bots === 1 ? 'bot' : 'bots'}` : ''}.</p>`}
  <div class="li">${d ? `<button class="bt p" data-a="comecar">${n < 2 ? 'Começar sozinho' : `Começar com ${n}`}</button>` : '<p style="align-self:center">Esperando o dono da sala começar</p>'}<button class="bt" data-a="sair">Sair</button></div></div>`);
}
const nome = () => { const n = $('#nome')?.value.trim(); if (!n) { aviso('Digite seu nome primeiro.'); $('#nome')?.focus(); return null; } ls.set('nome', n); return n; };
async function entrar(s) { s = String(s).trim().toUpperCase(); const tok = ls.get('sala:' + s), n = tok ? 'x' : nome(); if (!n) return; net.sala = s; const r = await api({ op: 'entrar', sala: s, tok, nome: n }); if (r) entra(r); }
function comecaBot() { const g = R.nova(); R.entra(g, ls.get('nome') || 'Você'); Object.assign(g.cfg, solo); R.comeca(g, Date.now()); raw = g; modo = 'bot'; G = null; zoaV = ultV = 0; recebe(R.visao(g, 0)); }
const A = {
  criar: async () => { const n = nome(); if (!n) return; const r = await api({ op: 'criar', nome: n }); if (r) entra(r); }, entrar: (d) => entrar(d.v), limpa: () => { history.replaceState(null, '', location.pathname); inicio(); }, telabot: () => { const n = $('#nome').value.trim(); if (n) ls.set('nome', n); telaBot(); }, inicio, ajuda, bot: comecaBot,
  som: () => { som = !som; ls.set('som', som); inicio(); }, sair: () => { history.replaceState(null, '', location.pathname); inicio(); }, rev: () => (modo === 'bot' ? comecaBot() : age({ t: 'rev' })), poder: (d) => age({ t: 'poder', b: G.bi, alvo: +d.i }),
  copia: async () => { const u = location.origin + location.pathname + '?sala=' + net.sala; try { await navigator.clipboard.writeText(u); aviso('Convite copiado. Mande para seus amigos.'); } catch { prompt('Copie o link:', u); } }, comecar: async () => { const r = await api({ op: 'comecar' }); if (r) chegou(r); }, zoa: (d) => age({ t: 'zoa', i: +d.i }),
};
document.addEventListener('click', (e) => { const b = e.target.closest('button[data-a]'); if (b && !b.disabled) { b.blur(); A[b.dataset.a](b.dataset); } });
document.addEventListener('change', async (e) => { const t = e.target, v = t.type === 'checkbox' ? t.checked : /^\d+$/.test(t.value) ? +t.value : t.value; if (t.dataset.b) { solo[t.dataset.b] = v; telaBot(); } if (t.dataset.c) { const r = await api({ op: 'config', cfg: { [t.dataset.c]: v } }); if (r) chegou(r); } });
document.addEventListener('submit', (e) => { e.preventDefault(); entrar($('#cod').value); });
inicio(); requestAnimationFrame(quadro); const s0 = (new URLSearchParams(location.search).get('sala') || '').toUpperCase(); if (s0 && ls.get('sala:' + s0)) entrar(s0);
