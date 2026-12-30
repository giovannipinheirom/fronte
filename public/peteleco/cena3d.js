// Desenho em 3D. Só mostra: as posições vêm da física (x, y do campo viram x, z; altura é y).
import * as T from './three.js';
import { W, H, N, RP, RI, CONES } from './fisica.js';
const COR = ['#ffb51f', '#25c2b4'], TINTA = '#22252d', FUNDO = '#a9dcf3', ALT = 15; // ALT: altura da tampinha
const X = (x) => x - W / 2, Z = (y) => y - H / 2, v3 = (x, y, z) => new T.Vector3(x, y, z);
const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

export function criar3d(canvas, asfalto, MX, MY, icones) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); // lança erro se não houver WebGL
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 40, 9000), mundo = new T.Group(); cena.background = new T.Color(FUNDO); cena.fog = new T.Fog(FUNDO, 3400, 8000); cena.add(mundo);
  cena.add(new T.HemisphereLight('#fff1dc', '#5a5f78', 1.7)); const sol = new T.DirectionalLight('#ffeccc', 3); sol.position.set(-520, 900, -420); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -860, right: 860, top: 640, bottom: -640, near: 100, far: 2400 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 1.5; cena.add(sol);
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, ...o }), mesh = (g, m, pai = mundo, som = true) => { const q = new T.Mesh(g, m); q.castShadow = som; q.receiveShadow = true; pai.add(q); return q; };
  const caixa = (w, h, d, m, x, y, z, pai) => { const q = mesh(new T.BoxGeometry(w, h, d), m, pai); q.position.set(x, y, z); return q; };

  // ---------- rua ----------
  const chao = new T.CanvasTexture(asfalto()); chao.colorSpace = T.SRGBColorSpace; chao.anisotropy = 8;
  const rua = mesh(new T.PlaneGeometry(W + 2 * MX, H + 2 * MY), std('#fff', { map: chao, roughness: 0.95 }), mundo, false); rua.rotation.x = -Math.PI / 2;
  const calc = tela(256, 256, (c) => { c.fillStyle = '#c9bda8'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#d3c8b4' : '#beb199'; c.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } for (let i = 0; i < 700; i++) { c.fillStyle = Math.random() < 0.5 ? '#ffffff22' : '#00000016'; c.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); } }); calc.wrapS = calc.wrapT = T.RepeatWrapping; calc.repeat.set(26, 26);
  const passeio = mesh(new T.PlaneGeometry(7000, 7000), std('#fff', { map: calc, roughness: 1 }), mundo, false); passeio.rotation.x = -Math.PI / 2; passeio.position.y = -3;
  const guia = std('#ded8cb', { roughness: 0.9 }), LX = W / 2 + MX, LZ = H / 2, AG = 16, EG = 30;
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) caixa((2 * LX) / 9 - 4, 9, EG, guia, -LX + (i + 0.5) * ((2 * LX) / 9), 4.5, s * (LZ + EG / 2 + 2)); caixa(EG, AG, H + 2 * EG + 4, guia, s * (LX + EG / 2), AG / 2, 0); }
  const lateral = [0, 1].map((t) => [-1, 1].map((s) => { const m = caixa(22, 16, 1, guia, (t ? 1 : -1) * (W / 2 + 13), 8, 0); m.s = s; return m; })); // meio-fio ao lado de cada gol
  { // objetos na calçada
    const eng = std('#d9432f'), azul = std('#3466c9'), verde = std('#3f8a4a'), barro = std('#b5623a');
    for (const [x, z, m, r] of [[-LX - 150, -LZ + 40, eng, 0.2], [-LX - 145, -LZ + 190, azul, -0.15], [LX + 160, LZ - 60, eng, 0.5]]) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r; mundo.add(g); for (let i = 0; i < 4; i++) for (const [a, b, w, d] of [[0, 55, 120, 8], [0, -55, 120, 8], [56, 0, 8, 110], [-56, 0, 8, 110]]) caixa(w, 15, d, m, a, 12 + i * 22, b, g); caixa(112, 6, 110, m, 0, 4, 0, g); }
    for (const [x, z] of [[LX + 150, -LZ + 20], [-LX - 160, LZ - 30], [W * 0.18, -LZ - 130], [-W * 0.3, -LZ - 140]]) { const v = mesh(new T.CylinderGeometry(42, 30, 70, 20), barro); v.position.set(x, 32, z); for (let i = 0; i < 7; i++) { const f = mesh(new T.SphereGeometry(30, 12, 10), verde); f.position.set(x + Math.cos(i * 0.9) * 26 * (i ? 1 : 0), 88 + (i % 3) * 17, z + Math.sin(i * 0.9) * 26 * (i ? 1 : 0)); } }
  }

  { // casas em volta: para uma tampinha, o mundo é gigante
    const casa = (cor, porta, jan, n) => tela(1024, 640, (c) => {
      c.fillStyle = cor; c.fillRect(0, 0, 1024, 640); for (let i = 0; i < 900; i++) { c.fillStyle = Math.random() < 0.5 ? '#ffffff10' : '#0000000c'; c.fillRect(Math.random() * 1024, Math.random() * 640, 8, 4); } c.fillStyle = '#00000022'; c.fillRect(0, 560, 1024, 80); c.fillStyle = '#ffffff44'; c.fillRect(0, 0, 1024, 16);
      const J = (x) => { c.fillStyle = '#fff'; c.fillRect(x - 12, 178, 204, 204); c.fillStyle = '#31536b'; c.fillRect(x, 190, 180, 180); c.fillStyle = '#6fa3c0'; c.beginPath(); c.moveTo(x, 330); c.lineTo(x + 140, 190); c.lineTo(x + 180, 190); c.lineTo(x, 370); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(x, 190, 180, 180); c.beginPath(); c.moveTo(x + 90, 190); c.lineTo(x + 90, 370); c.stroke(); c.fillStyle = jan; c.fillRect(x - 62, 178, 46, 204); c.fillRect(x + 196, 178, 46, 204); };
      const P = (x) => { c.fillStyle = '#fff'; c.fillRect(x - 12, 208, 194, 432); c.fillStyle = porta; c.fillRect(x, 220, 170, 420); c.fillStyle = '#00000030'; c.fillRect(x + 22, 250, 126, 150); c.fillRect(x + 22, 430, 126, 170); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x + 146, 420, 9, 0, 7); c.fill(); }; if (n) { J(110); P(440); J(740); } else { P(120); J(410); J(740); } });
    const cs = [casa('#f08a5d', '#2f6f8f', '#2f6f8f', 1), casa('#f6d365', '#b5462f', '#b5462f', 0), casa('#7fc8a9', '#7a4a2b', '#f3efe4', 1), casa('#e58fb1', '#4a4e8f', '#4a4e8f', 0)].map((m) => std('#fff', { map: m, roughness: 0.95 })), lado = std('#d9b48a'), telha = std('#b4512f', { roughness: 0.9 });
    const L = 1750, D = 1500; for (let v = 0; v < 4; v++) { const g = new T.Group(); g.rotation.y = (v * Math.PI) / 2; mundo.add(g); const d = v % 2 ? LX + D * 0.9 : LZ + D; for (let i = -1; i < 2; i++) { const a = 1080 + ((v * 3 + i + 5) % 3) * 150, m = mesh(new T.BoxGeometry(L - 40, a, 300), [lado, lado, telha, lado, cs[(v + i + 4) % 4], lado], g, false); m.position.set(i * L, a / 2 - 3, -d - 150); const t = mesh(new T.BoxGeometry(L, 60, 400), telha, g, false); t.position.set(i * L, a + 20, -d - 120); } }
  }
  // ---------- chinelos, muros, cones ----------
  const sola = new T.Shape(); sola.moveTo(-60, -9); sola.bezierCurveTo(-68, -9, -72, -4, -72, 0); sola.bezierCurveTo(-72, 7, -66, 11, -58, 11); sola.bezierCurveTo(-38, 11, -20, 16, 0, 16); sola.bezierCurveTo(14, 16, 19, 8, 18, 0); sola.bezierCurveTo(17, -10, 8, -15, -4, -15); sola.bezierCurveTo(-22, -15, -40, -9, -60, -9);
  const gSola = new T.ExtrudeGeometry(sola, { depth: 9, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2, curveSegments: 14 }), branco = std('#fff', { roughness: 0.5 });
  const tira = (a, b) => new T.TubeGeometry(new T.CatmullRomCurve3([v3(8, 9, 0), v3(-6, 21, b * 0.45), v3(-24, 19, b * 0.9), v3(a, 8, b)]), 14, 2.6, 8);
  const chinelo = (t) => { const g = new T.Group(), s = mesh(gSola, std(COR[t], { roughness: 0.6 }), g); s.rotation.x = -Math.PI / 2; mesh(tira(-34, 11), branco, g); mesh(tira(-34, -11), branco, g); g.scale.setScalar(0.92); if (!t) g.rotation.y = 0; else g.rotation.y = Math.PI; mundo.add(g); return g; };
  const traves = [0, 1].map((t) => [chinelo(t), chinelo(t)]), area = [0, 1].map((t) => { const m = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: COR[t], transparent: true, opacity: 0.38, depthWrite: false }), mundo, false); m.rotation.x = -Math.PI / 2; m.position.set((t ? 1 : -1) * (W / 2 + 32), 0.8, 0); return m; });
  const tijolo = std('#c4603c', { roughness: 0.95 }), muros = [0, 1].map((t) => { const g = new T.Group(); mundo.add(g); for (let l = 0; l < 4; l++) for (let i = 0; i < 6; i++) { const w = 37; caixa(24, 15, w, tijolo, (t ? 1 : -1) * (W / 2 + 13), 8 + l * 16.5, (i - 2.5) * 39 + (l % 2 ? 9 : -9), g); } return g; });
  const laranja = std('#ff6f1f', { roughness: 0.55 }), cones = CONES.map(([x, y]) => { const g = new T.Group(); g.position.set(X(x), 0, Z(y)); caixa(50, 6, 50, laranja, 0, 3, 0, g); const c = mesh(new T.CylinderGeometry(5, 21, 62, 24), laranja, g); c.position.y = 37; const f = mesh(new T.CylinderGeometry(10.4, 15.2, 18, 24), branco, g); f.position.y = 40; mundo.add(g); return g; });

  // ---------- tampinhas ----------
  const dente = new T.Shape(); for (let i = 0; i <= 84; i++) { const a = (i / 84) * Math.PI * 2, r = (RP - 3) * (0.965 + 0.045 * Math.cos(a * 21)); dente[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const gBase = new T.ExtrudeGeometry(dente, { depth: 9, bevelEnabled: true, bevelSize: 2.4, bevelThickness: 2, bevelSegments: 2 }), gTopo = new T.CylinderGeometry(RP * 0.76, RP * 0.9, 5, 48), gDisco = new T.CircleGeometry(RP * 0.74, 48), gOlho = new T.SphereGeometry(8.2, 20, 16), gPup = new T.SphereGeometry(4.5, 14, 12);
  const mBase = COR.map((c) => new T.MeshPhysicalMaterial({ color: c, metalness: 0.25, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.3 })), mOlho = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.15, clearcoat: 1 }), mPup = std('#15171c', { roughness: 0.2 });
  const boca = (t, h) => tela(256, 256, (c) => { c.fillStyle = COR[t]; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#ffffff66'; c.lineWidth = 7; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke(); c.strokeStyle = c.fillStyle = TINTA; c.lineWidth = 17; c.lineCap = 'round'; c.beginPath(); if (h === 1) { c.arc(128, 158, 44, 0, Math.PI); c.closePath(); c.fill(); c.fillStyle = '#ff6b6b'; c.beginPath(); c.ellipse(128, 192, 22, 11, 0, 0, 7); c.fill(); } else if (h === -1) { c.arc(128, 218, 40, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } else if (h === 2) { c.ellipse(128, 186, 17, 21, 0, 0, 7); c.fill(); } else { c.arc(128, 142, 48, Math.PI * 0.18, Math.PI * 0.82); c.stroke(); } });
  const mFace = [0, 1].map((t) => Object.fromEntries([0, 1, -1, 2].map((h) => [h, std('#fff', { map: boca(t, h), roughness: 0.4 })])));
  const ouro = new T.MeshStandardMaterial({ color: '#ffd23f', metalness: 0.75, roughness: 0.28 });
  const novaTampa = (t) => {
    const g = new T.Group(), corpo = new T.Group(), rosto = new T.Group(); g.add(corpo); mundo.add(g); const b = mesh(gBase, mBase[t], corpo); b.rotation.x = -Math.PI / 2; b.position.y = 2; const c = mesh(gTopo, mBase[t], corpo); c.position.y = 12.5; corpo.add(rosto); const d = mesh(gDisco, mFace[t][0], rosto, false); d.rotation.x = -Math.PI / 2; d.position.y = 15.3;
    const olhos = [-1, 1].map((s) => { const o = mesh(gOlho, mOlho, rosto); o.position.set(s * 10, 19, -6); const p = mesh(gPup, mPup, o, false); return { o, p }; });
    const coroa = new T.Group(); const aro = mesh(new T.CylinderGeometry(15, 13, 8, 20, 1, true), ouro, coroa); aro.material.side = T.DoubleSide; for (let i = 0; i < 6; i++) { const p = mesh(new T.ConeGeometry(4.6, 13, 8), ouro, coroa); p.position.set(Math.cos(i * 1.047) * 14, 9, Math.sin(i * 1.047) * 14); } coroa.position.set(0, 27, -20); coroa.rotation.x = -0.25; rosto.add(coroa);
    const pavio = new T.Group(); const f = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([v3(0, 14, -20), v3(3, 30, -23), v3(13, 38, -24)]), 10, 2.2, 6), std('#e6d6ab'), pavio); f.castShadow = true; const fa = mesh(new T.SphereGeometry(6, 10, 8), new T.MeshBasicMaterial({ color: '#ffb02e' }), pavio, false); fa.position.set(14, 40, -24); rosto.add(pavio);
    return { g, corpo, rosto, d, olhos, coroa, pavio, fa, t, inc: v3(0, 0, 0), ex: 1 };
  };
  const caps = [0, 1].map((t) => Array.from({ length: N }, () => novaTampa(t)));
  const mBola = tela(512, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 256); c.fillStyle = TINTA; for (const [u, v, r] of [[0, 0.5, 26], [0.2, 0.5, 26], [0.4, 0.5, 26], [0.6, 0.5, 26], [0.8, 0.5, 26], [1, 0.5, 26], [0.1, 0.22, 24], [0.3, 0.22, 24], [0.5, 0.22, 24], [0.7, 0.22, 24], [0.9, 0.22, 24], [0.1, 0.78, 24], [0.3, 0.78, 24], [0.5, 0.78, 24], [0.7, 0.78, 24], [0.9, 0.78, 24]]) { const es = 1 / Math.sin(v * Math.PI); c.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 - 1.57; c.lineTo(u * 512 + Math.cos(a) * r * es, v * 256 + Math.sin(a) * r); } c.fill(); } c.fillRect(0, 0, 512, 12); c.fillRect(0, 244, 512, 12); });
  const bola = mesh(new T.SphereGeometry(1, 40, 28), new T.MeshPhysicalMaterial({ map: mBola, roughness: 0.35, clearcoat: 0.6 })); const ant = { x: 0, z: 0 };

  // ---------- poderes no chão, setas, anéis, efeitos ----------
  const mIc = {}; for (const k in icones) mIc[k] = new T.SpriteMaterial({ map: tela(128, 128, (c) => { c.translate(64, 64); c.scale(3.1, 3.1); c.fillStyle = '#fff'; c.strokeStyle = '#e8488a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.stroke(); c.fillStyle = TINTA; c.fill(icones[k]); }) });
  const itens = Array.from({ length: 3 }, () => { const g = new T.Group(), s = new T.Sprite(mIc.turbo); s.scale.setScalar(62); s.position.y = 48; g.add(s); const a = mesh(new T.TorusGeometry(RI, 3.4, 10, 36), std('#e8488a', { emissive: '#e8488a', emissiveIntensity: 0.5 }), g); a.rotation.x = -Math.PI / 2; a.position.y = 4; mundo.add(g); return { g, s, a }; });
  const setas = Array.from({ length: N }, () => { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#fff', roughness: 0.4, emissive: '#fff', emissiveIntensity: 0.25 }), h = mesh(new T.BoxGeometry(1, 7, 13), m, g), p = mesh(new T.ConeGeometry(20, 34, 4), m, g); p.rotation.set(0, 0, -Math.PI / 2); p.scale.set(1, 1, 0.35); p.rotation.x = Math.PI / 2; mundo.add(g); return { g, m, h, p }; });
  const aneis = Array.from({ length: N }, () => { const m = mesh(new T.RingGeometry(0.88, 1, 48), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false }), mundo, false); m.rotation.x = -Math.PI / 2; return m; });
  const gelo = mesh(new T.PlaneGeometry(W, H), new T.MeshPhysicalMaterial({ color: '#bfeaff', transparent: true, opacity: 0.55, roughness: 0.04, clearcoat: 1, depthWrite: false }), mundo, false); gelo.rotation.x = -Math.PI / 2; gelo.position.y = 1.4;
  const furacao = Array.from({ length: 9 }, (_, i) => { const m = mesh(new T.TorusGeometry(26 + i * i * 2.6, 5 + i * 0.6, 8, 40, 4.6), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.42, depthWrite: false }), mundo, false); m.rotation.x = -Math.PI / 2; m.position.y = 12 + i * 21; return m; });
  const campoIma = Array.from({ length: N * 2 * 2 }, () => { const m = mesh(new T.RingGeometry(0.94, 1, 40), new T.MeshBasicMaterial({ color: '#ff5d4d', transparent: true, depthWrite: false }), mundo, false); m.rotation.x = -Math.PI / 2; return m; });
  const MP = 320, po = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.8 }), MP), part = [], aux = new T.Object3D(), corA = new T.Color(); po.frustumCulled = false; mundo.add(po); for (let i = 0; i < MP; i++) po.setColorAt(i, corA.set('#fff'));

  // ---------- câmera ----------
  let w = 1, h = 1, pe = false, me = 0, alvo = { p: v3(0, 1000, 800), l: v3(0, 0, 0) }, olhar = v3(0, 0, 0), primeiro = true, treme = 0; const tmp = v3(0, 0, 0);
  function enquadra() { // acha a menor distância em que o campo inteiro cabe
    pe = h > w * 0.95; const dir = pe ? v3(-0.62, 1, 0) : v3(0, 1, 0.74), s = me ? -1 : 1; dir.x *= s; dir.z *= s; dir.normalize(); const pts = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [0, 34]) pts.push(v3(a * (W / 2 + MX - 6), y, b * (H / 2 + 14)));
    let lo = 300, hi = 6000; const l = v3(0, 0, 0), cabe = (d) => { cam.position.copy(dir).multiplyScalar(d).add(l); cam.lookAt(l); cam.updateMatrixWorld(); return pts.every((p) => { tmp.copy(p).project(cam); return Math.abs(tmp.x) < 0.985 && Math.abs(tmp.y) < 0.985; }); };
    for (let k = 0; k < 4; k++) { lo = 300; hi = 6000; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; cabe(m) ? (hi = m) : (lo = m); } cabe(hi); let a = 9, b = -9; for (const p of pts) { tmp.copy(p).project(cam); a = Math.min(a, tmp.y); b = Math.max(b, tmp.y); } const c = ((a + b) / 2) * hi * 0.33; pe ? (l.x += c * s) : (l.z -= c * s); }
    alvo = { p: dir.clone().multiplyScalar(hi).add(l), l: l.clone() };
  }
  // primeira pessoa: lente aberta e câmera nos olhos da tampinha
  const olho = { on: false, p: v3(0, 0, 0), l: v3(0, 0, 0), y: 54 };
  const lente = (on) => { olho.on = on; cam.fov = on ? (h > w ? 76 : 62) : 34; cam.near = on ? 6 : 40; cam.updateProjectionMatrix(); primeiro = true; };
  const raio = new T.Raycaster(), plano = new T.Plane(v3(0, 1, 0), -ALT), nd = new T.Vector2();
  const api = {
    mede(cw, ch, dpr) { w = cw; h = ch; R.setPixelRatio(dpr); R.setSize(cw, ch, false); cam.aspect = cw / ch; const o = olho.on; lente(false); enquadra(); if (o) lente(true); primeiro = true; },
    lado(m) { if (m !== me) { me = m; const o = olho.on; lente(false); enquadra(); if (o) lente(true); } },
    ponto(px, py) { cam.position.copy(alvo.p); cam.lookAt(alvo.l); cam.updateMatrixWorld(); nd.set((px / w) * 2 - 1, 1 - (py / h) * 2); raio.setFromCamera(nd, cam); const p = raio.ray.intersectPlane(plano, v3(0, 0, 0)); return p ? [p.x + W / 2, p.z + H / 2] : [-999, -999]; },
    tela(x, y, alt = 0) { tmp.set(X(x), alt, Z(y)).applyMatrix4(mundo.matrixWorld); if (olho.on) { const q = tmp.clone().applyMatrix4(cam.matrixWorldInverse); if (q.z > -30) return null; } tmp.project(cam); const a = tmp.x, b = tmp.y; tmp.set(X(x), alt + 100, Z(y)).applyMatrix4(mundo.matrixWorld); const d = tmp.distanceTo(cam.position); return [((a + 1) / 2) * w, ((1 - b) / 2) * h, h / (2 * Math.tan((cam.fov * Math.PI) / 360) * d)]; },
    economiza(n) { if (n === 1) R.setPixelRatio(1), R.setSize(w, h, false); else { R.shadowMap.enabled = false; sol.castShadow = false; R.setPixelRatio(0.7); R.setSize(w, h, false); cena.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } },
    fim() { R.dispose(); },
    treme(v) { treme = Math.max(treme, v); },
    solta(x, y, c, n, v) { for (let i = 0; i < n && part.length < MP; i++) { const a = Math.random() * 6.28, f = Math.random() * v; part.push({ x: X(x), y: 12, z: Z(y), vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: 90 + Math.random() * Math.min(620, v * 0.8), c: Array.isArray(c) ? c[i % c.length] : c, t: 1, s: 5 + Math.random() * 7, r: Math.random() * 6 }); } },
    // e = { b, g, pd, itens, cones, t, gol, bomba, craque(q), setas: [{p,a,r,c}], aneis: [{p,r,o}], replay }
    quadro(e, dt) {
      const { b, g, pd, t } = e, tem = (x) => pd[0] === x || pd[1] === x, giro = (pe ? -Math.PI / 2 : 0) + (me ? Math.PI : 0), bl = b[b.length - 1];
      if (!!e.fp !== olho.on) lente(!!e.fp); const eu = e.fp ? b[e.fp.i] : null;
      const usados = [0, 0]; caps.flat().forEach((c) => (c.g.visible = false));
      for (const q of b) if (q.t >= 0) {
        const c = caps[q.t][q.i === undefined ? usados[q.t]++ : q.i % N], es = q.r / RP; c.g.visible = true; c.g.position.set(X(q.x), 0, Z(q.y)); c.ex += (es - c.ex) * Math.min(1, dt * 12); c.g.scale.set(c.ex, 1 + (c.ex - 1) * 0.8, c.ex);
        c.inc.x += ((q.vy || 0) * 0.00026 - c.inc.x) * Math.min(1, dt * 14); c.inc.z += (-(q.vx || 0) * 0.00026 - c.inc.z) * Math.min(1, dt * 14); c.corpo.rotation.set(Math.max(-0.3, Math.min(0.3, c.inc.x)), 0, Math.max(-0.3, Math.min(0.3, c.inc.z))); c.corpo.position.y = Math.abs(c.corpo.rotation.x) * 22 + Math.abs(c.corpo.rotation.z) * 22; const meu = q === eu, gr = e.fp && !meu ? Math.atan2(eu.x - q.x, eu.y - q.y) : giro; c.rosto.rotation.y = gr; c.d.visible = !meu; for (const o of c.olhos) { o.o.visible = !meu; o.o.position.y = e.fp ? 24 : 19; o.o.position.z = e.fp ? 2 : -6; }
        let dx = bl.x - q.x, dz = bl.y - q.y; const d = Math.hypot(dx, dz) || 1, cs = Math.cos(-gr), sn = Math.sin(-gr); [dx, dz] = [(dx * cs + dz * sn) / d, (-dx * sn + dz * cs) / d]; const susto = d < q.r * 3.4, hu = e.gol < 0 ? (susto ? 2 : 0) : e.gol === q.t ? 1 : -1;
        c.d.material = mFace[q.t][hu]; for (const o of c.olhos) { o.o.scale.setScalar(susto ? 1.22 : 1); e.fp ? o.p.position.set(dx * 4.6, 1.6, Math.max(2.2, dz * 5 + 2)) : o.p.position.set(dx * 3.6, 5.1, dz * 3.6 + 1.2); } if (e.gol === q.t) c.g.position.y = Math.abs(Math.sin(t / 130 + q.i)) * 26; c.coroa.visible = !meu && !!e.craque?.(q); c.pavio.visible = !meu && q.i !== undefined && e.bomba.includes(q.i); c.fa.scale.setScalar(0.8 + Math.random() * 0.7);
      }
      bola.scale.setScalar(bl.r); const bx = X(bl.x), bz = Z(bl.y), mx = bx - ant.x, mz = bz - ant.z, m = Math.hypot(mx, mz); if (m > 0.01 && m < 200) bola.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(v3(mz / m, 0, -mx / m), m / bl.r)); ant.x = bx; ant.z = bz; bola.position.set(bx, bl.r, bz);
      for (const s of [0, 1]) { const mu = pd[s] === 'muro', q = g[s], sx = s ? 1 : -1; muros[s].visible = mu; area[s].visible = !mu; area[s].scale.set(60, q * 2 || 1, 1); traves[s].forEach((c, i) => { c.visible = !mu; c.position.set(sx * (W / 2 + 4), 1.5, (i ? 1 : -1) * (q + 4)); }); for (const l of lateral[s]) { const ab = mu ? 117 : q + 24, c = Math.max(1, H / 2 - ab); l.scale.z = c; l.position.z = l.s * (ab + c / 2); } }
      cones.forEach((c) => (c.visible = !!e.cones)); itens.forEach((it, i) => { const q = e.itens[i]; it.g.visible = !!q; if (!q) return; it.g.position.set(X(q[0]), 0, Z(q[1])); it.s.material = mIc[q[2]]; it.s.position.y = 50 + Math.sin(t / 300 + i * 2) * 7; });
      setas.forEach((s, i) => { const q = e.setas?.[i], f = q ? Math.hypot(...q.a) : 0; s.g.visible = f >= 0.04; if (!s.g.visible) return; const L = 8 + f * 178; s.g.position.set(X(q.p[0]), 9, Z(q.p[1])); s.g.rotation.y = -Math.atan2(q.a[1], q.a[0]); s.h.scale.x = L; s.h.position.x = q.r + 6 + L / 2; s.p.position.x = q.r + 6 + L + 14; s.m.color.set(q.c === '#fff' ? (f < 0.45 ? '#ffffff' : f < 0.8 ? '#ffd23f' : '#ff5d4d') : q.c); s.m.emissive.copy(s.m.color); });
      aneis.forEach((a, i) => { const q = e.aneis?.[i]; a.visible = !!q; if (q) { a.position.set(X(q.p[0]), 2.2, Z(q.p[1])); a.scale.setScalar(q.r); a.material.opacity = q.o; } });
      gelo.visible = tem('gelo'); furacao.forEach((f, i) => { f.visible = tem('furacao'); f.rotation.z = -t / (150 + i * 22) + i; f.position.x = Math.sin(t / 260 + i * 0.5) * i * 3; });
      let n = 0; if (tem('ima')) for (const q of b) if (q.t >= 0 && pd[q.t] === 'ima') for (let k = 0; k < 2; k++) { const f = 1 - ((t / 1100 + k / 2) % 1), a = campoIma[n++]; a.visible = true; a.position.set(X(q.x), 2 + k, Z(q.y)); a.scale.setScalar(40 + f * 170); a.material.opacity = 0.5 * (1 - f); } for (; n < campoIma.length; n++) campoIma[n].visible = false;
      const lad = (pd[0] === 'ladeira' ? 1 : 0) - (pd[1] === 'ladeira' ? 1 : 0); mundo.rotation.z += (-lad * 0.085 - mundo.rotation.z) * Math.min(1, dt * 5); // a rua inclina
      for (const p of part) { p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy -= 1500 * dt; if (p.y < p.s / 2) { p.y = p.s / 2; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; } p.t -= dt * 0.85; } for (let i = part.length - 1; i >= 0; i--) if (part[i].t <= 0) part.splice(i, 1);
      for (let i = 0; i < MP; i++) { const p = part[i]; if (p) { aux.position.set(p.x, p.y, p.z); aux.rotation.set(p.r + p.t * 7, p.r, p.t * 5); aux.scale.setScalar(p.s * (eu ? 0.45 : 1) * Math.min(1, p.t * 2.5)); po.setColorAt(i, corA.set(p.c)); } else aux.scale.setScalar(0); aux.updateMatrix(); po.setMatrixAt(i, aux.matrix); } po.instanceMatrix.needsUpdate = true; po.instanceColor.needsUpdate = true;
      // câmera: fixa no jogo, baixa e colada na bola no replay
      let cp = alvo.p, cl = alvo.l, vel = 5; if (eu) {
        const gr = eu.r > RP ? 18 : 0, c = Math.cos(e.fp.a), s = Math.sin(e.fp.a), bal = Math.min(1, Math.hypot(eu.vx || 0, eu.vy || 0) / 900); olho.y += (54 + gr - olho.y) * Math.min(1, dt * 8);
        cp = v3(X(eu.x) - c * 6, olho.y + Math.sin(t / 38) * bal * 1.6, Z(eu.y) - s * 6); cl = v3(cp.x + c * 100, cp.y - 17, cp.z + s * 100); vel = e.fp.cola ? 60 : 13;
      } else if (e.replay) { const s = e.gol >= 0 || e.replay.gol >= 0 ? (e.replay.gol === 0 ? 1 : -1) : 1; cl = v3(bx * 0.85 + s * 60, 10, bz * 0.8); cp = v3(bx - s * 470, 250, bz * 0.6 + (me ? -1 : 1) * 330); if (pe) cp = v3(bx - s * 700, 420, bz * 0.5 + (me ? -1 : 1) * 260); vel = 3; }
      const f = primeiro ? 1 : Math.min(1, dt * vel); primeiro = false; cam.position.lerp(cp, f); olhar.lerp(cl, f); if (!e.replay && !eu && cam.position.distanceTo(cp) < 1.5) { cam.position.copy(cp); olhar.copy(cl); }
      tmp.copy(cam.position); if (treme > 0.3) { cam.position.x += (Math.random() - 0.5) * treme * (eu ? 0.35 : 1.6); cam.position.y += (Math.random() - 0.5) * treme * (eu ? 0.35 : 1.6); treme *= 0.88; } const pos = tmp.clone(); cam.lookAt(olhar); mundo.updateMatrixWorld(); cam.updateMatrixWorld(); R.render(cena, cam); const pp = cam.position.clone(); cam.position.copy(pos); api._p = pp;
    },
  };
  return api;
}
