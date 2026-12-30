import { SIZE, SHAPES } from './shapes.js';
import { TERR, IDS, CONT, ADJ, SEA_LINKS, FACTIONS } from './world.js';
import * as E from './engine.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const NEUTRO = '#8b8668';
const ls = { get: (k) => { try { return JSON.parse(localStorage.getItem('fronte:' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('fronte:' + k, JSON.stringify(v)); } catch {} }, del: (k) => { try { localStorage.removeItem('fronte:' + k); } catch {} } };

let G = null;      // estado visível da partida
let modo = null;   // 'net' | 'solo'
let raw = null;    // estado completo (só no treino)
let net = { sala: '', tok: '', v: 0, timer: 0, falhas: 0 };
let donos = {};    // donos mostrados no mapa (acompanha as animações)
let seq = 0, chatVisto = 0, animando = false, fila = [], ocupado = false, aviVez = '';
let ui = { sel: null, alvo: null, mover: false, u: [0, 0, 0], rec: [0, 0, 0], stop: false, carta: null, aba: 'log', chance: null, bomba: null };
let solo = { fac: 'condor', bots: 1, dif: 'normal', fog: true };
let som = ls.get('som') !== false;

const cor = (i) => (i < 0 ? NEUTRO : FACTIONS[G.pl[i].fac].cor);
const nomeJ = (i) => (i < 0 ? 'Neutros' : i === G.me ? 'Você' : esc(G.pl[i].nome));
const pt = (i) => `<i class="pt" style="background:${cor(i)}"></i>`;
const eu = () => G.pl[G.me];
const minhaVez = () => G && G.fase === 'play' && G.turn === G.me && !ocupado;

// ---------- ícones (símbolos militares padrão) ----------
const SY = { inf: '<path d="M0 0H13V9H0ZM0 0L13 9M13 0L0 9"/>', tan: '<path d="M0 0H13V9H0Z"/><ellipse cx="6.5" cy="4.5" rx="4.4" ry="2.4"/>', air: '<path d="M0 0H13V9H0Z"/><path d="M6.5 4.5C4.5 1.5 2 2.5 2 4.500S4.5 7.5 6.5 4.5 11 2.5 11 4.5 8.5 7.5 6.5 4.500Z"/>' };
const ico = (k) => `<svg viewBox="-1 -1 15 11" fill="none" stroke="currentColor" stroke-width="1.1">${SY[k]}</svg>`;
const I = {
  din: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="8"/><path d="M10 5v10M12.8 7.300C11 6 7.4 6.3 7.4 8.300s5.4 1.4 5.4 3.5-3.8 2.3-5.6.8"/></svg>',
  oleo: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 1.500C7 6.5 4 9.5 4 13a6 6 0 0012 0c0-3.5-3-6.5-6-11.500Z"/></svg>',
  est: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 1l2.7 6 6.3.600-4.8 4.2 1.5 6.400L10 14.8 4.3 18.200l1.5-6.400L1 7.6 7.3 7Z"/></svg>',
};

const TR = [['infantaria', 'infantarias'], ['tanque', 'tanques'], ['avião', 'aviões']];
const qt = (n, i) => `${n} ${TR[i][n === 1 ? 0 : 1]}`;
const lista = (u) => u.map((n, i) => (n ? qt(n, i) : '')).filter(Boolean).join(', ');

// ---------- som ----------
let ac;
function toca(t) {
  if (!som) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const n = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
    if (t === 'boom' || t === 'nuke') {
      const d = t === 'nuke' ? 2.4 : 0.45, b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0);
      for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2.5;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = t === 'nuke' ? 260 : 620; s.buffer = b; s.connect(f); f.connect(g); g.gain.value = 0.55; s.start();
    } else {
      const seqs = { vez: [392, 523, 659], ok: [440], ganhou: [392, 494, 587, 784], perdeu: [330, 262, 196] }[t] || [440];
      seqs.forEach((h, i) => { const o = ac.createOscillator(), q = ac.createGain(), a = n + i * 0.13; o.type = 'triangle'; o.frequency.value = h; q.gain.setValueAtTime(0.0001, a); q.gain.exponentialRampToValueAtTime(0.16, a + 0.02); q.gain.exponentialRampToValueAtTime(0.0001, a + 0.3); o.connect(q); q.connect(g); o.start(a); o.stop(a + 0.32); });
    }
  } catch {}
}
function aviso(m, er) { const d = document.createElement('div'); d.textContent = m; if (er) d.className = 'er'; $('#avisos').append(d); setTimeout(() => d.remove(), er ? 4200 : 2800); }

