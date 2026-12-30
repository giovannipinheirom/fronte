// Regras do jogo. Roda igual no servidor (partida online) e no navegador (treino).
import { TERR, IDS, CITIES, CONT, ADJ, FACTIONS } from './world.js';

export const KINDS = ['inf', 'tan', 'air'];
export const KNAME = { inf: 'Infantaria', tan: 'Tanques', air: 'Aviação' };
const COST = { inf: [30, 0], tan: [60, 1], air: [90, 2] };
export const MAX_FAB = 3, MAX_FORT = 3, HAND = 5, WIDTH = 10;
export const NUKE_COST = [300, 6];
export const TECH = {
  inf: { nome: 'Infantaria', niveis: [['Fuzis de assalto', 90, '+6% de acerto da infantaria'], ['Artilharia de campo', 170, '+6% de acerto da infantaria'], ['Tropas de elite', 260, '+8% de acerto da infantaria']] },
  tan: { nome: 'Blindados', niveis: [['Motores a diesel', 110, '+7% de acerto dos tanques'], ['Blitzkrieg', 200, '+6% de acerto dos tanques'], ['Tanque pesado', 280, '+10% de acerto dos tanques']] },
  air: { nome: 'Aviação', niveis: [['Caças a jato', 120, '+7% de acerto dos aviões'], ['Longo alcance', 200, 'Aviões bombardeiam a até 3 territórios'], ['Projeto atômico', 380, 'Libera a bomba nuclear']] },
  ind: { nome: 'Indústria', niveis: [['Linha de montagem', 100, '+20% de dinheiro'], ['Refino avançado', 160, '+50% de petróleo'], ['Economia de guerra', 280, '+25% de dinheiro']] },
};
export const CARDS = {
  mobilizacao: { nome: 'Mobilização', txt: '4 infantarias de graça em um território seu.', alvo: 'meu' },
  relampago: { nome: 'Ofensiva relâmpago', txt: '2 tanques de graça em um território seu, mesmo sem fábrica.', alvo: 'meu' },
  bunker: { nome: 'Engenharia', txt: '+1 nível de forte em um território seu.', alvo: 'meu' },
  sabotagem: { nome: 'Sabotagem', txt: 'Destrói uma fábrica ou um nível de forte inimigo.', alvo: 'rival' },
  emprestimo: { nome: 'Empréstimo de guerra', txt: '+120 de dinheiro na hora.' },
  reservas: { nome: 'Reservas estratégicas', txt: '+6 de petróleo na hora.' },
  satelite: { nome: 'Reconhecimento', txt: 'Revela o mapa inteiro até o fim do seu turno.', fog: true },
};
export const DIFS = { facil: ['Fácil', 0.75, 0.82], normal: ['Normal', 1, 0.72], dificil: ['Difícil', 1.35, 0.62] };

const sum = (u) => (u ? u[0] + u[1] + u[2] : 0);
export { sum };
const clone = (o) => JSON.parse(JSON.stringify(o));
const fail = (m) => { const e = new Error(m); e.game = true; throw e; };
const int = (n) => (Number.isInteger(n) && n >= 0 && n < 100000 ? n : fail('Quantidade inválida.'));
const units = (u) => (Array.isArray(u) && u.length === 3 ? u.map(int) : fail('Tropas inválidas.'));
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

export const starGoal = (n) => (n <= 2 ? 7 : 6);
export function unitCost(p, k) { const [d, o] = COST[k]; return [k === 'inf' && p.fac === 'oriente' ? 26 : d, o]; }
export function buildCost(p, what, lvl) {
  if (what === 'fab') return Math.round((80 + 40 * lvl) * (p.fac === 'atlantica' ? 0.75 : 1));
  return Math.round((50 + 30 * lvl) * (p.fac === 'eurasia' ? 0.5 : 1));
}
export function techCost(p, b) { const n = TECH[b].niveis[p.tech[b]]; return n ? Math.round(n[1] * (p.fac === 'europa' ? 0.75 : 1)) : null; }

