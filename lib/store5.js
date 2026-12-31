// Guarda as salas no Redis (Upstash) usando a API REST. Sem dependências.
const env = process.env;
const find = (...ends) => { for (const e of ends) { const k = Object.keys(env).find((n) => n === e || n.endsWith('_' + e)); if (k && env[k]) return env[k]; } };
const url = find('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL');
const token = find('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
const TTL = 60 * 60 * 24 * 7; // a sala some 7 dias depois da última jogada

// Só grava se ninguém gravou antes (evita que duas jogadas simultâneas se atropelem)
const CAS = `local v=redis.call('HGET',KEYS[1],'v') if (v or '0')~=ARGV[1] then return 0 end
redis.call('HSET',KEYS[1],'v',ARGV[2],'s',ARGV[3],'n',ARGV[5]) redis.call('EXPIRE',KEYS[1],ARGV[4]) return 1`;

// Devolve 'igual' se nada mudou e nada aconteceria até agora; senão, a sala inteira. Um comando só por consulta.
const PEEK = `local r=redis.call('HMGET',KEYS[1],'v','n','s') if not r[3] then return false end
if r[1]==ARGV[1] and tonumber(r[2])>tonumber(ARGV[2]) then return 'igual' end return r[3]`;

async function cmd(...args) {
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const j = await r.json();
  if (j.error) throw new Error('Redis: ' + j.error);
  return j.result;
}
const redis = {
  peek: async (id, v, now) => { const s = await cmd('EVAL', PEEK, 1, 'golaco:' + id, String(v), String(now)); return s === 'igual' ? s : s ? JSON.parse(s) : null; },
  get: async (id) => { const s = await cmd('HGET', 'golaco:' + id, 's'); return s ? JSON.parse(s) : null; },
  ler: async (k) => { const s = await cmd('GET', 'golaco:' + k); return s ? JSON.parse(s) : null; }, gravar: async (k, v) => { await cmd('SET', 'golaco:' + k, JSON.stringify(v), 'EX', String(60 * 60 * 24 * 730)); }, // rivalidades: guardadas por 2 anos sem jogo
  put: async (id, old, v, room, n) => (await cmd('EVAL', CAS, 1, 'golaco:' + id, String(old), String(v), JSON.stringify(room), String(TTL), String(n))) === 1,
};

const mem = new Map(); // só para rodar no próprio computador (npm run dev)
const memory = {
  ler: async (k) => (mem.has(k) ? JSON.parse(mem.get(k)) : null), gravar: async (k, v) => { mem.set(k, JSON.stringify(v)); },
  peek: async (id, v, now) => { const m = mem.get(id); return !m ? null : m.v === v && m.n > now ? 'igual' : JSON.parse(m.s); },
  get: async (id) => (mem.has(id) ? JSON.parse(mem.get(id).s) : null),
  put: async (id, old, v, room, n) => { if ((mem.get(id)?.v || 0) !== old) return false; mem.set(id, { v, n, s: JSON.stringify(room) }); return true; },
};
export const store = url && token ? redis : env.FRONTE_LOCAL ? memory : null;
