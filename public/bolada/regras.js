// Regras do Bolada: tabuleiro de 32 casas, compra, construção, tomada de propriedades e vitórias por monopólio.
// Valores em milhares. O tempo avança quando alguém consulta a sala.
const erro = (m) => { const e = new Error(m); e.game = true; throw e; };
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const R = (n) => Math.floor(Math.random() * n), sorteia = (l) => l[R(l.length)];
export const ZOA = ['😂', '😭', '🔥', '🤡', '👏', '🤑'];
export const COR = ['#e8433f', '#2f7df0', '#f5b01b', '#2fae5b'];
export const GRUPO = { A: '#9a6a43', B: '#5bb6e8', C: '#ef7fb2', D: '#f28c28', E: '#d8392f', F: '#f2cf1d', G: '#2f9e57', H: '#3150b8' };
const cid = (nome, g, v) => ({ t: 'cidade', nome, g, v }), pra = (nome) => ({ t: 'praia', nome, v: 200 }), esp = (t, nome) => ({ t, nome });
export const CASAS = [
  esp('inicio', 'Início'), cid('Rio Branco', 'A', 60), cid('Porto Velho', 'A', 70), esp('sorte', 'Sorte'), pra('Jericoacoara'), cid('Macapá', 'B', 100), cid('Belém', 'B', 110), cid('Manaus', 'B', 120),
  esp('ilha', 'Ilha Perdida'), cid('Teresina', 'C', 140), cid('São Luís', 'C', 160), pra('Porto de Galinhas'), esp('sorte', 'Sorte'), cid('Natal', 'D', 180), cid('Fortaleza', 'D', 200), cid('Recife', 'D', 220),
  esp('festival', 'Festival'), cid('Cuiabá', 'E', 240), cid('Goiânia', 'E', 260), pra('Noronha'), esp('sorte', 'Sorte'), cid('Curitiba', 'F', 280), cid('Floripa', 'F', 290), cid('Porto Alegre', 'F', 300),
  esp('viagem', 'Aeroporto'), cid('Salvador', 'G', 320), cid('BH', 'G', 340), cid('Brasília', 'G', 350), pra('Búzios'), esp('taxa', 'Imposto'), cid('Rio', 'H', 400), cid('São Paulo', 'H', 450),
];
export const NIVEL = ['Terreno', 'Casa', 'Prédio', 'Hotel', 'Monumento'];
const FAT = [0.35, 1.1, 2.3, 3.8, 6.5]; // aluguel = preço do terreno x fator
export const PRAIA = [100, 220, 450, 900], SALARIO = 200, FIANCA = 200, PASSAGEM = 50;
export const custo = (c, n) => Math.round((CASAS[c].v * (n === 0 ? 1 : n === 4 ? 1 : 0.5)) / 10) * 10; // custo do nível n (somar os anteriores)
export const total = (c, de, ate) => { let s = 0; for (let n = de; n <= ate; n++) s += custo(c, n); return s; };
export const investido = (g, c) => (CASAS[c].t === 'praia' ? 200 : total(c, 0, g.prop[c].n));
export const CARTA = {
  premio: ['Bolão da firma', 'Você ganhou 200 mil.'], presente: ['Vaquinha', 'Cada rival te dá 50 mil.'], multa: ['Multa de trânsito', 'Pague 100 mil.'], conserto: ['Reforma geral', 'Pague 40 mil por construção sua.'],
  inicio: ['Volta para casa', 'Vá direto para o Início e receba o salário.'], ilha: ['Barco errado', 'Vá para a Ilha Perdida.'], viagem: ['Passagem premiada', 'Vá para o Aeroporto.'], festival: ['Convite VIP', 'Vá para o Festival.'],
  escudo: ['Jeitinho', 'Guarde: você não paga o próximo aluguel.'], apagao: ['Apagão', 'Uma cidade rival fica 3 rodadas sem cobrar aluguel.'], terremoto: ['Obra embargada', 'Uma cidade rival perde um nível.'], imposto: ['Malha fina', 'O jogador mais rico paga 15% do dinheiro.'],
};
export const NIVEIS = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
const limpo = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || 'Jogador';

