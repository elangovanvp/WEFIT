// Keeps the app and the caller's voice clips on the phone, so a weak network cannot break the beat.
const SHELL = 'wefit-shell-11', CLIPS = 'wefit-clips-1', PATIENCE = 2500, HOME = new URL('./', self.location).pathname; // the app also runs in a folder of a bigger site
const FILES = ['./', 'style.css', 'ui.css', 'css/companion.css', 'css/demo.css', 'css/food.css', 'css/onboard.css', 'css/progress.css', 'css/sleep.css', 'css/talk.css', 'css/today.css', 'css/train.css', 'manifest.webmanifest', 'icon.svg', 'api/pack/hi', 'api/pack/ta', 'pack/hi.json', 'pack/ta.json',
  ...['app', 'bodies', 'call-card', 'charts', 'coach', 'crew', 'data/exercises', 'data/foods', 'daybook', 'dishes', 'ear', 'engine', 'figure', 'fx', 'guard', 'insights', 'intent', 'label', 'mic-worklet', 'motion', 'nutrition', 'pages', 'plan', 'planner', 'player', 'qr', 'reminders', 'rope', 'say', 'screens/food', 'screens/onboard', 'screens/progress', 'screens/sleep', 'screens/talk', 'screens/today', 'screens/train', 'session', 'shell', 'sim', 'speak', 'stage', 'store', 'summary', 'text', 'training', 'twin', 'ui', 'voice', 'why', 'words', 'workout'].map((f) => `js/${f}.js`),
  ...['latn', 'deva', 'taml'].flatMap((s) => [500, 800].map((w) => `fonts/anek-${s}-${w}.woff2`))];
