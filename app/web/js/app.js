// Which screen is open, and the start and end of a workout. The workout itself is in session.js,
// its screen in stage.js, the sound and sensors in coach.js, and the other pages in pages.js.
import { PLANS, Session } from './session.js';
import { Coach } from './coach.js';
import { Player } from './player.js';
import { Ear } from './ear.js';
import { Crew } from './crew.js';
import { PretendPerson, madeUpPast } from './sim.js';
import { Stage } from './stage.js';
import { Rope, INK } from './rope.js';
import { Figure } from './figure.js';
import { Twin, Usual } from './twin.js';
import { opening } from './why.js';
import { dayOf, daysSince, draft, load, save, week } from './store.js';
import { phoneUi, setUi, t } from './text.js';
import { $, LANGS, app, calm, esc, fit, screen } from './ui.js';
import { record, summary } from './summary.js';
import * as pages from './pages.js';

const WORDS = { hi: ['दम लगा के…', 'हईशा!'], ta: ['ஏலேலோ…', 'ஐலசா!'] };
export const me = load();
const url = new URLSearchParams(location.search);
if (LANGS[url.get('lang')]) me.lang = url.get('lang');
me.lang ??= phoneUi() === 'ta' ? 'ta' : 'hi';
setUi(url.get('ui') ?? me.ui ?? phoneUi());
export const keep = () => save(me);
const packs = {};

export async function getPack(lang) {
  if (packs[lang]) return packs[lang];
  const r = await fetch(`/api/pack/${lang}`);
  if (!r.ok) throw new Error('pack');
  return (packs[lang] = await r.json());
}
/** Today's new lines are used only once their voice clips have arrived, so nothing ever waits. */
async function addFresh(pack, player) {
  if (pack.fresh) return;
  pack.fresh = true;
  try {
    const r = await fetch(`/api/fresh/${pack.lang}`);
    if (!r.ok) return;
    const have = new Set(pack.ladder.map((l) => l.text));
    for (const l of (await r.json()).lines.filter((l) => !have.has(l.text)).slice(0, 8)) {
      if (await player.load(l.clips.normal)) { l.fresh = true; pack.ladder.push(l); }
    }
  } catch { /* the saved lines are enough */ }
}
const nextOpening = () => {
  const twin = new Twin(me.twin ?? {});
  twin.begin({ move: me.move, days: daysSince(me.sessions.at(-1)?.day) });
  return { twin, open: opening({ move: me.move, past: me.sessions, active: me.active, twin }) };
};

// ---------- going from screen to screen ----------
let tidy = null; // stops whatever the open screen was drawing
const routes = { home, start: () => begin({}), demo: () => begin({ demo: true }), rope: () => pages.rope(), breath: () => pages.breath(), crew: () => pages.crew(), settings: () => pages.settings() };
/** Opens a screen. The phone's own back button works too, and it never throws a workout away. */
export function go(name, { back = false, error = '' } = {}) {
  tidy?.(); tidy = null; app.onchange = null;
  if (!back) history[name === 'home' ? 'replaceState' : 'pushState']({ name }, '', name === 'home' ? location.pathname + location.search : `#${name}`);
  tidy = (routes[name] ?? home)(error) ?? null;
  if (typeof tidy !== 'function') tidy = null;
}
addEventListener('popstate', () => { if (live?.session && !live.session.over) { history.pushState({}, ''); live.session.interrupt('stop'); } else go((history.state?.name ?? location.hash.slice(1)) || 'home', { back: true }); });
app.onclick = (e) => { const to = e.target.closest('[data-go]')?.dataset.go; if (to) go(to); };

