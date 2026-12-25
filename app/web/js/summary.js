// After the workout: the label, what was decided and why, and when to come back.
import { dayOf } from './store.js';
import { t } from './text.js';
import { $, day, esc, screen, secs } from './ui.js';
import { INK } from './rope.js';
import { drawLabel } from './label.js';
import { reasons } from './stage.js';
import { reportCard } from './charts.js';
import { keep, me } from './app.js';

const FULL = { some: 2, low: 2, high: 1 };

/** What is kept of one workout, on this phone only. */
export function record(s, { id, n, lang }) {
  const { move, reps, tries, start, slow, sets, ended, breaths, longest, marks, next, facts, quiet } = s;
  return { id, day: dayOf(), n, move, reps, tries, start, slow, sets, ended: ended === 'heavy' ? 'stopped' : ended, // some things nobody has to find in a diary
     lang, breaths, longest, marks: marks.filter((m) => m.length), next, facts, quiet, verse: null };
}

export function summary(s, { demo, pack, twin, past, active, id }) {
  const n = past.length + 1, pain = s.ended === 'pain', heavy = s.ended === 'heavy', missed = Object.entries(s.missedWhy), next = new Date(Date.now() + FULL[active] * 864e5);
  let rec = null;
  if (!demo && s.tries) { rec = record(s, { id, n, lang: pack.lang }); me.sessions.push(rec); keep(); }
  if (heavy) { // no numbers, no label, no cheering
    return screen(`<div class="after"><div class="page"><h1>${t('ended.heavy')}</h1><p>${t('heavy_p')}</p><a class="btn fill" href="tel:14416">${t('call_14416')}</a><button class="btn go" data-go="home">${t('home')}</button></div></div>`, { color: INK.you });
  }
  screen(`<div class="after"><div class="page">
    <h1>${t(`ended.${s.ended}`)}</h1>
    ${pain ? `<p>${t('pain_p')}</p><a class="btn fill" href="tel:112">${t('call_112')}</a>` : ''}
    ${s.reps && !pain ? `<section class="stack"><canvas class="label-art" id="art" role="img"></canvas><p class="small" id="by" role="status">${t('writing')}</p>
      <div class="row"><button class="btn fill" id="share">${t('share')}</button><button class="btn" id="save">${t('save_img')}</button></div></section>` : ''}
    <section class="stack tight"><h2>${count(s)}</h2><p>${s.reps ? t(s.quiet ? 'by_body' : s.voiceOnly || !s.twoWitnesses ? 'by_voice' : 'by_both') : ''} ${missed.map(([why, k]) => t('missed', { n: k, why: t(`missed_w.${why}`) })).join(' ')}${s.writtenBySaaras ? ` ${t('saaras_n', { a: s.heardBySaaras, b: s.writtenBySaaras, w: `<span lang="${pack.lang}">${pack.answer.text}</span>` })}` : ''}</p>${s.ownMade ? `<p>${t('own_n', { w: `<span lang="${pack.lang}">${esc(s.topic)}</span>`, n: s.ownMade, k: s.ownSaid ?? 0 })}</p>` : ''}</section>
    ${s.ledger.length > 1 ? `<section class="stack"><h2>${t('log_h')}</h2><ol class="log">${s.ledger.filter((e) => e.kind !== 'pace' || e.why === 'asked').map((e) => entry(e, s)).join('')}</ol></section>` : ''}
    ${twin.guesses.length ? `<section class="stack tight">${demo ? `<p><b>${t('demo_day')}</b></p>` : ''}${reportCard(twin.guesses)}</section>` : ''}
    ${demo ? '<section class="stack tight" id="three" hidden></section><section class="stack" id="saywhat"></section>' : ''}
    <section class="stack">${demo ? `<p>${t('demo_done')}</p><button class="btn go" data-go="start">${t('try_real')}</button><button class="btn wide" data-go="home">${t('home')}</button>`
      : `${pain ? '' : `<p>${n < 3 && s.reps ? `${t('sore')} ` : ''}${t('again', { day: day(next) })}</p><button class="btn wide" id="cal">${t('remind', { day: day(next) })}</button>`}<button class="btn go" data-go="home">${t('home')}</button>`}</section>
    <p class="small">${t('note')}</p></div></div>`, { color: INK.you });
  if (demo) Promise.all([import('./bodies.js'), import('./charts.js')]).then(([{ BODIES, future }, { threeLines }]) => { // worked out now, with the rules that just ran
    const el = $('#three'), rows = Object.entries(BODIES).map(([k, cost]) => [t(`body.${k}`), future(cost)]).sort((a, b) => b[1].at(-1) - a[1].at(-1));
    if (el) { el.innerHTML = `<h3>${t('three_h')}</h3>${threeLines(rows)}<p class="small">${t('three_p')}</p>`; el.hidden = false; }
  }).catch(() => {});
  if (demo) import('./say.js').then(({ sayPanel }) => { const el = $('#saywhat'); if (el) sayPanel(el, pack); }).catch(() => {});
  if ($('#cal')) $('#cal').onclick = () => download(new Blob([ics(next, Math.max(3, Math.ceil((s.seconds ?? 300) / 60)))], { type: 'text/calendar' }), 'wefit.ics');
  if ($('#art')) verse(s, { pack, n, rec });
}