// ---------- criação ----------
export function newLobby() {
  return { v: 1, fase: 'lobby', cfg: { fog: true, bots: 1, dif: 'normal' }, pl: [], turn: 0, round: 1, terr: {}, log: [], seq: 0, chat: [], cseq: 0, win: null };
}
export function addPlayer(g, nome, bot = false) {
  if (g.fase !== 'lobby') fail('Essa partida já começou.');
  if (g.pl.length >= 4) fail('A sala está cheia (máximo de 4).');
  const livre = Object.keys(FACTIONS).filter((f) => !g.pl.some((p) => p.fac === f));
  nome = String(nome || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 18) || 'Comandante';
  g.pl.push({ nome, fac: bot ? livre[Math.floor(Math.random() * livre.length)] : livre[0], bot, vivo: true, din: 0, oleo: 0, tech: { inf: 0, tan: 0, air: 0, ind: 0 }, cards: [], pesq: false, conq: false, nukes: 0, sat: false });
  return g.pl.length - 1;
}
export function setLobby(g, me, a) {
  if (g.fase !== 'lobby') fail('Essa partida já começou.');
  if (a.fac !== undefined) {
    if (!own(FACTIONS, a.fac)) fail('Facção inválida.');
    if (g.pl.some((p, i) => p.fac === a.fac && i !== me)) fail('Essa facção já foi escolhida.');
    g.pl[me].fac = a.fac;
  }
  if (me === 0 && a.cfg) {
    if (typeof a.cfg.fog === 'boolean') g.cfg.fog = a.cfg.fog;
    if ([0, 1, 2, 3].includes(a.cfg.bots)) g.cfg.bots = a.cfg.bots;
    if (own(DIFS, a.cfg.dif)) g.cfg.dif = a.cfg.dif;
  }
}
export function start(g, me) {
  if (me !== 0) fail('Só quem criou a sala pode começar.');
  if (g.fase !== 'lobby') fail('A partida já começou.');
  const nomes = ['General Vega', 'Marechal Otto', 'Almirante Rei'];
  for (let i = 0; i < g.cfg.bots && g.pl.length < 4; i++) addPlayer(g, nomes[i], true);
  if (g.pl.length < 2) fail('Espere seu amigo entrar ou adicione um bot.');
  for (const id of IDS) {
    const st = TERR[id].cidade;
    const n = st ? 5 : 2 + Math.floor(Math.random() * 2);
    g.terr[id] = { o: -1, u: [n, st ? 1 : 0, 0], r: [0, 0, 0], fort: st ? 1 : 0, fab: st ? 1 : 0, rad: 0 };
  }
  g.pl.forEach((p, i) => {
    const f = FACTIONS[p.fac];
    p.din = 120 + 20 * i; p.oleo = 4;
    g.terr[f.cap] = { o: i, u: [...f.cof], r: [0, 0, 0], fort: 1, fab: 1, rad: 0 };
    for (const t of f.ini) g.terr[t] = { o: i, u: [f.base, 0, 0], r: [0, 0, 0], fort: 0, fab: 0, rad: 0 };
  });
  g.fase = 'play'; g.turn = 0; g.round = 1; g.goal = starGoal(g.pl.length);
  ev(g, { k: 'inicio' });
  beginTurn(g, true);
}

