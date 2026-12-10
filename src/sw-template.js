/* עוד סיפור — service worker. Generated at build time from src/sw-template.js. */
const VERSION = '__VERSION__';
const BUILD = '__BUILD__';
const CACHE = `odsipur-${VERSION}-${BUILD}`;
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Add one by one with a retry so a single flaky request doesn't fail the whole install.
    await Promise.all(PRECACHE.map(async (url) => {
      for (let i = 0; i < 3; i++) {
        try {
          const res = await fetch(new Request(url, { cache: 'reload' }));
          if (res.ok) { await cache.put(url, res); return; }
        } catch { /* retry */ }
      }
      throw new Error(`precache failed: ${url}`);
    }));
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('odsipur-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function rangeResponse(request, response) {
  const buf = await response.arrayBuffer();
  const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '');
  let start = m && m[1] ? parseInt(m[1], 10) : 0;
  let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
  if (m && !m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
  end = Math.min(end, size - 1);
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/version.json') || url.pathname.endsWith('/sw.js')) return; // always network

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try { return await fetch(req); } catch { return (await cache.match('./')) || Response.error(); }
    }
    let hit = await cache.match(req, { ignoreVary: true });
    if (!hit && url.pathname.includes('/audio/')) hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
    if (hit) {
      return req.headers.has('range') ? rangeResponse(req, hit) : hit;
    }
    try {
      const fresh = await fetch(req.headers.has('range') ? new Request(req.url) : req);
      if (fresh.ok && fresh.status === 200) {
        cache.put(req.url, fresh.clone()).catch(() => {});
        return req.headers.has('range') ? rangeResponse(req, fresh) : fresh;
      }
      return fresh;
    } catch {
      return Response.error();
    }
  })());
});