// ---------- home ----------
function home(error = '') {
  const [a, b] = WORDS[me.lang], w = week(me), { open } = nextOpening();
  screen(`<div class="home"><h1 class="sr">WEFIT. ${t('tag')}</h1>
    <div class="sky"><div class="nav"><b>WEFIT</b><div class="langs" role="radiogroup" aria-label="${t('voice_l')}">${Object.entries(LANGS).map(([k, v]) => `<label lang="${k}"><input type="radio" name="lang" value="${k}" ${k === me.lang ? 'checked' : ''}>${v}</label>`).join('')}</div></div>
      <p class="lead" lang="${me.lang}" id="w1">${a}</p></div>
    <canvas id="hrope" aria-hidden="true"></canvas>
    <div class="ground"><div class="hero stack tight"><p class="shout" lang="${me.lang}" id="w2">${b}</p><p class="tag">${t('tag')}</p><p>${t('free')}</p></div>
      <div class="do stack">${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}
        <fieldset><legend class="sr">${t('move_l')}</legend><div class="moves">${['squat', 'chair', 'seated'].map((m) => `<label><input type="radio" name="move" value="${m}" ${m === me.move ? 'checked' : ''}><span class="fig" data-fig="${m}"></span>${t(m)}</label>`).join('')}</div></fieldset>
        <div class="stack tight"><button class="btn go" data-go="start" id="start"></button><p class="small" id="whyopen"></p></div>
        <div class="stack tight"><button class="btn wide" data-go="demo">${t('demo')}</button><p class="small">${t('demo_s')}</p></div></div></div>
    <div class="more"><div>${me.sessions.length ? `<section class="row between"><b>${w.done >= w.goal ? t('goal_met') : t('week_n', { a: w.done, b: w.goal })}</b><span class="week" aria-hidden="true">${Array.from({ length: w.goal }, (_, i) => `<i class="${i < w.done ? 'on' : ''}"></i>`).join('')}</span>${w.rest ? `<span>${t('rest_used')}</span>` : w.done < w.goal ? `<button class="link" id="pass">${t('rest_pass')}</button>` : ''}</section>` : ''}
      <label class="check"><input type="checkbox" id="quiet" ${me.quiet ? 'checked' : ''}><span><b>${t('quiet')}</b><br>${t('quiet_s')}</span></label>
      <nav class="links">${['rope', 'breath', 'crew', 'settings'].map((x) => `<button class="btn" data-go="${x}">${t(x)}</button>`).join('')}</nav><p class="small">${t('note')}</p></div></div></div>`, { color: INK.call });

  const paintStart = (o) => { $('#start').textContent = `${t('start', { sets: o.sets, n: o.reps })} ${t(`start_l.${me.move}`)}`; $('#whyopen').textContent = t(`open.${o.why}`); };
  paintStart(open);
  // The same rope as in the workout, already tied with your own last set.
  const rope = new Rope($('#hrope'), { calm: calm() }), last = me.sessions.at(-1)?.marks?.at(-1) ?? ['both', 'both', 'both', 'both'];
  rope.scene({ top: INK.call, low: INK.you, line: 0.5, gap: 0.35, now: true });
  rope.begin({ total: Math.max(6, last.length + 3) });
  for (const m of last) rope.tie(m);
  const size = () => { const w0 = app.clientWidth, side = parseFloat(getComputedStyle($('.ground')).paddingLeft), h = innerHeight; for (const [id, box] of [['#w1', w0 - 2 * side], ['#w2', $('.hero').clientWidth]]) fit($(id), { w: box, h: h * (id === '#w1' ? 0.24 : 0.3), max: 300 }); };
  size(); document.fonts?.ready.then(() => $('#w1') && size());
  const watch = new ResizeObserver(size); watch.observe(app);
  const figs = Object.fromEntries([...app.querySelectorAll('[data-fig]')].map((el) => [el.dataset.fig, new Figure(el, el.dataset.fig)]));
  figs[me.move].play(calm());
  app.onchange = ({ target }) => {
    if (target.name === 'lang') { me.lang = target.value; if (me.ui !== 'en') { me.ui = me.lang; setUi(me.ui); } keep(); go('home', { back: true }); $(`[name=lang][value=${me.lang}]`).focus(); }
    if (target.name === 'move') { figs[me.move].stop(); me.move = target.value; figs[me.move].play(calm()); keep(); paintStart(nextOpening().open); }
    if (target.id === 'quiet') { me.quiet = target.checked; keep(); }
  };
  if ($('#pass')) $('#pass').onclick = () => { me.restPass = dayOf(); keep(); go('home', { back: true }); };
  getPack(me.lang).catch(() => {});
  return () => { rope.close(); watch.disconnect(); for (const f of Object.values(figs)) f.stop(); };
}

