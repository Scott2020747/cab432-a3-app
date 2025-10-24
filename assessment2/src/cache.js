import NodeCache from 'node-cache';

const ttl = Number(process.env.CACHE_TTL_SECONDS || 60);
const memcachedEndpoint = process.env.MEMCACHED_ENDPOINT || '';

// simple pluggable interface
let impl;
let mode = 'local';
const local = new NodeCache({ stdTTL: ttl, checkperiod: ttl * 0.2 });

if (memcachedEndpoint) {
  try {
    const Memcached = (await import('memjs')).default;
    const client = Memcached.Client.create(memcachedEndpoint);
    impl = {
      async get(k) {
        const { value } = await client.get(k);
        return value ? JSON.parse(value.toString('utf-8')) : null;
      },
      async set(k, v, seconds = ttl) {
        await client.set(k, Buffer.from(JSON.stringify(v)), { expires: seconds });
      }
    };
    mode = 'memcached';
  } catch (e) {
    console.log('[Cache] memcached unavailable, falling back to local. Reason:', e?.message || e);
  }
}

if (!impl) {
  impl = {
    async get(k) { return local.get(k) || null; },
    async set(k, v, seconds = ttl) { local.set(k, v, seconds); }
  };
}

export const cache = impl;
export const cacheMode = mode;
