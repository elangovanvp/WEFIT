// Runs whole workouts in a hidden browser against the real server. Needs Playwright (npm i playwright).
//
//   node tests/browser_check.cjs http://localhost:8080 [folder for pictures] [names...]
//
// "demo" checks use the app's own demo. "real" checks take the path of a real user: a robot answers
// through the microphone and moves through the phone's motion sensor, and the app cannot tell.
const { chromium } = require('playwright');
const fs = require('fs');

const [, , BASE = 'http://localhost:8080', OUT = '', ...ONLY] = process.argv;
const PHONE = { width: 390, height: 844 };

/** Lives in the page. It hears nothing special: it only reads the phase that a person would see. */
function robot(plan) {
  if (sessionStorage.robotOff) return;
  let ctx, out, y = 0, v = 0, move = null, tries = 0;
  const clip = {}, load = async (u) => (clip[u] ??= await ctx.decodeAudioData(await (await fetch(u)).arrayBuffer()));
  const start = () => { ctx ??= new AudioContext(); out ??= ctx.createMediaStreamDestination(); ctx.resume(); return out.stream; };
  navigator.mediaDevices.getUserMedia = async () => { window.askedMic = true; return start(); };
  const say = async (u, times = 1, wait = 0.35) => { start(); const b = await load(u); let at = ctx.currentTime + wait; for (let i = 0; i < times; i++) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(out); s.start(at); at += b.duration - 0.25; } };
  let ready = 0, riseAt = 0; // a body finishes going down before it can rise
  const go = (depth, ms, wait) => { const at = Math.max(performance.now() + wait, ready); ready = at + ms + 120; if (depth === 0) riseAt = at; setTimeout(() => { move = { from: y, to: depth, t0: performance.now(), ms }; }, at - performance.now()); };
  setInterval(() => { // position first, then the push a real sensor would feel
    const t = performance.now(); let a = 0;
    if (move) { const w = move.ms / 1000, p = (t - move.t0) / move.ms; if (p >= 1) { y = move.to; move = null; } else a = ((move.to - move.from) * Math.PI ** 2 * Math.cos(Math.PI * p)) / (2 * w * w); }
    const n = () => (Math.random() - 0.5) * 0.2;
    if (!plan.noMotion) dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: n(), y: (9.81 + a) * 0.95 + n(), z: (9.81 + a) * 0.31 + n() }, interval: 16 }));
  }, 16);
  let pack, last = '';
  setInterval(async () => {
    const w = window.wefit, ph = w?.state.phase, key = ph + w?.state.rep + w?.state.say;
    if (!ph || key === last) return;
    last = key;
    pack ??= await (await fetch(`/api/pack/${plan.lang}`)).json();
    if (ph === 'call') { tries++; if (tries !== plan.lazy) go(-0.38, plan.down ?? 900, 250); }
    if (ph === 'answer') { if (tries !== plan.lazy) go(0, plan.up ?? 850, 300); if (!plan.quiet && tries !== plan.mute) say(pack.answer.clips.normal, 1, Math.max(0.35, (riseAt - performance.now()) / 1000 + 0.05)); } // people shout as they rise
    if (['try', 'warm-answer'].includes(ph) && !plan.quiet) say(pack.answer.clips.normal);
    if (ph === 'breathing') say(pack.refrain.clips.normal, w.state.set ? (plan.breath ?? 4) : 6);
    if (ph === 'repeat') { const l = [...pack.ladder].find((x) => x.text === w.state.say); if (l) say(l.clips.normal); }
  }, 60);
}

