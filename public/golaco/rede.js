// Ligação direta entre os aparelhos (WebRTC). O dono da sala recebe comandos de todos e devolve o estado do jogo; o servidor só apresenta um ao outro.
const espera = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 2200); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
export function criaLigacoes({ ice, sinal, chega, muda }) {
  const par = new Map(); let g = null, fim = false, meu = null, tent = 0; const novo = () => new RTCPeerConnection({ iceServers: ice || [] }), aberto = (p) => p?.dc?.readyState === 'open';
  const liga = (p, id) => { p.dc.onopen = () => { p.abriu = performance.now(); if (!id) { tent = 0; p.dc.send('{"z":1}'); } muda(); }; p.dc.onclose = () => muda(); p.dc.onmessage = (e) => { p.viu = performance.now(); try { chega(id, JSON.parse(e.data)); } catch (x) { console.error(x); } }; };
  async function atende(pl) { // dono: responde ao pedido de um convidado
    const id = pl.id, a = par.get(id); if (!pl.of?.sdp || a?.n === pl.of.n) return; a?.pc.close(); const pc = novo(), p = { pc, dc: null, n: pl.of.n, desde: performance.now() }; par.set(id, p); pc.ondatachannel = (e) => { p.dc = e.channel; liga(p, id); if (aberto(p)) muda(); };
    try { await pc.setRemoteDescription({ type: 'offer', sdp: pl.of.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await espera(pc); const k = g.pl.findIndex((x) => x.id === id); if (!fim && par.get(id) === p && k > 0) sinal({ t: 'an', para: k, n: p.n, sdp: pc.localDescription.sdp }); } catch (e) { console.error(e); }
  }
  async function chama() { // convidado: pede para entrar
    meu?.pc.close(); const pc = novo(), p = { pc, dc: pc.createDataChannel('jogo', { ordered: false, maxRetransmits: 0 }), n: Math.floor(Math.random() * 1e9), desde: performance.now(), viu: performance.now(), quer: true }; meu = p; tent++; liga(p, 0);
    try { await pc.setLocalDescription(await pc.createOffer()); await espera(pc); if (!fim && meu === p) sinal({ t: 'of', n: p.n, sdp: pc.localDescription.sdp }); } catch (e) { console.error(e); }
  }
  const t = setInterval(() => { if (!g || g.me === 0 || !meu) return; const n = performance.now(), e = meu.pc.connectionState; if (aberto(meu) ? e === 'failed' || e === 'closed' || (g.fase === 'jogo' && n - Math.max(meu.viu, meu.abriu || 0) > 7000) : n - meu.desde > 14000 || e === 'failed') { chama(); muda(); } }, 1000);
  return {
    sala(x) { g = x; if (g.me === 0) { for (const pl of g.pl.slice(1)) atende(pl); for (const [id, p] of par) if (!g.pl.some((q) => q.id === id)) { p.pc.close(); par.delete(id); } } else { if (!meu) chama(); const an = g.pl[g.me].an; if (meu.quer && an?.sdp && an.n === meu.n) { meu.quer = false; meu.pc.setRemoteDescription({ type: 'answer', sdp: an.sdp }).catch(console.error); } } },
    ok: (id) => aberto(id ? par.get(id) : meu), demora: () => tent > 1, manda(o) { if (aberto(meu) && meu.dc.bufferedAmount < 20000) meu.dc.send(JSON.stringify(o)); },
    espalha(f) { for (const [id, p] of par) if (aberto(p) && p.dc.bufferedAmount < 30000) p.dc.send(JSON.stringify(f(id))); }, fecha() { fim = true; clearInterval(t); meu?.pc.close(); for (const p of par.values()) p.pc.close(); par.clear(); },
  };
}