// ---------- consultas ----------
export const owned = (g, i) => IDS.filter((t) => g.terr[t].o === i);
export const stars = (g, i) => CITIES.filter((t) => g.terr[t].o === i).length;
export function component(g, i, from) {
  const seen = new Set([from]), q = [from];
  while (q.length) for (const n in ADJ[q.pop()]) if (g.terr[n].o === i && !seen.has(n)) { seen.add(n); q.push(n); }
  return seen;
}
export function supplied(g, i) { // territórios ligados à capital (ou ao maior bloco, se ela caiu)
  if (i < 0) return new Set(IDS);
  const cap = FACTIONS[g.pl[i].fac].cap;
  if (g.terr[cap].o === i) return component(g, i, cap);
  let best = new Set(); const done = new Set();
  for (const t of owned(g, i)) if (!done.has(t)) { const c = component(g, i, t); c.forEach((x) => done.add(x)); if (c.size > best.size) best = c; }
  return best;
}
export function income(g, i) {
  const p = g.pl[i]; let din = p.fac === 'condor' ? 15 : 0, oleo = p.fac === 'crescente' ? 3 : 0; const conts = [];
  for (const t of owned(g, i)) { const s = g.terr[t]; if (s.rad) continue; din += TERR[t].din + s.fab * 20; oleo += TERR[t].oleo; }
  for (const c in CONT) if (IDS.every((t) => TERR[t].cont !== c || g.terr[t].o === i)) { din += CONT[c].bonus; conts.push(c); }
  din *= 1 + (p.tech.ind >= 1 ? 0.2 : 0) + (p.tech.ind >= 3 ? 0.25 : 0);
  if (p.tech.ind >= 2) oleo *= 1.5;
  if (p.bot) din *= DIFS[g.cfg.dif][1];
  return { din: Math.round(din), oleo: Math.round(oleo), conts };
}
export function canSee(g, i, t) {
  if (!g.cfg.fog || g.fase === 'over' || g.terr[t].o === i || g.pl[i].sat || !g.pl[i].vivo) return true;
  for (const n in ADJ[t]) if (g.terr[n].o === i) return true;
  return false;
}
export function dist(a, b, max) { // distância em territórios, para aviões
  if (a === b) return 0;
  let f = [a]; const seen = new Set(f);
  for (let d = 1; d <= max; d++) { const nx = []; for (const x of f) for (const n in ADJ[x]) if (!seen.has(n)) { if (n === b) return d; seen.add(n); nx.push(n); } f = nx; }
  return Infinity;
}
export const airRange = (p) => (p.tech.air >= 2 ? 3 : 2);

// ---------- combate ----------
const NOTEC = { inf: 0, tan: 0, air: 0 };
function chances(tech, atk, c) {
  const i = [0, 0.06, 0.12, 0.2][tech.inf], t = [0, 0.07, 0.13, 0.23][tech.tan], a = tech.air >= 1 ? 0.07 : 0;
  let r = atk ? [0.22 + i, 0.48 + t, 0.45 + a] : [0.32 + i, 0.4 + t, 0.42 + a];
  if (atk) r = r.map((x) => x * (1 - 0.12 * c.fort));
  else if (c.raid) r = [r[0] * 0.35, r[1] * 0.35, r[2]];
  return r;
}
function volley(u, ch, k) { // até WIDTH unidades atiram por rodada, as melhores primeiro
  let left = WIDTH, hits = 0;
  for (const x of [0, 1, 2].sort((a, b) => ch[b] - ch[a])) { const n = Math.min(u[x], left); left -= n; for (let j = 0; j < n; j++) if (Math.random() < ch[x] * k) hits++; }
  return hits;
}
function lose(u, n, keepLand) {
  while (n-- > 0 && sum(u)) {
    if (keepLand && u[0] + u[1] === 1 && u[2] > 0) u[2]--;
    else if (u[0]) u[0]--; else if (u[1]) u[1]--; else u[2]--;
  }
}
export function battle(att, def, c) {
  const A = [...att], D = [...def], ini = sum(A), rs = [];
  const ca = chances(c.at, true, c), cd = chances(c.dt, false, c);
  while (sum(A) && sum(D) && rs.length < (c.raid ? 2 : 60)) {
    if (c.stop && rs.length && sum(A) <= ini / 2) break;
    const ha = Math.min(volley(A, ca, c.as ? 1 : 0.75), sum(D));
    const hd = Math.min(volley(D, cd, (c.ds ? 1 : 0.75) * (c.sea && !rs.length ? 1.4 : 1)), sum(A));
    lose(D, ha, false); lose(A, hd, true);
    rs.push([ha, hd, [...A], [...D]]);
  }
  return { A, D, rs, win: !sum(D) && sum(A) > 0 };
}
export function context(g, i, from, to, u, stop) {
  const d = g.terr[to], raid = u[0] + u[1] === 0;
  return {
    at: g.pl[i].tech, dt: d.o >= 0 ? g.pl[d.o].tech : NOTEC, fort: d.fort, raid, stop: !!stop, sea: !raid && ADJ[from][to] === 's',
    as: supplied(g, i).has(from), ds: d.o < 0 || supplied(g, d.o).has(to),
  };
}
export function odds(g, i, from, to, u, stop, n = 400) {
  const c = context(g, i, from, to, u, stop), d = g.terr[to].u; let w = 0, l = 0, k = 0;
  for (let j = 0; j < n; j++) { const b = battle(u, d, c); if (b.win) w++; l += sum(u) - sum(b.A); k += sum(d) - sum(b.D); }
  return { p: w / n, perdas: l / n, baixas: k / n, c };
}

