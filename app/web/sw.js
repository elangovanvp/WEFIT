// Keeps the app and the caller's voice clips on the phone, so a weak network cannot break the beat.
const SHELL = 'wefit-shell-1', CLIPS = 'wefit-clips-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL && k !== CLIPS) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/ws/')) return;
  if (u.pathname.startsWith('/clips/')) { // clips never change, so the saved copy is always right
    e.respondWith((async () => {
      const c = await caches.open(CLIPS), hit = await c.match(u.pathname);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) c.put(u.pathname, r.clone());
      return r;
    })());
  } else if (!u.pathname.startsWith('/api/') || u.pathname.startsWith('/api/pack/')) { // newest first, saved copy if offline
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      try {
        const r = await fetch(e.request);
        if (r.ok) c.put(u.pathname, r.clone());
        return r;
      } catch { return (await c.match(u.pathname)) || Response.error(); }
    })());
  }
});
