// Which screen is open, and the questions before the first workout. The screens themselves (screens/*.js),
// the workout (workout.js) and the older pages (pages.js) are loaded when they are wanted.
import { openingOn, seeDoctor } from './why.js';
import { dayOf, daysSince, draft, historyCleared, load, save } from './store.js';
import { phoneUi, setUi, t } from './text.js';
import { $, LANGS, NAVY, app, calm, canFeel, drawMast, esc, mast, screen } from './ui.js';
import { initShell, route } from './shell.js';
import { swap } from './fx.js';

export const me = load();
export const url = new URLSearchParams(location.search);
if (LANGS[url.get('lang')]) me.lang = url.get('lang');
me.lang ??= phoneUi() === 'ta' ? 'ta' : 'hi';
setUi(url.get('ui') ?? me.ui ?? phoneUi());
export const keep = () => save(me);
const packs = {};

export async function getPack(lang) {
  if (packs[lang]) return packs[lang];
  for (const from of [`api/pack/${lang}`, `pack/${lang}.json`]) { // the second one is a plain file, for a page without our server
    const r = await fetch(from).catch(() => null);
    if (r?.ok) return (packs[lang] = await r.json());
  }
  throw new Error('pack');
}
export const nextOpening = () => openingOn({ twin: me.twin, move: me.move, past: me.sessions, active: me.active, gentle: me.gentle, sore: me.sore === dayOf(), hurt: me.hurt === dayOf() });

// ---------- going from screen to screen ----------
let tidy = null; // stops whatever the open screen was drawing
let turn = 0; // which screen we are on, so a page that loads late never opens over another one
export const now = { live: null }; // the running workout, for the back button and for tests
const page = (name) => async () => {
  const my = turn;
  try { const p = await import('./pages.js'); if (my !== turn) return; const end = p[name](); tidy = typeof end === 'function' ? end : null; } catch (e) { console.error(e); if (my === turn) go('home', { error: t('pack_no'), back: true }); }
};
const SCREENS = { home: 'today', train: 'train', exercise: 'train', food: 'food', sleep: 'sleep', progress: 'progress', talk: 'talk', onboard: 'onboard' };
/** A screen module has `mount({ param, error })`, which draws at once and returns what tidies up. */
const module = (name) => async ({ param, error }) => {
  const my = turn;
  try {
    const m = await import(`./screens/${SCREENS[name]}.js`);
    if (my !== turn) return;
    route(name);
    await swap(() => { if (my === turn) tidy = m.mount({ param, error, name }) ?? null; });
  } catch (e) {
    console.error(e);
    if (my !== turn) return;
    if (name === 'home') screen(`<div class="screen"><h1 class="h2">WEFIT</h1><p>${t('pack_no')}</p></div>`); else go('home', { error: t('pack_no'), back: true });
  }
};
const routes = { ...Object.fromEntries(Object.keys(SCREENS).map((n) => [n, module(n)])), start: () => begin({}), demo: () => begin({ demo: true }), rope: page('rope'), breath: page('breath'), crew: page('crew'), say: page('say'), settings: page('settings') };
/** Opens a screen. The phone's own back button works too, and it never throws a workout away. */
export function go(to, { back = false, error = '' } = {}) {
  tidy?.(); tidy = null; app.onchange = app.oninput = null;
  const mine = ++turn, [name, param] = String(to).split('/'), known = routes[name] ? name : 'home';
  if (!back) history[known === 'home' || known === document.body.dataset.route ? 'replaceState' : 'pushState']({ name: to }, '', known === 'home' ? location.pathname + location.search : `#${to}`);
  if (!(known in SCREENS) && !['start', 'demo'].includes(known)) route(known);
  const end = routes[known]({ param, error });
  if (typeof end === 'function' && turn === mine) tidy = end; // a start that was refused has already opened another page, and that one tidies up for itself
  return end; // a screen module's promise: it settles when the page is drawn
}
addEventListener('popstate', () => { if (now.live?.session && !now.live.session.over) { history.pushState({}, ''); now.live.session.interrupt('stop'); } else go((history.state?.name ?? location.hash.slice(1)) || 'home', { back: true }); });
app.onclick = (e) => { const to = e.target.closest('[data-go]')?.dataset.go; if (to) go(to); };
// Forget anything still displayed or in memory if another tab deleted this phone's history.
addEventListener('storage', (event) => { if (historyCleared(event)) { tidy?.(); location.reload(); } });

/** Split squats load one leg at a time. They are offered to people who move a lot, or for whom 15 squats got easy. Never to someone who loses their balance. */
export const strong = () => !me.sway && !me.gentle && (me.active === 'high' || me.sessions.some((s) => s.move === 'split' || (s.move === 'squat' && (s.slow || s.next >= 15))));