// ---------- eventos ----------
function ev(g, e, vis) {
  e.s = ++g.seq; e.r = g.round; if (vis) e.vis = vis;
  g.log.push(e); if (g.log.length > 90) g.log.splice(0, g.log.length - 90);
}
const seers = (g, ...ts) => g.pl.map((_, i) => i).filter((i) => ts.some((t) => canSee(g, i, t)));

// ---------- turno ----------
function beginTurn(g, first) {
  const p = g.pl[g.turn];
  if (!first && stars(g, g.turn) >= g.goal) return finish(g, g.turn, 'cidades');
  for (const t of owned(g, g.turn)) g.terr[t].r = [...g.terr[t].u];
  p.pesq = false; p.conq = false; p.sat = false;
  if (!first) {
    const inc = income(g, g.turn); p.din += inc.din; p.oleo += inc.oleo;
    for (const t of owned(g, g.turn)) if (g.terr[t].rad) g.terr[t].rad--;
  }
  ev(g, { k: 'turno', p: g.turn });
}
function finish(g, i, how) { g.fase = 'over'; g.win = { p: i, how }; ev(g, { k: 'fim', p: i, how }); }
function nextTurn(g) {
  const p = g.pl[g.turn];
  if (p.vivo && p.conq && p.cards.length < HAND) {
    const deck = Object.keys(CARDS).filter((c) => g.cfg.fog || !CARDS[c].fog);
    p.cards.push(deck[Math.floor(Math.random() * deck.length)]);
    ev(g, { k: 'carta', p: g.turn });
  }
  p.sat = false;
  do { g.turn = (g.turn + 1) % g.pl.length; if (g.turn === 0) g.round++; } while (!g.pl[g.turn].vivo);
  beginTurn(g, false);
}
function checkDead(g, i, by) {
  if (i < 0 || !g.pl[i].vivo || owned(g, i).length) return;
  kill(g, i, by);
}
function kill(g, i, by) {
  g.pl[i].vivo = false; ev(g, { k: 'eliminado', p: i, by });
  const alive = g.pl.map((_, j) => j).filter((j) => g.pl[j].vivo);
  if (alive.length === 1) finish(g, alive[0], 'eliminacao');
  else if (!alive.some((j) => !g.pl[j].bot)) finish(g, alive.sort((a, b) => owned(g, b).length - owned(g, a).length)[0], 'eliminacao');
}