const past = (more) => ({ okOn: new Date().toISOString().slice(0, 10), ui: 'en', taught: ['squat'], sessions: [{ id: 1, day: new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10), n: 1, move: 'squat', reps: 8, sets: 2, next: 4, ended: 'done', breaths: [], marks: [] }], ...more });
const saved = (s, m) => m.sessions.length === 2 && m.sessions[1].reps === s.reps && JSON.stringify(m.twin ?? null).length > 100 && !!m.usual; // what the phone knows about you after the workout
const CHECKS = {
  'demo-hi': { query: 'lang=hi&ui=en', click: 'demo', want: (s) => s.ended === 'done' && s.reps === s.tries - 1 && s.missedWhy['no-move'] === 1 && s.breaths.length === 2 },
  'demo-ta': { query: 'lang=ta&ui=ta&move=chair', click: 'demo', want: (s) => s.ended === 'done' && s.reps === s.tries - 1 },
  'real-hi': { robot: { lang: 'hi', lazy: 2, mute: 3 }, store: past({ lang: 'hi' }), query: 'lang=hi', click: 'start', want: (s, page, m) => s.ended === 'done' && s.missedWhy['no-move'] === 1 && s.missedWhy['no-voice'] === 1 && s.reps === s.tries - 2 && saved(s, m) && s.marks[0].length === 4 },
  'real-slow-ta': { robot: { lang: 'ta', down: 2300, up: 1800 }, store: past({ lang: 'ta' }), query: 'lang=ta', click: 'start', want: (s) => s.ended === 'done' && s.reps >= s.tries - 1 },
  'sore-hi': { robot: { lang: 'hi' }, store: past({ lang: 'hi', okAt: Date.now(), move: 'chair', taught: ['chair'], sessions: [5, 2].map((d, i) => ({ id: i + 1, day: new Date(Date.now() - d * 864e5).toISOString().slice(0, 10), n: i + 1, move: 'chair', reps: 6, tries: 6, sets: 2, start: 3, next: 3, ended: 'done', breaths: [{ set: 1, share: 0.32 }], marks: [] })) }), query: 'lang=hi&move=chair', tap: '[data-legs=sore]', click: 'start', want: (s) => s.ended === 'done' && s.sets === 2 && s.tries <= 6 && s.tries >= 4 }, // the weakest on their worst day: small, and never a crash
  'quiet-hi': { robot: { lang: 'hi', quiet: true }, store: past({ lang: 'hi', quiet: true }), query: 'lang=hi', click: 'start', want: (s, page) => s.ended === 'done' && s.reps >= s.tries - 1 && !page.askedMic && !s.breaths.length && !page.sent.length }, // "nothing leaves your phone"
  'voice-only-hi': { robot: { lang: 'hi', noMotion: true }, store: past({ lang: 'hi' }), query: 'lang=hi', click: 'start', want: (s) => s.ended === 'done' && s.reps === s.tries && s.voiceOnly === s.reps },
};

/**
 * How much of a word's box changes when the word is taken away. A word can stand in the page and still be hidden
 * under something, or be the colour of what is behind it. Either way, taking it away then changes nothing.
 */
