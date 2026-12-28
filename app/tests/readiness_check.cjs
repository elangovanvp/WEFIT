// After one online visit, can the demo count offline? Does Back cancel a late microphone?
// Run against the app or its static web/ folder. The microphone is simulated.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = (process.argv[2] || 'http://localhost:8080').replace(/\/?$/, '/');
const phone = { viewport: { width: 390, height: 844 } };
async function offline(browser) {
  const c = await browser.newContext(phone), p = await c.newPage();
  try {
    await p.goto(base + '?act={}'); // no service worker yet
    await p.evaluate(async () => { await caches.open('another-app'); await caches.open('wefit-shell-0'); });
    await p.goto(base + '?lang=hi&ui=en');
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 60000 });
    const saved = await p.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async k => [k, (await (await caches.open(k)).keys()).length]))));
    assert.ok('another-app' in saved && !('wefit-shell-0' in saved), 'only obsolete WEFIT shell caches should be removed');
    await c.setOffline(true);
    await Promise.all(['hi', 'ta'].map(async (lang) => {
      const tab = await c.newPage();
      await tab.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { window.asked = true; throw Error('demo asked for a microphone'); }; });
      await tab.goto(base + '?lang=' + lang + '&ui=en');
      await tab.click('[data-go=demo]');
      await tab.waitForFunction(() => document.querySelector('.err') || window.wefit?.session.sum.reps > 0, null, { timeout: 35000 });
      const seen = await tab.evaluate(() => ({ error: document.querySelector('.err')?.textContent, mic: !!window.asked, rep: window.wefit?.session.sum.reps, voice: window.wefit?.coach.pack.lang }));
      assert.ok(!seen.error && !seen.mic && seen.rep >= 1 && seen.voice === lang, JSON.stringify(seen));
      console.log('ok     offline ' + lang + ' demo counted a rep after one online visit without requesting a mic');
      await tab.close();
    }));
  } finally { await c.close(); }
}

async function erase(browser) {
  const c = await browser.newContext({ ...phone, serviceWorkers: 'block' });
  const a = await c.newPage(), b = await c.newPage();
  try {
    await a.goto(base + '?ui=en#settings');
    await a.evaluate(async () => {
      const { blank, clips, draft, save } = await import('./js/store.js');
      const record = { day: '2026-12-25', move: 'chair', id: 1, reps: 8, start: 4, next: 4, marks: [['both']] };
      save({ ...blank(), sessions: [record] });
      draft.put({ rec: { ...record, id: 2 } });
      await clips.add({ name: 'Test', pcm: new Float32Array([0]) });
    });
    await a.reload();
    await b.goto(base + '?ui=en#rope'); await b.waitForSelector('.log li');
    const refreshed = b.waitForEvent('load', { timeout: 6500 });
    await a.click('#wipe'); await a.click('#wipe');
    await refreshed;
    await b.waitForSelector('[data-go=home]');
    assert.equal(await b.locator('.log li').count(), 0);
    await b.click('[data-go=home]'); await b.locator('input[name=lang][value=ta]').check({ force: true });
    const result = await b.evaluate(async () => {
      const { clips, load } = await import('./js/store.js');
      return [load().lang, load().sessions.length, localStorage.getItem('wefit.v1.draft'), (await clips.all()).length];
    });
    assert.deepEqual(result, ['ta', 0, null, 0]);
    console.log('ok     deleting history clears the draft, voices and a second tab');
  } finally { await c.close(); }
}

async function cancel(browser, useHistory, crew = false) {
  const c = await browser.newContext({ ...phone, serviceWorkers: 'block' }), p = await c.newPage();
  const sockets = [];
  p.on('websocket', w => sockets.push(w.url()));
  try {
    await p.addInitScript(() => {
      const local = new Date();
      const day = new Date(local - local.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      localStorage['wefit.v1'] = JSON.stringify({ ui: 'en', lang: 'hi', taught: ['squat'], okOn: day, sessions: [] });
      navigator.mediaDevices.getUserMedia = () => new Promise(resolve => {
        const stream = new AudioContext().createMediaStreamDestination().stream;
        window.track = stream.getAudioTracks()[0];
        window.grant = () => resolve(stream);
      });
    });
    await p.goto(base + '?lang=hi&ui=en&nofresh=1');
    if (crew) {
      await p.click('[data-go=crew]'); await p.fill('#name', 'Test');
      await p.check('#agree'); await p.click('#rec');
    } else await p.click('#start');
    await p.waitForFunction(() => !!window.grant);
    if (useHistory) await p.goBack(); else await p.click('#off');
    await p.waitForSelector('[data-go=demo]');
    await p.evaluate(() => window.grant());
    await p.waitForFunction(() => window.track.readyState === 'ended' || window.wefit, null, { timeout: 5500 }).catch(() => {});
    const state = await p.evaluate(() => [window.track.readyState, !!document.querySelector('[data-go=demo]'), !!window.wefit]);
    assert.deepEqual([...state, sockets.length], ['ended', true, false, 0]);
    console.log('ok     ' + (crew ? 'Crew ' : '') + (useHistory ? 'browser Back' : 'screen Back') + ' releases late microphone permission');
  } finally { await c.close(); }
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    for (const task of [() => erase(browser), () => cancel(browser, true, true), () => cancel(browser, true), () => cancel(browser, false), () => offline(browser)]) {
      try { await task(); } catch (err) { console.error('NOT OK', err); process.exitCode = 1; }
    }
  } finally { await browser.close(); }
})();
