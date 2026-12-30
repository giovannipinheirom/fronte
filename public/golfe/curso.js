// Pistas do golfe em 3D. Cada buraco é uma lista de caixas (piso, muro, rampa, obstáculo) montada por um "desenhista" que anda pela pista.
const FR = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]; // frente em cada direção (0 = -z, 1 = +x, 2 = +z, 3 = -x)
const vz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const HM = 1.3, EM = 0.5; // altura e meia espessura dos muros

class Pista {
  constructor(tema, nome, par) { Object.assign(this, { tema, nome, par, s: [], via: [], poder: [], enf: [], p: [0, 0, 0], d: 0, l: 8 }); }
  get f() { return FR[this.d]; } get r() { return FR[(this.d + 1) % 4]; }
  pt(u, v = 0, y = 0) { const { p, f, r } = this; return [p[0] + f[0] * u + r[0] * v, p[1] + y, p[2] + f[2] * u + r[2] * v]; } // u à frente, v à direita do cursor
  caixa(c, h, k, o = {}) { const f = o.f || this.f, r = o.r || this.r, u = vz(r, f).map((x) => (x === 0 ? 0 : x)); this.s.push({ c, h, r, u, f, k, ...(o.x || {}) }); return this; } // h = meias medidas [direita, cima, frente]
  piso(u0, u1, v0, v1, k = 'piso', y = 0) { return this.caixa(this.pt((u0 + u1) / 2, (v0 + v1) / 2, y - 0.5), [(v1 - v0) / 2, 0.5, (u1 - u0) / 2], k); }
  muro(u0, u1, v0, v1, y = 0, h = HM) { return this.caixa(this.pt((u0 + u1) / 2, (v0 + v1) / 2, y + h / 2 - 0.5), [Math.max(EM, (v1 - v0) / 2), h / 2 + 0.5, Math.max(EM, (u1 - u0) / 2)], 'muro'); }
  marca() { this.via.push([...this.p]); return this; }
  ini() { const l = this.l / 2; this.tee = this.pt(3, 0, 0.5); this.muro(-EM, -EM, -l - 1, l + 1); return this.marca(); }
  // trecho reto; sobe = diferença de altura; muros: 'ed', 'e', 'd' ou ''
  reta(L, o = {}) {
    const l = (o.l || this.l) / 2, dy = o.sobe || 0, k = o.k || 'piso', m = o.m ?? 'ed';
    if (!dy) { this.piso(0, L, -l, l, k); if (m.includes('e')) this.muro(0, L, -l - 2 * EM, -l); if (m.includes('d')) this.muro(0, L, l, l + 2 * EM); }
    else { const n = Math.sqrt(L * L + dy * dy), f = [(this.f[0] * L) / n, dy / n, (this.f[2] * L) / n], u = vz(this.r, f), meio = this.pt(L / 2, 0, dy / 2), em = (v, a) => meio.map((x, i) => x + this.r[i] * v + u[i] * a); this.caixa(em(0, -0.5), [l, 0.5, n / 2 + 0.02], k, { f }); for (const [c, s] of [['e', -1], ['d', 1]]) if (m.includes(c)) this.caixa(em(s * (l + EM), HM / 2 - 0.5), [EM, HM / 2 + 0.5, n / 2 + 0.15], 'muro', { f }); }
    this.p = this.pt(L, 0, dy); return this.marca();
  }
  curva(lado, o = {}) { // esquina de 90 graus, com quina chanfrada
    const l = this.l / 2, w = this.l, s = lado === 'd' ? 1 : -1; this.piso(0, w, -l, l, o.k || 'piso'); this.muro(w, w + 2 * EM, -l - 1, l + 1); s > 0 ? this.muro(0, w, -l - 2 * EM, -l) : this.muro(0, w, l, l + 2 * EM);
    const q = Math.SQRT1_2, f = [(this.f[0] + this.r[0] * s) * q, 0, (this.f[2] + this.r[2] * s) * q], r = vz(f, [0, 1, 0]); this.caixa(this.pt(w - 1.1, -s * (l - 1.1), HM / 2 - 0.5), [EM, HM / 2 + 0.5, 2.1], 'muro', { f, r });
    this.p = this.pt(l, 0); this.marca(); this.d = (this.d + (s > 0 ? 1 : 3)) % 4; this.p = this.pt(l, 0); return this;
  }
  vao(L, dy = 0) { this.p = this.pt(L, 0, dy); return this; }
  fim(L = 9, o = {}) { const l = (o.l || this.l) / 2; this.piso(0, L, -l, l); this.muro(0, L, -l - 2 * EM, -l); this.muro(0, L, l, l + 2 * EM); this.muro(L, L + 2 * EM, -l - 1, l + 1); this.buraco = this.pt(o.u ?? L - 3.4, o.v || 0, 0); this.via.push([...this.buraco]); return this; }
  anda(u, v, h, o) { return this.caixa(this.pt(u, v, o.y ?? h[1]), h, o.k || 'obst', { x: { mov: { t: 'vai', e: o.e === 'u' ? this.f : o.e === 'y' ? [0, 1, 0] : this.r, a: o.a, per: o.per, fase: o.fase || 0 } } }); } // vai e volta
  gira(u, v, h, o) { return this.caixa(this.pt(u, v, o.y ?? h[1]), h, o.k || 'obst', { x: { mov: { t: 'gira', per: o.per, fase: o.fase || 0, eixo: o.eixo || 'y' } } }); } // gira no próprio centro
  mola(u, v, r = 1.1) { this.s.push({ c: this.pt(u, v, 0.75), k: 'mola', cil: r, hy: 1.25 }); return this; }
  acelera(u0, u1, v0, v1, f = 95) { const y = 0.02; this.s.push({ c: this.pt((u0 + u1) / 2, (v0 + v1) / 2, y), k: 'acelera', zona: [(v1 - v0) / 2, (u1 - u0) / 2], r: this.r, u: [0, 1, 0], f: this.f, forca: f }); return this; }
  looping(R, l = 4.4, desl = 5.4) { // anel vertical que desloca a bola para a direita
    const n = 26; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a), f = [this.f[0] * ca, sa, this.f[2] * ca], o = this.pt(sa * R, (desl * (i + 0.5)) / n, R - ca * R), u = vz(this.r, f), h = ((Math.PI * R) / n) * 1.12, em = (v, b) => o.map((x, j) => x + this.r[j] * v + u[j] * b); this.caixa(em(0, -0.3), [l / 2, 0.3, h], 'loop', { f, x: { giro3: desl / (2 * Math.PI * R) } }); for (const s of [-1, 1]) this.caixa(em(s * (l / 2 + 0.25), 0.35), [0.25, 0.95, h], 'muro', { f, x: { mole: 1 } }); }
    for (let i = 1; i < 6; i++) { const a = (i / 6) * Math.PI * 2; this.via.push(this.pt(Math.sin(a) * R, (desl * i) / 6, R - Math.cos(a) * R)); } this.p = this.pt(0, desl); return this.marca();
  }
  caixinha(u, v) { this.poder.push(this.pt(u, v, 1.1)); return this; }
  enfeite(t, u, v, o = {}) { this.enf.push({ t, p: this.pt(u, v), d: this.d, ...o }); return this; }
}
const P = (t, n, p) => new Pista(t, n, p);
export const BURACOS = [
  // ---------- praia ----------
  P('praia', 'Aquecimento', 2).ini().reta(16).caixinha(-4, 0).reta(5, { sobe: 1 }).reta(5, { sobe: -1 }).reta(8).fim(9),
  P('praia', 'Esquina', 3).ini().reta(18).curva('d').reta(6).muro(3, 4, -1.4, 1.4).caixinha(-2, 2.4).reta(8).curva('e').reta(8).fim(9),
  P('praia', 'Moinho', 3).ini().reta(16).muro(8, 9, -4, -1.7).muro(8, 9, 1.7, 4).enfeite('moinho', 8.5, 0).gira(8.5, 0, [4.1, 0.28, 0.35], { y: 3.6, per: 300, eixo: 'f' }).gira(8.5, 0, [0.28, 4.1, 0.35], { y: 3.6, per: 300, eixo: 'f' }).reta(16).caixinha(-3, 0).fim(10),
  P('praia', 'Salto', 3).ini().reta(18).acelera(-10, -5, -2.6, 2.6, 60).reta(7, { sobe: 2.6 }).vao(11, -1.6).reta(12, { l: 10 }).reta(4, { sobe: -1 }).caixinha(1, 2).fim(12),
  P('praia', 'Vai e vem', 3).ini().reta(8).anda(4, 0, [1.7, 0.9, 0.6], { a: 2.2, per: 420 }).anda(12, 0, [1.7, 0.9, 0.6], { a: 2.2, per: 330, fase: 160 }).anda(20, 0, [1.7, 0.9, 0.6], { a: 2.2, per: 260, fase: 60 }).reta(24).caixinha(-14, -2.6).curva('e').reta(6).fim(9),
  P('praia', 'Looping', 3).ini().reta(18).acelera(-10, -2, -2.4, 2.4, 130).looping(4.6, 4.4, 6.4).reta(6, { l: 5 }).reta(9, { l: 9 }).caixinha(-3, 2.5).curva('d').reta(8).fim(9),
  // ---------- vulcão ----------
  P('vulcao', 'Fliperama', 3).ini().reta(8).mola(5, -1.8).mola(5, 1.8).mola(10, 0).mola(15, -2.2).mola(15, 2.2).mola(20, 0).reta(26).caixinha(-13.5, 0).fim(10),
  P('vulcao', 'Ponte estreita', 3).ini().reta(12).reta(15, { l: 3, m: '' }).reta(8).caixinha(-4, 0).curva('d').reta(14, { l: 3.4, m: '', k: 'gelo' }).reta(4).fim(10),
  P('vulcao', 'Catraca', 4).ini().reta(12).gira(6, 0, [4.6, 0.8, 0.4], { per: 420 }).reta(12).curva('e').gira(7, 0, [4.6, 0.8, 0.4], { per: 330, fase: 80 }).gira(7, 0, [0.4, 0.8, 4.6], { per: 330, fase: 80 }).reta(14).caixinha(-1.5, 2.6).reta(6, { sobe: -1.5 }).fim(10),
  P('vulcao', 'Escadaria', 3).ini().reta(10).reta(6, { sobe: 2 }).reta(7).curva('d').vao(0, -1).reta(7).vao(0, -1).reta(7).curva('d').vao(0, -1).reta(8).anda(-3, 0, [2, 0.9, 0.5], { a: 1.9, per: 360 }).caixinha(-6, -2.6).fim(9),
  P('vulcao', 'Pista de gelo', 3).ini().reta(8).reta(20, { k: 'gelo' }).muro(-14, -13, -4, 0.6).muro(-6, -5, -0.6, 4).curva('d', { k: 'gelo' }).reta(10, { k: 'gelo' }).caixinha(-5, 0).reta(3).fim(10),
  P('vulcao', 'Cratera', 4).ini().reta(12).curva('d').reta(14, { sobe: 2.4 }).curva('d').reta(8).acelera(-7, -1, -2.4, 2.4, 70).reta(10, { sobe: 2.4 }).reta(4).vao(9, -2.2).reta(9, { l: 12 }).gira(-4.5, 0, [3.2, 0.8, 0.4], { per: 380 }).caixinha(-1.5, 4).fim(12, { l: 12, u: 7 }),
];
