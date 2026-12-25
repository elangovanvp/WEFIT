// Keeps the app and the caller's voice clips on the phone, so a weak network cannot break the beat.
const SHELL = 'wefit-shell-8', CLIPS = 'wefit-clips-1', PATIENCE = 2500, HOME = new URL('./', self.location).pathname; // the app also runs in a folder of a bigger site
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'icon.svg', 'api/pack/hi', 'api/pack/ta', 'pack/hi.json', 'pack/ta.json',
  ...['app', 'bodies', 'charts', 'coach', 'crew', 'ear', 'engine', 'figure', 'guard', 'label', 'mic-worklet', 'motion', 'pages', 'plan', 'player', 'qr', 'rope', 'say', 'session', 'sim', 'stage', 'store', 'summary', 'text', 'twin', 'ui', 'voice', 'why', 'workout'].map((f) => `js/${f}.js`),
  ...['latn', 'deva', 'taml'].flatMap((s) => [500, 800].map((w) => `fonts/anek-${s}-${w}.woff2`))];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(SHELL);
  await Promise.allSettled(FILES.map((f) => c.add(new Request(f, { cache: 'no-cache' }))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL && k !== CLIPS) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/clips\/\w+\.mp3$/.test(u.pathname)) return e.respondWith(savedFirst(e.request, u.pathname)); // clips never change
  const file = u.pathname.startsWith(HOME) ? u.pathname.slice(HOME.length) : '';
  if (!/^(api|ws)\//.test(file) || file.startsWith('api/pack/')) e.respondWith(newestFirst(e, u.pathname));
});
async function savedFirst(request, key) {
  const c = await caches.open(CLIPS), hit = await c.match(key);
  if (hit) return hit;
  const r = await fetch(request);
  if (r.ok) c.put(key, r.clone());
  return r;
}
/** The newest file if it comes soon, else the saved one. A network that hangs must not hold the app. */
async function newestFirst(e, key) {
  const c = await caches.open(SHELL);
  const fresh = fetch(e.request).then((r) => { if (r.ok) e.waitUntil(c.put(key, r.clone())); return r; });
  const saved = c.match(key);
  const quick = await Promise.race([fresh.catch(() => null), new Promise((ok) => setTimeout(ok, PATIENCE, null))]);
  return quick ?? (await saved) ?? fresh;
}
