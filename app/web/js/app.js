// Screens. The workout itself is in session.js, and the sound and sensors are in coach.js.
import { Session } from './session.js';
import { Coach } from './coach.js';
import { Player } from './player.js';
import { Ear } from './ear.js';
import { Crew } from './crew.js';
import { PretendPerson } from './sim.js';
import { clips, dayOf, load, save, week, wipe } from './store.js';
import { UI, setUi, t } from './text.js';

const app = document.getElementById('app');
const $ = (s) => app.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const LANGS = { hi: 'हिन्दी', ta: 'தமிழ்' };
const HERO = { hi: ['दम लगा के…', 'हईशा!'], ta: ['ஏலேலோ…', 'ஐலசா!'] };
const me = load();
const url = new URLSearchParams(location.search);
if (LANGS[url.get('lang')]) me.lang = url.get('lang');
setUi(me.ui ?? 'en');
const keep = () => save(me);
const turn = (v) => { if (v) document.body.dataset.turn = v; else delete document.body.dataset.turn; };
const packs = {};

async function getPack(lang) {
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

// ---------- home ----------
function home(error = '') {
  turn('');
  const w = week(me), [a, b] = HERO[me.lang];
  const radio = (name, value, now, big, small = '') => `<label><input type="radio" name="${name}" value="${value}" ${value === now ? 'checked' : ''}><b>${esc(big)}</b>${small ? `<small>${esc(small)}</small>` : ''}</label>`;
  app.innerHTML = `<div class="page">
    <div class="top"><h1 class="logo">WEFIT</h1><button class="link" data-go="settings">${t('settings')}</button></div>
    ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}
    <section class="label"><div class="rays"></div><p class="them" lang="${me.lang}">${a}</p><p class="you" lang="${me.lang}">${b}</p><p class="tag">${t('tag')}</p></section>
    <p>${t('pitch')}</p>
    <fieldset><legend>${t('speak')}</legend><div class="pick">${Object.entries(LANGS).map(([k, v]) => radio('lang', k, me.lang, v)).join('')}</div></fieldset>
    <fieldset><legend>${t('move')}</legend><div class="pick">${['squat', 'chair', 'seated'].map((m) => radio('move', m, me.move, t(m), t(`${m}_s`))).join('')}</div></fieldset>
    <button class="go" data-go="start">${t('start')}</button>
    <div class="stack"><button class="btn wide" data-go="demo">${t('demo')}</button><p class="small">${t('demo_s')}</p></div>
    <section class="stack"><div class="row between"><h2>${t('week')}</h2><div class="week" role="img" aria-label="${w.done} / ${w.goal} ${t('days')}">${Array.from({ length: w.goal }, (_, i) => `<i class="${i < w.done ? 'on' : ''}"></i>`).join('')}</div></div>
      <div class="row between"><span>${w.done >= w.goal ? t('goal_met') : `${w.done} / ${w.goal} ${t('days')}`}</span>${w.rest ? `<span>${t('rest_used')}</span>` : w.done < w.goal ? `<button class="link" data-go="pass">${t('rest_pass')}</button>` : ''}</div></section>
    <div class="row"><button class="btn" data-go="ballad">${t('ballad')}</button><button class="btn" data-go="crew">${t('crew')}</button></div>
    <p class="small">${t('note')}</p></div>`;
  app.onchange = ({ target }) => { if (target.name === 'lang') { me.lang = target.value; keep(); home(); } if (target.name === 'move') { me.move = target.value; keep(); } };
  getPack(me.lang).catch(() => {});
}

const routes = {
  home: () => home(), start: () => begin({}), demo: () => begin({ demo: true }), ballad, crew: crewPage, settings,
  pass: () => { me.restPass = dayOf(); keep(); home(); },
};
app.onclick = (e) => {
  const go = e.target.closest('[data-go]')?.dataset.go;
  if (go) { app.onchange = null; routes[go](); if (go !== 'pass') scrollTo(0, 0); }
};

// ---------- safety questions ----------
function safety() {
  app.innerHTML = `<div class="page"><button class="link" data-go="home" style="justify-self:start">${t('back')}</button>
    <h1>${t('safe_h')}</h1><p>${t('safe_p')}</p><ul class="list">${t('safe_l').map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="stack" id="ans"><button class="go" id="no">${t('safe_no')}</button><button class="btn wide" id="yes">${t('safe_yes')}</button></div>
    <p class="small">${t('safe_keep')}</p><p class="small">${t('note')}</p></div>`;
  $('#no').onclick = () => { me.okOn = dayOf(); keep(); begin({}); };
  $('#yes').onclick = () => { me.okOn = null; keep(); $('#ans').innerHTML = `<p class="err" role="alert">${t('safe_stop')}</p><button class="btn wide" data-go="demo">${t('demo')}</button>`; };
}
const okRecently = () => me.okOn && Date.now() - new Date(me.okOn).getTime() < 30 * 864e5;

// ---------- workout ----------
let live = null; // the running workout, for the stop button and for tests

async function begin({ demo = false }) {
  if (!demo && !okRecently()) return safety();
  const sim = demo;
  // Phones only allow these questions straight after a tap, so they come before anything slow.
  let motionAsk = Promise.resolve('granted');
  if (!sim && typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) motionAsk = DeviceMotionEvent.requestPermission().catch(() => 'denied');
  try { if (navigator.audioSession) navigator.audioSession.type = sim ? 'playback' : 'play-and-record'; } catch { /* not supported */ }
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  ctx.resume();
  turn('them');
  app.innerHTML = `<div class="stage"><div></div><div class="mid"><p class="turn">${t('getting')}</p><p class="words talk">${t('quiet')}</p></div><div></div></div>`;

  let stream = null, coach = null, ear = null, onMotion = null, lock = null;
  const cleanUp = () => {
    if (onMotion) removeEventListener('devicemotion', onMotion);
    coach?.close(); ear?.close(); stream?.getTracks().forEach((x) => x.stop()); lock?.release?.().catch(() => {}); ctx.close().catch(() => {});
    live = null;
  };
  const fail = (key) => { cleanUp(); home(t(key)); };

  let pack;
  try { pack = await getPack(me.lang); } catch { return fail('pack_no'); }
  const player = new Player(ctx), move = demo ? url.get('move') || 'squat' : me.move;
  const act = JSON.parse(url.get('act') || '{}');
  const person = sim ? new PretendPerson({ ctx, player, pack, body: move !== 'seated', act }) : null;
  let source;
  if (sim) { if (!(await person.ready())) return fail('demo_no'); source = person.out; } else {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
      source = ctx.createMediaStreamSource(stream);
    } catch { return fail('mic_no'); }
  }
  await motionAsk;
  const crew = new Crew(player, { lang: me.lang, on: me.crewOn, saving: me.saveVoice && !sim });
  await crew.load();
  ear = new Ear(me.lang, { onStatus: (s) => paint({ ear: s }) });
  const state = {};
  coach = new Coach({ ctx, player, ear, pack, show: paint, choose, crew, sim: person });
  if (!sim) { onMotion = (e) => coach.onMotion(e); addEventListener('devicemotion', onMotion); }
  await coach.openMic(source);

  // Load the first voice lines while the room is being measured.
  const say = Object.values(pack.say).map((s) => s.url), calls = pack.calls.slice(0, 5).map((c) => c.clips.normal);
  const first = Promise.all([pack.say.hello.url, pack.say.practice.url, pack.say.rest_breath.url].map((u) => player.load(u)));
  const room = await coach.calibrate(1000);
  await Promise.race([first, coach.wait(6000)]);
  (async () => { for (const u of [...say, ...calls, ...pack.ladder.slice(0, 6).map((l) => l.clips.normal)]) await player.load(u); if (!url.get('nofresh')) await addFresh(pack, player); })();
  navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});

  const hasMotion = !!coach.moved && move !== 'seated';
  stage(hasMotion, pack);
  if (room.tooNoisy) { paint({ phase: 'intro', say: t('noisy') }); await coach.say('noisy'); }
  const session = new Session({ io: coach, pack, move, hasMotion, demo: demo && !url.get('full') });
  live = { session, coach, state };
  window.wefit = live;
  $('#stop').onclick = () => session.interrupt('quit');
  let sum;
  try { sum = await session.run(); } catch (e) { console.error(e); cleanUp(); return home(String(e.message || e)); }
  cleanUp();
  summary(sum, { demo, pack });

  // ----- screen updates during the workout -----
  function stage(motion, p) {
    const rungs = [...new Set(p.ladder.map((l) => l.syl))].sort((a, b) => a - b), top = rungs.at(-1);
    app.innerHTML = `<div class="stage"><div class="rays"></div>
      <div class="bar"><span id="set"></span><div class="seen"><span id="w-voice">${t('w_voice')}</span><span id="w-body" class="${motion ? '' : 'off'}">${t('w_body')}</span><span id="w-ear">${t('w_saaras')}</span></div></div>
      <div class="mid"><p class="turn" id="turn" role="status"></p><p class="words" id="words" lang="${me.lang}"></p><p class="count" id="count" hidden></p><div id="extra" class="breath" hidden></div><p class="fact" id="fact"></p></div>
      <div class="foot"><p class="small saaras" id="heard"></p><div><p class="small">${t('ladder')}: <b id="rung"></b> ${t('syl')}</p><div class="rungs" id="rungs">${rungs.map((r) => `<i data-r="${r}" style="--h:${r / top}"></i>`).join('')}</div></div><button class="btn wide" id="stop">${t('stop')}</button></div></div>`;
    state.motion = motion;
    if (!motion) $('#fact').textContent = t('one');
    paint({ ear: ear.status, rung: null });
  }
  function paint(p) {
    Object.assign(state, p);
    if (!$('#turn')) return;
    const set = (id, v) => { const el = $(id); if (el && el.textContent !== v) el.textContent = v; };
    if (p.phase) {
      const you = ['answer', 'repeat', 'breathing'].includes(p.phase), v = !state.motion && ['call', 'answer'].includes(p.phase) ? '_v' : '';
      turn(p.phase === 'ask' || p.phase === 'pain' ? 'alert' : p.phase === 'rest' || p.phase === 'result' ? 'rest' : you || p.phase === 'done' ? 'you' : 'them');
      set('#turn', t(`p_${p.phase}${v}`));
      const w = $('#words');
      w.className = `words ${['intro', 'practice', 'breath', 'rest', 'ask', 'pain', 'done'].includes(p.phase) ? 'talk' : (p.say || '').length > 16 ? 'long' : ''}`;
      if (p.phase === 'result') w.textContent = '';
      $('#count').hidden = !['call', 'answer'].includes(p.phase);
      if (!['result', 'breathing', 'ask', 'pain'].includes(p.phase)) $('#extra').hidden = true;
      if (p.phase === 'breathing') { state.breathMs = 0; bars(); }
      if (p.phase === 'call') { $('#w-body').classList.remove('on'); $('#w-voice').classList.remove('on'); }
      if (p.phase !== 'answer' && p.phase !== 'call') set('#fact', '');
    }
    if (p.say != null && state.phase !== 'result') set('#words', p.say);
    if (p.note != null) set('#fact', p.note);
    if (p.set) set('#set', `${t('set')} ${p.set} ${t('of')} ${p.sets}`);
    if (p.rep != null || p.target) $('#count').innerHTML = `${state.rep}<small> / ${state.target}</small>`;
    if (p.why) { set('#fact', t(`why.${p.why}`)); $('#w-voice').classList.toggle('on', p.why !== 'no-voice' && p.why !== 'nothing'); if (state.motion) $('#w-body').classList.toggle('on', p.why === 'both' || p.why === 'no-voice' || p.why === 'apart'); }
    if (p.voice != null) $('.stage').classList.toggle('voice', p.voice);
    if (p.breathMs != null && state.phase === 'breathing') bars();
    if (p.phase === 'result') result(p);
    if (p.ear) { $('#w-ear').classList.toggle('on', p.ear === 'ready'); if (p.ear === 'offline') set('#heard', t('offline')); else if ($('#heard').textContent === t('offline')) set('#heard', ''); }
    if (p.saaras != null) $('#heard').innerHTML = p.saaras ? `${t('heard')}: <q lang="${me.lang}">${esc(p.saaras)}</q> (${(p.saarasMs / 1000).toFixed(1)} s)` : '';
    if (p.rung !== undefined || p.syl) { const r = p.syl ?? p.rung; if (r) { set('#rung', String(r)); for (const i of $('#rungs').children) i.classList.toggle('on', +i.dataset.r <= r); } }
  }
  function bars(now = state.breathMs || 0, rest = state.restMs) {
    const top = Math.max(now, rest || 0, 6000), x = $('#extra');
    x.hidden = false;
    const s = (ms) => `${(ms / 1000).toFixed(1)} s`;
    x.innerHTML = `${rest ? `<div class="rest"><b>${t('at_rest')}: ${s(rest)}</b><u style="--w:${rest / top}"></u></div>` : ''}<div><b>${t('now')}: ${s(now)}</b><u style="--w:${now / top}"></u></div>`;
  }
  function result(p) {
    bars(p.nowMs, p.restMs);
    $('#extra').insertAdjacentHTML('beforeend', `<p><b>${Math.round(p.share * 100)}%. ${t(p.band)}</b> (${t(p.by === 'both' ? 'by_both' : 'by_phone')})</p>${p.last ? '' : `<p><b>${t('next')}: ${p.before} → ${p.target} ${t('reps')}</b></p>`}`);
  }
  /** Shows the "are you okay?" buttons. Gives null if nobody answers in time. */
  function choose(kind, ms) {
    return new Promise((done) => {
      const x = $('#extra');
      x.hidden = false;
      x.innerHTML = `<div class="panel">${kind === 'pain' ? `<p>${t('pain_p')}</p>` : `<button class="btn fill wide" id="ok">${t('im_ok')}</button>`}<button class="btn wide" id="end">${t('finish')}</button>${ms ? `<p class="small">${t('auto')}</p>` : ''}</div>`;
      if ($('#ok')) { $('#ok').onclick = () => done('continue'); $('#ok').focus(); }
      $('#end').onclick = () => done('finish');
      if (ms) coach.wait(ms).then(() => done(null));
    });
  }
}

