// After the workout: what you did, what it changed, the label, what was decided and why, and when to come back.
// Every number on this page is counted from this workout or from the history on this phone.
import { dayOf, mondayOf, week } from './store.js';
import { LINES, t, ui } from './text.js';
import { $, day, esc, link, screen, secs } from './ui.js';
import { Rope } from './rope.js';
import { drawLabel } from './label.js';
import { reasons } from './stage.js';
import { reportCard } from './charts.js';
import { openingOn, seeDoctor } from './why.js';
import { bestCue, planPanel, settle } from './plan.js';
import { keep, me } from './app.js';
import { buddy, route } from './shell.js';
import { celebrate, reveal, still } from './fx.js';
import { book } from './daybook.js';
import { words } from './words.js';

const w = words({
  en: { week: 'What changed this week', added: 'Today is now part of your week.', again: 'Today was already part of your week.', reps: 'Reps this week', from: '{n} from this workout', knots: 'Knots on your rope', was: 'before this workout: {n}', best: 'Your most in one workout: {move}', before: 'your earlier best: {n}', see: 'See your progress', cheer: '{what}, tied into your rope. Well done.' },
  hi: { week: 'इस हफ़्ते क्या बदला', added: 'आज का दिन अब आपके हफ़्ते में जुड़ गया।', again: 'आज का दिन पहले से आपके हफ़्ते में था।', reps: 'इस हफ़्ते के रेप', from: 'इस कसरत से {n}', knots: 'आपकी रस्सी की गाँठें', was: 'इस कसरत से पहले: {n}', best: 'एक कसरत में सबसे ज़्यादा: {move}', before: 'पिछला सबसे अच्छा: {n}', see: 'अपनी प्रगति देखें', cheer: '{what}, आपकी रस्सी में बँध गए। बहुत बढ़िया।' },
  ta: { week: 'இந்த வாரம் என்ன மாறியது', added: 'இன்றைய நாள் உங்கள் வாரத்தில் சேர்ந்தது.', again: 'இன்றைய நாள் ஏற்கெனவே உங்கள் வாரத்தில் இருந்தது.', reps: 'இந்த வார ரெப்கள்', from: 'இந்தப் பயிற்சியில் {n}', knots: 'உங்கள் கயிற்றின் முடிச்சுகள்', was: 'இந்தப் பயிற்சிக்கு முன்: {n}', best: 'ஒரே பயிற்சியில் அதிகம்: {move}', before: 'முந்தைய சிறந்தது: {n}', see: 'உங்கள் முன்னேற்றத்தைப் பாருங்கள்', cheer: '{what} உங்கள் கயிற்றில் சேர்ந்தன. அருமை.' },
});

const FULL = { some: 2, low: 2, high: 1 };

/** What is kept of one workout, on this phone only. */
export function record(s, { id, n, lang }) {
  const { move, reps, tries, start, slow, sets, ended, breaths, longest, marks, next, facts, quiet } = s;
  return { id, day: dayOf(), n, move, reps, tries, start, slow, sets, ended: ended === 'heavy' ? 'stopped' : ended, // some things nobody has to find in a diary
     lang, breaths, longest, marks: marks.filter((m) => m.length), next, facts, quiet, verse: null };
}

/** What this workout really changed, read back from what is saved. */
function gains(rec) {
  const before = me.sessions.filter((x) => x.id !== rec.id), today = dayOf(), from = dayOf(mondayOf()), inWeek = me.sessions.filter((x) => x.day >= from && x.day <= today);
  const same = before.filter((x) => x.move === rec.move && x.reps > 0), most = same.length ? Math.max(...same.map((x) => x.reps)) : null, sum = (list) => list.reduce((n, x) => n + x.reps, 0);
  return { now: week(me), was: week({ ...me, sessions: before }), days: new Set(inWeek.map((x) => x.day)), today, reps: sum(inWeek), knots: sum(me.sessions), best: most !== null && rec.reps > most ? most : null };
}

