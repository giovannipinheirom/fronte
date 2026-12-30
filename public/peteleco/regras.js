// Regras da partida. O tempo avança quando alguém consulta a sala.
import { PODER, FORMA, CONES, ATR, NIVEL, saida, simula, FPS, N, W, H } from './fisica.js';
const erro = (m) => { const e = new Error(m); e.game = true; throw e; };
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
export const ZOA = ['😂', '😭', '🔥', '🤡', '👏', '😴'];
export const MAO = 2, FOLGA = 900; // FOLGA: tolerância de internet depois do cronômetro
const limpo = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Jogador';

// ---------- confronto ----------
const NOMES = ['Ferrugem', 'Paredão', 'Caneta', 'Bicuda', 'Tampão', 'Pipoca', 'Chiclete', 'Foguete', 'Canela', 'Muralha', 'Raspão', 'Zica', 'Trivela', 'Biriba', 'Tijolo', 'Farofa'];
export const geral = (c) => Math.min(99, 60 + Math.round((c.f + c.p + c.c) * 2.6));
const zero = () => ({ gol: 0, ass: 0, def: 0, pan: 0, pod: 0, con: 0 });
export const PESO = { gol: 1.5, ass: 1, def: 0.4, pan: 0.05, pod: 0.12, con: -1 };
const time = (usados) => { const l = NOMES.filter((n) => !usados.includes(n)); return Array.from({ length: N }, () => ({ nome: l.splice(Math.floor(Math.random() * l.length), 1)[0], f: 0, p: 0, c: 0, pts: 0, st: zero(), tot: zero(), jogos: 0, nota: null, craque: false })); };
export const ganha = (nota) => (nota >= 9 ? 3 : nota >= 8 ? 2 : nota >= 7 ? 1 : 0); // pontos de evolução pela nota
function fechaPartida(g, venceu) {
  let best = null;
  g.time.forEach((tm, t) => tm.forEach((c) => {
    let n = 5.8 + (t === venceu ? 0.4 : 0); for (const k in PESO) { n += c.st[k] * PESO[k]; c.tot[k] += c.st[k]; }
    c.nota = Math.round(Math.max(3, Math.min(10, n)) * 10) / 10; c.jogos++; c.craque = false; c.ganhou = ganha(c.nota); c.pts += c.ganhou; if (!best || c.nota > best.nota) best = c;
  }));
  best.craque = true; g.raca[1 - venceu]++; // quem perdeu ganha 1 ponto livre, para a disputa não desandar
}