// ---------- after the workout ----------
async function summary(s, { demo, pack }) {
  turn('');
  const day = me.sessions.length + 1;
  const long = s.longest ? `<li><b>${t('s_long')}</b><p class="verse" lang="${pack.lang}">${esc(s.longest.text)}</p>${s.longest.syl} ${t('syl')}</li>` : '';
  const breaths = s.breaths.length ? `<li><b>${t('s_breath')}</b><div class="breath" style="margin-top:.5rem">${s.breaths.map((b) => `<div><span>${t('set')} ${b.set}: ${(b.ms / 1000).toFixed(1)} s, ${Math.round(b.share * 100)}%. ${t(b.band)}</span><u style="--w:${Math.min(1, b.share)}"></u></div>`).join('')}</div></li>` : '';
  app.innerHTML = `<div class="page"><h1>${t(`ended.${s.ended}`)}</h1>
    ${s.ended === 'pain' ? `<p class="err">${t('pain_p')}</p>` : ''}
    <div><p class="count">${s.reps}<small> ${t('reps')}</small></p><p>${t(s.twoWitnesses ? 's_both' : 's_voice')}</p></div>
    <section class="stack"><h2>${t('verse')}</h2><div id="verse" class="stack"><p>${t('writing')}</p></div></section>
    <ul class="list"><li>${s.heardBySaaras} ${t('s_saaras')}</li>${long}${breaths}${s.rests.length ? `<li>${t('s_rest')}: ${s.rests.map((r) => `${r} s`).join(', ')}</li>` : ''}</ul>
    ${demo ? `<p>${t('demo_done')}</p>` : ''}<button class="go" data-go="home">${t('home')}</button><p class="small">${t('note')}</p></div>`;
  window.wefitSummary = s;
  let rec = null;
  if (!demo && s.reps) {
    rec = { day: dayOf(), n: day, move: s.move, reps: s.reps, sets: s.sets, ended: s.ended, lang: pack.lang, breaths: s.breaths, longest: s.longest, verse: null };
    me.sessions.push(rec); keep();
  }
  if (!s.reps || s.ended === 'pain') return void $('#verse').parentElement.remove();
  let v;
  try {
    const r = await fetch(`/api/couplet/${pack.lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ move: s.move, reps: s.reps, day, easier: s.easier > 0, longest: s.longest?.text ?? '' }) });
    if (!r.ok) throw new Error();
    v = await r.json();
  } catch { v = { lines: pack.couplets[(day - 1) % pack.couplets.length], by: 'saved' }; }
  if (rec) { rec.verse = v.lines; rec.by = v.by; keep(); }
  if (!$('#verse')) return;
  $('#verse').innerHTML = `<p class="verse" lang="${pack.lang}">${v.lines.map(esc).join('<br>')}</p><p class="small">${t(v.by === 'saved' ? 'by_saved' : 'by_ai')}</p><button class="btn" id="share">${t('share')}</button>`;
  $('#share').onclick = async () => {
    const text = `${v.lines.join('\n')}\n\nWEFIT`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $('#share').textContent = t('copied'); } } catch { /* closed the share sheet */ }
  };
}

function ballad() {
  const all = me.sessions.filter((s) => s.verse);
  app.innerHTML = `<div class="page"><button class="link" data-go="home" style="justify-self:start">${t('back')}</button><h1>${t('ballad')}</h1><p>${t('ballad_p')}</p>
    ${all.length ? `<ul class="list">${all.map((s) => `<li><p class="small">${t('day')} ${s.n}, ${esc(s.day)}. ${t(s.move)}, ${s.reps} ${t('reps')}</p><p class="verse" lang="${s.lang}">${s.verse.map(esc).join('<br>')}</p></li>`).reverse().join('')}</ul>` : `<p class="verse">${t('ballad_0')}</p>`}</div>`;
}

async function crewPage() {
  const all = await clips.all();
  app.innerHTML = `<div class="page"><button class="link" data-go="home" style="justify-self:start">${t('back')}</button><h1>${t('crew')}</h1><p>${t('crew_p')}</p>
    <div><label class="check"><input type="checkbox" id="on" ${me.crewOn ? 'checked' : ''}><span>${t('crew_on')}</span></label><label class="check"><input type="checkbox" id="savev" ${me.saveVoice ? 'checked' : ''}><span>${t('crew_save')}</span></label></div>
    ${all.length ? `<ul class="list">${all.map((c) => `<li class="row between"><span><b>${c.name ? esc(c.name) : t('me')}</b> ${esc(c.day)}, ${LANGS[c.lang]}</span><span class="row"><button class="btn" data-play="${c.id}">${t('play')}</button><button class="btn" data-del="${c.id}">${t('del')}</button></span></li>`).join('')}</ul>` : `<p>${t('crew_0')}</p>`}
    <section class="stack"><h2>${t('friend')}</h2><label class="stack"><span>${t('friend_n')}</span><input class="text" id="name" maxlength="24" autocomplete="off"></label>
    <label class="check"><input type="checkbox" id="agree"><span>${t('friend_ok')}</span></label><button class="btn" id="rec" disabled>${t('rec')}</button><p id="msg" role="status"></p></section></div>`;
  $('#on').onchange = (e) => { me.crewOn = e.target.checked; keep(); };
  $('#savev').onchange = (e) => { me.saveVoice = e.target.checked; keep(); };
  const ready = () => { $('#rec').disabled = !($('#agree').checked && $('#name').value.trim()); };
  $('#agree').onchange = ready; $('#name').oninput = ready;
  $('#rec').onclick = () => recordFriend($('#name').value.trim());
  for (const b of app.querySelectorAll('[data-play]')) b.onclick = () => {
    const ctx = new AudioContext(), p = new Player(ctx);
    p.start(new Crew(p, {}).toClip(all.find((c) => c.id === +b.dataset.play).pcm));
    setTimeout(() => ctx.close(), 3000);
  };
  for (const b of app.querySelectorAll('[data-del]')) b.onclick = async () => { await clips.remove(+b.dataset.del); crewPage(); };
}
async function recordFriend(name) {
  const msg = $('#msg'), ctx = new AudioContext();
  $('#rec').disabled = true;
  let stream;
  try {
    const pack = await getPack(me.lang);
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    const coach = new Coach({ ctx, player: new Player(ctx), ear: null, pack, show() {}, choose() {} });
    await coach.openMic(ctx.createMediaStreamSource(stream));
    msg.textContent = t('quiet');
    await coach.calibrate(900);
    msg.textContent = `${t('rec_now')}: ${pack.answer.text}!`;
    const a = await coach.listen({ kind: 'rep', line: pack.answer, patient: true });
    coach.close();
    if (!a.heard) { msg.textContent = t('rec_no'); $('#rec').disabled = false; return; }
    await clips.add({ lang: me.lang, day: dayOf(), name, pcm: a.pcm });
    crewPage();
  } catch { msg.textContent = t('mic_no'); $('#rec').disabled = false; } finally { stream?.getTracks().forEach((x) => x.stop()); ctx.close().catch(() => {}); }
}

function settings() {
  const pick = (name, list, now) => `<div class="pick">${list.map(([k, v]) => `<label><input type="radio" name="${name}" value="${k}" ${String(k) === String(now) ? 'checked' : ''}><b>${v}</b></label>`).join('')}</div>`;
  app.innerHTML = `<div class="page"><button class="link" data-go="home" style="justify-self:start">${t('back')}</button><h1>${t('settings')}</h1>
    <fieldset><legend>${t('screen')}</legend>${pick('ui', Object.entries(UI), me.ui ?? 'en')}</fieldset>
    <fieldset><legend>${t('goal')}</legend>${pick('goal', [2, 3, 4, 5].map((n) => [n, n]), me.goal)}</fieldset>
    <section class="stack"><h2>${t('priv_h')}</h2><ul class="list">${t('priv').map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
    <button class="btn" id="wipe">${t('wipe')}</button><p class="small">${t('note')}</p></div>`;
  app.onchange = ({ target }) => { if (target.name === 'ui') { me.ui = target.value; setUi(me.ui); keep(); settings(); } if (target.name === 'goal') { me.goal = +target.value; keep(); } };
  let armed = false;
  $('#wipe').onclick = async (e) => {
    if (!armed) { armed = true; e.target.textContent = t('sure'); return; }
    await wipe(); Object.assign(me, { okOn: null, saveVoice: false, sessions: [], restPass: null });
    e.target.textContent = t('wiped'); e.target.disabled = true;
  };
}

home();
if ('serviceWorker' in navigator && !url.has('act')) navigator.serviceWorker.register('sw.js').catch(() => {});