/** This week as seven days, and the numbers that moved. */
function progress(g, rec) {
  const dates = Array.from({ length: 7 }, (_, i) => { const d = mondayOf(); d.setDate(d.getDate() + i); return d; });
  const line = (name, value, note, cls = '') => `<li class="${cls}"><span>${name}</span><b>${value}</b><small>${note}</small></li>`;
  return `<section class="card" data-reveal><h2>${w('week')}</h2>
    <div class="week" role="img" aria-label="${esc(t('week_n', { a: g.now.done, b: g.now.goal }))}">${dates.map((d) => { const k = dayOf(d); return `<span class="${g.days.has(k) ? 'on' : ''}${k === g.today ? ' today' : ''}"><i></i>${esc(day(d, { weekday: 'narrow' }))}</span>`; }).join('')}</div>
    <p><b>${g.now.done >= g.now.goal ? t('goal_met') : t('week_n', { a: g.now.done, b: g.now.goal })}</b><br><span class="soft">${w(g.now.days > g.was.days ? 'added' : 'again')}</span></p>
    <ul class="facts">${g.best !== null ? line(w('best', { move: t(rec.move) }), rec.reps, w('before', { n: g.best }), 'best') : ''}${line(w('reps'), g.reps, w('from', { n: rec.reps }))}${line(w('knots'), g.knots, w('was', { n: g.knots - rec.reps }))}</ul>
    <button class="btn wide" data-go="progress">${w('see')}</button></section>`;
}

/** The knots of this workout are tied once more, one after the other, and the count goes up with them. */
function tieAgain(canvas, number, marks, reps, done) {
  const rows = marks.filter((m) => m.length), total = rows.reduce((n, m) => n + m.length, 0);
  if (!total) { canvas.hidden = true; done(); return () => {}; }
  const HIGH = 52, width = canvas.clientWidth, d = Math.min(2, devicePixelRatio || 1), most = Math.max(8, ...rows.map((m) => m.length)), step = Math.min(120, 1500 / total);
  canvas.style.height = `${HIGH * rows.length}px`; canvas.width = width * d; canvas.height = HIGH * rows.length * d;
  const g = canvas.getContext('2d');
  const paint = (k, grow) => {
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, width, HIGH * rows.length);
    let left = k;
    rows.forEach((row, i) => { const newest = left > 0 && left <= row.length, n = Math.max(0, Math.min(row.length, left)); left -= row.length; Rope.print(g, { x: 0, y: HIGH * (i + 0.5), w: width, marks: row.slice(0, n), total: most, thick: 26, grow: newest ? grow : 1 }); });
  };
  const finish = () => { paint(total, 1); if (number) number.textContent = reps; done(); };
  if (still() || document.hidden) { finish(); return () => {}; }
  let raf = 0, start = null;
  const tick = (now) => {
    if (!canvas.isConnected) return;
    start ??= now + 250;
    const at = Math.max(0, now - start) / step, k = Math.min(total, Math.floor(at) + (now >= start ? 1 : 0)), part = Math.min(1, at % 1 * 1.4);
    if (at >= total) return finish();
    paint(k, 0.5 + 0.5 * part + 0.25 * Math.sin(Math.PI * part)); // a little over, then tight
    if (number) number.textContent = Math.round((reps * k) / total);
    raf = requestAnimationFrame(tick);
  };
  paint(0, 1); if (number) number.textContent = 0;
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

