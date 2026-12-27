// "When is the next one?": one day, and one moment that comes anyway, like the morning tea.
// The phone remembers which of these moments really brought you back. No reminder of ours, no streak, no guilt.
import { dayOf } from './store.js';

/** The moments, and about what time they are. "now" is the time of the workout that just ended. */
export const CUES = { tea: 7.5, bath: 8.5, work: 18.5, dinner: 19.5, now: null };
const DAY = 864e5;

/** The moment to offer first: the one you kept most often, or else the last one you chose. */
export function bestCue(kept = {}, last = null) {
  const rate = ([, [came, planned]]) => (came + 1) / (planned + 2), tried = Object.entries(kept).filter(([k, v]) => k in CUES && v?.[1] >= 2).sort((a, b) => rate(b) - rate(a));
  return tried.length && rate(tried[0]) > 0.5 ? tried[0][0] : last in CUES ? last : 'tea';
}
/** A workout happened. Was it the planned day? Coming earlier says nothing about the plan, so it is not counted. Nor is a day that only we offered: `mine` says that you tapped it. */
export function settle(me, today = dayOf()) {
  const p = me.plan;
  me.plan = null;
  if (!p?.mine || !(p.cue in CUES) || today < p.day) return;
  const [came, planned] = me.kept?.[p.cue] ?? [0, 0];
  me.kept = { ...me.kept, [p.cue]: [came + (today === p.day ? 1 : 0), planned + 1] };
}
/** What the start page says about it: 'today', 'soon', 'late', or nothing when it is long ago. */
export function standing(plan, today = dayOf()) {
  if (!plan || !(plan.cue in CUES) || !/^\d{4}-\d\d-\d\d$/.test(plan.day)) return null;
  if (plan.day === today) return 'today';
  return plan.day > today ? 'soon' : (new Date(today) - new Date(plan.day)) / DAY <= 7 ? 'late' : null;
}
/** The planned moment as a time on the clock. It is only a first idea for the calendar. */
export function timeOf(plan, ended = new Date()) {
  const [y, m, d] = plan.day.split('-').map(Number), h = CUES[plan.cue];
  return h === null || h === undefined ? new Date(y, m - 1, d, ended.getHours(), ended.getMinutes()) : new Date(y, m - 1, d, Math.floor(h), (h % 1) * 60);
}
/** A calendar entry with the phone's own alarm, not one of ours. */
export function ics({ at, minutes, title, link }) {
  const z = (x) => `${x.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, safe = (x) => String(x).replace(/([\\;,])/g, '\\$1').replace(/\s+/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WEFIT//EN', 'BEGIN:VEVENT', `UID:${at.getTime()}@wefit`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(at)}`, `DURATION:PT${minutes}M`, `SUMMARY:${safe(title)}`, `DESCRIPTION:${link}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${safe(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

/** Two taps on the page after a workout. `size(day)` gives sets and reps for that day, `save` keeps the plan. */
export async function planPanel(el, { days, first, cue, kept = {}, size, minutes, save }) {
  const [{ $, day, link }, { t }, { download }] = await Promise.all([import('./ui.js'), import('./text.js'), import('./summary.js')]);
  const ended = new Date(), date = (n) => dayOf(new Date(Date.now() + n * DAY)), show = (d) => day(`${d}T12:00`), cap = (s) => s[0].toUpperCase() + s.slice(1);
  let plan = { day: date(first), cue };
  const pick = (kind, v, label, note) => `<button class="btn" data-${kind}="${v}" aria-pressed="false">${label}${note ? `<small>${note}</small>` : ''}</button>`;
  el.innerHTML = `<h2>${t('plan_h')}</h2>
    <p id="pl-d">${t('plan_day')}</p><div class="says" role="group" aria-labelledby="pl-d">${days.map((n) => pick('day', date(n), show(date(n)))).join('')}</div>
    <p id="pl-c">${t('plan_cue')}</p><div class="says" role="group" aria-labelledby="pl-c">${Object.keys(CUES).map((k) => pick('cue', k, cap(t(`moment.${k}`)), kept[k]?.[1] ? t('plan_kept', { a: kept[k][0], b: kept[k][1] }) : '')).join('')}</div>
    <p class="lead" id="planned" role="status"></p><p class="small" id="plwhy"></p><button class="btn wide" id="cal"></button><p class="small">${t('plan_p')}</p>`;
  const paint = () => {
    for (const b of el.querySelectorAll('[data-day], [data-cue]')) b.setAttribute('aria-pressed', b.dataset.day === plan.day || b.dataset.cue === plan.cue);
    const s = size(plan.day), at = timeOf(plan, ended);
    $('#planned').textContent = t('plan_ok', { day: show(plan.day), cue: t(`moment.${plan.cue}`), ...s });
    $('#plwhy').textContent = s.allow > s.n && ['steady', 'week', 'back', 'day-one'].includes(s.why) ? t(`plan_legs.${s.why}`, { n: s.allow }) : t(`open.${s.why}`); // two numbers on one page need one sentence
    $('#cal').textContent = t('remind', { day: show(plan.day), time: at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) });
    save(plan);
  };
  el.onclick = ({ target }) => {
    const b = target.closest('[data-day], [data-cue]');
    if (b) { plan = { ...plan, ...(b.dataset.day ? { day: b.dataset.day } : { cue: b.dataset.cue }), mine: true }; paint(); }
    if (target.closest('#cal')) { save(plan = { ...plan, mine: true }); download(new Blob([ics({ at: timeOf(plan, ended), minutes, title: `WEFIT: ${cap(t(`moment.${plan.cue}`))}`, link: link() })], { type: 'text/calendar' }), 'wefit.ics'); }
  };
  paint();
}