export const SEM_LIMITE = 999;
export const nova = () => ({ v: 1, fase: 'lobby', cfg: { din: 2000, rod: 25, tempo: 25, bots: 0, nivel: 'normal' }, pl: [], zoa: [], zn: 0, ev: [], en: 0, ate: 0 });
export function entra(g, nome, bot = false) { if (g.fase !== 'lobby') erro('Essa partida já começou.'); if (g.pl.length >= 4) erro('A sala está cheia (máximo de 4).'); g.pl.push({ nome: limpo(nome), bot, vit: 0 }); return g.pl.length - 1; }
export function config(g, me, c) {
  if (me !== 0) erro('Só quem criou a sala muda as regras.'); if (g.fase !== 'lobby') erro('A partida já começou.');
  for (const [k, l] of [['din', [1500, 2000, 3000]], ['rod', [15, 25, 40, 60, 80, 100, SEM_LIMITE]], ['tempo', [15, 25, 45]], ['bots', [0, 1, 2, 3]]]) if (l.includes(c?.[k])) g.cfg[k] = c[k]; if (own(NIVEIS, c?.nivel)) g.cfg.nivel = c.nivel;
}
export function comeca(g, now) {
  if (g.fase !== 'lobby') erro('A partida já começou.'); if (g.pl.length + g.cfg.bots < 2) erro('Espere um amigo entrar ou coloque um bot.');
  for (const n of ['Bot Zeca', 'Bot Nina', 'Bot Raul'].slice(0, g.cfg.bots)) if (g.pl.length < 4) entra(g, n, true);
  g.pl.forEach((p) => Object.assign(p, { din: g.cfg.din, pos: 0, volta: 0, ilha: 0, escudo: 0, vivo: true })); g.prop = CASAS.map((c) => (c.v ? { o: -1, n: 0, ap: 0 } : null));
  Object.assign(g, { fase: 'jogo', vez: R(g.pl.length), rod: 1, jogadas: 0, dup: 0, rolou: false, fest: null, festN: 1, win: null, ev: [], alerta: '' }); g.pl.forEach((p, i) => { p.din += 60 * ((i - g.vez + g.pl.length) % g.pl.length); }); // compensa quem joga depois
  ev(g, { k: 'comeca' }); turno(g, now + 1200);
}
// ---------- eventos: a tela anima um por um ----------
const PESO = { dado: 1900, voa: 1100, compra: 700, sobe: 800, paga: 1000, toma: 1000, sorte: 2100, fest: 1100, fora: 1300, salario: 500, vende: 450, ilha: 900, comeca: 900, apagao: 1000, terremoto: 1000, taxa: 800, escudo: 900, livre: 700, ganha: 600, reta: 1800 };
function ev(g, e) { e.s = ++g.en; e.din = g.pl.map((p) => p.din); g.ev.push(e); if (g.ev.length > 60) g.ev.splice(0, g.ev.length - 60); g.anim = (g.anim || 0) + (e.k === 'anda' ? 350 + 190 * e.n : PESO[e.k] || 300); }
export const vivos = (g) => g.pl.map((_, i) => i).filter((i) => g.pl[i].vivo);
export const dele = (g, i) => CASAS.map((_, c) => c).filter((c) => g.prop[c]?.o === i);
export const grupoCheio = (g, i, gr) => CASAS.every((c, k) => c.g !== gr || g.prop[k].o === i);
export const reta = (g) => g.rod > g.cfg.rod - 5; // reta final: aluguel em dobro nas últimas 5 rodadas
export function aluguel(g, c) {
  const q = g.prop[c], C = CASAS[c]; if (!q || q.o < 0 || q.ap > 0) return 0; let v = C.t === 'praia' ? PRAIA[dele(g, q.o).filter((k) => CASAS[k].t === 'praia').length - 1] : C.v * FAT[q.n] * (grupoCheio(g, q.o, C.g) ? 2 : 1);
  if (g.fest?.c === c) v *= g.fest.m; if (reta(g)) v *= 2; return Math.round(v / 10) * 10;
}
export const patrimonio = (g, i) => g.pl[i].din + dele(g, i).reduce((s, c) => s + investido(g, c), 0);
export const venda = (g, c) => Math.round(investido(g, c) * 0.06) * 10; // 60% do que foi investido
export const compraDe = (g, c) => investido(g, c) * 2;
// Vitórias especiais e quanto falta para cada uma
export function rumos(g, i) {
  const cheio = Object.keys(GRUPO).filter((x) => grupoCheio(g, i, x)).length, pr = dele(g, i).filter((c) => CASAS[c].t === 'praia').length, l = [];
  const falta3 = Object.keys(GRUPO).filter((x) => !grupoCheio(g, i, x)).map((x) => CASAS.filter((c, k) => c.g === x && g.prop[k].o !== i).length).sort((a, b) => a - b);
  l.push(['trio', cheio >= 3 ? 0 : falta3.slice(0, 3 - cheio).reduce((a, b) => a + b, 0)], ['praias', 4 - pr]); for (let s = 0; s < 4; s++) l.push(['lado', CASAS.slice(s * 8 + 1, s * 8 + 8).filter((c, k) => c.v && g.prop[s * 8 + 1 + k].o !== i).length]); return l;
}
export const VITORIA = { trio: 'com três cores completas', praias: 'com as quatro praias', lado: 'dominando um lado inteiro do tabuleiro', falencia: 'levando todo mundo à falência', tempo: 'com o maior patrimônio' };
function confere(g) {
  if (g.fase !== 'jogo') return true; const v = vivos(g); if (v.length === 1) return fim(g, v[0], 'falencia');
  for (const i of v) for (const [k, n] of rumos(g, i)) if (n === 0) return fim(g, i, k); return false;
}
function fim(g, i, how) { g.fase = 'fim'; g.win = { p: i, how }; g.pl[i].vit++; ev(g, { k: 'fim', p: i, how }); return true; }

