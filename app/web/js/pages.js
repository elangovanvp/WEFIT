// The pages you read when you are not moving: your rope, your breath twin, your crew, settings.
import { Coach } from './coach.js';
import { Crew, firstShout, wav } from './crew.js';
import { Player } from './player.js';
import { Rope } from './rope.js';
import { TRUST, Twin, ZONE } from './twin.js';
import { blank, clips, copyOf, dayOf, daysSince, restore, wipe } from './store.js';
import { UI, phoneUi, setUi, t, ui } from './text.js';
import { $, LANGS, app, bar, day, drawMast, esc, mast, pct, screen } from './ui.js';
import { download } from './summary.js';
import { curve, reportCard } from './charts.js';
import { getPack, go, keep, me } from './app.js';
import { book } from './daybook.js';
import { route } from './shell.js';
import { words } from './words.js';

const w = words({
  en: {
    tara: 'Tara, your coach', onscreen: 'Tara on screen', full: 'Full', mini: 'Small', off: 'Off', voice: 'Coach voice', voice_s: 'Tara reads her messages aloud.',
    look: 'Look', theme: 'Colours', dark: 'Dark', light: 'Light', motion: 'Motion', motion_s: 'Animations and 3D movement. Off keeps the screens still.',
    work: 'Workouts', profile: 'Your profile', profile_s: 'Your name, time, food and equipment. Your plan is made from these.', edit: 'Edit your profile',
    daylog: 'Save my day log', daylog_s: 'Meals, water, sleep, training and your profile, as a file for your own records. It cannot be brought back yet.',
  },
  hi: {
    tara: 'आपकी कोच तारा', onscreen: 'स्क्रीन पर तारा', full: 'पूरी', mini: 'छोटी', off: 'बंद', voice: 'कोच की आवाज़', voice_s: 'तारा अपने संदेश बोलकर सुनाती है।',
    look: 'रूप', theme: 'रंग', dark: 'गहरा', light: 'हल्का', motion: 'हलचल', motion_s: 'एनिमेशन और 3D हरकत। बंद करने पर स्क्रीन स्थिर रहती है।',
    work: 'कसरत', profile: 'आपकी प्रोफ़ाइल', profile_s: 'आपका नाम, समय, खाना और सामान। आपकी योजना इन्हीं से बनती है।', edit: 'प्रोफ़ाइल बदलें',
    daylog: 'दिन का लेखा सहेजें', daylog_s: 'खाना, पानी, नींद, कसरत और प्रोफ़ाइल, आपके अपने रिकॉर्ड के लिए एक फ़ाइल में। इसे अभी वापस नहीं लाया जा सकता।',
  },
  ta: {
    tara: 'உங்கள் பயிற்சியாளர் தாரா', onscreen: 'திரையில் தாரா', full: 'முழு', mini: 'சிறிய', off: 'இல்லை', voice: 'பயிற்சியாளர் குரல்', voice_s: 'தாரா தன் செய்திகளை உரக்கப் படிப்பார்.',
    look: 'தோற்றம்', theme: 'நிறம்', dark: 'அடர்', light: 'வெளிர்', motion: 'அசைவு', motion_s: 'அனிமேஷன் மற்றும் 3D அசைவு. அணைத்தால் திரை அசையாது.',
    work: 'பயிற்சிகள்', profile: 'உங்கள் விவரங்கள்', profile_s: 'பெயர், நேரம், உணவு, கருவிகள். உங்கள் திட்டம் இவற்றிலிருந்தே.', edit: 'விவரங்களை மாற்று',
    daylog: 'நாள் பதிவைச் சேமி', daylog_s: 'உணவு, தண்ணீர், தூக்கம், பயிற்சி, உங்கள் விவரங்கள், உங்கள் சொந்தப் பதிவுக்கு ஒரு கோப்பாக. இதை இன்னும் திரும்பக் கொண்டுவர முடியாது.',
  },
});