// The 3D files and dish pictures are large. With Data Saver on they wait until a screen asks for them, and are kept from then on.
const DEPTH = ['vendor/three.core.js', 'vendor/three.module.js',
  ...['three/companion', 'three/companion-face', 'three/companion-model', 'three/companion-portrait', 'three/companion-rig', 'three/demo', 'three/demo-body', 'three/demo-moves', 'three/demo-rig', 'three/demo-set', 'three/stage3d'].map((f) => `js/${f}.js`),
  ...['dishes/almonds-bare', 'dishes/almonds-portrait', 'dishes/aloo-gobi-bare', 'dishes/aloo-gobi-portrait', 'dishes/aloo-paratha-bare', 'dishes/aloo-paratha-portrait', 'dishes/aloo-sabzi-bare', 'dishes/aloo-sabzi-portrait', 'dishes/apple-bare', 'dishes/apple-portrait', 'dishes/avial-bare', 'dishes/avial-portrait', 'dishes/banana-bare', 'dishes/banana-portrait', 'dishes/bhindi-bare', 'dishes/bhindi-portrait', 'dishes/boiled-egg-bare', 'dishes/boiled-egg-portrait', 'dishes/bread-bare', 'dishes/bread-portrait', 'dishes/brown-rice-bare', 'dishes/brown-rice-portrait', 'dishes/buttermilk-bare', 'dishes/buttermilk-portrait', 'dishes/cabbage-poriyal-bare', 'dishes/cabbage-poriyal-portrait', 'dishes/chai-bare', 'dishes/chai-portrait', 'dishes/chicken-biryani-bare', 'dishes/chicken-biryani-portrait', 'dishes/chicken-curry-bare', 'dishes/chicken-curry-portrait', 'dishes/chilla-bare', 'dishes/chilla-portrait', 'dishes/chole-bare', 'dishes/chole-portrait', 'dishes/coconut-chutney-bare', 'dishes/coconut-chutney-portrait', 'dishes/coffee-bare', 'dishes/coffee-portrait', 'dishes/curd-bare', 'dishes/curd-portrait', 'dishes/curd-rice-bare', 'dishes/curd-rice-portrait', 'dishes/dal-bare', 'dishes/dal-portrait', 'dishes/dates-bare', 'dishes/dates-portrait', 'dishes/dosa-bare', 'dishes/dosa-portrait', 'dishes/egg-bhurji-bare', 'dishes/egg-bhurji-portrait', 'dishes/egg-curry-bare', 'dishes/egg-curry-portrait', 'dishes/fish-curry-bare', 'dishes/fish-curry-portrait', 'dishes/fish-fry-bare', 'dishes/fish-fry-portrait', 'dishes/ghee-bare', 'dishes/ghee-portrait', 'dishes/grilled-chicken-bare', 'dishes/grilled-chicken-portrait', 'dishes/guava-bare', 'dishes/guava-portrait', 'dishes/idli-bare', 'dishes/idli-portrait', 'dishes/jeera-rice-bare', 'dishes/jeera-rice-portrait', 'dishes/kala-chana-bare', 'dishes/kala-chana-portrait', 'dishes/khichdi-bare', 'dishes/khichdi-portrait', 'dishes/lassi-bare', 'dishes/lassi-portrait', 'dishes/lemon-rice-bare', 'dishes/lemon-rice-portrait', 'dishes/mango-bare', 'dishes/mango-portrait', 'dishes/masala-dosa-bare', 'dishes/masala-dosa-portrait', 'dishes/milk-bare', 'dishes/milk-portrait', 'dishes/mint-chutney-bare', 'dishes/mint-chutney-portrait', 'dishes/mixed-sabzi-bare', 'dishes/mixed-sabzi-portrait', 'dishes/mutton-curry-bare', 'dishes/mutton-curry-portrait', 'dishes/oats-bare', 'dishes/oats-portrait', 'dishes/omelette-bare', 'dishes/omelette-portrait', 'dishes/orange-bare', 'dishes/orange-portrait', 'dishes/palak-paneer-bare', 'dishes/palak-paneer-portrait', 'dishes/paneer-bare', 'dishes/paneer-curry-bare', 'dishes/paneer-curry-portrait', 'dishes/paneer-portrait', 'dishes/papaya-bare', 'dishes/papaya-portrait', 'dishes/paratha-bare', 'dishes/paratha-portrait', 'dishes/peanuts-bare', 'dishes/peanuts-portrait', 'dishes/pesarattu-bare', 'dishes/pesarattu-portrait', 'dishes/poha-bare', 'dishes/poha-portrait', 'dishes/pongal-bare', 'dishes/pongal-portrait', 'dishes/pulao-bare', 'dishes/pulao-portrait', 'dishes/puri-bare', 'dishes/puri-portrait', 'dishes/rajma-bare', 'dishes/rajma-portrait', 'dishes/rasam-bare', 'dishes/rasam-portrait', 'dishes/rice-bare', 'dishes/rice-portrait', 'dishes/roasted-chana-bare', 'dishes/roasted-chana-portrait', 'dishes/roti-bare', 'dishes/roti-portrait', 'dishes/salad-bare', 'dishes/salad-portrait', 'dishes/sambar-bare', 'dishes/sambar-portrait', 'dishes/soya-curry-bare', 'dishes/soya-curry-portrait', 'dishes/sprouts-bare', 'dishes/sprouts-portrait', 'dishes/thali', 'dishes/thali-light', 'dishes/tofu-bare', 'dishes/tofu-portrait', 'dishes/tomato-chutney-bare', 'dishes/tomato-chutney-portrait', 'dishes/upma-bare', 'dishes/upma-portrait', 'dishes/uttapam-bare', 'dishes/uttapam-portrait', 'dishes/vada-bare', 'dishes/vada-portrait', 'dishes/veg-biryani-bare', 'dishes/veg-biryani-portrait', 'moves/back-extension', 'moves/back-extension-poster', 'moves/band-row', 'moves/band-row-poster', 'moves/bird-dog', 'moves/bird-dog-poster', 'moves/bottle-press', 'moves/bottle-press-poster', 'moves/bottle-row', 'moves/bottle-row-poster', 'moves/calf-raise', 'moves/calf-raise-poster', 'moves/cat-cow', 'moves/cat-cow-poster', 'moves/chair', 'moves/chair-poster', 'moves/dead-bug', 'moves/dead-bug-poster', 'moves/front-plank', 'moves/front-plank-poster', 'moves/glute-bridge', 'moves/glute-bridge-poster', 'moves/hip-hinge', 'moves/hip-hinge-poster', 'moves/incline-pushup', 'moves/incline-pushup-poster', 'moves/march', 'moves/march-poster', 'moves/pushup', 'moves/pushup-poster', 'moves/reverse-lunge', 'moves/reverse-lunge-poster', 'moves/seated', 'moves/seated-poster', 'moves/side-plank', 'moves/side-plank-poster', 'moves/split', 'moves/split-poster', 'moves/squat', 'moves/squat-poster', 'moves/step-jack', 'moves/step-jack-poster', 'moves/wall-pushup', 'moves/wall-pushup-poster'].map((f) => `img/${f}.webp`)];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(SHELL);
  await Promise.allSettled([...FILES, ...(self.navigator.connection?.saveData ? [] : DEPTH)].map((f) => c.add(new Request(f, { cache: 'no-cache' }))));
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
