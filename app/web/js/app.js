// The home page, the questions before the first workout, and which screen is open. Only what the home page
// needs is loaded first. The workout (workout.js) and the other pages (pages.js) come quietly after it.
import { Rope, INK } from './rope.js';
import { Figure } from './figure.js';
import { openingOn, seeDoctor } from './why.js';
import { MOVES, dayOf, daysSince, draft, historyCleared, load, save, week } from './store.js';
import { standing } from './plan.js';
import { phoneUi, setUi, t, ui } from './text.js';
import { $, LANGS, NAVY, app, calm, canFeel, day, drawMast, esc, fit, link, mast, screen } from './ui.js';

const WORDS = { hi: ['दम लगा के…', 'हईशा!'], ta: ['ஏலேலோ…', 'ஐலசா!'] };
const SENSE = { hi: 'A work chant: “Put your breath into it… heave!”', ta: 'A boat song: “Heave… ho!”' }; // for those who read only English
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
const nextOpening = () => openingOn({ twin: me.twin, move: me.move, past: me.sessions, active: me.active, gentle: me.gentle, sore: me.sore === dayOf(), hurt: me.hurt === dayOf() });

// ---------- going from screen to screen ----------
let tidy = null; // stops whatever the open screen was drawing
let turn = 0; // which screen we are on, so a page that loads late never opens over another one
export const now = { live: null }; // the running workout, for the back button and for tests
const page = (name) => async () => {
  const my = turn;
  try { const p = await import('./pages.js'); if (my !== turn) return; const end = p[name](); tidy = typeof end === 'function' ? end : null; } catch (e) { console.error(e); if (my === turn) go('home', { error: t('pack_no'), back: true }); }
};
const routes = { home, start: () => begin({}), demo: () => begin({ demo: true }), rope: page('rope'), breath: page('breath'), crew: page('crew'), say: page('say'), settings: page('settings') };
/** Opens a screen. The phone's own back button works too, and it never throws a workout away. */
export function go(name, { back = false, error = '' } = {}) {
  tidy?.(); tidy = null; app.onchange = null;
  const mine = ++turn;
  if (!back) history[name === 'home' ? 'replaceState' : 'pushState']({ name }, '', name === 'home' ? location.pathname + location.search : `#${name}`);
  const end = (routes[name] ?? home)(error);
  if (typeof end === 'function' && turn === mine) tidy = end; // a start that was refused has already opened another page, and that one tidies up for itself
}
addEventListener('popstate', () => { if (now.live?.session && !now.live.session.over) { history.pushState({}, ''); now.live.session.interrupt('stop'); } else go((history.state?.name ?? location.hash.slice(1)) || 'home', { back: true }); });
app.onclick = (e) => { const to = e.target.closest('[data-go]')?.dataset.go; if (to) go(to); };
// Forget anything still displayed or in memory if another tab deleted this phone's history.
addEventListener('storage', (event) => { if (historyCleared(event)) { tidy?.(); location.reload(); } });