async function inkShare(page, sel) {
  const word = page.locator(sel), clip = await word.boundingBox(); if (!clip) return 0;
  const shot = async () => (await page.screenshot({ clip })).toString('base64');
  const with_ = await shot(); await word.evaluate((el) => { el.style.visibility = 'hidden'; });
  const without = await shot(); await word.evaluate((el) => { el.style.visibility = ''; });
  return page.evaluate(async (pngs) => {
    const [a, b] = await Promise.all(pngs.map(async (png) => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' })), g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; }));
    let n = 0; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 90) n++; // a change the eye would see
    return n / (a.length / 4);
  }, [with_, without]);
}

async function check(browser, name, c) {
  const context = await browser.newContext({ viewport: PHONE }), page = await context.newPage(), errors = [], sent = [], from = Date.now();
  page.on('pageerror', (e) => errors.push(e.message)); page.on('request', (r) => { if (r.method() !== 'GET' || r.url().includes('/api/fresh')) sent.push(r.url()); }); page.on('websocket', (w) => sent.push(w.url()));
  await page.addInitScript(() => { window.rawNames = []; const look = () => { for (let n, w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); (n = w.nextNode());) if (/^[a-z_]+\.[a-z][\w-]*$/.test(n.data.trim())) window.rawNames.push(n.data.trim()); }; addEventListener('DOMContentLoaded', () => new MutationObserver(look).observe(document.body, { childList: true, subtree: true, characterData: true })); }); // "cue.rest" on a screen means a missing text
  if (c.robot) await page.addInitScript(robot, c.robot);
  if (c.store) await page.addInitScript((s) => { if (!localStorage['wefit.v1']) localStorage['wefit.v1'] = JSON.stringify(s); }, c.store);
  await page.goto(`${BASE}/?${c.query}${c.robot?.quiet ? '' : '&nofresh=1'}`); // quiet mode must not even ask for new lines
  if (c.click === 'demo') await page.evaluate(async () => {
    const { clips, draft } = await import('./js/store.js');
    const lang = new URLSearchParams(location.search).get('lang');
    await clips.add({ lang, name: 'Private', pcm: new Float32Array(1600) });
    draft.put({ rec: { id: 77 } }); // another tab is working out
  });
  if (c.tap) await page.click(c.tap);
  await page.click(`[data-go=${c.click}]`);
  const seen = [];
  let s = null, ink = null;
  while (Date.now() - from < 270000 && !s) {
    const now = await page.evaluate(() => (window.wefitSummary ? { end: window.wefitSummary, page: { askedMic: !!window.askedMic } } : { phase: window.wefit?.state.phase, why: window.wefit?.state.why }));
    if (now.end) { s = now; break; }
    if (now.phase && now.phase !== seen.at(-1)) { seen.push(now.phase); if (OUT && seen.filter((x) => x === now.phase).length === 1) await page.screenshot({ path: `${OUT}/${name}-${String(seen.length).padStart(2, '0')}-${now.phase}.png` }).catch(() => {}); }
    if (now.phase === 'answer' && ink === null && c.click === 'demo') {
      if (await page.evaluate(() => window.wefit.coach.crew.voices.length)) errors.push('demo loaded a private voice');
      await page.waitForTimeout(350); ink = await inkShare(page, '#down .band .word');
      if (ink < 0.08) errors.push(`the word to shout cannot be seen (${(ink * 100).toFixed(1)}% of its box)`);
    }
    await page.waitForTimeout(150);
  }
  if (OUT && s) { await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}/${name}-end.png`, fullPage: true }); }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth).catch(() => 0); if (wide > 1) errors.push(`the page is ${wide} px too wide`);
  const raw = await page.evaluate(() => [...new Set(window.rawNames)]).catch(() => []); if (raw.length) errors.push(`texts without words: ${raw}`);
  if (s) { await page.waitForTimeout(1000); s.page.sent = sent; }
  const mem = await page.evaluate(() => JSON.parse(localStorage['wefit.v1'] ?? '{}')).catch(() => ({}));
  if (c.click === 'demo') {
    if (mem.sessions?.length || mem.twin) errors.push('demo changed private history');
    if (await page.evaluate(() => JSON.parse(localStorage['wefit.v1.draft'] || 'null')?.rec?.id !== 77)) errors.push('demo lost a workout draft');
    if (ink === null) errors.push('no visible answer in demo');
  }
  const ok = !!s && c.want(s.end, s.page, mem) && !errors.length;
  console.log(`${ok ? 'ok    ' : 'NOT OK'} ${name}  ${((Date.now() - from) / 1000).toFixed(0)} s  ${s ? JSON.stringify({ reps: s.end.reps, tries: s.end.tries, missed: s.end.missedWhy, ended: s.end.ended, shares: s.end.breaths.map((b) => +b.share.toFixed(2)), rests: s.end.rests, marks: s.end.marks.map((m) => m.join(' ')), next: s.end.next }) : `stuck after ${seen.slice(-4).join(' > ')}`}${errors.length ? ` ERRORS ${errors.join('; ')}` : ''}`);
  await context.close();
  return ok;
}

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const names = ONLY.length ? ONLY : Object.keys(CHECKS), results = [];
  const n3 = +process.env.AT_ONCE || 3; // three at a time, so the timing stays honest. A quick computer can take more: AT_ONCE=6
  for (let i = 0; i < names.length; i += n3) results.push(...await Promise.all(names.slice(i, i + n3).map((n) => check(browser, n, CHECKS[n]))));
  await browser.close();
  process.exitCode = results.every(Boolean) ? 0 : 1;
})();
