// After the workout: the label, what was decided and why, and when to come back.
import { dayOf } from './store.js';
import { LINES, t, ui } from './text.js';
import { $, day, esc, link, screen, secs } from './ui.js';
import { INK } from './rope.js';
import { drawLabel } from './label.js';
import { reasons } from './stage.js';
import { reportCard } from './charts.js';
import { openingOn, seeDoctor } from './why.js';
import { bestCue, planPanel, settle } from './plan.js';
import { keep, me } from './app.js';

const FULL = { some: 2, low: 2, high: 1 };

/** What is kept of one workout, on this phone only. */
export function record(s, { id, n, lang }) {
  const { move, reps, tries, start, slow, sets, ended, breaths, longest, marks, next, facts, quiet } = s;
  return { id, day: dayOf(), n, move, reps, tries, start, slow, sets, ended: ended === 'heavy' ? 'stopped' : ended, // some things nobody has to find in a diary
     lang, breaths, longest, marks: marks.filter((m) => m.length), next, facts, quiet, verse: null };
}

export function summary(s, { demo, pack, twin, past, active, id }) {
  const n = past.length + 1, pain = s.ended === 'pain', heavy = s.ended === 'heavy', missed = Object.entries(s.missedWhy), last = me.plan?.cue;
  let rec = null;
  if (!demo && s.tries) { rec = record(s, { id, n, lang: pack.lang }); me.sessions.push(rec); settle(me); keep(); }
  if (!demo && pain) { me.hurt = dayOf(); me.okOn = null; keep(); } // no more today, and the health questions come again
  if (heavy) { // no numbers, no label, no cheering
    return screen(`<div class="after"><div class="page"><h1>${t('ended.heavy')}</h1><p>${t('heavy_p')}</p><a class="btn fill" href="tel:14416">${t('call_14416')}</a><button class="btn go" data-go="home">${t('home')}</button></div></div>`, { color: INK.you });
  }
  screen(`<div class="after"><div class="page">
    <h1>${t(`ended.${s.ended}`)}</h1>
    ${pain ? `<p>${t('pain_p')}</p><a class="btn fill" href="tel:112">${t('call_112')}</a>` : ''}${!demo && seeDoctor(me.sessions) ? `<p class="lead">${t(`open.${seeDoctor(me.sessions)}`)}</p>` : ''}
    ${s.reps && !pain ? `<section class="stack"><canvas class="label-art" id="art" role="img"></canvas><p class="small" id="by" role="status">${t('writing')}</p>
      <div class="row"><button class="btn fill" id="share">${t('share')}</button><button class="btn" id="save">${t('save_img')}</button></div></section>` : ''}
    <section class="stack tight">${s.reps || !pain ? `<h2>${count(s)}</h2>` : ''}<p>${s.reps ? t(s.quiet ? 'by_body' : s.voiceOnly || !s.twoWitnesses ? 'by_voice' : 'by_both') : ''} ${missed.map(([why, k]) => t('missed', { n: k, why: t(`missed_w.${why}`) })).join(' ')}${s.writtenBySaaras ? ` ${t('saaras_n', { a: s.heardBySaaras, b: s.writtenBySaaras, w: `<span lang="${pack.lang}">${pack.answer.text}</span>` })}` : ''}</p>${s.ownMade ? `<p>${t('own_n', { w: `<span lang="${pack.lang}">${esc(s.topic)}</span>`, n: s.ownMade, k: s.ownSaid ?? 0 })}</p>` : ''}${!demo && !pain && n < 3 && s.reps ? `<p>${t('sore')}</p>` : ''}</section>
    ${demo && !pain ? `<section class="stack tight"><button class="btn go" data-go="start">${t('try_real')}</button><p class="small">${t('demo_done')}</p></section><section class="stack" id="saywhat"></section>` : ''}
    ${pain || !(rec || demo) ? '' : '<section class="stack tight" id="plan"></section>'}
    <section class="stack"><button class="btn ${demo ? 'wide' : 'go'}" data-go="home">${t('home')}</button></section>
    ${s.ledger.length > 1 ? `<details class="fold"><summary><h2>${t('log_h')}</h2></summary><ol class="log">${s.ledger.filter((e) => e.kind !== 'pace' || e.why === 'asked').map((e) => entry(e, s)).join('')}</ol></details>` : ''}
    ${twin.guesses.length ? `<section class="stack tight">${demo ? `<p><b>${t('demo_day')}</b></p>` : ''}${reportCard(twin.guesses)}</section>` : ''}
    ${demo ? '<details class="fold" id="three" hidden></details>' : ''}
    <p class="small">${t('note')}</p></div></div>`, { color: INK.you });
  if (demo) Promise.all([import('./bodies.js'), import('./charts.js')]).then(([{ BODIES, future }, { threeLines }]) => { // worked out now, with the rules that just ran
    const el = $('#three'), rows = Object.entries(BODIES).map(([k, cost]) => [t(`body.${k}`), future(cost)]).sort((a, b) => b[1].at(-1) - a[1].at(-1));
    if (el) { el.innerHTML = `<summary><h2>${t('three_h')}</h2></summary>${threeLines(rows)}<p class="small">${t('three_p')}</p>`; el.hidden = false; }
  }).catch(() => {});
  if ($('#saywhat')) import('./say.js').then(({ sayPanel }) => { const el = $('#saywhat'); if (el) sayPanel(el, pack); }).catch(() => {});
  if ($('#plan')) planPanel($('#plan'), {
    days: [1, 2, 3], first: FULL[active], cue: demo ? 'tea' : bestCue(me.kept, last), kept: demo ? {} : me.kept, minutes: Math.max(3, Math.ceil((s.seconds ?? 300) / 60)),
    size: (d) => { const { open: o } = openingOn({ move: s.move, past: demo ? [...past, record(s, { id, n, lang: pack.lang })] : me.sessions, active, gentle: !demo && me.gentle, twin: twin.toJSON(), now: new Date(`${d}T12:00`).getTime() }); return { why: o.why, sets: o.sets, n: o.reps, allow: s.next, what: t(`start_l.${s.move}`) }; },
    save: (p) => { if (!demo) { me.plan = p; keep(); } },
  });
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
    if (s.quiet) throw new Error(); // "nothing leaves your phone", so not even this small question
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