// ---------- home ----------
/** Split squats load one leg at a time. They are offered to people who move a lot, or for whom 15 squats got easy. Never to someone who loses their balance. */
const strong = () => !me.sway && !me.gentle && (me.active === 'high' || me.sessions.some((s) => s.move === 'split' || (s.move === 'squat' && (s.slow || s.next >= 15))));
function home(error = '') {
  if (me.move === 'split' && !strong()) me.move = 'squat';
  const [a, b] = WORDS[me.lang], w = week(me), { open } = nextOpening();
  screen(`<div class="home"><h1 class="sr">WEFIT. ${t('tag')}</h1>
    <div class="sky"><div class="nav"><b>WEFIT</b><div class="langs" role="radiogroup" aria-label="${t('voice_l')}"><span class="small" aria-hidden="true">${t('voice_s')}</span>${Object.entries(LANGS).map(([k, v]) => `<label lang="${k}"><input type="radio" name="lang" value="${k}" ${k === me.lang ? 'checked' : ''}>${v}</label>`).join('')}</div></div>
      <p class="lead" lang="${me.lang}" id="w1">${a}</p></div>
    <canvas id="hrope" aria-hidden="true"></canvas>
    <div class="ground"><div class="hero stack tight"><p class="shout" lang="${me.lang}" id="w2">${b}</p>${ui() === 'en' ? `<p class="small sense">${SENSE[me.lang]}</p>` : ''}<p class="tag">${t('tag')}</p><p class="free-l">${t('free')}</p><div class="phone" id="phone" hidden></div></div>
      <div class="do stack">${error ? `<p class="err" role="alert">${esc(error)}</p>${error === t('mic_no') && canFeel() ? `<button class="btn wide" id="hushgo">${t('no_mic')}</button><p class="small">${t('no_mic_s')}</p>` : ''}` : ''}
        <fieldset><legend class="sr">${t('move_l')}</legend><div class="moves">${MOVES.filter((m) => m !== 'split' || strong()).map((m) => `<label><input type="radio" name="move" value="${m}" ${m === me.move ? 'checked' : ''}><span class="fig" data-fig="${m}"></span>${t(m)}</label>`).join('')}</div></fieldset>
        <div class="stack tight">${standing(me.plan) ? `<p id="plan"><b>${t(`plan_${standing(me.plan)}`, { day: day(`${me.plan.day}T12:00`), cue: t(`moment.${me.plan.cue}`) })}</b></p>` : ''}${open.stay ? '' : '<button class="btn go" data-go="start" id="start"></button>'}<p class="${open.stay ? 'lead' : 'small'}" id="whyopen"></p>${open.why === 'hurt-today' ? `<button class="btn wide" id="nohurt">${t('no_hurt')}</button>` : me.sessions.length && daysSince(me.sessions.at(-1).day) < 5 && !['pain', 'again'].includes(open.why) ? `<div class="legs" role="group" aria-labelledby="legsq"><span id="legsq">${t('legs_q')}</span>${['fresh', 'stiff', 'sore'].map((k) => `<button class="btn" data-legs="${k}" aria-pressed="${me.sessions.at(-1).legsOn === dayOf() && me.sessions.at(-1).legs === k}">${t(`legs.${k}`)}</button>`).join('')}</div>` : ''}${okRecently() && !open.stay ? `<p class="small">${t('today')}</p>` : ''}</div>
        <div class="stack tight"><button class="btn wide" data-go="demo">${t('demo')}</button><p class="small">${t('demo_s')}</p></div></div></div>
    <div class="more"><div>${me.sessions.length ? `<section class="row between"><b>${w.done >= w.goal ? t('goal_met') : t('week_n', { a: w.done, b: w.goal })}</b><span class="week" aria-hidden="true">${Array.from({ length: w.goal }, (_, i) => `<i class="${i < w.done ? 'on' : ''}"></i>`).join('')}</span>${w.rest ? `<span>${t('rest_used')}</span>` : w.done < w.goal ? `<button class="link" id="pass">${t('rest_pass')}</button>` : ''}</section>` : ''}
      <label class="check"><input type="checkbox" id="quiet" ${me.quiet ? 'checked' : ''}><span><b>${t('quiet')}</b><br>${t('quiet_s')}</span></label>
      <nav class="links">${['rope', 'breath', 'crew', 'settings'].map((x) => `<button class="btn" data-go="${x}">${t(x)}</button>`).join('')}</nav><p class="small" id="sarvam"></p><p class="small">${t('note')}</p></div></div></div>`, { color: INK.call });
  fetch('api/health').then((r) => r.json()).catch(() => null).then((h) => { const p = $('#sarvam'); if (p) p.textContent = t(h?.live ? 'sarvam_on' : 'sarvam_off'); }); // configuration only, not a live speech check

  if (matchMedia('(min-width: 900px)').matches && (location.protocol === 'https:' || url.has('qr'))) { // a phone cannot open "localhost"
    import('./qr.js').then(({ qrSvg }) => { const el = $('#phone'); if (el) { el.innerHTML = `${qrSvg(link(`?lang=${me.lang}`))}<p><b>${t('phone_h')}</b><br>${t('phone_p')}</p>`; el.hidden = false; } }).catch(() => {});
  }
  const paintStart = (o) => { if ($('#start')) $('#start').textContent = `${t('start', { sets: o.sets, n: o.reps })} ${t(`start_l.${me.move}`)}`; $('#whyopen').textContent = t(`open.${o.why}`); };
  paintStart(open);
  // The same rope as in the workout, already tied with your own last set.
  const rope = new Rope($('#hrope'), { calm: calm() }), last = me.sessions.at(-1)?.marks?.at(-1) ?? ['both', 'both', 'both', 'both'];
  rope.scene({ top: INK.call, low: INK.you, line: 0.5, gap: 0.35, now: true });
  rope.begin({ total: Math.max(6, last.length + 3) });
  for (const m of last) rope.tie(m);
  const size = () => { const w0 = app.clientWidth, side = parseFloat(getComputedStyle($('.ground')).paddingLeft), h = innerHeight, low = h < (w0 < 900 ? 700 : 560); for (const [id, box] of [['#w1', w0 - 2 * side], ['#w2', $('.hero').clientWidth]]) fit($(id), { w: box, h: h * ((id === '#w1' ? 0.24 : 0.3) - (low ? 0.1 : 0)), max: 300 }); };
  size(); document.fonts?.ready.then(() => $('#w1') && size());
  const watch = new ResizeObserver(size); watch.observe(app);
  const figs = Object.fromEntries([...app.querySelectorAll('[data-fig]')].map((el) => [el.dataset.fig, new Figure(el, el.dataset.fig)]));
  figs[me.move].play(calm());
  app.onchange = ({ target }) => {
    if (target.name === 'lang') { me.lang = target.value; if (me.ui !== 'en') { me.ui = me.lang; setUi(me.ui); } keep(); go('home', { back: true }); $(`[name=lang][value=${me.lang}]`).focus(); }
    if (target.name === 'move') { figs[me.move].stop(); me.move = target.value; figs[me.move].play(calm()); keep(); paintStart(nextOpening().open); }
    if (target.id === 'quiet') { me.quiet = target.checked; keep(); }
  };
  for (const b of app.querySelectorAll('[data-legs]')) b.onclick = () => { // one tap, and it stays with the workout that caused it
    const last = me.sessions.at(-1), v = b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.legs;
    Object.assign(last, { legs: v, legsOn: v && dayOf() }); me.sore = v === 'sore' ? dayOf() : null; keep(); paintStart(nextOpening().open);
    for (const x of app.querySelectorAll('[data-legs]')) x.setAttribute('aria-pressed', x.dataset.legs === v);
  };
  if ($('#nohurt')) $('#nohurt').onclick = () => { for (const s of me.sessions) if (s.ended === 'pain' && s.day === dayOf()) s.ended = 'stopped'; me.hurt = me.okOn = null; keep(); go('home', { back: true }); }; // the health questions come again
  if ($('#hushgo')) $('#hushgo').onclick = () => { me.quiet = true; keep(); begin({}); };
  if ($('#pass')) $('#pass').onclick = () => { me.restPass = dayOf(); keep(); go('home', { back: true }); };
  getPack(me.lang).catch(() => {});
  return () => { rope.close(); watch.disconnect(); for (const f of Object.values(figs)) f.stop(); };
}