export function act(g, i, a) {
  if (g.fase !== 'play') fail('A partida não está em andamento.');
  if (!a || typeof a !== 'object') fail('Ação inválida.');
  const p = g.pl[i];
  if (a.t === 'render') { // rendição: pode a qualquer momento
    if (!p.vivo) fail('Você já saiu da guerra.');
    for (const t of owned(g, i)) { g.terr[t].o = -1; g.terr[t].r = [0, 0, 0]; }
    const wasTurn = g.turn === i; kill(g, i, -1);
    if (g.fase === 'play' && wasTurn) nextTurn(g);
    return;
  }
  if (g.turn !== i) fail('Não é a sua vez.');
  const T = (id) => (own(g.terr, id) ? g.terr[id] : fail('Território inválido.'));
  const mine = (id) => (T(id).o === i ? g.terr[id] : fail('Esse território não é seu.'));
  const pay = (d, o = 0) => { if (p.din < d) fail('Dinheiro insuficiente.'); if (p.oleo < o) fail('Petróleo insuficiente.'); p.din -= d; p.oleo -= o; };

  switch (a.t) {
    case 'recrutar': {
      const s = mine(a.em), u = units(a.u);
      if (!sum(u)) fail('Escolha pelo menos uma tropa.');
      if (!supplied(g, i).has(a.em)) fail('Território cercado: sem suprimentos para recrutar.');
      if (s.rad) fail('Território contaminado pela radiação.');
      if ((u[1] || u[2]) && !s.fab) fail('Tanques e aviões só saem de territórios com fábrica.');
      let d = 0, o = 0; KINDS.forEach((k, x) => { const c = unitCost(p, k); d += c[0] * u[x]; o += c[1] * u[x]; });
      pay(d, o); u.forEach((n, x) => { s.u[x] += n; s.r[x] += n; });
      return ev(g, { k: 'recrutar', p: i, em: a.em, u }, seers(g, a.em));
    }
    case 'construir': {
      const s = mine(a.em);
      if (a.o !== 'fab' && a.o !== 'fort') fail('Construção inválida.');
      if (s[a.o] >= (a.o === 'fab' ? MAX_FAB : MAX_FORT)) fail('Já está no nível máximo.');
      if (s.rad) fail('Território contaminado pela radiação.');
      pay(buildCost(p, a.o, s[a.o])); s[a.o]++;
      return ev(g, { k: 'construir', p: i, em: a.em, o: a.o }, seers(g, a.em));
    }
    case 'pesquisar': {
      if (!own(TECH, a.b)) fail('Pesquisa inválida.');
      if (p.pesq) fail('Só uma pesquisa por turno.');
      const c = techCost(p, a.b); if (c === null) fail('Área já completa.');
      pay(c); p.tech[a.b]++; p.pesq = true;
      return ev(g, { k: 'pesquisar', p: i, b: a.b, n: p.tech[a.b] }, [i]);
    }
    case 'mover': {
      const A = mine(a.de), B = mine(a.para), u = units(a.u);
      if (a.de === a.para || !sum(u)) fail('Escolha tropas e destino.');
      if (u.some((n, x) => n > A.r[x])) fail('Você não tem tantas tropas nesse território.');
      if (A.u[0] + A.u[1] - u[0] - u[1] < 1) fail('Deixe pelo menos uma tropa terrestre no território.');
      if (!component(g, i, a.de).has(a.para)) fail('Não há caminho pelos seus territórios.');
      u.forEach((n, x) => { A.u[x] -= n; A.r[x] -= n; B.u[x] += n; B.r[x] += n; });
      return ev(g, { k: 'mover', p: i, de: a.de, para: a.para, u }, seers(g, a.de, a.para));
    }
    case 'atacar': {
      const A = mine(a.de), B = T(a.para), u = units(a.u), landN = u[0] + u[1];
      if (B.o === i) fail('Esse território já é seu.');
      if (!sum(u)) fail('Escolha pelo menos uma tropa.');
      if (u.some((n, x) => n > A.r[x])) fail('Você não tem tantas tropas nesse território.');
      if (landN && !ADJ[a.de][a.para]) fail('Tropas terrestres só atacam vizinhos.');
      if (!landN && dist(a.de, a.para, airRange(p)) > airRange(p)) fail('Fora do alcance dos aviões.');
      if (landN && A.u[0] + A.u[1] - landN < 1) fail('Deixe pelo menos uma tropa terrestre no território.');
      if (!landN && !sum(B.u)) fail('Não há tropas para bombardear.');
      const dono = B.o, d0 = [...B.u], vis = seers(g, a.para, a.de);
      const c = context(g, i, a.de, a.para, u, a.stop), b = battle(u, B.u, c);
      if (!landN) b.win = false;
      const win = landN > 0 && !sum(b.D) && b.A[0] + b.A[1] > 0;
      // tira os enviados da origem; aviões sempre voltam
      u.forEach((n, x) => { A.u[x] -= n; A.r[x] -= n; });
      A.u[2] += b.A[2]; A.r[2] += b.A[2];
      let saque = 0, fortCaiu = false;
      if (win) {
        const cap = dono >= 0 && FACTIONS[g.pl[dono].fac].cap === a.para;
        if (cap) { saque = Math.floor(g.pl[dono].din / 2); g.pl[dono].din -= saque; p.din += saque; }
        g.terr[a.para] = { o: i, u: [b.A[0], b.A[1], 0], r: [b.A[0], b.A[1], 0], fort: Math.max(0, B.fort - 1), fab: B.fab, rad: B.rad };
        p.conq = true;
      } else {
        A.u[0] += b.A[0]; A.u[1] += b.A[1]; A.r[0] += b.A[0]; A.r[1] += b.A[1];
        B.u = b.D; B.r = B.r.map((n, x) => Math.min(n, b.D[x]));
        if (c.raid && b.rs.some((r) => r[0] > 0) && B.fort) { B.fort--; fortCaiu = true; }
      }
      ev(g, { k: 'batalha', p: i, d: dono, de: a.de, para: a.para, u, d0, rs: b.rs, win, raid: c.raid, saque, fortCaiu, sea: c.sea }, vis);
      if (win) checkDead(g, dono, i);
      return;
    }
    case 'carta': {
      const id = p.cards[a.n], C = CARDS[id]; if (!Number.isInteger(a.n) || !C) fail('Carta inválida.');
      if (C.alvo === 'meu') mine(a.em);
      if (id === 'mobilizacao') { const s = g.terr[a.em]; s.u[0] += 4; s.r[0] += 4; }
      else if (id === 'relampago') { const s = g.terr[a.em]; s.u[1] += 2; s.r[1] += 2; }
      else if (id === 'bunker') { const s = g.terr[a.em]; if (s.fort >= MAX_FORT) fail('O forte já está no máximo.'); s.fort++; }
      else if (id === 'sabotagem') { const s = T(a.em); if (s.o === i || s.o < 0) fail('Escolha um território de um rival.'); if (s.fab) s.fab--; else if (s.fort) s.fort--; else fail('Não há nada para sabotar ali.'); }
      else if (id === 'emprestimo') p.din += 120;
      else if (id === 'reservas') p.oleo += 6;
      else if (id === 'satelite') p.sat = true;
      p.cards.splice(a.n, 1);
      return ev(g, { k: 'usou', p: i, c: id, em: C.alvo ? a.em : null }, C.alvo ? undefined : [i]);
    }
    case 'bomba': {
      if (p.tech.air < 3) fail('Pesquise o Projeto atômico primeiro.');
      const s = T(a.em); if (s.o === i) fail('Escolha um território inimigo.');
      if (g.nk === g.round * 10 + i) fail('Só uma bomba por turno.');
      pay(...NUKE_COST); g.nk = g.round * 10 + i;
      const d0 = sum(s.u); s.u = [0, 0, 0]; s.r = [0, 0, 0]; s.fort = 0; s.fab = 0; s.rad = 3;
      return ev(g, { k: 'bomba', p: i, d: s.o, em: a.em, n: canSee(g, i, a.em) ? d0 : null });
    }
    case 'fim': return nextTurn(g);
    default: fail('Ação desconhecida.');
  }
}