// ---------- turno ----------
function passo(g, p, now, x = {}) { // espera a animação e dá o tempo de decisão
  g.passo = p; g.x = x; const a = g.anim || 0; g.anim = 0; g.pode = now + a; g.ate = g.pode + (g.pl[g.vez].bot ? 700 + R(500) : g.cfg.tempo * 1000);
}
function turno(g, now) { const p = g.pl[g.vez]; g.rolou = false; if (p.ilha > 0) passo(g, 'ilha', now); else if (p.tour) passo(g, 'viagem', now); else passo(g, 'rolar', now); }
function acaba(g, now) { // fim da jogada: dado duplo joga de novo
  if (confere(g)) return; const p = g.pl[g.vez]; if (p.vivo && g.rolou && g.dup > 0 && !p.ilha && !p.tour) return turno(g, now); g.dup = 0;
  do { g.vez = (g.vez + 1) % g.pl.length; if (g.vez === 0) { g.rod++; if (g.rod === g.cfg.rod - 4) ev(g, { k: 'reta' }); for (const q of g.prop) if (q?.ap > 0) q.ap--; } } while (!g.pl[g.vez].vivo);
  if (g.rod > g.cfg.rod) { const v = vivos(g).sort((a, b) => patrimonio(g, b) - patrimonio(g, a)); return fim(g, v[0], 'tempo'); } turno(g, now);
}
function dados(f) { // f: força do lance. Fraco e forte puxam a soma para baixo ou para cima, sem garantia
  let d = [1 + R(6), 1 + R(6)]; const bom = (x) => (f === 'fraco' ? x[0] + x[1] <= 6 : f === 'forte' ? x[0] + x[1] >= 8 : true); if (!bom(d) && Math.random() < 0.55) d = [1 + R(6), 1 + R(6)]; if (!bom(d) && Math.random() < 0.4) d = [1 + R(6), 1 + R(6)]; return d;
}
function rola(g, f, now) {
  const i = g.vez, p = g.pl[i], d = dados(f), dup = d[0] === d[1]; g.rolou = true; ev(g, { k: 'dado', p: i, d, dup });
  if (p.ilha > 0) { if (!dup) { p.ilha--; if (p.ilha > 0) { g.dup = 0; return acaba(g, now); } ev(g, { k: 'livre', p: i }); g.dup = 0; return acaba(g, now); } p.ilha = 0; g.dup = 0; ev(g, { k: 'livre', p: i }); return anda(g, d[0] + d[1], now); }
  g.dup = dup ? g.dup + 1 : 0; if (g.dup >= 3) { g.dup = 0; return naIlha(g, now); } anda(g, d[0] + d[1], now);
}
function salario(g, i) { const p = g.pl[i]; p.volta++; p.din += SALARIO; ev(g, { k: 'salario', p: i, v: SALARIO }); }
function anda(g, n, now) { const i = g.vez, p = g.pl[i], de = p.pos, para = (de + n) % 32; p.pos = para; ev(g, { k: 'anda', p: i, de, n, para }); if (de + n >= 32) salario(g, i); chega(g, now); }
function voa(g, para, now, paga = true) { const i = g.vez, p = g.pl[i], de = p.pos; p.pos = para; ev(g, { k: 'voa', p: i, de, para }); if (paga && para < de) salario(g, i); chega(g, now); }
function naIlha(g, now) { const i = g.vez, p = g.pl[i], de = p.pos; p.pos = 8; p.ilha = 3; if (de !== 8) ev(g, { k: 'voa', p: i, de, para: 8 }); ev(g, { k: 'ilha', p: i }); acaba(g, now); }
export const maxNivel = (g, i) => (g.pl[i].volta < 1 ? 2 : 3); // hotel só depois da primeira volta
function chega(g, now) {
  const i = g.vez, p = g.pl[i], c = p.pos, C = CASAS[c], q = g.prop[c];
  if (C.t === 'ilha') { p.ilha = 3; g.dup = 0; ev(g, { k: 'ilha', p: i }); return acaba(g, now); } if (C.t === 'viagem') { p.tour = true; g.dup = 0; return acaba(g, now); }
  if (C.t === 'taxa') { const v = Math.max(50, Math.round(p.din * 0.01) * 10); return cobra(g, i, -1, v, 'taxa', now); }
  if (C.t === 'festival') return dele(g, i).length ? passo(g, 'festival', now) : acaba(g, now); if (C.t === 'sorte') return carta(g, now); if (!q) return acaba(g, now);
  if (q.o < 0) return p.din >= C.v ? passo(g, 'comprar', now, { c }) : acaba(g, now);
  if (q.o === i) return podeSubir(g, i, c) ? passo(g, 'subir', now, { c }) : acaba(g, now);
  const v = aluguel(g, c); if (!v) return depois(g, now); if (p.escudo > 0) { p.escudo--; ev(g, { k: 'escudo', p: i }); return depois(g, now); } cobra(g, i, q.o, v, 'aluguel', now);
}
const podeSubir = (g, i, c) => { const q = g.prop[c]; if (CASAS[c].t !== 'cidade' || q.n >= 4) return false; if (q.n === 3) return g.pl[i].din >= custo(c, 4); return q.n < maxNivel(g, i) && g.pl[i].din >= custo(c, q.n + 1); };
function depois(g, now) { // pagou o aluguel: pode tomar a cidade
  const i = g.vez, c = g.pl[i].pos, q = g.prop[c]; if (g.pl[i].vivo && q && q.o >= 0 && q.o !== i && CASAS[c].t === 'cidade' && q.n < 4 && g.pl[i].din >= compraDe(g, c)) return passo(g, 'tomar', now, { c }); acaba(g, now);
}
function cobra(g, i, para, v, m, now) {
  const p = g.pl[i]; if (p.din >= v) { p.din -= v; if (para >= 0) g.pl[para].din += v; ev(g, { k: m === 'taxa' ? 'taxa' : 'paga', p: i, q: para, v }); return m === 'aluguel' ? depois(g, now) : acaba(g, now); }
  const pode = p.din + dele(g, i).reduce((s, c) => s + venda(g, c), 0); if (pode < v) return quebra(g, i, para, now); passo(g, 'divida', now, { v, para, m });
}
function quebra(g, i, para, now) { const p = g.pl[i], r = p.din + dele(g, i).reduce((s, c) => s + venda(g, c), 0); for (const c of dele(g, i)) Object.assign(g.prop[c], { o: -1, n: 0, ap: 0 }); if (g.fest && g.prop[g.fest.c].o < 0) g.fest = null; if (para >= 0) g.pl[para].din += r; p.din = 0; p.vivo = false; ev(g, { k: 'fora', p: i, q: para }); g.dup = 0; acaba(g, now); }
function carta(g, now) {
  const i = g.vez, p = g.pl[i], riv = vivos(g).filter((j) => j !== i), alvo = riv.some((j) => dele(g, j).some((c) => CASAS[c].t === 'cidade')); let l = Object.keys(CARTA).filter((k) => alvo || !['apagao', 'terremoto'].includes(k)); const id = sorteia(l); ev(g, { k: 'sorte', p: i, id });
  if (id === 'premio') { p.din += 200; ev(g, { k: 'ganha', p: i, v: 200 }); return acaba(g, now); }
  if (id === 'presente') { for (const j of riv) { const v = Math.min(50, g.pl[j].din); g.pl[j].din -= v; p.din += v; } ev(g, { k: 'ganha', p: i, v: 50 * riv.length }); return acaba(g, now); }
  if (id === 'multa') return cobra(g, i, -1, 100, 'taxa', now); if (id === 'conserto') { const n = dele(g, i).reduce((s, c) => s + g.prop[c].n, 0); return n ? cobra(g, i, -1, 40 * n, 'taxa', now) : acaba(g, now); }
  if (id === 'inicio') return voa(g, 0, now); if (id === 'ilha') { g.dup = 0; return naIlha(g, now); } if (id === 'viagem') return voa(g, 24, now); if (id === 'festival') return voa(g, 16, now);
  if (id === 'escudo') { p.escudo++; return acaba(g, now); } if (id === 'imposto') { const r = vivos(g).sort((a, b) => g.pl[b].din - g.pl[a].din)[0], v = Math.round(g.pl[r].din * 0.015) * 10; g.pl[r].din -= v; ev(g, { k: 'taxa', p: r, q: -1, v }); return acaba(g, now); }
  passo(g, 'alvo', now, { id });
}
export const alvos = (g, i) => CASAS.map((_, c) => c).filter((c) => CASAS[c].t === 'cidade' && g.prop[c].o >= 0 && g.prop[c].o !== i && (g.x?.id !== 'terremoto' || g.prop[c].n > 0 || !CASAS.some((_, k) => CASAS[k].t === 'cidade' && g.prop[k].o >= 0 && g.prop[k].o !== i && g.prop[k].n > 0)));