// ---------- before the first workout ----------
/** Asked again after 30 days, after every workout that ended with pain, and when the breath did not come back twice in a row. */
export const okRecently = () => { const last = me.sessions.at(-1); return me.okOn && daysSince(me.okOn) < 30 && !((last?.ended === 'pain' || seeDoctor(me.sessions)) && last.id > (me.okAt ?? 0)); };
function safety() {
  route('setup');
  screen(`${mast(t('safe_h'))}<div class="page"><ul class="plain">${t('safe_l').map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="stack" id="ans"><button class="btn wide" id="yes">${t('safe_yes')}</button><button class="btn wide" id="no">${t('safe_no')}</button></div>
    <p class="small soft">${t('safe_keep')} ${t('note')}</p></div>`, NAVY); drawMast();
  $('#yes').onclick = () => { me.okOn = null; keep(); $('#ans').innerHTML = `<p class="err" role="alert" tabindex="-1">${t('safe_stop')}</p><button class="btn wide" data-go="demo">${t('demo')}</button><button class="btn wide" id="doc">${t('doctor')}</button><p class="small">${t('doctor_s')}</p>`; $('#doc').onclick = () => moves(true); $('#ans .err').focus(); };
  $('#no').onclick = () => moves(false);
}
/** How much they move, and whether they lose their balance. With a doctor's word only the balance is left to ask, and everything stays light. */
function moves(doctor) {
  route('setup');
  screen(`${mast(t(doctor ? 'sway_h' : 'act_h'))}<div class="page">${doctor ? '' : `<p>${t('act_s')}</p>`}
    <label class="check"><input type="checkbox" id="sway" ${me.sway ? 'checked' : ''}><span>${t('sway')}</span></label>
    <div class="stack">${doctor ? `<button class="btn go" data-act="low">${t('teach_go')}</button>` : ['low', 'some', 'high'].map((k) => `<button class="btn wide" data-act="${k}">${t(`act.${k}`)}</button>`).join('')}</div><p>${t(me.quiet ? 'quiet_why' : 'mic_why')}</p></div>`, NAVY); drawMast();
  for (const x of app.querySelectorAll('[data-act]')) x.onclick = () => {
    Object.assign(me, { okOn: dayOf(), okAt: Date.now(), gentle: doctor, active: x.dataset.act });
    if (me.active === 'low' && me.move === 'squat' && (doctor || !me.sessions.length)) me.move = 'chair';
    const sway = $('#sway').checked; if (sway && !me.sway) Object.assign(me, { move: 'seated', taught: [] }); // sitting comes first, and every other move is explained again
    me.sway = sway; keep(); begin({});
  };
}

/** Once for every move: how to do it safely, seen before the phone goes to the chest. */
function teach() {
  route('setup');
  screen(`${mast(t('teach_h'))}<div class="page">
    <div class="teach"><span class="fig" id="show"></span><ol class="plain">${t(`teach.${me.move}${me.move === 'seated' && !canFeel() ? '_v' : ''}`).map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
    ${me.sway ? `<p class="lead">${t(me.move === 'seated' ? 'sway_sit' : 'sway_up')}</p>` : ''}
    ${me.active === 'low' && me.move === 'chair' && !me.sway && !me.sessions.length ? `<p class="small">${t('teach_low')}</p>` : ''}
    <div class="stack"><button class="btn go" id="ready">${t('teach_go')}</button>${me.quiet || !canFeel() ? '' : `<button class="btn wide" id="hush">${t('no_mic')}</button><p class="small">${t('no_mic_s')}</p>`}</div></div>`, NAVY); drawMast();
  let f = null; const on = (quiet) => { me.taught = [...me.taught, me.move]; me.quiet = quiet; keep(); begin({}); };
  const my = turn;
  import('./figure.js').then(({ Figure }) => { if (my !== turn || !$('#show')) return; f = new Figure($('#show'), me.move); f.play(calm()); });
  tidy = () => f?.stop();
  $('#ready').onclick = () => on(me.quiet);
  if ($('#hush')) $('#hush').onclick = () => on(true);
}

// ---------- workout ----------

export async function begin({ demo = false }) {
  if (!demo && nextOpening().open.stay) return go('home', { back: true }); // pain today: no way around it
  if (!demo && !okRecently()) return safety();
  if (!demo && !me.taught.includes(me.move)) return teach();
  if (!globalThis.isSecureContext) return go('home', { error: t('insecure'), back: true });
  tidy?.(); tidy = null;
  // Phones only allow these questions straight after a tap, so they come before anything slow.
  let motionAsk = Promise.resolve('granted');
  if (!demo && typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) motionAsk = DeviceMotionEvent.requestPermission().catch(() => 'denied');
  const quiet = me.quiet && !demo;
  try { if (navigator.audioSession) navigator.audioSession.type = demo ? 'playback' : 'play-and-record'; } catch { /* not supported */ }
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  ctx.resume();
  route('workout');
  screen(`<div class="wait"><h1>${t('getting')}</h1><p>${demo ? t('demo_tag') : t('hush')}</p><button class="btn" id="off" style="justify-self:start;margin-top:24px">${t('back')}</button></div>`, NAVY);

  // Both Back controls must cancel setup, even while the microphone prompt or module is pending.
  const pending = new AbortController();
  tidy = () => { pending.abort(); if (ctx.state !== 'closed') ctx.close().catch(() => {}); };
  $('#off').onclick = () => go('home', { back: true });
  delete window.wefitSummary;
  try {
    const { workout } = await import('./workout.js');
    if (pending.signal.aborted) return;
    const end = await workout({ ctx, motionAsk, demo, quiet, signal: pending.signal });
    if (!pending.signal.aborted) tidy = end ?? null;
  } catch (e) { if (!pending.signal.aborted) { console.error(e); go('home', { error: t('broke'), back: true }); } }
}

const left = draft.take(); // a workout that was cut off: the page was closed or the phone died
if (left?.rec && !me.sessions.some((x) => x.id === left.rec.id)) { me.sessions.push(left.rec); Object.assign(me, { twin: left.twin, usual: left.usual }); keep(); }
initShell({ go });
import('./reminders.js').then((m) => m.resume()).catch(() => {}); // alerts that were left on ring again after a reload
const first = location.hash.slice(1);
go(!['', 'start', 'demo'].includes(first) && routes[first.split('/')[0]] ? first : 'home', { back: true });
if ('serviceWorker' in navigator && !url.has('act')) navigator.serviceWorker.register('sw.js').catch(() => {});
setTimeout(() => { import('./workout.js').catch(() => {}); import('./pages.js').catch(() => {}); }, 1200); // ready before the first tap, without slowing the home page