// ---------- mapa ----------
const [W, H] = SIZE; let cam = { x: 0, y: 0, k: 1 };
const POS = Object.fromEntries(IDS.map((i) => [i, SHAPES[i].c]));
Object.assign(POS, { eua_o: [228, 225], balcas: [797, 203], japao: [1310, 245], indonesia: [1232, 442], escandinavia: [765, 116], britanicas: [688, 160], italia: [752, 202], nz: [1432, 684], centroam: [300, 372], filipinas: [1268, 372], alasca: [160, 98] });
function criaMapa() {
  let grade = ''; for (let i = 1; i < 12; i++) grade += `M${(W / 12) * i} -400V${H + 400}`; for (let i = -2; i < 10; i++) grade += `M-400 ${(H / 6) * i}H${W + 400}`;
  $('#mapa').innerHTML = `<svg aria-label="Mapa-múndi"><defs>
  <pattern id="hach" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#14160f" stroke-width="2.2" opacity=".5"/></pattern>
  <pattern id="rad" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.7" fill="#d8f03c" opacity=".85"/></pattern></defs>
  <g id="cam"><path class="grade" d="${grade}"/><g id="rotas">${SEA_LINKS.map(([a, b]) => `<path class="rota" d="${arco(a, b, 0.16)}"/>`).join('')}</g>
  <g id="terras">${IDS.map((i) => `<path class="te" data-t="${i}" d="${SHAPES[i].d}" fill="${NEUTRO}"><title>${esc(TERR[i].nome)}</title></path>`).join('')}</g>
  <g id="cima"></g><g id="marcas"></g><g class="nomes">${IDS.map((i) => `<text x="${POS[i][0]}" y="${POS[i][1] + 15}">${esc(TERR[i].nome)}</text>`).join('')}</g><g id="pecas"></g><g id="fx"></g></g></svg>`;
  const el = $('#mapa'), svg = $('#mapa svg'), ps = new Map(); let d0 = 0, moveu = 0;
  svg.addEventListener('pointerdown', (e) => { ps.set(e.pointerId, [e.clientX, e.clientY]); if (ps.size === 1) moveu = 0; d0 = 0; });
  addEventListener('pointermove', (e) => {
    const p = ps.get(e.pointerId); if (!p) return;
    const q = [e.clientX, e.clientY];
    if (ps.size === 1) { const dx = q[0] - p[0], dy = q[1] - p[1]; moveu += Math.abs(dx) + Math.abs(dy); if (moveu > 7) { cam.x += dx; cam.y += dy; el.classList.add('arr'); poeCam(); } }
    ps.set(e.pointerId, q);
    if (ps.size === 2) { const [a, b] = [...ps.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); moveu = 99; if (d0) zoom(d / d0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); d0 = d; }
  });
  const solta = (e) => { ps.delete(e.pointerId); d0 = 0; el.classList.remove('arr'); };
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  svg.addEventListener('click', (e) => { if (moveu > 7) return; clica(e.target.closest?.('[data-t]')?.dataset.t || null); });
  svg.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)), e.clientX, e.clientY); }, { passive: false });
  addEventListener('resize', enquadra); enquadra();
}
function minK() { return Math.min(innerWidth / W, innerHeight / H); }
function zoom(f, cx, cy) { const k = Math.max(minK() * 0.9, Math.min(9, cam.k * f)); cam.x = cx - (cx - cam.x) * (k / cam.k); cam.y = cy - (cy - cam.y) * (k / cam.k); cam.k = k; poeCam(); }
function enquadra() { cam.k = innerWidth < 820 ? innerHeight / H * 0.62 : Math.max(minK(), innerWidth / W * 0.97); cam.x = (innerWidth - W * cam.k) / 2; cam.y = (innerHeight - H * cam.k) / 2 + 24; poeCam(); }
function foca(t, k = 2.2) { cam.k = Math.max(cam.k, innerWidth < 820 ? 1.4 : k); cam.x = innerWidth / 2 - POS[t][0] * cam.k; cam.y = innerHeight * (innerWidth < 820 ? 0.4 : 0.5) - POS[t][1] * cam.k; poeCam(); }
function poeCam() {
  const m = 120; cam.x = Math.min(innerWidth - m, Math.max(m - W * cam.k, cam.x)); cam.y = Math.min(innerHeight - m, Math.max(m - H * cam.k, cam.y));
  $('#cam').setAttribute('transform', `translate(${cam.x} ${cam.y}) scale(${cam.k})`);
  $('#cam').classList.toggle('perto', cam.k >= 1.8); $('#cam').classList.toggle('bem', cam.k >= 2.4);
  const s = escala(); document.querySelectorAll('.pc').forEach((g) => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${s})`));
}
const escala = () => (cam.k >= 1.8 ? 1.62 / cam.k ** 0.8 : 1.5 / Math.max(cam.k, 0.55) ** 0.9);
function arco(a, b, f = 0.2) { const p = POS[a], q = POS[b], mx = (p[0] + q[0]) / 2 - (q[1] - p[1]) * f, my = (p[1] + q[1]) / 2 + (q[0] - p[0]) * f * (q[0] > p[0] ? -1 : 1); return `M${p[0]} ${p[1]}Q${mx.toFixed(1)} ${my.toFixed(1)} ${q[0]} ${q[1]}`; }

function peca(t) {
  const s = G.terr[t], [x, y] = POS[t], c = TERR[t], n = E.sum(s.u);
  const vez = G.fase === 'play' && G.turn === G.me && s.o === G.me, cls = vez ? (E.sum(s.r) ? 'pronto' : 'gasto') : '';
  const est = (px) => (c.cidade ? `<path transform="translate(${px} -13) scale(.5)" fill="#ffd35a" stroke="#1a1d17" stroke-width="1.8" d="M10 1l2.7 6 6.3.600-4.8 4.2 1.5 6.400L10 14.8 4.3 18.200l1.5-6.400L1 7.6 7.3 7Z"/>` : '');
  if (!s.u) return `<g class="pc" data-x="${x}" data-y="${y}"><rect class="b" x="-6" y="-7" width="12" height="13" rx="1.5" style="fill:#a59c7e"/><text y="3" text-anchor="middle">?</text>${est(-5)}</g>`;
  const w = n > 99 ? 35 : n > 9 ? 30 : 25, dom = s.u[2] > s.u[0] + s.u[1] ? 'air' : s.u[1] > s.u[0] ? 'tan' : 'inf';
  const cor1 = `<rect x="${-w / 2}" y="-7" width="4" height="13" fill="${cor(s.o)}" stroke="#1a1d17" stroke-width=".700"/>`;
  const res = `<g class="res"><rect class="b" x="${-w / 2}" y="-7" width="${w}" height="13" rx="1"/>${cor1}<g class="sy" transform="translate(${-w / 2 + 6} -4) scale(.78)">${SY[dom]}</g><text x="${w / 2 - 2}" y="3.5" text-anchor="end">${n}</text>${est(-w / 2 - 1)}</g>`;
  const ks = E.KINDS.map((k, i) => [k, s.u[i]]).filter((a) => a[1]); const itens = ks.length ? ks : [['inf', 0]];
  let px = 6, b = ''; for (const [k, q] of itens) { const l = String(q).length * 5.2; b += `<g class="sy" transform="translate(${px} -4) scale(.78)">${SY[k]}</g><text x="${px + 12}" y="3.5">${q}</text>`; px += 15 + l; }
  let obra = ''; const ob = []; for (let i = 0; i < s.fab; i++) ob.push('<path d="M0 5V0l2.5 2V0L5 2V5Z" fill="#23261f"/>'); for (let i = 0; i < s.fort; i++) ob.push('<path d="M0 5V0H1.300V1.300H1.900V0H3.100V1.300H3.700V0H5V5Z" fill="#8a3216"/>');
  if (ob.length) obra = `<g transform="translate(${-ob.length * 3} -14.5)"><rect x="-1.5" y="-1.2" width="${ob.length * 6 + 2}" height="7.5" fill="#efe7d3" stroke="#1a1d17" stroke-width=".600"/>${ob.map((o, i) => `<g transform="translate(${i * 6} 0)">${o}</g>`).join('')}</g>`;
  const det = `<g class="det"><g transform="translate(${-px / 2} 0)"><rect class="b" y="-7" width="${px}" height="13" rx="1"/><rect y="-7" width="4" height="13" fill="${cor(s.o)}" stroke="#1a1d17" stroke-width=".700"/>${b}</g>${obra}${est(-px / 2 - 7)}</g>`;
  return `<g class="pc ${cls}" data-x="${x}" data-y="${y}">${res}${det}</g>`;
}
function alvos() {
  const r = { alvo: [], voo: [], dest: [] }; if (!minhaVez()) return r;
  if (ui.carta !== null) { const c = E.CARDS[eu().cards[ui.carta]]; if (c) for (const t of IDS) if (c.alvo === 'meu' ? G.terr[t].o === G.me : G.terr[t].o >= 0 && G.terr[t].o !== G.me) r.dest.push(t); return r; }
  const s = ui.sel && G.terr[ui.sel]; if (!s || s.o !== G.me || !E.sum(s.r)) return r;
  if (ui.mover) { E.component(G, G.me, ui.sel).forEach((t) => t !== ui.sel && r.dest.push(t)); return r; }
  if (maxU(ui.sel)[0] + maxU(ui.sel)[1] > 0) for (const t in ADJ[ui.sel]) if (G.terr[t].o !== G.me) r.alvo.push(t);
  if (s.r[2]) { const al = E.airRange(eu()); for (const t of IDS) if (G.terr[t].o !== G.me && !r.alvo.includes(t) && E.dist(ui.sel, t, al) <= al) r.voo.push(t); }
  return r;
}
function maxU(t) { const s = G.terr[t], livre = s.u[0] + s.u[1] - 1; return [Math.min(s.r[0], livre), Math.min(s.r[1], livre), s.r[2]].map((n) => Math.max(0, n)); }
function pintaMapa() {
  if (!G || G.fase === 'lobby') { document.querySelectorAll('.te').forEach((p) => p.setAttribute('fill', NEUTRO)); $('#pecas').innerHTML = $('#cima').innerHTML = $('#marcas').innerHTML = ''; return; }
  document.querySelectorAll('.te').forEach((p) => p.setAttribute('fill', cor(donos[p.dataset.t] ?? G.terr[p.dataset.t].o)));
  const sup = eu().vivo ? E.supplied(G, G.me) : null; let c = '';
  for (const t of IDS) { const s = G.terr[t], d = SHAPES[t].d; if (!s.u) c += `<path class="fog" d="${d}"/>`; if (s.o === G.me && sup && !sup.has(t)) c += `<path class="cerco" d="${d}"/>`; if (s.rad) c += `<path class="radi" d="${d}"/>`; }
  $('#cima').innerHTML = c;
  const a = alvos(); let m = '';
  for (const k of ['dest', 'voo', 'alvo']) for (const t of a[k]) m += `<path class="mark ${k}" d="${SHAPES[t].d}"/>`;
  if (ui.sel) m += `<path class="mark sel" d="${SHAPES[ui.sel].d}"/>`;
  if (ui.alvo) m += `<path class="mark sel" d="${SHAPES[ui.alvo].d}"/>`;
  $('#marcas').innerHTML = m; $('#pecas').innerHTML = IDS.map(peca).join(''); poeCam();
}

// ---------- cliques no mapa ----------
function limpaSel() { Object.assign(ui, { sel: null, alvo: null, mover: false, u: [0, 0, 0], rec: [0, 0, 0], chance: null, bomba: null }); }
function clica(t) {
  if (!G || G.fase === 'lobby' || $('#tela').innerHTML) return;
  if (ui.carta !== null) { if (t && alvos().dest.includes(t)) { const n = ui.carta; ui.carta = null; joga({ t: 'carta', n, em: t }); } return; }
  if (!t) { limpaSel(); return pinta(); }
  if (minhaVez() && ui.sel && t !== ui.sel) {
    const a = alvos();
    if (ui.mover && a.dest.includes(t)) { ui.alvo = t; ui.u = maxU(ui.sel); return pinta(); }
    if (a.alvo.includes(t)) { ui.alvo = t; ui.u = maxU(ui.sel); ui.u[2] = E.sum(G.terr[t].u) || !G.terr[t].u ? ui.u[2] : 0; calc(); return pinta(); }
    if (a.voo.includes(t)) { ui.alvo = t; ui.u = [0, 0, G.terr[ui.sel].r[2]]; calc(); return pinta(); }
  }
  limpaSel(); ui.sel = t; pinta();
}
function calc() {
  ui.chance = null; const t = ui.alvo; if (!t || !G.terr[t].u || G.terr[t].o === G.me || !E.sum(ui.u)) return;
  // tecnologia do rival é secreta: a estimativa usa tecnologia básica para ele
  const g = { ...G, pl: G.pl.map((p) => (p.tech ? p : { ...p, tech: { inf: 0, tan: 0, air: 0, ind: 0 } })) };
  ui.chance = E.odds(g, G.me, ui.sel, t, ui.u, ui.stop);
}

// ---------- painéis ----------
const passo = (g, i, v, max) => `<span class="st"><button data-a="menos" data-g="${g}" data-i="${i}" ${v <= 0 ? 'disabled' : ''} aria-label="Menos">−</button><output>${v}</output><button data-a="mais" data-g="${g}" data-i="${i}" ${v >= max ? 'disabled' : ''} aria-label="Mais">+</button></span>`;
function recMax(i) { const p = eu(); let d = p.din, o = p.oleo; E.KINDS.forEach((k, x) => { const c = E.unitCost(p, k); d -= c[0] * ui.rec[x]; o -= c[1] * ui.rec[x]; }); const c = E.unitCost(p, E.KINDS[i]); return ui.rec[i] + Math.max(0, Math.min(Math.floor(d / c[0]), c[1] ? Math.floor(o / c[1]) : 1e9)); }
function painel() {
  const el = $('#painel'), t = ui.sel; el.hidden = !t || G.fase === 'lobby'; document.body.classList.toggle('compainel', !el.hidden); if (el.hidden) return;
  const rolagem = el.scrollTop, s = G.terr[t], c = TERR[t], p = eu(), x = '<button class="x" data-a="fecha" aria-label="Fechar">×</button>'; let h = x;
  if (ui.alvo) {
    const a = ui.alvo, A = G.terr[a], mv = A.o === G.me, mx = maxU(t), terra = ui.u[0] + ui.u[1], livre = s.u[0] + s.u[1] - 1, viz = !!ADJ[t][a];
    h += `<h2>${mv ? 'Mover para' : terra ? 'Atacar' : 'Bombardear'} ${esc(c && TERR[a].nome)}</h2><p class="mut">Saindo de ${esc(c.nome)}</p><div class="sec">`;
    E.KINDS.forEach((k, i) => { if (!s.r[i] || (i < 2 && !viz && !mv)) return; const m = i === 2 ? mx[2] : Math.min(mx[i], livre - ui.u[1 - i]); h += `<div class="tr">${ico(k)}<span>${E.KNAME[k]} <span class="mut">de ${s.r[i]}</span></span>${passo('u', i, ui.u[i], m)}</div>`; });
    h += '</div>';
    if (!mv) {
      h += `<div class="sec"><p>Defesa: ${A.u ? lista(A.u) || 'nenhuma tropa' : 'desconhecida'}${A.fort ? `, forte nível ${A.fort}` : ''}</p>`;
      const o = ui.chance;
      if (o && !o.c.raid) { const q = Math.round(o.p * 100); h += `<div class="chance"><b class="num">${q}%</b><span>de chance de conquistar<br><span class="mut">perdas esperadas: ${Math.round(o.perdas)}</span></span></div><div class="barra"><i style="width:${q}%;background:${q > 65 ? 'var(--ok)' : q > 40 ? '#c58a1c' : 'var(--fogo)'}"></i></div>`; }
      else if (o) h += `<p style="margin-top:6px">Baixas esperadas: <b>${o.baixas.toFixed(1)}</b> deles, <b>${o.perdas.toFixed(1)}</b> suas</p><p class="mut">Aviões sozinhos enfraquecem a defesa, mas não conquistam.</p>`;
      if (viz && ADJ[t][a] === 's' && terra) h += '<p class="al">Desembarque: o defensor acerta 40% mais na primeira rodada.</p>';
      if (o && A.o >= 0) h += '<p class="mut" style="font-size:15px">Estimativa sem contar as pesquisas do rival, que são secretas.</p>';
      if (o && !o.c.as) h += '<p class="al">Suas tropas estão cercadas e acertam 25% menos.</p>';
      if (terra) h += `<label class="ck"><input type="checkbox" data-a="stop" ${ui.stop ? 'checked' : ''}>Recuar se perder metade</label>`;
      h += '</div>';
    }
    h += `<div class="dois"><button class="bt lg" data-a="volta">Voltar</button><button class="bt lg ${mv ? 'ch' : 'fg'}" data-a="${mv ? 'move' : 'ataca'}" ${E.sum(ui.u) ? '' : 'disabled'}>${mv ? 'Mover' : terra ? 'Atacar' : 'Bombardear'}</button></div>`;
    el.innerHTML = h; el.scrollTop = rolagem; return;
  }
  h += `<h2 style="padding-right:30px">${esc(c.nome)}</h2><p class="mut">${pt(s.o)}${s.o < 0 ? 'Neutro' : nomeJ(s.o)}, ${CONT[c.cont].nome}${c.cidade ? `<br>Cidade estratégica: ${esc(c.cidade)}` : ''}</p>
  <p style="margin-top:7px">Rende <b>${c.din + (s.fab || 0) * 20}</b> de dinheiro${c.oleo ? ` e <b>${c.oleo}</b> de petróleo` : ''} por turno${s.fab ? ` (${s.fab} ${s.fab > 1 ? 'fábricas' : 'fábrica'})` : ''}</p>`;
  if (s.rad) h += `<p class="al">Contaminado por radiação: não rende nem recruta por ${s.rad} ${s.rad > 1 ? 'turnos' : 'turno'}.</p>`;
  h += '<div class="sec">';
  if (!s.u) h += '<p>Tropas escondidas pela névoa de guerra. Conquiste um vizinho para enxergar.</p>';
  else {
    const meu = s.o === G.me && G.turn === G.me; let l = '';
    E.KINDS.forEach((k, i) => { if (s.u[i]) l += `<div class="tr">${ico(k)}<b>${qt(s.u[i], i)}</b><span class="mut">${meu ? `${s.r[i]} ${s.r[i] === 1 ? 'pronta' : 'prontas'}`.replace(/pronta/, i ? 'pronto' : 'pronta') : ''}</span></div>`; });
    h += l || '<p>Nenhuma tropa.</p>'; if (s.fort) h += `<p>Forte nível ${s.fort}: ataques acertam ${s.fort * 12}% menos</p>`;
  }
  h += '</div>';
  if (s.o === G.me && minhaVez()) {
    const sup = E.supplied(G, G.me).has(t), pr = E.sum(maxU(t));
    if (pr) h += ui.mover ? '<p class="al" style="background:var(--papel2)">Clique no território de destino (contorno tracejado).</p>' : `<p class="mut" style="margin-top:9px">Clique num território com contorno vermelho para atacar.</p>`;
    if (pr) h += `<button class="bt" style="width:100%;margin-top:8px" data-a="mover">${ui.mover ? 'Cancelar movimento' : 'Mover tropas'}</button>`;
    if (!sup) h += '<p class="al">Cercado: sem ligação com a sua capital. Não recruta e luta 25% pior.</p>';
    if (sup && !s.rad) {
      h += '<div class="sec"><h3>Recrutar</h3>'; let d = 0, o = 0;
      E.KINDS.forEach((k, i) => { const q = E.unitCost(p, k); d += q[0] * ui.rec[i]; o += q[1] * ui.rec[i]; const pode = i === 0 || s.fab > 0; h += `<div class="tr">${ico(k)}<span>${E.KNAME[k]}<br><span class="mut">${pode ? q[0] + (q[1] ? ` + ${q[1]} petróleo` : '') : 'precisa de fábrica'}</span></span>${pode ? passo('rec', i, ui.rec[i], recMax(i)) : '<span></span>'}</div>`; });
      h += `<button class="bt ch" style="width:100%;margin-top:6px" data-a="recruta" ${E.sum(ui.rec) ? '' : 'disabled'}>${E.sum(ui.rec) ? `Recrutar por ${d}${o ? ` + ${o} petróleo` : ''}` : 'Escolha as tropas'}</button><p class="mut" style="font-size:15px;margin-top:5px">Os recrutas defendem já e agem no próximo turno.</p></div><div class="dois">`;
      const cf = E.buildCost(p, 'fab', s.fab), ck = E.buildCost(p, 'fort', s.fort);
      h += `<button class="bt" data-a="obra" data-o="fab" ${s.fab >= E.MAX_FAB || p.din < cf ? 'disabled' : ''}>Fábrica ${s.fab}/${E.MAX_FAB}<br><span class="mut">${s.fab >= E.MAX_FAB ? 'máximo' : cf}</span></button><button class="bt" data-a="obra" data-o="fort" ${s.fort >= E.MAX_FORT || p.din < ck ? 'disabled' : ''}>Forte ${s.fort}/${E.MAX_FORT}<br><span class="mut">${s.fort >= E.MAX_FORT ? 'máximo' : ck}</span></button></div>`;
    }
  } else if (s.o !== G.me && minhaVez()) {
    const de = Object.keys(ADJ[t]).filter((n) => G.terr[n].o === G.me && maxU(n)[0] + maxU(n)[1] > 0);
    if (de.length) h += `<div class="sec"><h3>Atacar saindo de</h3><div class="col">${de.map((n) => `<button class="bt" data-a="de" data-v="${n}">${esc(TERR[n].nome)} (${E.sum(maxU(n))})</button>`).join('')}</div></div>`;
    if (p.tech.air >= 3) h += `<div class="sec">${ui.bomba === t ? `<p class="al">Destrói todas as tropas e construções e contamina ${esc(c.nome)} por 3 turnos. Confirma?</p><div class="dois"><button class="bt" data-a="nbomba">Cancelar</button><button class="bt fg" data-a="bomba">Lançar</button></div>` : `<button class="bt fg" style="width:100%" data-a="pbomba" ${G.usouBomba || p.din < E.NUKE_COST[0] || p.oleo < E.NUKE_COST[1] ? 'disabled' : ''}>Bomba nuclear: ${E.NUKE_COST[0]} + ${E.NUKE_COST[1]} petróleo</button>`}</div>`;
  }
  el.innerHTML = h; el.scrollTop = rolagem;
}
function topo() {
  const p = eu(), r = E.income(G, G.me); $('#topo').hidden = $('#lado').hidden = false;
  $('#topo').innerHTML = `<span class="marca">Fronte</span><span class="rec" title="Dinheiro">${I.din}<span class="num">${p.din}</span><small>+${r.din}</small></span><span class="rec" title="Petróleo">${I.oleo}<span class="num">${p.oleo}</span><small>+${r.oleo}</small></span><span class="rec" title="Cidades estratégicas">${I.est}<span class="num">${E.stars(G, G.me)}/${G.goal}</span></span><span class="mut">Rodada ${G.round}</span>
  <span class="topb"><button class="bt" data-a="pesq">Pesquisa</button><button class="bt" data-a="cartas">Cartas${p.cards.length ? ` <b>${p.cards.length}</b>` : ''}</button><button class="bt only" data-a="diario">Diário</button><button class="bt" data-a="menu">Menu</button></span>`;
  $('#jogadores').innerHTML = G.pl.map((q, i) => `<div class="jg ${G.turn === i && G.fase === 'play' ? 'vez' : ''} ${q.vivo ? '' : 'fora'}"><i style="background:${cor(i)}"></i><span style="min-width:0"><b>${esc(q.nome)}${i === G.me ? ' (você)' : ''}</b><small>${esc(FACTIONS[q.fac].nome)}, ${E.owned(G, i).length} terr.</small></span><span class="e">★${E.stars(G, i)}</span></div>`).join('');
  const f = $('#fim'); f.hidden = G.fase !== 'play' || !p.vivo; f.disabled = !minhaVez(); f.textContent = G.turn === G.me ? (ocupado ? 'Aguarde' : 'Encerrar turno') : `Vez de ${G.pl[G.turn].nome}`;
  const fx = $('#faixa'); if (ui.carta !== null) { fx.hidden = false; fx.innerHTML = `Escolha o território para ${esc(E.CARDS[p.cards[ui.carta]]?.nome)} <button data-a="ccarta">Cancelar</button>`; }
  else if (!p.vivo && G.fase === 'play') { fx.hidden = false; fx.textContent = 'Você foi eliminado e está assistindo à partida.'; }
  else { const l = G.pl.findIndex((q, i) => q.vivo && E.stars(G, i) >= G.goal); fx.hidden = l < 0 || G.fase !== 'play'; if (l >= 0) fx.textContent = l === G.me ? 'Mantenha suas cidades até o próximo turno para vencer!' : `${G.pl[l].nome} vence no próximo turno se mantiver as cidades. Tome uma!`; }
}
function frase(e) {
  const N = (t) => `<b>${esc(TERR[t].nome)}</b>`, P = (i) => pt(i) + nomeJ(i), eu1 = e.p === G.me, v = (a, b) => (eu1 ? a : b);
  const q = lista;
  switch (e.k) {
    case 'inicio': return 'A guerra começou.';
    case 'recrutar': return `${P(e.p)} ${v('recrutou', 'recrutou')} ${q(e.u)} em ${N(e.em)}`;
    case 'construir': return `${P(e.p)} construiu ${e.o === 'fab' ? 'uma fábrica' : 'um forte'} em ${N(e.em)}`;
    case 'pesquisar': return `${P(e.p)} pesquisou ${esc(E.TECH[e.b].niveis[e.n - 1][0])}`;
    case 'mover': return `${P(e.p)} moveu ${q(e.u)} para ${N(e.para)}`;
    case 'conquista': return `${P(e.p)} conquistou ${N(e.para)}`;
    case 'batalha': return e.raid ? `${P(e.p)} bombardeou ${N(e.para)}` : e.win ? `${P(e.p)} conquistou ${N(e.para)}${e.saque ? ` e saqueou ${e.saque}` : ''}` : `${P(e.p)} atacou ${N(e.para)} e falhou`;
    case 'usou': return `${P(e.p)} usou ${esc(E.CARDS[e.c].nome)}${e.em ? ` em ${N(e.em)}` : ''}`;
    case 'bomba': return `${P(e.p)} lançou uma <b>bomba nuclear</b> em ${N(e.em)}`;
    case 'eliminado': return `${P(e.p)} ${v('foi eliminado', 'foi eliminado')} da guerra`;
    case 'fim': return `${P(e.p)} venceu a guerra`;
    default: return '';
  }
}
function diario() {
  const l = $('#log'), fundo = l.scrollHeight - l.scrollTop - l.clientHeight < 50; let r = 0;
  l.innerHTML = G.log.map((e) => { const f = frase(e); if (!f) return ''; const c = e.r !== r ? `<p class="rd">Rodada ${(r = e.r)}</p>` : ''; return `${c}<p>${f}</p>`; }).join('') || '<p class="mut">Nada aconteceu ainda.</p>'; if (fundo) l.scrollTop = 1e6;
  const m = $('#msgs'), n = G.chat.at(-1)?.n || 0;
  m.innerHTML = G.chat.map((c) => `<p>${G.pl[c.p] ? pt(c.p) : ''}<b>${c.p === G.me ? 'Você' : esc(G.pl[c.p]?.nome || 'Jogador')}:</b> ${esc(c.m)}</p>`).join('') || `<p class="mut">${modo === 'solo' ? 'No treino não há conversa.' : 'Combine a estratégia ou provoque o rival.'}</p>`;
  if (n > chatVisto) { m.scrollTop = 1e6; if (ui.aba !== 'chat') { $('#novas').hidden = false; const c = G.chat.at(-1); if (c.p !== G.me) aviso(`${G.pl[c.p]?.nome || 'Jogador'}: ${c.m}`); } chatVisto = n; }
}
function pinta() { if (!G || G.fase === 'lobby') return pintaMapa(); topo(); painel(); diario(); pintaMapa(); }

// ---------- janelas ----------
let mod = null;
function abre(tipo, html) { mod = tipo; $('#modal').innerHTML = `<div class="mx" role="dialog"><button class="x" data-a="fmodal" aria-label="Fechar">×</button>${html}</div>`; $('#modal').hidden = false; }
function fecha() { mod = null; $('#modal').hidden = true; $('#modal').innerHTML = ''; }
function jPesquisa() {
  const p = eu(); abre('pesq', `<h2>Pesquisa</h2><p class="mut">${p.pesq ? 'Você já pesquisou neste turno.' : 'Uma pesquisa por turno. O efeito é imediato.'} Você tem ${p.din} de dinheiro.</p><div class="pesq">${Object.entries(E.TECH).map(([b, t]) => `<div><h3>${t.nome}</h3>${t.niveis.map((n, i) => {
    const f = p.tech[b] > i, px = p.tech[b] === i, c = px ? E.techCost(p, b) : Math.round(n[1] * (p.fac === 'europa' ? 0.75 : 1));
    return `<button class="nv ${f ? 'ft' : px ? 'px' : 'lk2'}" data-a="pesquisa" data-v="${b}" ${px && minhaVez() && !p.pesq && p.din >= c ? '' : 'disabled'}><b>${n[0]}</b><span>${n[2]}</span><em>${f ? 'Pronto' : c}</em></button>`; }).join('')}</div>`).join('')}</div>`);
}
function jCartas() { const p = eu(); abre('cartas', `<h2>Cartas de operação</h2><p class="mut">Conquiste pelo menos um território no turno para ganhar uma carta (máximo de ${E.HAND}).</p><div class="cartas">${p.cards.map((c, n) => `<button data-a="carta" data-v="${n}" ${minhaVez() ? '' : 'disabled'}><b>${E.CARDS[c].nome}</b><span>${E.CARDS[c].txt}</span></button>`).join('') || '<p>Você ainda não tem cartas.</p>'}</div>`); }
const AJUDA = `<div class="aj"><div><h3>Como vencer</h3>Tenha o número de cidades estratégicas (★) mostrado no topo da tela no começo do seu turno, ou elimine todos os rivais.</div>
<div><h3>No seu turno, em qualquer ordem</h3><ul><li><b>Recrute</b> em territórios ligados à sua capital. Recrutas só agem no turno seguinte.</li><li><b>Ataque</b> clicando num território seu e depois num vizinho com contorno vermelho.</li><li><b>Mova</b> tropas por qualquer caminho dentro do seu território.</li><li><b>Construa</b> fábricas (+20 por turno, liberam tanques e aviões) e fortes.</li><li><b>Pesquise</b> uma tecnologia.</li></ul></div>
<div><h3>Tropas</h3><ul><li><b>Infantaria:</b> barata e boa na defesa.</li><li><b>Tanques:</b> o melhor ataque. Custam petróleo.</li><li><b>Aviões:</b> atacam junto ou bombardeiam sozinhos a até 2 territórios. Não conquistam sem tropa terrestre.</li></ul></div>
<div><h3>O que decide uma guerra</h3><ul><li>Só 10 tropas de cada lado atiram por rodada, então defender com 10 já segura muita coisa.</li><li>Cerco: território cortado da capital não recruta e luta 25% pior.</li><li>Tomar a capital do rival rouba metade do dinheiro dele.</li><li>Dominar um continente inteiro dá bônus: ${Object.values(CONT).map((c) => `${c.nome} ${c.bonus}`).join(', ')}.</li><li>Linhas pontilhadas no mar são rotas de invasão.</li></ul></div></div>`;
function jMenu() { abre('menu', `<h2>Menu</h2>${modo === 'net' ? `<p class="mut">Sala ${esc(net.sala)}</p>` : ''}<div class="col" style="max-width:330px"><button class="bt lg" data-a="ajuda">Como jogar</button><button class="bt lg" data-a="som">${som ? 'Desligar som' : 'Ligar som'}</button><button class="bt lg" data-a="ver">Ver mapa inteiro</button><button class="bt lg" data-a="sair">Voltar ao início</button>${G.fase === 'play' && eu().vivo ? '<button class="bt lg" data-a="rende">Render-se</button>' : ''}</div><p class="mut" style="margin-top:10px">${modo === 'net' ? 'Você pode sair e voltar pelo mesmo link, neste mesmo navegador.' : 'O treino fica salvo neste navegador.'}</p>`); }
function jFim() { const w = G.win; if (!w) return; const g = w.p === G.me; abre('fim', `<h2 style="font-size:42px">${g ? 'Vitória!' : 'Derrota'}</h2><p style="font-size:20px;margin:6px 0 16px">${pt(w.p)}${g ? 'Você' : esc(G.pl[w.p].nome)} venceu na rodada ${G.round} ${w.how === 'cidades' ? 'dominando as cidades estratégicas' : 'eliminando os rivais'}.</p>${G.pl.map((p, i) => `<p>${pt(i)}${esc(p.nome)}: ${E.owned(G, i).length} territórios, ${E.stars(G, i)} ${E.stars(G, i) === 1 ? 'cidade' : 'cidades'}</p>`).join('')}<div class="dois" style="margin-top:18px"><button class="bt lg" data-a="sair">Início</button>${modo === 'solo' || G.me === 0 ? '<button class="bt lg fg" data-a="revanche">Jogar de novo</button>' : '<p class="mut">Quem criou a sala pode começar a revanche.</p>'}</div>`); }

// ---------- batalha animada ----------
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function jBatalha(e) {
  const vivo = (u, o) => E.KINDS.map((k, i) => (o[i] ? `<div class="tr">${ico(k)}<span class="q ${u[i] < o[i] ? 'bx' : ''}">${u[i]}</span></div>` : '')).join('') || '<p>Sem tropas</p>';
  const lados = (a, d) => { $('#bA').innerHTML = vivo(a, e.u); $('#bD').innerHTML = vivo(d, e.d0); };
  abre('bat', `<h2>${e.raid ? 'Bombardeio' : 'Batalha'}: ${esc(TERR[e.para].nome)}</h2><div class="vs"><div class="ex" style="--c:${cor(e.p)}"><b>${nomeJ(e.p)}</b><div id="bA"></div></div><div class="rdn" id="bR">contra</div><div class="ex" style="--c:${cor(e.d)}"><b>${nomeJ(e.d)}</b><div id="bD"></div></div></div><div class="fimb" id="bF"></div><button class="bt lg ch" data-a="fmodal">Continuar</button>`);
  lados(e.u, e.d0); const me = $('#bF'), passoMs = Math.min(520, 2600 / Math.max(1, e.rs.length)); await espera(300);
  for (const [i, r] of e.rs.entries()) { if (!me.isConnected) return; toca('boom'); $('#bR').innerHTML = `Rodada ${i + 1}<br><span class="mut">${r[0]} × ${r[1]}<br>acertos</span>`; lados(r[2], r[3]); await espera(passoMs); }
  if (!me.isConnected) return; const at = e.p === G.me, bom = e.raid || e.win === at;
  me.style.color = bom ? 'var(--ok)' : 'var(--fogo)';
  me.innerHTML = e.raid ? `Aviões de volta à base${e.fortCaiu ? ', um nível de forte destruído' : ''}.` : e.win ? (at ? `Território conquistado!${e.saque ? ` Saque de ${e.saque}.` : ''}` : 'Você perdeu o território.') : at ? (e.rs.length && E.sum(e.rs.at(-1)[2]) ? 'Suas tropas recuaram.' : 'O ataque foi derrotado.') : 'Você segurou o ataque!';
}
function seta(a, b, c) { $('#fx').insertAdjacentHTML('beforeend', `<path class="seta" pathLength="1" d="${arco(a, b)}" stroke="#14160f" style="stroke-width:6.5"/><path class="seta" pathLength="1" d="${arco(a, b)}" stroke="${c}"/>`); const els = [...$('#fx').children].slice(-2); setTimeout(() => els.forEach((x) => x.remove()), 1300); }
function boom(t, r = 26) { const [x, y] = POS[t]; $('#fx').insertAdjacentHTML('beforeend', `<circle class="boom" cx="${x}" cy="${y}" r="${r}"/>`); const el = $('#fx').lastElementChild; setTimeout(() => el.remove(), 900); }

// ---------- chegada de um novo estado ----------
async function recebe(g) {
  fila.push(g); if (animando) return; animando = true;
  try { while (fila.length) await aplica(fila.shift()); } finally { animando = false; }
}
async function aplica(g) {
  const antes = G, novaPartida = !antes || antes.fase !== g.fase || g.seq < seq;
  if (g.fase === 'lobby') { G = g; seq = g.seq; donos = {}; if (antes?.fase === 'over') fecha(); limpaSel(); return telaSala(); }
  if (antes?.fase === 'lobby' || !antes) { G = g; $('#tela').innerHTML = ''; donos = {}; limpaSel(); const inicio = !antes || antes.fase === 'lobby'; if (antes?.fase === 'lobby') seq = g.log.at(0)?.s - 1 || 0; else seq = g.seq; const c = FACTIONS[g.pl[g.me].fac].cap; pinta(); if (inicio) foca(E.owned(g, g.me).includes(c) ? c : E.owned(g, g.me)[0] || c, 1.6); if (!ls.get('ajuda')) { ls.set('ajuda', 1); abre('aj', `<h2>Como jogar</h2>${AJUDA}`); } }
  const ev = g.log.filter((e) => e.s > seq); seq = g.seq;
  donos = antes && antes.fase !== 'lobby' ? Object.fromEntries(IDS.map((t) => [t, antes.terr[t].o])) : {};
  G = g; if (ui.sel && ui.alvo && (g.turn !== g.me || g.terr[ui.sel].o !== g.me)) { ui.alvo = null; ui.mover = false; }
  if (g.turn !== g.me) { ui.carta = null; ui.mover = false; }
  const cena = ev.filter((e) => ['batalha', 'conquista', 'bomba', 'mover'].includes(e.k)), ms = Math.max(110, Math.min(620, 6000 / (cena.length || 1)));
  if (cena.length) pinta();
  for (const e of cena) {
    const meu = e.p === g.me;
    if (e.k === 'bomba') { donos[e.em] = undefined; boom(e.em, 60); toca('nuke'); await espera(900); continue; }
    if (e.k === 'mover') { if (meu) seta(e.de, e.para, '#fff3c4'); continue; }
    if (e.k === 'batalha') { seta(e.de, e.para, cor(e.p)); setTimeout(() => boom(e.para), 250); }
    if (e.k === 'conquista') boom(e.para);
    if (meu) { if (e.win) donos[e.para] = e.p; await jBatalhaSeg(e); }
    else { if (e.k === 'batalha') toca('boom'); await espera(ms); if (e.win || e.k === 'conquista') { donos[e.para] = e.p; document.querySelector(`.te[data-t="${e.para}"]`).setAttribute('fill', cor(e.p)); } }
  }
  donos = {}; pinta(); if (mod === 'pesq') jPesquisa(); if (mod === 'cartas') jCartas();
  for (const e of ev) { if (e.k === 'eliminado' && e.p !== g.me) aviso(`${g.pl[e.p].nome} foi eliminado`); if (e.k === 'usou' && e.p !== g.me) aviso(`${g.pl[e.p].nome} usou ${E.CARDS[e.c].nome}`); }
  if (g.fase === 'over') { if (novaPartida || mod !== 'fim') { toca(g.win.p === g.me ? 'ganhou' : 'perdeu'); jFim(); } }
  else { const k = g.round + ':' + g.turn; if (g.turn === g.me && aviVez !== k) { toca('vez'); aviso('Sua vez de jogar'); const def = ev.filter((e) => e.k === 'batalha' && e.d === g.me); if (def.length) aviso(`Você sofreu ${def.length} ${def.length > 1 ? 'ataques' : 'ataque'}: veja no Diário`); } aviVez = k; }
  document.title = g.fase === 'play' && g.turn === g.me ? '● Sua vez | Fronte' : 'Fronte';
}
async function jBatalhaSeg(e) { pintaMapa(); await espera(330); jBatalha(e); }

// ---------- jogadas ----------
async function joga(a) {
  if (!minhaVez() && a.t !== 'render') return;
  if (modo === 'solo') {
    try { E.act(raw, 0, a); } catch (e) { if (!e.game) console.error(e); return aviso(e.game ? e.message : 'Algo deu errado.', true); }
    salvaSolo(); await recebe(E.view(raw, 0)); return botsSolo();
  }
  ocupado = true; topo();
  const r = await api({ op: 'jogar', a }); ocupado = false;
  if (r) { net.v = r.v; await recebe(r.g); } else pinta();
}
async function botsSolo() { const m = raw; while (raw === m && m.fase === 'play' && m.pl[m.turn].bot) { await espera(250); if (raw !== m) return; E.botTurn(m); salvaSolo(); await recebe(E.view(m, 0)); } }
const salvaSolo = () => (raw.fase === 'over' ? ls.del('solo') : ls.set('solo', raw));
function comecaSolo() {
  fecha(); const g = E.newLobby(); E.addPlayer(g, ls.get('nome') || 'Você'); g.cfg = { fog: solo.fog, bots: solo.bots, dif: solo.dif }; g.pl[0].fac = solo.fac; E.start(g, 0);
  raw = g; modo = 'solo'; G = null; aviVez = ''; chatVisto = 0; $('#tela').innerHTML = ''; salvaSolo(); recebe(E.view(g, 0));
}

// ---------- rede ----------
async function api(b, quieto) {
  try {
    const r = await fetch('/api/game', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sala: net.sala, tok: net.tok, ...b }) });
    const j = await r.json(); if (r.ok) { net.falhas = 0; return j; }
    if (j.semBanco) semBanco(); else if (!quieto || r.status === 403 || r.status === 404) { aviso(j.erro || 'Erro no servidor.', true); if (quieto) { ls.del('sala:' + net.sala); telaInicio(); } }
  } catch { if (!quieto || ++net.falhas === 3) aviso('Sem conexão com o servidor. Tentando de novo.', true); }
  return null;
}
function semBanco() { abre('banco', `<h2>Falta conectar o banco de dados</h2><div class="aj"><p>As salas online precisam de um Redis gratuito. No painel da Vercel:</p><ol style="margin:0;padding-left:22px"><li>Abra o projeto e vá em <b>Storage</b>.</li><li>Escolha <b>Upstash for Redis</b> e crie um banco no plano gratuito.</li><li>Conecte o banco a este projeto.</li><li>Em <b>Deployments</b>, faça <b>Redeploy</b> da última versão.</li></ol><p>O treino contra bots funciona sem isso.</p></div>`); }
function entra(r) { net.sala = r.sala; net.tok = r.tok; net.v = r.v; ls.set('sala:' + r.sala, r.tok); ls.set('ultima', r.sala); history.replaceState(null, '', '?sala=' + r.sala); modo = 'net'; raw = null; G = null; aviVez = ''; chatVisto = r.g.cseq; recebe(r.g); ciclo(); }
function ciclo() {
  clearTimeout(net.timer); if (modo !== 'net') return;
  const ms = document.hidden ? 5000 : G?.fase === 'play' && G.turn === G.me ? 4000 : 1500;
  net.timer = setTimeout(async () => { if (!ocupado && !animando) { const s = net.sala, r = await api({ op: 'ver', v: net.v }, true); if (r && !r.igual && s === net.sala && modo === 'net' && r.v > net.v && !ocupado) { net.v = r.v; await recebe(r.g); } } ciclo(); }, ms);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) ciclo(); });

// ---------- telas ----------
const facs = (sel, usados, a) => `<div class="fx">${Object.entries(FACTIONS).map(([id, f]) => `<button style="--c:${f.cor}" class="${id === sel ? 'on' : ''}" data-a="${a}" data-v="${id}" ${usados.includes(id) && id !== sel ? 'disabled' : ''}><b>${f.nome}</b><small>${esc(TERR[f.cap].cidade)}. ${f.perk}</small></button>`).join('')}</div>`;
const opts = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${String(v) === k ? 'selected' : ''}>${n}</option>`).join('');
const difs = Object.fromEntries(Object.entries(E.DIFS).map(([k, d]) => [k, d[0]]));
function escondeJogo() { for (const s of ['#topo', '#lado', '#painel', '#fim', '#faixa']) $(s).hidden = true; document.body.classList.remove('compainel'); }
function telaInicio() {
  modo = null; raw = null; G = null; clearTimeout(net.timer); net.sala = net.tok = ''; fecha(); limpaSel(); ui.carta = null; escondeJogo(); pintaMapa(); enquadra(); document.title = 'Fronte';
  const conv = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().slice(0, 5), ult = ls.get('ultima'), nome = esc(ls.get('nome') || '');
  $('#tela').innerHTML = `<div class="cx"><div class="logo">Fronte</div><p class="sub">Conquiste o mundo contra seus amigos: indústria, petróleo, tanques e doze cidades que decidem a guerra.</p>
  <div class="cp" style="max-width:330px"><label for="nome">Seu nome</label><input id="nome" maxlength="18" value="${nome}" autocomplete="nickname"></div>
  ${conv ? `<button class="bt lg fg" data-a="entrar" data-v="${esc(conv)}" style="max-width:330px">Entrar na sala ${esc(conv)}</button><p style="margin-top:14px"><button class="bt" data-a="semconv">Ver outras opções</button></p>` : `<div class="g2"><div><h3>Jogar com amigos</h3><div class="col"><button class="bt lg fg" data-a="criar">Criar sala</button><form id="fent" style="display:flex;gap:7px"><input id="cod" class="bt" style="flex:1;min-width:0;text-transform:uppercase" maxlength="5" placeholder="Código da sala" aria-label="Código da sala" autocomplete="off"><button class="bt ch">Entrar</button></form>${ult && ls.get('sala:' + ult) ? `<button class="bt" data-a="voltar" data-v="${esc(ult)}">Voltar para a sala ${esc(ult)}</button>` : ''}</div></div>
  <div><h3>Treinar contra bots</h3><div class="col">${ls.get('solo') ? '<button class="bt lg ch" data-a="contsolo">Continuar treino</button>' : ''}<button class="bt lg" data-a="solo">Novo treino</button><button class="bt" data-a="ajuda">Como jogar</button></div></div></div>`}</div>`;
}
function telaSolo() { $('#tela').innerHTML = `<div class="cx"><h2>Novo treino</h2><p class="mut" style="margin:4px 0 12px">Escolha sua facção. A cidade é a sua capital.</p>${facs(solo.fac, [], 'sfac')}<div class="g2"><div class="cp"><label for="sb">Bots</label><select id="sb" data-s="bots">${opts({ 1: '1 rival', 2: '2 rivais', 3: '3 rivais' }, solo.bots)}</select></div><div class="cp"><label for="sd">Dificuldade</label><select id="sd" data-s="dif">${opts(difs, solo.dif)}</select></div></div><label class="ck"><input type="checkbox" data-s="fog" ${solo.fog ? 'checked' : ''}>Névoa de guerra: só vê tropas perto das suas fronteiras</label><div class="dois" style="margin-top:20px"><button class="bt lg" data-a="inicio">Voltar</button><button class="bt lg fg" data-a="isolo">Começar</button></div></div>`; }
function telaSala() {
  escondeJogo(); pintaMapa(); const p = eu(), dono = G.me === 0, us = G.pl.map((q) => q.fac), tot = Math.min(4, G.pl.length + G.cfg.bots);
  $('#tela').innerHTML = `<div class="cx"><p class="mut">Código da sala</p><div class="lk"><span class="cod">${esc(net.sala)}</span><button class="bt ch" data-a="copia">Copiar link do convite</button></div>
  <h3>Na sala</h3><p style="margin:5px 0 16px;font-size:19px">${G.pl.map((q, i) => `${pt(i)}${esc(q.nome)}${i === G.me ? ' (você)' : ''}`).join('<br>')}${G.pl.length < 2 ? '<br><span class="mut">Esperando seu amigo entrar</span>' : ''}</p>
  <h3>Sua facção</h3>${facs(p.fac, us, 'fac')}
  ${dono ? `<div class="g2"><div class="cp"><label for="cb">Bots na partida</label><select id="cb" data-c="bots">${opts({ 0: 'Nenhum', 1: '1 bot', 2: '2 bots', 3: '3 bots' }, G.cfg.bots)}</select></div><div class="cp"><label for="cd">Dificuldade dos bots</label><select id="cd" data-c="dif">${opts(difs, G.cfg.dif)}</select></div></div><label class="ck"><input type="checkbox" data-c="fog" ${G.cfg.fog ? 'checked' : ''}>Névoa de guerra: só vê tropas perto das suas fronteiras</label>` : `<p class="mut">${G.cfg.bots ? `Bots: ${G.cfg.bots} (${difs[G.cfg.dif].toLowerCase()})` : 'Sem bots'}, ${G.cfg.fog ? 'com' : 'sem'} névoa de guerra.</p>`}
  <div class="dois" style="margin-top:20px"><button class="bt lg" data-a="sair">Sair</button>${dono ? `<button class="bt lg fg" data-a="comecar" ${tot < 2 ? 'disabled' : ''}>Começar com ${tot}</button>` : '<p class="mut" style="align-self:center">Esperando o dono da sala começar</p>'}</div></div>`;
}
const nome = () => { const n = $('#nome')?.value.trim(); if (!n) { aviso('Digite seu nome primeiro.', true); $('#nome')?.focus(); return null; } ls.set('nome', n); return n; };
async function entrar(sala) { sala = String(sala).trim().toUpperCase(); const tok = ls.get('sala:' + sala), n = tok ? ($('#nome')?.value || 'x') : nome(); if (!n) return; const r = await api({ op: 'entrar', sala, tok, nome: n }); if (r) entra(r); }
async function lobby(o) { const r = await api({ op: 'lobby', ...o }); if (r) { net.v = r.v; recebe(r.g); } }