// ---------- before the first workout ----------
/** Asked again after 30 days, and after every workout that ended with pain. */
const okRecently = () => { const last = me.sessions.at(-1); return me.okOn && daysSince(me.okOn) < 30 && !(last?.ended === 'pain' && last.id > (me.okAt ?? 0)); };
function safety() {
  screen(`<div class="page"><div class="nav"><button class="link" data-go="home">${t('back')}</button></div>
    <h1>${t('safe_h')}</h1><ul class="plain">${t('safe_l').map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="stack" id="ans"><button class="btn wide" id="yes">${t('safe_yes')}</button><button class="btn wide" id="no">${t('safe_no')}</button></div>
    <p class="small soft">${t('safe_keep')} ${t('note')}</p></div>`, { color: '#fff0cf' });
  $('#yes').onclick = () => { me.okOn = null; keep(); $('#ans').innerHTML = `<p class="err" role="alert">${t('safe_stop')}</p><button class="btn wide" data-go="demo">${t('demo')}</button>`; };
  $('#no').onclick = () => {
    screen(`<div class="page"><div class="nav"><button class="link" data-go="home">${t('back')}</button></div><h1>${t('act_h')}</h1><p>${t('act_s')}</p>
      <div class="stack">${['low', 'some', 'high'].map((k) => `<button class="btn wide" data-act="${k}">${t(`act.${k}`)}</button>`).join('')}</div><p>${t('mic_why')}</p></div>`, { color: '#fff0cf' });
    for (const x of app.querySelectorAll('[data-act]')) x.onclick = () => { me.okOn = dayOf(); me.okAt = Date.now(); me.active = x.dataset.act; keep(); begin({}); };
  };
}

// ---------- workout ----------
let live = null; // the running workout, for the back button and for tests