/** The browser's own bar takes the colour of the page. */
const paper = () => (book.prefs.theme === 'light' ? '#f3eee3' : '#0d0e10');
const page = (h, body) => { screen(`${mast(h)}<div class="page">${body}</div>`, { color: paper() }); drawMast(me.sessions.at(-1)?.marks?.at(-1)); };
const near = (s) => (s < 90 ? `${Math.round(s / 5) * 5}\u00A0${t('u_s')}` : `${(s / 60).toFixed(1)}\u00A0${t('u_min')}`);

/** All workouts on one long rope. It never breaks and never starts again. */
export function rope() {
  const all = me.sessions, knots = all.reduce((a, s) => a + s.reps, 0), f = all.filter((s) => s.facts && s.breaths?.length), a = f.at(-1)?.facts.perRep, b = f[0]?.facts.perRep, moved = f.length > 2 && f.at(-1).move === f[0].move && (a.hi < b.lo || a.lo > b.hi); // only when the two ranges do not even touch
  page(knots ? t('rope_h', { n: knots }) : t('rope'), `<p>${t(knots ? 'rope_p' : 'rope_0')}</p>
    ${f.length ? `<p class="h2">${t('cost_h', { a: pct(a.mid) })} ${moved ? t('cost_b', { b: pct(b.mid) }) : ''}</p>` : ''}
    <ol class="log labels">${all.map((s, i) => `<li class="card"><p><b>${t('day_n', { n: s.n ?? i + 1 })}, ${day(s.day, { day: 'numeric', month: 'short' })}</b><span class="soft">${t(s.move)}, ${t('n_reps', { n: s.reps })}</span></p>${s.marks?.length ? `<canvas data-i="${i}" style="height:${48 * s.marks.length}px" role="img" aria-label="${t('n_reps', { n: s.reps })}"></canvas>` : ''}${s.verse ? `<p class="verse lead" lang="${s.lang}">${s.verse.map(esc).join('<br>')}</p>` : ''}</li>`).reverse().join('')}</ol>
    ${knots ? '' : `<button class="btn go" data-go="start">${t('try_real')}</button>`}`);
  for (const c of app.querySelectorAll('canvas[data-i]')) { const m = all[+c.dataset.i].marks, d = Math.min(2, devicePixelRatio || 1), most = Math.max(8, ...m.map((x) => x.length)); c.width = c.clientWidth * d; c.height = c.clientHeight * d; const g = c.getContext('2d'); g.scale(d, d); m.forEach((row, i) => Rope.print(g, { x: 0, y: 24 + 48 * i, w: c.clientWidth, marks: row, total: most, thick: 26 })); } // one row for each set, so the knots can be counted
}

/** Humdum: what it believes about your breath, how often it was right, and "what if?". */
export function breath() {
  const twin = new Twin(me.twin ?? {}), move = me.move;
  twin.begin({ move, days: daysSince(me.sessions.at(-1)?.day) });
  const f = twin.facts(), g = twin.guesses.filter((x) => x.move === move), last = me.sessions.findLast((s) => s.move === move), range = (r, how) => t('tw_likely', { a: how(r.lo), b: how(r.hi) });
  const state = twin.on ? 'tw_on' : twin.trust.scored >= TRUST.first ? 'tw_lost' : 'tw_off';
  page(t('breath'), `<p>${t('tw_mean')}</p>
    ${g.length ? `<section class="card">${reportCard(g, 'h2')}<p><b>${t(state)}</b></p></section>
      <section class="card"><h2>${t(move)}</h2><p class="lead">${t('tw_cost', { a: pct(f.perRep.mid) })}</p><p class="small soft">${range(f.perRep, pct)}</p><p class="lead">${t('tw_back', { s: near(f.halfBack.mid) })}</p><p class="small soft">${range(f.halfBack, near)}</p></section>` : `<section class="card"><p class="lead">${t('tw_0')}</p></section>`}
    <section class="card"><h2>${t('tw_try')}</h2>
      <label>${t('tw_reps')}: <b id="nr"></b><input type="range" id="r" min="4" max="15" value="${last?.next ?? 8}"></label>
      <label>${t('tw_rest')}: <b id="ns"></b><input type="range" id="s" min="15" max="120" step="5" value="40"></label>
      <p><b>${t('tw_line', { sets: 3 })}</b></p><div id="curve"></div><p id="end" role="status"></p></section>
    <p class="small soft">${t('tw_people')} ${t('tw_not')}</p>`);
  const draw = () => {
    const c = twin.curve({ sets: 3, reps: +$('#r').value, restMs: +$('#s').value * 1000 }), e = c.at(-1);
    $('#nr').textContent = $('#r').value; $('#ns').textContent = $('#s').value;
    $('#curve').innerHTML = curve(c, 3);
    $('#end').textContent = `${t('tw_end', { a: pct(e.share), b: pct(e.lo), c: pct(e.hi) })} ${t(e.share < ZONE.low ? 'w.low' : e.share >= ZONE.high ? 'w.high' : 'w.mid')}`;
  };
  $('#r').oninput = draw; $('#s').oninput = draw; draw();
}