export const proximo = (g) => (g.fase === 'jogo' ? g.ate + (g.pl[g.vez].bot ? 0 : 900) : Infinity);
export function avanca(g, now) { // tempo esgotado ou vez do bot
  if (proximo(g) > now) return false; const i = g.vez, b = g.pl[i].bot ? botAcao(g, i) : padrao(g, i); faz(g, i, b, now); return true;
}
function padrao(g, i) { return { rolar: { t: 'rolar', f: 'normal' }, ilha: { t: 'rolar', f: 'normal' }, viagem: { t: 'fica' }, comprar: { t: 'passa' }, subir: { t: 'passa' }, tomar: { t: 'passa' }, festival: { t: 'casa', c: dele(g, i).sort((a, b) => aluguel(g, b) - aluguel(g, a))[0] }, alvo: { t: 'casa', c: alvos(g, i).sort((a, b) => aluguel(g, b) - aluguel(g, a))[0] }, divida: { t: 'vende', cs: vendaAuto(g, i) } }[g.passo]; }
export function vendaAuto(g, i) { let f = g.x.v - g.pl[i].din; const l = dele(g, i).sort((a, b) => venda(g, a) - venda(g, b)), o = []; const um = l.find((c) => venda(g, c) >= f); if (um !== undefined) return [um]; for (const c of l.reverse()) { if (f <= 0) break; o.push(c); f -= venda(g, c); } return o; }
export function age(g, me, a, now) {
  if (a.t === 'zoa') { if (!ZOA[a.i]) erro('Reação inválida.'); g.zoa.push({ n: ++g.zn, p: me, i: a.i }); g.zoa = g.zoa.slice(-6); return; }
  if (a.t === 'rev') { if (g.fase !== 'fim') erro('A partida ainda não acabou.'); if (me !== 0) erro('Só quem criou a sala pode recomeçar.'); g.pl = g.pl.filter((p) => !p.bot); g.fase = 'lobby'; return; }
  if (g.fase !== 'jogo') erro('A partida não está em andamento.'); if (g.vez !== me) erro('Não é a sua vez.'); if (a.en !== g.en) erro('Essa jogada já passou.'); faz(g, me, a, now);
}
function faz(g, i, a, now) {
  const p = g.pl[i], P = g.passo, x = g.x;
  if (P === 'rolar' || P === 'ilha') {
    if (P === 'ilha' && a.t === 'fianca') { if (p.din < FIANCA) erro('Dinheiro insuficiente.'); p.din -= FIANCA; p.ilha = 0; ev(g, { k: 'taxa', p: i, q: -1, v: FIANCA }); ev(g, { k: 'livre', p: i }); return passo(g, 'rolar', now); }
    if (a.t !== 'rolar' || !['fraco', 'normal', 'forte'].includes(a.f)) erro('Jogada inválida.'); return rola(g, a.f, now);
  }
  if (P === 'viagem') { p.tour = false; if (a.t === 'fica') return passo(g, 'rolar', now); if (a.t !== 'casa' || !Number.isInteger(a.c) || !CASAS[a.c] || a.c === 24) { p.tour = true; erro('Escolha outra casa.'); } if (p.din < PASSAGEM) { p.tour = true; erro('Dinheiro insuficiente.'); } p.din -= PASSAGEM; ev(g, { k: 'taxa', p: i, q: -1, v: PASSAGEM }); g.rolou = false; return voa(g, a.c, now); }
  if (P === 'comprar') {
    if (a.t === 'passa') return acaba(g, now); const C = CASAS[x.c], n = C.t === 'praia' ? 0 : a.n; if (a.t !== 'compra' || !Number.isInteger(n) || n < 0 || n > maxNivel(g, i)) erro('Compra inválida.'); const v = C.t === 'praia' ? 200 : total(x.c, 0, n); if (p.din < v) erro('Dinheiro insuficiente.');
    p.din -= v; Object.assign(g.prop[x.c], { o: i, n, ap: 0 }); ev(g, { k: 'compra', p: i, c: x.c, n, v }); return acaba(g, now);
  }
  if (P === 'subir') {
    if (a.t === 'passa') return acaba(g, now); const q = g.prop[x.c], n = a.n; if (a.t !== 'compra' || !Number.isInteger(n) || n <= q.n || (q.n === 3 ? n !== 4 : n > maxNivel(g, i))) erro('Construção inválida.'); const v = total(x.c, q.n + 1, n); if (p.din < v) erro('Dinheiro insuficiente.');
    p.din -= v; q.n = n; ev(g, { k: 'sobe', p: i, c: x.c, n, v }); return acaba(g, now);
  }
  if (P === 'tomar') { if (a.t === 'passa') return acaba(g, now); if (a.t !== 'toma') erro('Jogada inválida.'); const q = g.prop[x.c], v = compraDe(g, x.c), d = q.o; if (p.din < v) erro('Dinheiro insuficiente.'); p.din -= v; g.pl[d].din += v; q.o = i; ev(g, { k: 'toma', p: i, q: d, c: x.c, v }); if (confere(g)) return; return podeSubir(g, i, x.c) ? passo(g, 'subir', now, { c: x.c }) : acaba(g, now); }
  if (P === 'festival') { if (a.t !== 'casa' || g.prop[a.c]?.o !== i) erro('Escolha uma propriedade sua.'); g.festN = Math.min(5, g.festN + 1); g.fest = { c: a.c, m: g.festN }; ev(g, { k: 'fest', p: i, c: a.c, m: g.festN }); return acaba(g, now); }
  if (P === 'alvo') { if (a.t !== 'casa' || !alvos(g, i).includes(a.c)) erro('Escolha uma cidade rival.'); const q = g.prop[a.c]; if (x.id === 'apagao') q.ap = 3; else if (q.n > 0) q.n--; ev(g, { k: x.id, p: i, c: a.c, n: q.n }); return acaba(g, now); }
  if (P === 'divida') { if (a.t === 'desiste') return quebra(g, i, x.para, now); if (a.t !== 'vende' || !Array.isArray(a.cs) || new Set(a.cs).size !== a.cs.length || a.cs.some((c) => g.prop[c]?.o !== i)) erro('Venda inválida.'); if (p.din + a.cs.reduce((s, c) => s + venda(g, c), 0) < x.v) erro('Ainda não é suficiente.'); for (const c of a.cs) { const v = venda(g, c); p.din += v; Object.assign(g.prop[c], { o: -1, n: 0, ap: 0 }); if (g.fest?.c === c) g.fest = null; ev(g, { k: 'vende', p: i, c, v }); } return cobra(g, i, x.para, x.v, x.m, now); }
}
// ---------- bot ----------
function botAcao(g, i) {
  const p = g.pl[i], nv = g.cfg.nivel, P = g.passo, x = g.x, res = nv === 'facil' ? 500 : nv === 'normal' ? 250 : 180, risco = CASAS.map((_, c) => (g.prop[c]?.o >= 0 && g.prop[c].o !== i ? aluguel(g, c) : 0)), med = risco.reduce((a, b) => a + b, 0) / 32, guarda = Math.min(p.din * 0.7, res * 0.5 + med * 2.2);
  const quer = (c, j) => { let v = (CASAS[c].v || 0) / 4; const gr = CASAS[c].g; if (gr) { const f = CASAS.filter((q, k) => q.g === gr && g.prop[k].o !== j).length; v += f === 1 ? 260 : f === 2 ? 90 : 20; } const a = rumos(g, j), q = g.prop[c].o; g.prop[c].o = j; const b = rumos(g, j); g.prop[c].o = q; a.forEach(([, n], k) => { if (b[k][1] < n) v += n === 1 ? 5000 : n === 2 ? 500 : 0; }); return v; };
  if (P === 'rolar') { if (nv === 'facil') return { t: 'rolar', f: 'normal' }; let b = null; for (const f of ['fraco', 'normal', 'forte']) { let s = 0; for (let a = 1; a < 7; a++) for (let c = 1; c < 7; c++) { const t = a + c, w = f === 'fraco' ? (t <= 6 ? 1.6 : 0.6) : f === 'forte' ? (t >= 8 ? 1.6 : 0.6) : 1, k = (p.pos + t) % 32, q = g.prop[k]; s += w * (q ? (q.o < 0 ? 60 : q.o === i ? 40 : -aluguel(g, k)) : CASAS[k].t === 'ilha' ? -60 : 10); } if (!b || s > b.s) b = { s, f }; } return { t: 'rolar', f: b.f }; }
  if (P === 'ilha') return med > 90 || p.din < 600 || nv === 'facil' ? { t: 'rolar', f: 'normal' } : { t: 'fianca' };
  if (P === 'viagem') { if (p.din < PASSAGEM + 100) return { t: 'fica' }; let b = null; CASAS.forEach((C, c) => { const q = g.prop[c]; if (!q || (q.o >= 0 && q.o !== i)) return; const s = q.o < 0 ? (p.din - 50 > C.v ? quer(c, i) : -1) : podeSubir(g, i, c) ? CASAS[c].v * (q.n === 3 ? 1.3 : 0.6) : 0; if (!b || s > b.s) b = { s, c }; }); return b && b.s > 0 ? { t: 'casa', c: b.c } : { t: 'casa', c: 0 }; }
  if (P === 'comprar' && nv === 'facil' && Math.random() < 0.3) return { t: 'passa' };
  if (P === 'comprar') { const C = CASAS[x.c], blo = vivos(g).some((j) => j !== i && quer(x.c, j) > 5000); if (p.din - C.v < (blo || quer(x.c, i) > 400 ? 0 : guarda * 0.6)) return { t: 'passa' }; if (C.t === 'praia') return { t: 'compra', n: 0 }; let n = 0; while (n < maxNivel(g, i) && p.din - total(x.c, 0, n + 1) >= guarda) n++; return { t: 'compra', n }; }
  if (P === 'subir') { const q = g.prop[x.c]; if (q.n === 3) return p.din - custo(x.c, 4) >= guarda ? { t: 'compra', n: 4 } : { t: 'passa' }; let n = q.n; while (n < maxNivel(g, i) && p.din - total(x.c, q.n + 1, n + 1) >= guarda) n++; return n > q.n ? { t: 'compra', n } : { t: 'passa' }; }
  if (P === 'tomar') { const s = quer(x.c, i) + (vivos(g).some((j) => j !== i && rumos(g, j).some(([, n]) => n === 1) && g.prop[x.c].o === j) ? 700 : 0), v = compraDe(g, x.c); return nv !== 'facil' && (s > 4000 || (p.din - v > guarda && s > 230)) ? { t: 'toma' } : { t: 'passa' }; }
  return padrao(g, i);
}
export function visao(g, me) { const o = JSON.parse(JSON.stringify(g)); o.me = me; return o; }