// ---------- before the first workout ----------
/** Asked again after 30 days, after every workout that ended with pain, and when the breath did not come back twice in a row. */
const okRecently = () => { const last = me.sessions.at(-1); return me.okOn && daysSince(me.okOn) < 30 && !((last?.ended === 'pain' || seeDoctor(me.sessions)) && last.id > (me.okAt ?? 0)); };
function safety() {
  screen(`${mast(t('safe_h'))}<div class="page"><ul class="plain">${t('safe_l').map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="stack" id="ans"><button class="btn wide" id="yes">${t('safe_yes')}</button><button class="btn wide" id="no">${t('safe_no')}</button></div>
    <p class="small soft">${t('safe_keep')} ${t('note')}</p></div>`, NAVY); drawMast();
  $('#yes').onclick = () => { me.okOn = null; keep(); $('#ans').innerHTML = `<p class="err" role="alert" tabindex="-1">${t('safe_stop')}</p><button class="btn wide" data-go="demo">${t('demo')}</button><button class="btn wide" id="doc">${t('doctor')}</button><p class="small">${t('doctor_s')}</p>`; $('#doc').onclick = () => moves(true); $('#ans .err').focus(); };
  $('#no').onclick = () => moves(false);
}
/** How much they move, and whether they lose their balance. With a doctor's word only the balance is left to ask, and everything stays light. */
function moves(doctor) {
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
  screen(`${mast(t('teach_h'))}<div class="page">
    <div class="teach"><span class="fig" id="show"></span><ol class="plain">${t(`teach.${me.move}${me.move === 'seated' && !canFeel() ? '_v' : ''}`).map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
    ${me.sway ? `<p class="lead">${t(me.move === 'seated' ? 'sway_sit' : 'sway_up')}</p>` : ''}
    ${me.active === 'low' && me.move === 'chair' && !me.sway && !me.sessions.length ? `<p class="small">${t('teach_low')}</p>` : ''}
    <div class="stack"><button class="btn go" id="ready">${t('teach_go')}</button>${me.quiet || !canFeel() ? '' : `<button class="btn wide" id="hush">${t('no_mic')}</button><p class="small">${t('no_mic_s')}</p>`}</div></div>`, NAVY); drawMast();
  const f = new Figure($('#show'), me.move), on = (quiet) => { me.taught = [...me.taught, me.move]; me.quiet = quiet; keep(); begin({}); };
  f.play(calm()); tidy = () => f.stop();
  $('#ready').onclick = () => on(me.quiet);
  if ($('#hush')) $('#hush').onclick = () => on(true);
}

// ---------- workout ----------

async function begin({ demo = false }) {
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
  screen(`<div class="wait"><h1>${t('getting')}</h1><p>${demo ? t('demo_tag') : t('hush')}</p><button class="btn" id="off" style="justify-self:start;margin-top:24px">${t('back')}</button></div>`, { color: INK.call });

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
go(['rope', 'breath', 'crew', 'say', 'settings'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home', { back: true });
if ('serviceWorker' in navigator && !url.has('act')) navigator.serviceWorker.register('sw.js').catch(() => {});
setTimeout(() => { import('./workout.js').catch(() => {}); import('./pages.js').catch(() => {}); }, 1200); // ready before the first tap, without slowing the home page
