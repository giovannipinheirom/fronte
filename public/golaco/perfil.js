// O jogador de cada pessoa: estilo, visual, nível e o que cada nível libera.
import { ESTILOS } from './sim.js';
export const PELE = ['#7d4a2e', '#e3ae88', '#4a2c1e', '#b97a50', '#f3cdb0', '#96603c'], CABELO = ['Raspado', 'Topete', 'Coque', 'Black power'];
// [nome, cor, nível que libera]
export const CORC = [['Preto', '#120d0b', 1], ['Castanho', '#3a2213', 1], ['Loiro', '#d8b15a', 1], ['Ruivo', '#a8431c', 1], ['Azul', '#2456ff', 3], ['Rosa', '#ff4fa3', 5], ['Verde', '#25d366', 8], ['Platinado', '#e9edf5', 11]];
export const BOOT = [['Turquesa', '#19e0c0', 1], ['Laranja', '#ff6a1f', 1], ['Branca', '#f4f4f8', 1], ['Roxa', '#8a5cff', 1], ['Preta', '#15161c', 2], ['Limão', '#c6ff1f', 4], ['Vermelha', '#ff1f3d', 6], ['Dourada', '#ffc21a', 10]];
export const CAMISA = [['Clássica', 1], ['Listrada', 2], ['Xadrez', 4], ['Raio', 7], ['Estrelada', 9]];
export const ACESS = [['Nada', 1], ['Faixa', 1], ['Boné', 2], ['Corrente', 3], ['Óculos', 5], ['Boné e corrente', 7]];
export const COMEM = [['Joelho no chão', 1], ['Pulo', 1], ['Aviãozinho', 3], ['Dancinha', 5], ['Marra', 6], ['Mortal', 8]];
const int = (x, n) => (Number.isInteger(x) && x >= 0 && x < n ? x : 0);
export const limpaPerfil = (p) => ({ es: Object.prototype.hasOwnProperty.call(ESTILOS, p?.es) ? p.es : 'equi', dm: Math.max(1, int(p?.dm, 6)), nv: Math.max(1, int(p?.nv, 100)), pe: int(p?.pe, PELE.length), ca: int(p?.ca, 4), cc: int(p?.cc, CORC.length), bo: int(p?.bo, BOOT.length), ac: int(p?.ac, ACESS.length), cm: int(p?.cm, CAMISA.length), co: int(p?.co, COMEM.length) });
const falta = (n) => 100 + 45 * (n - 1);
export function nivel(xp) { let n = 1, r = xp || 0; while (r >= falta(n) && n < 99) { r -= falta(n); n++; } return { n, r, f: falta(n) }; }
export const DOM = [0, 250, 700, 1400, 2400]; // experiência com o estilo para cada grau de domínio
export const dominio = (xp) => DOM.filter((x) => (xp || 0) >= x).length;
export const novoPerfil = () => ({ xp: 0, dxp: {}, es: 'equi', pe: Math.floor(Math.random() * 4), ca: Math.floor(Math.random() * 4), cc: Math.floor(Math.random() * 3), bo: Math.floor(Math.random() * 4), cm: 0, co: 0, ac: 0, j: 0, v: 0, g: 0 });
export const publico = (p) => limpaPerfil({ ...p, nv: nivel(p.xp).n, dm: dominio(p.dxp?.[p.es]) });
export function ganho({ venceu, gols, passes, roubos, defesas, est = 0, bots }) { return Math.round(Math.min(280, 45 + (venceu ? 45 : 0) + gols * 15 + passes * 10 + Math.min(12, roubos) * 3 + Math.min(12, defesas) * 6 + Math.min(45, est / 9)) * (bots ? 0.6 : 1)); }
export function novidades(a, b) { const l = []; for (const [t, L, i] of [['Cabelo', CORC, 2], ['Chuteira', BOOT, 2], ['Camisa', CAMISA, 1], ['Acessório', ACESS, 1], ['Comemoração', COMEM, 1]]) for (const x of L) if (x[i] > a && x[i] <= b) l.push(`${t}: ${x[0]}`); return l; }
