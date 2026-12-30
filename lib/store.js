// Guarda as salas no Redis (Upstash) usando a API REST. Sem dependências.
const env = process.env;
const find = (...ends) => { for (const e of ends) { const k = Object.keys(env).find((n) => n === e || n.endsWith('_' + e)); if (k && env[k]) return env[k]; } };
const url = find('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL');
const token = find('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
const TTL = 60 * 60 * 24 * 7; // a sala some 7 dias depois da última jogada

// Só grava se ninguém gravou antes (evita que duas jogadas simultâneas se atropelem)
const CAS = `local v=redis.call('HGET',KEYS[1],'v') if (v or '0')~=ARGV[1] then return 0 end
redis.call('HSET',KEYS[1],'v',ARGV[2],'s',ARGV[3]) redis.call('EXPIRE',KEYS[1],ARGV[4]) return 1`;

async function cmd(...args) {
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const j = await r.json();
  if (j.error) throw new Error('Redis: ' + j.error);
  return j.result;
}
const redis = {
  version: async (id) => Number((await cmd('HGET', 'fronte:' + id, 'v')) || 0),
  get: async (id) => { const s = await cmd('HGET', 'fronte:' + id, 's'); return s ? JSON.parse(s) : null; },
  put: async (id, old, v, room) => (await cmd('EVAL', CAS, 1, 'fronte:' + id, String(old), String(v), JSON.stringify(room), String(TTL))) === 1,
};

const mem = new Map(); // só para rodar no próprio computador (npm run dev)
const memory = {
  version: async (id) => mem.get(id)?.v || 0,
  get: async (id) => (mem.has(id) ? JSON.parse(mem.get(id).s) : null),
  put: async (id, old, v, room) => { if ((mem.get(id)?.v || 0) !== old) return false; mem.set(id, { v, s: JSON.stringify(room) }); return true; },
};
export const store = url && token ? redis : env.FRONTE_LOCAL ? memory : null;
