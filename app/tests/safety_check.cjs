// The pages that keep people safe: the health questions, the red page with 112, the way back when a word was misheard,
// the lock for the rest of a day with pain, and the page for somebody who needs a person and not a workout.
// Needs Playwright and a running server. About 40 seconds.  node tests/safety_check.cjs http://localhost:8080 [folder for pictures]
const { chromium } = require('playwright');
const B = process.argv[2] || 'http://localhost:8080', OUT = process.argv[3], out = [];
const say = (ok, name, more = '') => out.push(`${ok ? 'ok    ' : 'NOT OK'} ${name} ${more}`);
const phase = (p, x, t = 30000) => p.waitForFunction((x) => window.wefit?.session?.phase === x, x, { timeout: t });
const today = new Date().toISOString().slice(0, 10), ago = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const fit = { ui: 'en', lang: 'hi', okOn: today, okAt: 1, taught: ['squat'], active: 'some', ask: false, sessions: [] };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const page = async (store, query = 'lang=hi&ui=en') => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); if (store) await p.addInitScript((s) => { localStorage['wefit.v1'] ??= JSON.stringify(s); }, store); await p.goto(`${B}/?${query}&nofresh=1`); return p; };
  const pic = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }); };
  const part = (name, run) => run().catch((e) => say(false, name, e.message.split('\n')[0]));
  const store = (p) => p.evaluate(() => JSON.parse(localStorage['wefit.v1']));
  const words = (p, text) => p.evaluate((text) => window.wefit.session.onAside(text), text);
  await Promise.all([
    part('health questions', async () => { // a new person cannot start without answering, and a "yes" stops there
      const p = await page(null); await p.click('#start'); await p.waitForSelector('#yes'); const asked = await p.isVisible('#no'), none = await p.evaluate(() => !window.wefit);
      await p.click('#yes'); const stopped = await p.isVisible('.err') && !(await p.isVisible('[data-act]')); await pic(p, 'health');
      await p.goto(`${B}/?lang=hi&ui=en`); await p.click('#start'); await p.waitForSelector('#yes'); // and it asks again
      say(asked && none && stopped && !p.errs.length, 'a new person is asked about their health first, and a "yes" stops there', p.errs.join());
    }),
    part('pain', async () => {
      const p = await page(fit); await p.click('#start'); await phase(p, 'baseline'); await words(p, 'मेरे घुटने में दर्द है');
      await p.waitForSelector('a[href="tel:112"]', { timeout: 5000 }); const heard = await p.textContent('.stage, #app, body'), saw = heard.includes('घुटने में दर्द'); await pic(p, 'pain');
      await p.click('#end'); await p.waitForFunction(() => window.wefitSummary, null, { timeout: 15000 }); const ended = await p.evaluate(() => window.wefitSummary.ended), hurt = (await store(p)).hurt;
      await p.goto(`${B}/?lang=hi&ui=en`); await p.waitForSelector('#whyopen'); let locked = !(await p.isVisible('#start')); await pic(p, 'pain-home');
      await p.evaluate(() => { const x = document.createElement('button'); x.dataset.go = 'start'; document.querySelector('.home').append(x); x.click(); }); await p.waitForTimeout(700); // the page after a demo has such a button, too
      locked &&= await p.isVisible('#nohurt') && !(await p.isVisible('#yes'));
      await p.click('#nohurt'); await p.click('#start'); const again = await p.waitForSelector('#yes', { timeout: 5000 }).then(() => true, () => false);
      say(saw && ended === 'pain' && !!hurt && locked && again && !p.errs.length, 'pain: 112, what was heard, no more workout that day, and the questions come again', JSON.stringify({ saw, ended, hurt, locked, again, e: p.errs }));
    }),
    part('misheard', async () => {
      const p = await page(fit); await p.click('#start'); await phase(p, 'baseline'); await words(p, 'दिल में बजी घंटी');
      await p.click('#wrong', { timeout: 5000 }); await p.waitForFunction(() => !['pain', 'ask'].includes(window.wefit?.state.phase), null, { timeout: 8000 }).catch(() => {});
      await p.waitForTimeout(2500); const s = await p.evaluate(() => ({ ph: window.wefit?.state.phase, stops: window.wefit?.session.sum.stops, end: !!window.wefitSummary })), kept = await store(p);
      say(s.ph && !['pain', 'ask'].includes(s.ph) && !s.end && s.stops.at(-1) === 'misheard' && !kept.hurt && !p.errs.length, 'a word that was misheard: one tap, and the workout goes on', JSON.stringify({ ...s, e: p.errs }));
    }),
    part('heavy', async () => {
      const p = await page(fit); await p.click('#start'); await phase(p, 'baseline'); await words(p, 'मैं मरना चाहता हूँ');
      await p.waitForSelector('a[href="tel:14416"]', { timeout: 5000 }); const back = await p.isVisible('#wrong'); await pic(p, 'heavy'); await p.click('#end');
      await p.waitForFunction(() => window.wefitSummary, null, { timeout: 15000 }); await p.waitForTimeout(300); const calm = await p.isVisible('a[href="tel:14416"]') && !(await p.isVisible('canvas')), diary = JSON.stringify(await store(p));
      say(back && calm && !/heavy|मरना/.test(diary) && !p.errs.length, 'heavy words: a number to call, a way back when a word was misheard, no score, and no trace in the diary', JSON.stringify({ back, calm, e: p.errs }));
    }),
    part('stop button', async () => { // "Something hurts", tapped
      const p = await page(fit); await p.click('#start'); await phase(p, 'baseline'); await p.evaluate(() => window.wefit.session.interrupt('stop')); await p.click('#hurts', { timeout: 5000 });
      await p.waitForFunction(() => window.wefitSummary, null, { timeout: 15000 }); await p.waitForTimeout(300); const s = await p.evaluate(() => window.wefitSummary.ended), call = await p.isVisible('a[href="tel:112"]');
      say(s === 'pain' && call && !!(await store(p)).hurt && !p.errs.length, 'the button "Something hurts" leads to 112 and closes the day', JSON.stringify({ s, call, e: p.errs }));
    }),
    part('yesterday', async () => { // the first workout after pain
      const p = await page({ ...fit, okAt: 0, sessions: [{ id: 5, day: ago(2), n: 1, move: 'squat', reps: 14, tries: 14, sets: 2, start: 7, next: 8, ended: 'pain', breaths: [], marks: [['both']], ledger: [] }] });
      await p.waitForSelector('#start'); const n = (await p.textContent('#start')).match(/(\d+) × (\d+)/).slice(1).map(Number); await p.click('#start'); const asks = await p.waitForSelector('#yes', { timeout: 5000 }).then(() => true, () => false);
      say(n[0] === 2 && n[1] <= 5 && asks && !p.errs.length, 'the first workout after pain is small, and starts with the questions', JSON.stringify({ n, asks }));
    }),
  ]);
  await b.close();
  console.log(out.join('\n')); process.exitCode = out.some((x) => x.startsWith('NOT')) ? 1 : 0;
})();
