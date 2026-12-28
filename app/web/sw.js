// Keeps the app and the caller's voice clips on the phone, so a weak network cannot break the beat.
const SHELL = 'wefit-shell-10', CLIPS = 'wefit-clips-1', PATIENCE = 2500, HOME = new URL('./', self.location).pathname; // the app also runs in a folder of a bigger site
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'icon.svg', 'api/pack/hi', 'api/pack/ta', 'pack/hi.json', 'pack/ta.json',
  ...['app', 'bodies', 'charts', 'coach', 'crew', 'ear', 'engine', 'figure', 'guard', 'label', 'mic-worklet', 'motion', 'pages', 'plan', 'player', 'qr', 'rope', 'say', 'session', 'sim', 'stage', 'store', 'summary', 'text', 'twin', 'ui', 'voice', 'why', 'workout'].map((f) => `js/${f}.js`),
  ...['latn', 'deva', 'taml'].flatMap((s) => [500, 800].map((w) => `fonts/anek-${s}-${w}.woff2`))];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(SHELL);
  await Promise.allSettled(FILES.map((f) => c.add(new Request(f, { cache: 'no-cache' }))));
  // Only the static manifests describe audio that already ships with the app.
  // The live pack can also point at voices that would cost money to generate.
  await Promise.allSettled(['hi', 'ta'].map((lang) => keepDemo(c, lang)));
  await self.skipWaiting();
})()));

async function keepDemo(shell, lang) {
  const manifest = await shell.match('pack/' + lang + '.json');
  if (!manifest) return;
  const p = await manifest.json(), clips = await caches.open(CLIPS);
  // The simulated person needs these two recordings even when the caller falls back to the drum.
  const urls = [p.answer.clips.normal, p.refrain.clips.normal];
  if (!self.navigator.connection?.saveData) {
    urls.push(...[...p.calls, ...p.ladder].map((line) => line.clips.normal));
    for (const key of ['start_squat', 'start_chair', 'repeat', 'breath', 'rest', 'rest_try', 'go', 'easier', 'harder', 'done']) {
      urls.push(p.say[key]?.url);
    }
  }
  // Limit concurrent downloads so they leave room for the first workout.
  const todo = [...new Set(urls.filter((u) => /^\.\.\/clips\/[0-9a-f]{16}\.mp3$/.test(u)))];
  async function save() {
    while (todo.length) {
      const url = new URL(todo.shift(), self.location).pathname;
      if (!await clips.match(url)) await clips.add(url).catch(() => {}); // one missing recording need not block the others
    }
  }
  await Promise.all([save(), save()]);
}

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^wefit-shell-\d+$/.test(k) && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/clips\/\w+\.mp3$/.test(u.pathname)) return e.respondWith(savedFirst(e, u.pathname)); // clips never change
  const file = u.pathname.startsWith(HOME) ? u.pathname.slice(HOME.length) : '';
  if (!/^(api|ws)\//.test(file) || file.startsWith('api/pack/')) e.respondWith(newestFirst(e, u.pathname));
});
async function savedFirst(e, key) {
  const c = await caches.open(CLIPS), hit = await c.match(key);
  if (hit) return hit;
  const r = await fetch(e.request);
  if (r.ok) e.waitUntil(c.put(key, r.clone()));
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