export function summary(s, { demo, pack, twin, past, active, id }) {
  const n = past.length + 1, pain = s.ended === 'pain', heavy = s.ended === 'heavy', missed = Object.entries(s.missedWhy), last = me.plan?.cue;
  let rec = null;
  if (!demo && s.tries) { rec = record(s, { id, n, lang: pack.lang }); me.sessions.push(rec); settle(me); keep(); }
  if (!demo && pain) { me.hurt = dayOf(); me.okOn = null; keep(); } // no more today, and the health questions come again
  route('summary');
  history.replaceState({ name: 'home' }, '', location.pathname + location.search); // Back from what comes next must never start a workout again
  if (heavy) { // no numbers, no label, no cheering, no company
    return screen(`<div class="after hush"><div class="page"><h1>${t('ended.heavy')}</h1><p>${t('heavy_p')}</p><a class="btn fill" href="tel:14416">${t('call_14416')}</a><button class="btn go" data-go="home">${t('home')}</button></div></div>`, { color: paper() });
  }
  const hush = pain || s.ended === 'no-reply', tied = s.reps > 0 && !pain, moved = rec && tied && !hush ? gains(rec) : null;
  const cheer = !demo && s.ended === 'done' && s.reps > 0; // only a workout that was finished, and really yours
  screen(`<div class="after${hush ? ' hush' : ''}"><div class="page${tied ? ' two-up' : ''}">
    <div class="col">
    <header class="win"><h1>${t(`ended.${s.ended}`)}</h1>
      ${pain ? `<p>${t('pain_p')}</p><a class="btn fill" href="tel:112">${t('call_112')}</a>` : ''}${!demo && seeDoctor(me.sessions) ? `<p class="lead">${t(`open.${seeDoctor(me.sessions)}`)}</p>` : ''}
      ${tied ? `<h2 class="hero-n">${count(s, '<b id="bign">')}</h2><canvas class="tie-art" id="tie" aria-hidden="true"></canvas>` : s.reps || !pain ? `<h2>${count(s)}</h2>` : ''}
      ${demo && tied ? `<p><span class="tag">${t('demo_tag')}</span></p>` : ''}
      <p class="how">${s.reps ? t(s.quiet ? 'by_body' : s.voiceOnly || !s.twoWitnesses ? 'by_voice' : 'by_both') : ''} ${missed.map(([why, k]) => t('missed', { n: k, why: t(`missed_w.${why}`) })).join(' ')}${s.writtenBySaaras ? ` ${t('saaras_n', { a: s.heardBySaaras, b: s.writtenBySaaras, w: `<span lang="${pack.lang}">${pack.answer.text}</span>` })}` : ''}</p>${s.ownMade ? `<p>${t('own_n', { w: `<span lang="${pack.lang}">${esc(s.topic)}</span>`, n: s.ownMade, k: s.ownSaid ?? 0 })}</p>` : ''}${!demo && !pain && n < 3 && s.reps ? `<p class="how">${t('sore')}</p>` : ''}</header>
    ${moved ? progress(moved, rec) : ''}
    ${demo && !pain ? `<section class="stack tight"><button class="btn go" data-go="start">${t('try_real')}</button><p class="small soft">${t('demo_done')}</p></section><section class="stack card" id="saywhat"></section>` : ''}
    ${pain || !(rec || demo) ? '' : '<section class="stack tight card" id="plan"></section>'}
    </div>
    <div class="col">
    ${s.reps && !pain ? `<section class="stack"><canvas class="label-art" id="art" role="img"></canvas><p class="small soft" id="by" role="status">${t('writing')}</p>
      <div class="row"><button class="btn fill" id="share">${t('share')}</button><button class="btn" id="save">${t('save_img')}</button></div></section>` : ''}
    <section class="stack"><button class="btn ${demo ? 'wide' : 'go'}" data-go="home">${t('home')}</button></section>
    ${s.ledger.length > 1 ? `<details class="fold card"><summary><h2>${t('log_h')}</h2></summary><ol class="log">${s.ledger.filter((e) => e.kind !== 'pace' || e.why === 'asked').map((e) => entry(e, s)).join('')}</ol></details>` : ''}
    ${twin.guesses.length ? `<section class="stack tight card">${demo ? `<p><b>${t('demo_day')}</b></p>` : ''}${reportCard(twin.guesses)}</section>` : ''}
    ${demo ? '<details class="fold card" id="three" hidden></details>' : ''}
    <p class="small soft">${t('note')}</p></div></div></div>`, { color: paper() });
  const off = reveal($('.after'));
  let hushed = 0;
  const untie = tied ? tieAgain($('#tie'), $('#bign'), s.marks, s.reps, () => {
    if (!cheer || !$('#bign')) return;
    const box = $('#bign').getBoundingClientRect();
    celebrate({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
    buddy.celebrate(s.quiet && book.prefs.voice ? '' : w('cheer', { what: count(s) })); // in quiet mode nothing about the workout leaves the phone, so she does not read it aloud
    hushed = setTimeout(() => buddy.quiet(), 4500); // then the numbers behind her are clear again
  }) : () => {};
  if (demo) Promise.all([import('./bodies.js'), import('./charts.js')]).then(([{ BODIES, future }, { threeLines }]) => { // worked out now, with the rules that just ran
    const el = $('#three'), rows = Object.entries(BODIES).map(([k, cost]) => [t(`body.${k}`), future(cost)]).sort((a, b) => b[1].at(-1) - a[1].at(-1));
    if (el) { el.innerHTML = `<summary><h2>${t('three_h')}</h2></summary>${threeLines(rows)}<p class="small soft">${t('three_p')}</p>`; el.hidden = false; }
  }).catch(() => {});
  if ($('#saywhat')) import('./say.js').then(({ sayPanel }) => { const el = $('#saywhat'); if (el) sayPanel(el, pack); }).catch(() => {});
  if ($('#plan')) planPanel($('#plan'), {
    days: [1, 2, 3], first: FULL[active], cue: demo ? 'tea' : bestCue(me.kept, last), kept: demo ? {} : me.kept, minutes: Math.max(3, Math.ceil((s.seconds ?? 300) / 60)),
    size: (d) => { const { open: o } = openingOn({ move: s.move, past: demo ? [...past, record(s, { id, n, lang: pack.lang })] : me.sessions, active, gentle: !demo && me.gentle, twin: twin.toJSON(), now: new Date(`${d}T12:00`).getTime() }); return { why: o.why, sets: o.sets, n: o.reps, allow: s.next, what: t(`start_l.${s.move}`) }; },
    save: (p) => { if (!demo) { me.plan = p; keep(); } },
  });
  if ($('#art')) verse(s, { pack, n, rec });
  return () => { off(); untie(); clearTimeout(hushed); buddy.quiet(); };
}

/** Without a motion sensor we heard answers. We did not see squats, so we do not say so. `open` wraps the number. */
const count = (s, open = '') => t(s.twoWitnesses || s.quiet ? 'n_reps' : 'n_says', { n: open ? `${open}${s.reps}</b>` : s.reps });
/** The browser's own bar takes the colour of the page. */
const paper = () => (book.prefs.theme === 'light' ? '#f3eee3' : '#0d0e10');

/** One decision as a heading and its reasons, straight from the ledger. */
function entry(e, s) {
  const k = (x, v) => t(`log.${x}`, v), li = (b, more = '') => `<li>${more ? `<details><summary><b>${b}</b></summary><p>${more}</p></details>` : `<b>${b}</b>`}</li>`;
  if (e.kind === 'open') return li(k('open', e), t(`open.${e.why}`));
  if (e.kind === 'set') return li(k(e.last ? 'last' : e.from === e.to ? 'same' : 'set', e), reasons(e, s.breaths.find((b) => b.set === e.set)).join(' '));
  if (e.kind === 'hand') return li(k(e.on ? 'hand_on' : 'hand_off'), t('w.trust', { r: e.right, n: e.scored }));
  if (e.kind === 'rest') return li(k(e.quiet ? 'rest_q' : 'rest', { set: e.set, s: e.seconds }));
  if (e.kind === 'more-rest') return li(k('more_rest', e));
  if (e.kind === 'pace') return li(k(e.way));
  return li(k(e.kind, e));
}

async function verse(s, { pack, n, rec }) {
  const art = $('#art'), b = s.breaths.at(-1);
  const facts = [day(Date.now(), { day: 'numeric', month: 'short' }), s.twoWitnesses || s.quiet ? t(s.move) : t('by_voice').replace(/[.।]$/, ''), ...(b ? [`${secs(b.ms)} ${t('r_now')}`] : [])];
  const draw = (v) => drawLabel(art, { chant: pack.answer.text + (/[!]$/.test(pack.answer.text) ? '' : '!'), marks: s.marks, reps: s.reps, verse: v, facts, single: !s.twoWitnesses });
  art.setAttribute('aria-label', `${count(s)}. ${t('lab.knots')}. ${t('lab.rays')}.`);
  await draw(null);
  const picture = () => new Promise((ok) => art.toBlob(ok, 'image/png')), address = link(`?lang=${pack.lang}`); // both buttons work at once, with or without the verse
  let v = null;
  $('#save').onclick = async () => download(await picture(), 'wefit.png');
  $('#share').onclick = async () => {
    const files = [new File([await picture()], 'wefit.png', { type: 'image/png' })], text = [...(v?.lines ?? []), t('share_t', { n: s.reps }), address].join('\n');
    try {
      if (navigator.canShare?.({ files })) await navigator.share({ files, text });
      else if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); $('#share').textContent = t('copied'); }
    } catch { /* closed the share sheet */ }
  };
  try {
    if (s.quiet) throw new Error(); // Keep workout details on the device in quiet mode.
    const r = await fetch(`api/couplet/${pack.lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ move: s.move, day: n, easier: s.easier > 0, longest: s.longest?.text ?? '', topic: s.topic ?? '' }) });
    if (!r.ok) throw new Error();
    v = await r.json();
  } catch { v = { lines: pack.couplets[(n - 1) % pack.couplets.length], by: 'saved' }; }
  if (rec) { rec.verse = v.lines; rec.by = v.by; keep(); }
  if (!art.isConnected) return;
  await draw(v.lines);
  art.setAttribute('aria-label', `${art.getAttribute('aria-label')} ${v.lines.join(' ')}`);
  const sense = ui() === 'en' && v.lines.every((l) => LINES[l]) ? ` “${v.lines.map((l) => LINES[l]).join('. ')}.”` : '';
  $('#by').textContent = `${t(v.by === 'saved' ? 'by_saved' : 'by_ai')}.${sense} ${t('lab.knots')}.`;
}

export function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