export function crew() {
  const pending = new AbortController();
  page(t('crew'), `<p>${t('crew_p')}</p>
    <div class="card"><label class="switch"><span>${t('crew_on')}</span><input type="checkbox" id="on" ${me.crewOn ? 'checked' : ''}></label><label class="switch"><span>${t('crew_save')}</span><input type="checkbox" id="savev" ${me.saveVoice ? 'checked' : ''}></label></div>
    <div id="who"></div>
    <section class="card"><h2>${t('friend')}</h2><label class="stack tight"><span>${t('friend_n')}</span><input class="field" id="name" maxlength="24" autocomplete="off"></label>
    <label class="check"><input type="checkbox" id="agree"><span>${t('friend_ok')}</span></label><div class="row"><button class="btn fill" id="rec">${t('rec')}</button><button class="btn" id="pick">${t('friend_f')}</button><input type="file" id="file" accept="audio/*,.opus,.ogg,.m4a" hidden></div><p class="small soft">${t('friend_fs')}</p><p id="msg" role="status"></p></section>`);
  $('#on').onchange = (e) => { me.crewOn = e.target.checked; keep(); };
  $('#savev').onchange = (e) => { me.saveVoice = e.target.checked; keep(); };
  const ready = () => { const name = $('#name').value.trim(); if (name && $('#agree').checked) return name; $('#msg').textContent = t('rec_need'); return null; };
  $('#rec').onclick = () => { const name = ready(); if (name) record(name, pending.signal); };
  $('#pick').onclick = () => { if (ready()) $('#file').click(); };
  $('#file').onchange = ({ target }) => { const name = ready(), file = target.files[0]; target.value = ''; if (name && file) voiceNote(name, file, pending.signal); };
  showCrew(pending.signal);
  return () => pending.abort();
}
async function showCrew(signal) {
  const all = await clips.all();
  if (signal.aborted || !$('#who')) return;
  $('#who').innerHTML = all.length ? `<ul class="log card">${all.map((c) => `<li class="who-row"><span><b>${c.name ? esc(c.name) : t('me')}</b><span class="soft">${esc(c.day)}, ${LANGS[c.lang]}</span></span><span class="row"><button class="btn small" data-play="${c.id}">${t('play')}</button>${c.name ? '' : `<button class="btn small" data-send="${c.id}">${t('send')}</button>`}<button class="btn small quiet" data-del="${c.id}">${t('del')}</button></span></li>`).join('')}</ul>` : `<p class="soft">${t('crew_0')}</p>`;
  for (const b of app.querySelectorAll('[data-play]')) b.onclick = () => {
    const ctx = new AudioContext(), p = new Player(ctx);
    p.start(new Crew(p, {}).toClip(all.find((c) => c.id === +b.dataset.play).pcm));
    setTimeout(() => ctx.close(), 3000);
  };
  for (const b of app.querySelectorAll('[data-send]')) b.onclick = async () => { // your own shout, to a friend's phone, by the app you choose
    const file = new File([wav(all.find((c) => c.id === +b.dataset.send).pcm)], 'wefit-shout.wav', { type: 'audio/wav' });
    try { if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }); else download(file, file.name); } catch { /* closed the share sheet */ }
  };
  for (const b of app.querySelectorAll('[data-del]')) b.onclick = async () => { await clips.remove(+b.dataset.del); if (!signal.aborted) go('crew', { back: true }); };
}
/** A friend far away sends a voice note. It is opened on this phone, and only one shout of it is kept. */
async function voiceNote(name, file, signal) {
  const say = (x) => { if (!signal.aborted && $('#msg')) $('#msg').textContent = x; }, ctx = new AudioContext();
  try {
    if (file.size > 12e6) throw new Error('too long');
    const sound = await ctx.decodeAudioData(await file.arrayBuffer()), seconds = Math.min(sound.duration, 60);
    const off = new OfflineAudioContext(1, Math.ceil(seconds * 16000), 16000), src = off.createBufferSource();
    src.buffer = sound; src.connect(off.destination); src.start();
    const pcm = firstShout((await off.startRendering()).getChannelData(0));
    if (signal.aborted) return;
    if (!pcm) return say(t('file_no'));
    await clips.add({ lang: me.lang, day: dayOf(), name, pcm });
    if (!signal.aborted) go('crew', { back: true });
  } catch { say(t('file_no')); } finally { ctx.close().catch(() => {}); }
}
async function record(name, signal) {
  const say = (x) => { if (!signal.aborted && $('#msg')) $('#msg').textContent = x; }, ctx = new AudioContext();
  $('#rec').disabled = true;
  let stream, coach;
  const close = () => {
    stream?.getTracks().forEach((track) => track.stop());
    coach?.close(); coach = null;
    if (ctx.state !== 'closed') ctx.close().catch(() => {});
  };
  signal.addEventListener('abort', close, { once: true });
  try {
    const pack = await getPack(me.lang);
    if (signal.aborted) return;
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    if (signal.aborted) return; // finally also stops a stream that arrived after Back
    coach = new Coach({ ctx, player: new Player(ctx), ear: null, pack, show() {}, choose() {} });
    await coach.openMic(ctx.createMediaStreamSource(stream));
    if (signal.aborted) return;
    say(t('hush'));
    await coach.calibrate(900);
    if (signal.aborted) return;
    say(`${t('rec_now')}: ${pack.answer.text}!`);
    const a = await coach.listen({ kind: 'rep', line: pack.answer, patient: true });
    if (signal.aborted) return;
    close();
    if (!a.heard) { say(t('rec_no')); return; }
    await clips.add({ lang: me.lang, day: dayOf(), name, pcm: a.pcm });
    if (!signal.aborted) go('crew', { back: true });
  } catch { say(t('mic_no')); } finally {
    signal.removeEventListener('abort', close); close();
    if (!signal.aborted && $('#rec')) $('#rec').disabled = false;
  }
}