async function begin({ demo = false }) {
  if (!demo && !okRecently()) return safety();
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

  let stream = null, coach = null, ear = null, onMotion = null, lock = null, stage = null, closed = false;
  const cleanUp = () => {
    closed = true;
    if (onMotion) removeEventListener('devicemotion', onMotion);
    document.removeEventListener('visibilitychange', awake);
    stage?.close(); coach?.close(); ear?.close(); stream?.getTracks().forEach((x) => x.stop()); lock?.release?.().catch(() => {}); ctx.close().catch(() => {});
    live = null;
  };
  const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { lock = l; if (closed) l.release(); }).catch(() => {}); };
  const fail = (key) => { if (closed) return; cleanUp(); go('home', { error: t(key), back: true }); };
  $('#off').onclick = () => { cleanUp(); go('home', { back: true }); };
  try { await run(); } catch (e) { console.error(e); fail('broke'); }

  async function run() {
    let pack;
    try { pack = await getPack(me.lang); } catch { return fail('pack_no'); }
    const player = new Player(ctx), move = demo ? url.get('move') || 'squat' : me.move, act = JSON.parse(url.get('act') || '{"lazy":3}');
    // The demo plays someone who comes back for the third time. Their past is made up, and says so.
    const person = demo ? new PretendPerson({ ctx, player, pack, body: url.get('nobody') !== '1', act, known: true }) : null;
    let source;
    if (demo) { if (!(await person.ready())) return fail('demo_no'); source = person.out; } else if (quiet) { // no microphone at all
      source = new ConstantSourceNode(ctx, { offset: 0 }); source.start();
    } else {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
        source = ctx.createMediaStreamSource(stream);
      } catch { return fail('mic_no'); }
    }
    await motionAsk;
    if (closed) return void stream?.getTracks().forEach((x) => x.stop());
    const crew = new Crew(player, { lang: me.lang, on: me.crewOn, saving: me.saveVoice && !demo });
    await crew.load();
    const id = Date.now(), show = (p) => {
      stage?.show(p);
      if (p.phase === 'result' && !demo) draft.put({ rec: { ...record(session.sum, { id, n: sessions.length + 1, lang: me.lang }), ended: 'stopped', next: session.target, facts: twin.facts() }, twin, usual });
    };
    if (!quiet) ear = new Ear(me.lang, { onStatus: (s) => show({ ear: s }) });
    coach = new Coach({ ctx, player, ear, pack, show, choose: (kind, ms) => stage.choose(kind, ms, (x) => coach.wait(x)), crew, sim: person });
    if (!demo) { onMotion = (e) => coach.onMotion(e); addEventListener('devicemotion', onMotion); }
    await coach.openMic(source);
    if (closed) return;

    // Load the first voice lines while the room is being measured.
    const urls = (list) => list.map((s) => s?.url).filter(Boolean), say = pack.say, calls = pack.calls.map((c) => c.clips.normal);
    const first = Promise.all([...urls(demo ? [say[PLANS[move].start], say.breath] : [say.hello, say.practice, say.rest_breath]), ...calls.slice(0, 3)].map((u) => player.load(u)));
    const room = await coach.calibrate();
    await Promise.race([first, coach.wait(6000)]);
    (async () => { for (const u of [...urls(Object.values(say)), ...calls, ...pack.ladder.slice(0, 6).map((l) => l.clips.normal)]) await player.load(u); if (!url.get('nofresh')) await addFresh(pack, player); })();
    awake(); document.addEventListener('visibilitychange', awake);

    // What we know about this person: their twin, their usual breath, and how today should open.
    if (quiet && !coach.moved) return fail('quiet_no');
    const hasMotion = !!coach.moved, day = dayOf(), restMs = demo ? await person.restMs() : null;
    const past = demo ? madeUpPast(move, restMs) : null;
    const sessions = demo ? past.sessions : me.sessions, days = daysSince(sessions.at(-1)?.day);
    const twin = demo ? past.twin : new Twin(me.twin ?? {}), usual = demo ? past.usual : new Usual(me.usual);
    twin.begin({ move, days });
    const open = demo ? { sets: 2, reps: 5, why: 'last', aim: 0.5, max: 12 } : opening({ move, past: sessions, active: me.active, twin });
    if (closed) return;
    let session = null;
    stage = new Stage(app, { lang: me.lang, pack, motion: hasMotion, quiet, press: move === 'seated', demo, session: () => session, onStop: () => session?.interrupt('stop') });
    coach.onVoice = (x) => stage.voice(x); coach.onBody = (x) => stage.body(x);
    show({ ear: ear?.status });
    ctx.onstatechange = () => { if (!closed) stage.paused(ctx.state === 'running' ? null : () => ctx.resume()); };
    if (room.tooNoisy) { show({ phase: 'intro', say: t('noisy') }); await coach.say('noisy'); }
    session = new Session({
      io: coach, pack, move, hasMotion, quiet, twin, day, opening: open, demo: demo && !url.get('full'),
      usual: demo && !url.get('full') ? { ms: restMs, syl: null } : null, // a real person is measured every day
      learnRest: demo ? null : (ms) => usual.add(ms, days || 1),
    });
    live = { session, coach, stage, state: stage.state };
    window.wefit = live;
    const sum = await session.run();
    cleanUp(); draft.drop();
    if (!demo) { me.twin = twin.toJSON(); me.usual = usual.toJSON(); keep(); }
    window.wefitSummary = sum;
    tidy = summary(sum, { demo, pack, twin, past: sessions, active: me.active, id }) ?? null;
  }
}

const left = draft.take(); // a workout that was cut off: the page was closed or the phone died
if (left?.rec && !me.sessions.some((x) => x.id === left.rec.id)) { me.sessions.push(left.rec); Object.assign(me, { twin: left.twin, usual: left.usual }); keep(); }
go(['rope', 'breath', 'crew', 'settings'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home', { back: true });
if ('serviceWorker' in navigator && !url.has('act')) navigator.serviceWorker.register('sw.js').catch(() => {});
