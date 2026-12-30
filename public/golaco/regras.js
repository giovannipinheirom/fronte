// Sala do futebol: quem está, em que time, e a troca de sinais para ligar os aparelhos direto um no outro. O jogo em si roda no aparelho do dono da sala.
const erro = (m) => { const e = new Error(m); e.game = true; throw e; };
const limpo = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || 'Jogador';
export const nova = () => ({ v: 1, fase: 'lobby', np: 0, cfg: { n: 1, tempo: 180, nivel: 'normal' }, pl: [], ids: 0 });
const cabe = (g, t) => g.pl.filter((p) => p.time === t).length < g.cfg.n;
export function entra(g, nome) { if (g.pl.length >= g.cfg.n * 2) { if (g.cfg.n === 1 && g.pl.length < 4 && g.fase === 'lobby') g.cfg.n = 2; else erro('A sala está cheia.'); } g.pl.push({ id: ++g.ids, nome: limpo(nome), time: cabe(g, 1) && g.pl.filter((p) => p.time === 1).length < g.pl.filter((p) => p.time === 0).length ? 1 : cabe(g, 0) ? 0 : 1, of: null, an: null }); return g.pl.length - 1; }
export function sai(g, me, quem) { const q = quem === undefined ? me : quem; if (!g.pl[q] || (q !== me && me !== 0)) erro('Jogada inválida.'); if (q === 0) erro('O dono não sai da sala.'); g.pl.splice(q, 1); return q; }
export function config(g, me, c) { if (me !== 0) erro('Só quem criou a sala muda as regras.'); if (g.fase !== 'lobby') erro('A partida já começou.'); if ([1, 2].includes(c?.n)) { if (c.n === 1 && g.pl.length > 2) erro('Com mais de 2 pessoas, só dá 2x2.'); g.cfg.n = c.n; if (c.n === 1 && g.pl.length === 2) { g.pl[0].time = 0; g.pl[1].time = 1; } } if ([120, 180, 300].includes(c?.tempo)) g.cfg.tempo = c.tempo; if (['facil', 'normal', 'dificil'].includes(c?.nivel)) g.cfg.nivel = c.nivel; }
export function comeca(g) { if (g.fase !== 'lobby') erro('A partida já começou.'); g.fase = 'jogo'; g.np++; }
export const proximo = () => Infinity, avanca = () => false;
export function age(g, me, a) {
  const sdp = (x) => x && typeof x.sdp === 'string' && x.sdp.length < 12000 && Number.isInteger(x.n);
  if (a.t === 'of') { if (me === 0 || !sdp(a)) erro('Sinal inválido.'); g.pl[me].of = { n: a.n, sdp: a.sdp }; g.pl[me].an = null; }
  else if (a.t === 'an') { if (me !== 0 || !sdp(a) || !g.pl[a.para]) erro('Sinal inválido.'); if (g.pl[a.para].of?.n === a.n) { g.pl[a.para].an = { n: a.n, sdp: a.sdp }; g.pl[a.para].of = { n: a.n, sdp: '' }; } }
  else if (a.t === 'time') { if (g.fase !== 'lobby') erro('A partida já começou.'); const q = Number.isInteger(a.p) && me === 0 && g.pl[a.p] ? a.p : me, p = g.pl[q], t = 1 - p.time; if (cabe(g, t)) p.time = t; else { const o = g.pl.find((x) => x.time === t); o.time = p.time; p.time = t; } }
  else if (a.t === 'lobby') { if (me !== 0) erro('Só o dono da sala.'); g.fase = 'lobby'; }
  else erro('Ação desconhecida.');
}
export function visao(g, me) { return { ...g, me, pl: g.pl.map((p, i) => ({ id: p.id, nome: p.nome, time: p.time, of: me === 0 ? p.of : null, an: i === me ? p.an : null })) }; }