/** Without a motion sensor we heard answers. We did not see squats, so we do not say so. */
const count = (s) => t(s.twoWitnesses || s.quiet ? 'n_reps' : 'n_says', { n: s.reps });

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
  const facts = [day(Date.now(), { day: 'numeric', month: 'short' }), s.twoWitnesses || s.quiet ? t(s.move) : t('by_voice').replace(/[.।]$/, ''), ...(b ? [`${secs(b.ms)}`] : [])];
  const draw = (v) => drawLabel(art, { chant: pack.answer.text + (/[!]$/.test(pack.answer.text) ? '' : '!'), marks: s.marks, reps: s.reps, verse: v, facts, single: !s.twoWitnesses });
  art.setAttribute('aria-label', `${count(s)}. ${t('lab.knots')}. ${t('lab.rays')}.`);
  await draw(null);
  const picture = () => new Promise((ok) => art.toBlob(ok, 'image/png')), link = `${location.origin}/?lang=${pack.lang}`; // both buttons work at once, with or without the verse
  let v = null;
  $('#save').onclick = async () => download(await picture(), 'wefit.png');
  $('#share').onclick = async () => {
    const files = [new File([await picture()], 'wefit.png', { type: 'image/png' })], text = [...(v?.lines ?? []), t('share_t', { n: s.reps }), link].join('\n');
    try {
      if (navigator.canShare?.({ files })) await navigator.share({ files, text });
      else if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); $('#share').textContent = t('copied'); }
    } catch { /* closed the share sheet */ }
  };
  try {
    const r = await fetch(`/api/couplet/${pack.lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ move: s.move, day: n, easier: s.easier > 0, longest: s.longest?.text ?? '', topic: s.topic ?? '' }) });
    if (!r.ok) throw new Error();
    v = await r.json();
  } catch { v = { lines: pack.couplets[(n - 1) % pack.couplets.length], by: 'saved' }; }
  if (rec) { rec.verse = v.lines; rec.by = v.by; keep(); }
  if (!art.isConnected) return;
  await draw(v.lines);
  art.setAttribute('aria-label', `${art.getAttribute('aria-label')} ${v.lines.join(' ')}`);
  $('#by').textContent = `${t(v.by === 'saved' ? 'by_saved' : 'by_ai')}. ${t('lab.knots')}.`;
}

export function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
/** A calendar entry at the same time of day. It is the phone's own reminder, not one of ours. */
function ics(at, minutes) {
  const z = (d) => `${d.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WEFIT//EN', 'BEGIN:VEVENT', `UID:${at.getTime()}@wefit`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(at)}`, `DURATION:PT${minutes}M`, `SUMMARY:${t('remind_t', { n: minutes })}`, `DESCRIPTION:${location.origin}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