// ---------- o que cada jogador pode ver ----------
export function view(g, i) {
  const o = clone(g); delete o.nk;
  o.me = i; o.usouBomba = g.nk === g.round * 10 + i;
  o.pl.forEach((p, j) => { if (j !== i && g.fase !== 'over') { p.nc = p.cards.length; p.cards = []; p.din = null; p.oleo = null; p.tech = null; p.sat = false; } });
  if (g.fase !== 'lobby') for (const t of IDS) if (!canSee(g, i, t)) { o.terr[t].u = null; o.terr[t].r = null; o.terr[t].fort = null; o.terr[t].fab = null; }
  o.log = o.log.filter((e) => !e.vis || e.vis.includes(i) || e.win).map((e) => {
    if (e.vis && !e.vis.includes(i)) return { s: e.s, r: e.r, k: 'conquista', p: e.p, d: e.d, para: e.para };
    delete e.vis; return e;
  });
  return o;
}

// ---------- bot ----------
const threat = (g, i, t) => { let m = 0; for (const n in ADJ[t]) { const s = g.terr[n]; if (s.o >= 0 && s.o !== i) m += s.u[0] * 0.8 + s.u[1] * 1.8 + s.u[2] * 1.3; } return m; };
const front = (g, i, t) => Object.keys(ADJ[t]).some((n) => g.terr[n].o !== i);
const might = (u) => u[0] + u[1] * 1.9 + u[2] * 1.6;
function value(g, i, t) {
  const s = g.terr[t], c = TERR[t]; let v = c.din + c.oleo * 8 + s.fab * 15 + (c.cidade ? 60 : 0) + (s.o >= 0 ? 12 : 0);
  if (s.o >= 0) { if (stars(g, s.o) >= g.goal && c.cidade) v += 500; if (owned(g, s.o).length <= 2) v += 50; if (FACTIONS[g.pl[s.o].fac].cap === t) v += 40; }
  const falta = IDS.filter((x) => TERR[x].cont === c.cont && g.terr[x].o !== i).length; if (falta <= 2) v += CONT[c.cont].bonus / falta;
  return v;
}
export function botTurn(g) {
  const i = g.turn, p = g.pl[i], lim = DIFS[g.cfg.dif][2];
  const go = (a) => { try { act(g, i, a); return true; } catch (e) { if (!e.game) throw e; return false; } };
  const alive = () => g.fase === 'play' && g.turn === i;
  for (let n = p.cards.length - 1; n >= 0; n--) {
    const c = p.cards[n], fr = owned(g, i).filter((t) => front(g, i, t)).sort((a, b) => threat(g, i, b) - threat(g, i, a));
    if (c === 'emprestimo' || c === 'reservas') go({ t: 'carta', n });
    else if (c === 'satelite') go({ t: 'carta', n });
    else if ((c === 'mobilizacao' || c === 'relampago' || c === 'bunker') && fr[0]) go({ t: 'carta', n, em: fr[0] });
    else if (c === 'sabotagem') { const al = IDS.filter((t) => g.terr[t].o >= 0 && g.terr[t].o !== i && canSee(g, i, t) && g.terr[t].fab); if (al[0]) go({ t: 'carta', n, em: al[0] }); }
  }
  if (g.round > 2) {
    const ord = ['ind', 'tan', 'inf', 'air'].filter((b) => techCost(p, b) !== null).sort((a, b) => p.tech[a] - p.tech[b]);
    if (ord[0] && p.din > techCost(p, ord[0]) * 1.7) go({ t: 'pesquisar', b: ord[0] });
  }
  const sup = supplied(g, i);
  const fabs = [...sup].filter((t) => g.terr[t].fab < 2 && !threat(g, i, t)).sort((a, b) => g.terr[b].fab - g.terr[a].fab);
  if (g.round <= 14 && fabs[0] && p.din >= 150) go({ t: 'construir', em: fabs[0], o: 'fab' });
  // recrutamento: blindados nas fábricas, infantaria na frente mais quente
  const heat = (t) => { let tg = 0; for (const n in ADJ[t]) if (g.terr[n].o !== i) tg = Math.max(tg, value(g, i, n) / (2 + might(g.terr[n].u))); return threat(g, i, t) * 1.6 - might(g.terr[t].u) + tg + (TERR[t].cidade ? 5 : 0); };
  for (let k = 0; k < 60 && p.din >= unitCost(p, 'inf')[0]; k++) {
    const fr = [...sup].filter((t) => front(g, i, t) && !g.terr[t].rad).sort((a, b) => heat(b) - heat(a)); if (!fr[0]) break;
    const fb = fr.filter((t) => g.terr[t].fab)[0] || [...sup].filter((t) => g.terr[t].fab && !g.terr[t].rad)[0];
    if (k % 3 === 1 && p.din >= 60 && p.oleo >= 1 && fb) { if (go({ t: 'recrutar', em: fb, u: k % 9 === 7 && p.din >= 90 && p.oleo >= 2 ? [0, 0, 1] : [0, 1, 0] })) continue; }
    if (!go({ t: 'recrutar', em: fr[0], u: [1, 0, 0] })) break;
  }
  // bomba
  if (p.tech.air >= 3 && p.din >= NUKE_COST[0] && p.oleo >= NUKE_COST[1]) {
    const al = IDS.filter((t) => g.terr[t].o >= 0 && g.terr[t].o !== i && canSee(g, i, t)).sort((a, b) => might(g.terr[b].u) - might(g.terr[a].u))[0];
    if (al && sum(g.terr[al].u) >= 10) go({ t: 'bomba', em: al });
  }
  // ataques
  for (let k = 0; k < 40 && alive(); k++) {
    let best = null;
    for (const f of owned(g, i)) {
      const s = g.terr[f]; if (s.r[0] + s.r[1] < 1) continue;
      const prec = Object.keys(ADJ[f]).filter((n) => g.terr[n].o !== i);
      for (const t of prec) {
        const d = g.terr[t], outra = Object.keys(ADJ[f]).some((n) => n !== t && g.terr[n].o >= 0 && g.terr[n].o !== i);
        const guarda = outra ? Math.max(1, Math.min(Math.floor(threat(g, i, f) * 0.25), 6)) : 1;
        const u = [...s.r]; let deixa = guarda - (s.u[0] - s.r[0]) - (s.u[1] - s.r[1]);
        while (deixa > 0 && u[0] + u[1] > 0) { if (u[0]) u[0]--; else u[1]--; deixa--; }
        if (u[0] + u[1] < 1 || might(u) < might(d.u) * 0.85) continue;
        const o = odds(g, i, f, t, u, false, 30); if (o.p < lim) continue;
        const sc = (value(g, i, t) * o.p) / (1 + o.perdas * 0.6);
        if (!best || sc > best.sc) best = { sc, a: { t: 'atacar', de: f, para: t, u, stop: false } };
      }
    }
    if (!best || !go(best.a)) break;
  }
  if (!alive()) return;
  // leva a retaguarda para a frente
  for (const f of owned(g, i)) {
    const s = g.terr[f]; if (front(g, i, f) && threat(g, i, f)) continue;
    const u = [...s.r]; if (s.u[0] + s.u[1] - u[0] - u[1] < 1) { if (u[0]) u[0]--; else u[1]--; }
    if (sum(u) < 1 || front(g, i, f) && sum(u) < 4) continue;
    const c = [...component(g, i, f)].filter((t) => t !== f && front(g, i, t)).sort((a, b) => heat(b) - heat(a))[0];
    if (c && (!front(g, i, f) || heat(c) > heat(f))) go({ t: 'mover', de: f, para: c, u });
  }
  go({ t: 'fim' });
}
export function runBots(g, max = 12) { let n = 0; while (g.fase === 'play' && g.pl[g.turn].bot && n++ < max) botTurn(g); }