// pl = jogadores: { nome, t (time 0 ou 1), bot? }. Um time pode ter de 1 a 4 pessoas; as 4 tampinhas são repartidas entre elas
export const MAXJ = 4;
export const nova = () => { const a = time([]); return { v: 1, fase: 'lobby', cfg: { gols: 3, tempo: 15, pod: true, cones: false, conf: false, nivel: 'normal' }, time: [a, time(a.map((c) => c.nome))], raca: [0, 0], pl: [], plac: [0, 0], hist: [0, 0], seq: { p: -1, n: 0 }, zoa: [], zn: 0, n: 0, rev: [], ate: 0, form: ['losango', 'losango'] }; };
export function migra(g) { // salas criadas antes dos times: jogador 0 no time 0, jogador 1 no time 1
  g.pl.forEach((p, i) => { p.t ??= i; }); g.cfg.nivel ??= 'normal'; while (g.time.length < 2) g.time.push(time(g.time.flat().map((c) => c.nome))); return g;
}
export const doTime = (g, t) => g.pl.map((_, i) => i).filter((i) => g.pl[i].t === t);
export const tampas = (g, p) => { const m = doTime(g, g.pl[p].t), k = m.indexOf(p); return [0, 1, 2, 3].filter((i) => i % m.length === k); };
export function entra(g, nome, bot = false, t) {
  if (g.fase !== 'lobby') erro('A partida está rolando. Peça para voltarem para a sala.'); if (g.pl.length >= MAXJ) erro('A sala está cheia (máximo de 4).');
  g.pl.push({ nome: limpo(nome), t: t ?? (doTime(g, 1).length < doTime(g, 0).length ? 1 : 0), ...(bot ? { bot } : {}) }); return g.pl.length - 1;
}
export function config(g, me, c) {
  if (me !== 0) erro('Só quem criou a sala muda as regras.'); if (g.fase !== 'lobby') erro('A partida já começou.');
  if ([1, 3, 5].includes(c?.gols)) g.cfg.gols = c.gols; if ([10, 15, 25].includes(c?.tempo)) g.cfg.tempo = c.tempo;
  if (own(NIVEIS, c?.nivel)) g.cfg.nivel = c.nivel;
  for (const k of ['pod', 'cones', 'conf']) if (typeof c?.[k] === 'boolean') g.cfg[k] = c[k];
}
export function comeca(g, now) {
  if (g.pl.length < 2) erro('Espere alguém entrar.'); if (g.fase !== 'lobby' && g.fase !== 'fim') erro('A partida já começou.');
  Object.assign(g, { plac: [0, 0], jog: null, seca: 0, mao: [[], []], itens: [] }); for (const c of g.time.flat()) c.st = zero();
  for (const t of [0, 1]) if (!doTime(g, t).length) { g.pl.push({ nome: 'Bot ' + NIVEIS[g.cfg.nivel][0], t, bot: true }); }
  g.rev = g.pl.map((p) => !!p.bot); formacao(g, now, 8000);
}
function formacao(g, now, ms) { g.fase = 'forma'; g.ok = g.pl.map(() => false); g.pl.forEach((p, i) => { if (p.bot && !g.solo) { g.form[p.t] = sorteia(Object.keys(FORMA)); g.ok[i] = true; } }); g.itens = []; g.seca = 0; g.pos = saida(...g.form); g.ate = now + ms; }
const zeros = () => Array.from({ length: N }, () => [0, 0]);
function mira(g, now) {
  g.fase = 'mira'; g.n++; g.aims = [zeros(), zeros()]; g.pod = [null, null]; g.ok = g.pl.map(() => false); g.ate = now + g.cfg.tempo * 1000;
  if (g.cfg.pod && g.itens.length < 2 && Math.random() < 0.75) for (let k = 0; k < 40; k++) { // novo poder longe de todo mundo
    const x = Math.round(W * 0.25 + Math.random() * W * 0.5), y = Math.round(60 + Math.random() * (H - 120));
    if ([...g.pos, ...g.itens, ...(g.cfg.cones ? CONES : [])].every((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 > 90 * 90)) { g.itens.push([x, y, sorteia(Object.keys(PODER))]); break; }
  }
  g.pl.forEach((p, i) => { if (!p.bot || g.solo) return; const it = botMira(g, p.t, g.cfg.nivel); let x; while (!(x = it.next()).done); g.aims[p.t] = x.value.aims; g.pod[p.t] = x.value.pod; g.ok[i] = true; });
}
const prontos = (g) => !!g.ok?.length && g.ok.every(Boolean);
export const proximo = (g) => (g.fase === 'mira' ? (prontos(g) ? 0 : g.ate + FOLGA) : g.fase === 'forma' ? (prontos(g) ? 0 : g.ate) : g.fase === 'anima' ? g.ate : Infinity);
export function avanca(g, now) { // uma etapa por vez
  if (proximo(g) > now) return false;
  if (g.fase === 'mira') {
    g.jog = { n: g.n, pos: g.pos, aims: g.aims, pod: g.pod, seca: g.seca, itens: g.itens, cones: g.cfg.cones, tm: atributos(g) };
    g.pod.forEach((p, t) => { if (p) g.mao[t].splice(g.mao[t].indexOf(p), 1); });
    const r = simula(g.jog); Object.assign(g.jog, { gol: r.gol, k: r.k, contra: r.contra, pegou: r.pegou }); for (const [k, i] of r.ev) g.time[i < N ? 0 : 1][i % N].st[k]++; g.pos = r.pos; g.itens = r.itens;
    for (const [t, id] of r.pegou) if (g.mao[t].length < MAO) g.mao[t].push(id);
    g.fase = 'anima'; g.ate = now + (r.k / FPS) * 1000 + 500 + (r.gol >= 0 ? 1200 : 0);
  } else if (g.fase === 'anima') {
    const q = g.jog.gol; if (q < 0) { g.seca++; mira(g, now); return true; }
    g.plac[q]++;
    if (g.plac[q] >= g.cfg.gols) { g.fase = 'fim'; g.hist[q]++; g.seq = { p: q, n: g.seq.p === q ? g.seq.n + 1 : 1 }; if (g.cfg.conf) { fechaPartida(g, q); g.pl.forEach((p) => p.bot && botEvolui(g, p.t)); } } else formacao(g, now, 9000);
  } else { g.pos = saida(...g.form); mira(g, now); }
  return true;
}
const atributos = (g) => (g.cfg.conf ? g.time.map((t) => t.map(({ f, p, c }) => ({ f, p, c }))) : null);
function botEvolui(g, t) { for (const c of g.time[t]) while (c.pts > 0 && c.f + c.p + c.c < 3 * NIVEL) { const k = sorteia(Object.keys(ATR).filter((x) => c[x] < NIVEL)); c[k]++; c.pts--; } const l = g.time[t].filter((c) => c.f + c.p + c.c < 3 * NIVEL); while (g.raca[t] > 0 && l.length) { const c = sorteia(l), k = Object.keys(ATR).find((x) => c[x] < NIVEL); if (!k) break; c[k]++; g.raca[t]--; } }
export function age(g, eu, a, now) { // eu = jogador; me = time dele
  const me = g.pl[eu].t;
  if (a.t === 'lado') { if (g.fase !== 'lobby') erro('Só dá para trocar de time na sala.'); if (a.lado !== 0 && a.lado !== 1) erro('Time inválido.'); g.pl[eu].t = a.lado; return; }
  if (a.t === 'sala') { if (g.fase !== 'fim') erro('A partida ainda não acabou.'); if (eu !== 0) erro('Só quem criou a sala pode voltar.'); g.pl = g.pl.filter((p) => !p.bot); g.fase = 'lobby'; return; }
  if (['upar', 'nome', 'sobe'].includes(a.t)) { // cuidar do time, só entre as partidas
    if (!g.cfg.conf) erro('Só vale no Confronto.'); if (g.fase !== 'lobby' && g.fase !== 'fim') erro('Só dá para mexer no time entre as partidas.');
    const T = g.time[me], c = T[a.i]; if (!Number.isInteger(a.i) || !c) erro('Tampinha inválida.');
    if (a.t === 'nome') c.nome = String(a.nome || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10) || c.nome;
    else if (a.t === 'sobe') { if (a.i > 0) [T[a.i - 1], T[a.i]] = [T[a.i], T[a.i - 1]]; }
    else { if (!own(ATR, a.k)) erro('Atributo inválido.'); if (c[a.k] >= NIVEL) erro('Já está no máximo.'); if (c.pts > 0) c.pts--; else if (g.raca[me] > 0) g.raca[me]--; else erro('Sem pontos de evolução.'); c[a.k]++; }
    return;
  }
  if (a.t === 'mira' || a.t === 'pod') {
    if (g.fase !== 'mira' || a.n !== g.n) erro('O tempo acabou.'); if (g.ok[eu]) erro('Você já confirmou.');
    if (a.pod !== undefined) { if (a.pod !== null && !g.mao[me].includes(a.pod)) erro('Seu time não tem esse poder.'); g.pod[me] = a.pod; } // o poder é do time: vale a última escolha
    if (a.t === 'mira') {
      if (!Array.isArray(a.aims) || a.aims.length !== N) erro('Mira inválida.');
      for (const i of tampas(g, eu)) { const v = a.aims[i]; if (!Array.isArray(v) || v.length !== 2 || !v.every(Number.isFinite)) { g.aims[me][i] = [0, 0]; continue; } const d = Math.sqrt(v[0] * v[0] + v[1] * v[1]), f = d > 1 ? 1 / d : 1; g.aims[me][i] = [Math.round(v[0] * f * 1000) / 1000, Math.round(v[1] * f * 1000) / 1000]; }
      if (a.ok === true) g.ok[eu] = true;
    }
  } else if (a.t === 'forma') { if (g.fase !== 'forma') erro('O tempo acabou.'); if (!own(FORMA, a.f)) erro('Formação inválida.'); g.form[me] = a.f; g.ok[eu] = true; }
  else if (a.t === 'zoa') { if (!ZOA[a.i]) erro('Reação inválida.'); g.zoa.push({ n: ++g.zn, p: eu, i: a.i }); g.zoa = g.zoa.slice(-6); return; }
  else if (a.t === 'rev') { if (g.fase !== 'fim') erro('A partida ainda não acabou.'); g.rev[eu] = true; if (g.rev.every(Boolean)) comeca(g, now); return; }
  else erro('Ação desconhecida.');
  if (prontos(g)) avanca(g, now);
}
// O que cada um vê. Quem é do mesmo time vê a mira do parceiro; a mira, o poder e a formação do rival são segredo.
// Para a tela: me = meu time, eu = meu número, gente = jogadores, pl = nomes por time, ok e rev = [eu, resto] na posição de cada time
export function visao(g, eu) {
  const o = JSON.parse(JSON.stringify(g)), me = g.pl[eu].t, r = 1 - me, par = (x, y) => (me === 0 ? [x, y] : [y, x]), nome = (t) => doTime(g, t).map((i) => g.pl[i].nome).join(' e ');
  Object.assign(o, { me, eu, gente: o.pl, pl: [{ nome: nome(0) }, { nome: nome(1) }], ctl: tampas(g, eu), dono: [0, 1].map((t) => { const m = doTime(g, t); return m.length ? [0, 1, 2, 3].map((i) => m[i % m.length]) : []; }) });
  const l = g.fase === 'fim' ? g.rev : g.ok; o.falta = l ? g.pl.filter((_, i) => i !== eu && !l[i]).map((p) => p.nome) : [];
  if (g.ok) o.ok = par(g.ok[eu], g.ok.every((x, i) => i === eu || x)); o.rev = par(!!g.rev[eu], g.rev.every((x, i) => i === eu || x));
  if (o.fase === 'mira') { o.aims[r] = null; o.pod[r] = null; } if (o.fase === 'forma') { o.form[r] = null; o.pos = null; }
  return o;
}

// ---------- bot ----------
export const NIVEIS = { facil: ['Fácil', 12], normal: ['Normal', 80], dificil: ['Difícil', 320] };
export function* botMira(g, me, nivel) { // gerador, para não travar a tela enquanto pensa
  const eu = me * N, ele = (1 - me) * N, gx = me === 0 ? W : 0, R = Math.random, bola = g.pos[2 * N];
  const rumo = (p, x, y, f) => { const dx = x - p[0], dy = y - p[1], d = Math.sqrt(dx * dx + dy * dy) || 1; return [(dx / d) * f, (dy / d) * f]; };
  const naBola = (base, gol, er) => (i) => { const d = rumo(bola, gol, H / 2 + (R() - 0.5) * 180, 1); return rumo(g.pos[base + i], bola[0] - d[0] * 40 + (R() - 0.5) * er, bola[1] - d[1] * 40 + (R() - 0.5) * er, 0.55 + R() * 0.45); };
  const idx = [0, 1, 2, 3], dist = (i) => (g.pos[ele + i][0] - bola[0]) ** 2 + (g.pos[ele + i][1] - bola[1]) ** 2, perto = [...idx].sort((a, b) => dist(a) - dist(b))[0];
  const parado = idx.map(() => [0, 0]), hip = [parado, parado.map((z, i) => (i === perto ? naBola(ele, W - gx, 10)(i) : z))]; // rival parado ou chutando
  let best = null; const f = naBola(eu, gx, nivel === 'facil' ? 95 : 34), mao = g.mao[me];
  for (let k = 0; k < NIVEIS[nivel][1]; k++) {
    const pod = mao.length && R() < 0.5 ? sorteia(mao) : null;
    const a = idx.map((i) => { const x = R(); if (x < 0.5) return f(i); if (x < 0.62 && g.itens[0]) { const t = sorteia(g.itens); return rumo(g.pos[eu + i], t[0], t[1], 0.5 + R() * 0.4); } return x < 0.82 ? rumo(g.pos[eu + i], W - gx + (gx ? 70 : -70), H / 2 + (R() - 0.5) * 140, R() * 0.5) : [0, 0]; });
    const hs = nivel === 'dificil' ? hip : [hip[k % 2]]; let s = 0;
    for (const h of hs) {
      const r = simula({ pos: g.pos, aims: me === 0 ? [a, h] : [h, a], pod: me === 0 ? [pod, null] : [null, pod], seca: g.seca, itens: g.itens, cones: g.cfg.cones });
      s += (r.gol === me ? 1500 - r.k * 0.3 : r.gol >= 0 ? -1600 : (gx ? 1 : -1) * (r.pos[2 * N][0] - W / 2) * 0.7) + r.pegou.filter((q) => q[0] === me).length * 110 - (pod ? 130 : 0);
    }
    s /= hs.length; if (!best || s > best.s) best = { s, a, pod }; if (k % 10 === 9) yield;
  }
  return { aims: best.a, pod: best.pod };
}
