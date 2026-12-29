// What happens when things go wrong: a phone call, a missing file, a bad link, no network, a dead page, a friend's voice note.
// Needs Playwright and a running server. About 30 seconds.  node tests/recovery_check.cjs http://localhost:8080
const { chromium } = require('playwright');
const B = process.argv[2] || 'http://localhost:8080', out = [];
const say = (ok, name, more = '') => out.push(`${ok ? 'ok    ' : 'NOT OK'} ${name} ${more}`);
const phase = (p, x, t = 25000) => p.waitForFunction((x) => window.wefit?.state.phase === x, x, { timeout: t });
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const page = async (o = {}) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...o }), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); return p; };
  const demo = `${B}/?act={}&lang=hi&ui=en&nofresh=1`;
  await Promise.all([
    (async () => { // a phone call takes the sound away
      const p = await page(); await p.addInitScript(() => { const A = AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); window.theCtx = this; } }; });
      await p.goto(demo); await p.click('[data-go=demo]'); await phase(p, 'call');
      await p.evaluate(() => window.theCtx.suspend()); await p.waitForTimeout(700);
      const h = await p.textContent('.sheet h2').catch(() => ''), a = await p.evaluate(() => window.wefit.session.sum.tries);
      await p.waitForTimeout(3000); const c = await p.evaluate(() => window.wefit.session.sum.tries);
      await p.click('#shut'); await p.waitForTimeout(600); const open = await p.isVisible('.sheet'); await p.waitForTimeout(7000);
      const d = await p.evaluate(() => ({ t: window.wefit?.session.sum.tries, r: window.wefit?.session.sum.reps, ph: window.wefit?.state.phase, m: window.wefit?.session.sum.missedWhy }));
      say(h === 'Paused' && !open && c - a <= 1 && d.t > c, 'sound taken by a call', JSON.stringify({ h, open, a, c, d, e: p.errs }));
    })(),
    (async () => { // the sound file for the microphone does not arrive
      const p = await page(); await p.addInitScript(() => { AudioWorklet.prototype.addModule = async () => { throw new DOMException('no file', 'AbortError'); }; }); await p.goto(demo); await p.click('[data-go=demo]');
      await p.waitForSelector('.err', { timeout: 15000 }).catch(() => {}); say(await p.isVisible('.err') && await p.isVisible('[data-go=demo]'), 'microphone file missing: back home with a message', (await p.textContent('.err').catch(() => 'no message')));
    })(),
    (async () => { const p = await page(); await p.goto(`${B}/?act=x&lang=hi&ui=en`); await p.click('[data-go=demo]'); await p.waitForSelector('.err', { timeout: 15000 }).catch(() => {}); say(await p.isVisible('.err'), 'broken demo link', p.errs.join()); })(),
    (async () => { // Back while getting ready, then start again
      const p = await page(); await p.goto(demo); await p.click('[data-go=demo]'); await p.click('#off', { timeout: 4000 }).catch(() => {}); const home = await p.waitForSelector('[data-go=demo]', { timeout: 1000 }).then(() => true, () => false); await p.waitForTimeout(6000); // Home is its own module: it arrives a moment after the tap
      const quiet = await p.evaluate(() => !window.wefit); await p.click('[data-go=demo]'); await phase(p, 'call'); say(home && quiet, 'Back while getting ready, then again', JSON.stringify({ home, quiet, e: p.errs }));
    })(),
  ]);
  await (async () => { // offline: opened once, then no network at all
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); await p.goto(`${B}/?lang=hi&ui=en`); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(2500);
    const kept = await p.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).length; return o; });
    await c.setOffline(true); const t0 = Date.now(); await p.reload().catch(() => {}); await p.waitForSelector('[data-go=demo]', { timeout: 8000 }).catch(() => {});
    const fonts = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').length; }).catch(() => 0);
    say(await p.isVisible('[data-go=demo]'), 'opens without network', JSON.stringify({ kept, ms: Date.now() - t0, fonts }));
  })();
  await (async () => { // a friend's voice note: a bad file, a good one, sent on, and deleted
    const p = await page(), pack = await (await fetch(`${B}/api/pack/hi`)).json(), note = { name: 'note.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from(await (await fetch(B + pack.answer.clips.normal)).arrayBuffer()) };
    await p.goto(`${B}/?lang=hi&ui=en#crew`); await p.fill('#name', 'A friend'); await p.check('#agree');
    await p.setInputFiles('#file', { name: 'bad.ogg', mimeType: 'audio/ogg', buffer: Buffer.from('no sound') }); await p.waitForFunction(() => document.querySelector('#msg').textContent.includes('no clear'), null, { timeout: 8000 });
    await p.setInputFiles('#file', note); await p.waitForSelector('[data-play]', { timeout: 8000 }).catch(() => {}); const kept = await p.locator('[data-play]').count();
    await p.click('[data-del]').catch(() => {}); await p.waitForFunction(() => !document.querySelector('[data-play]'), null, { timeout: 4000 }).catch(() => {});
    say(kept === 1 && !(await p.locator('[data-play]').count()) && !p.errs.length, "a friend's voice note is taken in and deleted", p.errs.join());
  })();
  await (async () => { // the page dies after a set, and comes back later
    const p = await page(); await p.goto(`${B}/?lang=hi&ui=en`);
    await p.evaluate(() => { localStorage['wefit.v1'] = JSON.stringify({ okOn: new Date().toISOString().slice(0, 10), ui: 'en', lang: 'hi', sessions: [] }); localStorage['wefit.v1.draft'] = JSON.stringify({ at: Date.now() - 4e5, rec: { id: 77, day: new Date().toISOString().slice(0, 10), n: 1, move: 'squat', reps: 5, sets: 1, ended: 'stopped', breaths: [], marks: [['both', 'both', 'both', 'both', 'both']], next: 5 }, twin: null, usual: null }); });
    await p.reload(); const n = await p.evaluate(() => JSON.parse(localStorage['wefit.v1']).sessions.length); await p.goto('about:blank'); await p.goto(`${B}/?lang=hi&ui=en#rope`); say(n === 1 && /5/.test(await p.textContent('h1')), 'a cut-off workout is found again', await p.textContent('h1'));
  })();
  console.log(out.join('\n')); await b.close(); process.exitCode = out.some((x) => x.startsWith('NOT')) ? 1 : 0;
})();