/** Everything you can say, tried out without a workout. */
export async function say() {
  page(t('say_link'), '<section class="card" id="saywhat"></section>');
  const [{ sayPanel }, pack] = await Promise.all([import('./say.js'), getPack(me.lang)]), el = $('#saywhat');
  if (el) sayPanel(el, pack);
}

export function settings() {
  const pick = (name, list, now) => `<div class="pick">${list.map(([k, v]) => `<label ${name === 'ui' ? `lang="${k}"` : ''}><input type="radio" name="${name}" value="${k}" ${String(k) === String(now) ? 'checked' : ''}>${v}</label>`).join('')}</div>`;
  const seg = (pref, label, list) => `<div class="set-row"><b>${label}</b><div class="seg" role="group" aria-label="${label}">${list.map((k) => `<button type="button" data-pref="${pref}" data-v="${k}" aria-pressed="${book.prefs[pref] === k}">${w(k)}</button>`).join('')}</div></div>`;
  const flip = (id, title, about, on) => `<label class="switch"><span><b>${title}</b><small>${about}</small></span><input type="checkbox" id="${id}" ${on ? 'checked' : ''}></label>`;
  page(t('settings'), `<section class="card"><h2>${w('tara')}</h2>${seg('companion', w('onscreen'), ['full', 'mini', 'off'])}${flip('voice', w('voice'), w('voice_s'), book.prefs.voice)}</section>
    <section class="card"><h2>${w('look')}</h2>${seg('theme', w('theme'), ['dark', 'light'])}${flip('motion', w('motion'), w('motion_s'), book.prefs.motion !== 'off')}<fieldset><legend>${t('screen')}</legend>${pick('ui', Object.entries(UI), ui())}</fieldset></section>
    <section class="card"><h2>${w('work')}</h2><fieldset><legend>${t('goal')}</legend>${pick('goal', [2, 3, 4, 5].map((n) => [n, n]), me.goal)}</fieldset>${flip('asks', t('ask_h'), t('ask_s'), me.ask !== false)}<button class="btn wide" data-go="say">${t('say_link')}</button></section>
    <section class="card"><h2>${w('profile')}</h2><p class="soft">${w('profile_s')}</p><button class="btn wide" data-go="onboard">${w('edit')}</button></section>
    <section class="card"><h2>${t('priv_h')}</h2><ul class="plain">${t('priv').map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
    <section class="card"><h2>${t('copy_h')}</h2><p>${t('copy_s')}</p><div class="row"><button class="btn" id="copy">${t('copy_save')}</button><button class="btn" id="back">${t('copy_back')}</button><input type="file" id="file" accept=".json,application/json" hidden></div><p id="msg" role="status"></p><p class="small soft">${w('daylog_s')}</p><div class="row"><button class="btn" id="daylog">${w('daylog')}</button></div></section>
    <section class="card danger-zone"><button class="btn danger wide" id="wipe">${t('wipe')}</button></section>
    <p class="small soft">${t('made')} ${t('note')}</p>`);
  $('.page').onclick = ({ target }) => {
    const b = target.closest('[data-pref]');
    if (!b) return;
    book.setPrefs({ [b.dataset.pref]: b.dataset.v });
    for (const x of app.querySelectorAll(`[data-pref="${b.dataset.pref}"]`)) x.setAttribute('aria-pressed', x === b);
    bar(paper());
  };
  $('#daylog').onclick = () => download(new Blob([JSON.stringify(book.export(), null, 2)], { type: 'application/json' }), `wefit-day-log-${dayOf()}.json`);
  const again = () => { route('settings'); settings(); }; // drawn again at once, so what follows finds the new page
  app.onchange = ({ target }) => {
    if (target.name === 'ui') { me.ui = target.value; setUi(me.ui); keep(); again(); $(`[name=ui][value=${me.ui}]`).focus(); }
    if (target.id === 'asks') { me.ask = target.checked; me.silent = 0; keep(); }
    if (target.id === 'voice') book.setPrefs({ voice: target.checked });
    if (target.id === 'motion') book.setPrefs({ motion: target.checked ? 'full' : 'off' });
    if (target.name === 'goal') { me.goal = +target.value; keep(); }
  };
  $('#copy').onclick = () => download(new Blob([copyOf(me)], { type: 'application/json' }), `wefit-${dayOf()}.json`);
  $('#back').onclick = () => $('#file').click();
  $('#file').onchange = async ({ target }) => {
    const file = target.files[0]; target.value = '';
    if (!file) return;
    const before = JSON.stringify(me), revision = eraseCount;
    let n = null;
    try {
      if (file.size < 4e6) {
        const text = await file.text();
        if (!target.isConnected || revision !== eraseCount || $('#wipe').disabled) return;
        n = restore(me, text);
      }
      if (n !== null) new Twin(me.twin ?? {}).begin({ move: me.move });
    } catch { Object.assign(me, JSON.parse(before)); n = null; }
    if (n !== null) keep();
    $('#msg').textContent = n === null ? t('copy_no') : t('copy_ok', { n });
  };
  let armed = false, eraseCount = 0;
  $('#wipe').onclick = async ({ target }) => {
    if (!armed) { armed = true; target.textContent = t('sure'); return; }
    target.disabled = true; eraseCount++;
    delete window.wefitSummary;
    await wipe(me);
    book.wipe(); // the profile, the day log and the app's own settings, too
    const { lang, move, ui: words } = me;
    for (const k of Object.keys(me)) delete me[k];
    Object.assign(me, blank(), { lang, move, ui: words ?? phoneUi() });
    armed = false;
    if (target.isConnected) { again(); $('#msg').textContent = t('wiped'); }
  };
}