// ---------- ações dos botões ----------
const A = {
  menos: (d) => muda(d, -1), mais: (d) => muda(d, 1),
  fecha: () => { limpaSel(); pinta(); }, volta: () => { ui.alvo = null; ui.mover = false; pinta(); }, mover: () => { ui.mover = !ui.mover; pinta(); },
  de: (d) => { const t = ui.sel; limpaSel(); ui.sel = d.v; pintaMapa(); clica(t); },
  recruta: () => { const u = ui.rec; ui.rec = [0, 0, 0]; toca('ok'); joga({ t: 'recrutar', em: ui.sel, u }); },
  obra: (d) => { toca('ok'); joga({ t: 'construir', em: ui.sel, o: d.o }); },
  ataca: () => { const a = { t: 'atacar', de: ui.sel, para: ui.alvo, u: ui.u, stop: ui.stop }; ui.alvo = null; joga(a); },
  move: () => { const a = { t: 'mover', de: ui.sel, para: ui.alvo, u: ui.u }; ui.alvo = null; ui.mover = false; joga(a); },
  pbomba: () => { ui.bomba = ui.sel; painel(); }, nbomba: () => { ui.bomba = null; painel(); }, bomba: () => { ui.bomba = null; joga({ t: 'bomba', em: ui.sel }); },
  fim: () => { limpaSel(); ui.carta = null; joga({ t: 'fim' }); },
  pesq: jPesquisa, cartas: jCartas, menu: jMenu, ajuda: () => abre('aj', `<h2>Como jogar</h2>${AJUDA}`),
  pesquisa: (d) => { toca('ok'); joga({ t: 'pesquisar', b: d.v }); },
  carta: (d) => { const n = +d.v, c = E.CARDS[eu().cards[n]]; fecha(); if (c.alvo) { limpaSel(); ui.carta = n; pinta(); } else joga({ t: 'carta', n }); },
  ccarta: () => { ui.carta = null; pinta(); }, fmodal: fecha,
  aba: (d) => { ui.aba = d.v; document.querySelectorAll('.abas button').forEach((b) => b.classList.toggle('on', b.dataset.v === d.v)); $('#log').hidden = d.v !== 'log'; $('#chat').hidden = d.v !== 'chat'; if (d.v === 'chat') { $('#novas').hidden = true; $('#msgs').scrollTop = 1e6; } },
  diario: () => $('#lado').classList.toggle('ab'),
  som: () => { som = !som; ls.set('som', som); jMenu(); }, ver: () => { fecha(); enquadra(); },
  rende: () => abre('rd', '<h2>Render-se?</h2><p style="margin:8px 0 14px">Seus territórios ficam neutros e você sai da guerra.</p><div class="dois"><button class="bt lg" data-a="fmodal">Continuar lutando</button><button class="bt lg fg" data-a="rendeu">Render-se</button></div>'),
  rendeu: () => { fecha(); joga({ t: 'render' }); },
  sair: () => { history.replaceState(null, '', location.pathname); telaInicio(); }, inicio: telaInicio, semconv: () => { history.replaceState(null, '', location.pathname); telaInicio(); },
  revanche: async () => { if (modo === 'solo') return comecaSolo(); const r = await api({ op: 'revanche' }); if (r) { net.v = r.v; recebe(r.g); } },
  criar: async () => { const n = nome(); if (!n) return; const r = await api({ op: 'criar', nome: n }); if (r) entra(r); },
  entrar: (d) => entrar(d.v), voltar: (d) => entrar(d.v),
  comecar: async () => { const r = await api({ op: 'comecar' }); if (r) { net.v = r.v; recebe(r.g); } },
  fac: (d) => lobby({ fac: d.v }), copia: async () => { const u = location.origin + location.pathname + '?sala=' + net.sala; try { await navigator.clipboard.writeText(u); aviso('Link copiado. Mande para seu amigo.'); } catch { prompt('Copie o link:', u); } },
  solo: () => { const n = $('#nome').value.trim(); if (n) ls.set('nome', n); telaSolo(); }, sfac: (d) => { solo.fac = d.v; telaSolo(); }, isolo: comecaSolo,
  contsolo: () => { raw = ls.get('solo'); modo = 'solo'; G = null; aviVez = ''; chatVisto = 0; $('#tela').innerHTML = ''; recebe(E.view(raw, 0)).then(botsSolo); },
};
function muda(d, s) {
  const i = +d.i; if (d.g === 'rec') ui.rec[i] = Math.max(0, Math.min(recMax(i), ui.rec[i] + s)); else { ui.u[i] = Math.max(0, ui.u[i] + s); calc(); }
  painel();
}
let segura; // segurar + ou − repete
document.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-a=mais],[data-a=menos]'); clearTimeout(segura); if (!b) return; const { a, g, i } = b.dataset; let n = 0; const rep = () => { const x = $(`#painel [data-a=${a}][data-g=${g}][data-i="${i}"]`); if (!x || x.disabled) return; n++; A[a](x.dataset); segura = setTimeout(rep, 85); }; segura = setTimeout(rep, 420); });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => clearTimeout(segura));
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && b.tagName === 'BUTTON' && !b.disabled) A[b.dataset.a]?.(b.dataset); else if (e.target.id === 'modal' && mod !== 'fim') fecha(); });
document.addEventListener('change', (e) => {
  const t = e.target, v = t.type === 'checkbox' ? t.checked : t.value;
  if (t.dataset.a === 'stop') { ui.stop = v; calc(); painel(); }
  if (t.dataset.s) solo[t.dataset.s] = t.dataset.s === 'bots' ? +v : v;
  if (t.dataset.c) lobby({ cfg: { [t.dataset.c]: t.dataset.c === 'bots' ? +v : v } });
});
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'fent') entrar($('#cod').value);
  if (e.target.id === 'fchat') { const m = $('#ichat').value.trim(); if (!m || modo !== 'net') return; $('#ichat').value = ''; const r = await api({ op: 'chat', m }); if (r) { net.v = r.v; recebe(r.g); } }
});
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (mod && mod !== 'fim') fecha(); else if (G && G.fase !== 'lobby') { ui.carta = null; limpaSel(); pinta(); } });

criaMapa(); telaInicio();
const s0 = (new URLSearchParams(location.search).get('sala') || '').toUpperCase(); if (s0 && ls.get('sala:' + s0)) entrar(s0);
