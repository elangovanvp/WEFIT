// "Kyun?" means "why?". Every change to a workout is decided here and nowhere else, and every
// decision is written down with its reason. The reason is the rule that really ran, so the app
// never has to make up a story afterwards.
import { BANDS, clamp } from './engine.js';
import { Twin } from './twin.js';

export const LIMITS = { min: 4, max: 15, early: 12, step: 2, spent: 0.25, least: 2, lost: 1 / 3 };
/** Two more moments that change a number. They stand here too, so this file really is the only place. */
export const shortDay = (reps) => Math.max(Math.min(LIMITS.min, reps), Math.round(reps * 0.75)); // your resting breath is far shorter than your own usual
export const easeOff = (reps) => Math.max(Math.min(LIMITS.min, reps), Math.round(reps * 0.7)); // two minutes of rest were not enough
/** The next steps once 15 are easy: a stop at the bottom, then a longer one, then a fourth set. In ms, by step. */
export const HOLD = [0, 1500, 3000, 3000];

const CLEAR = 0.85; // from here on a set was clearly easy
/** The simple rule that works before the twin has earned anything. */
export const byRule = (reps, share) => (share >= BANDS.easy ? reps + 2 : share < BANDS.working ? Math.round(reps * 0.7) : reps);

/**
 * How many reps next? Breath proposes a number. You can move it. Rhythm and safety can only hold
 * it back, and safety speaks last.
 *
 * reps    reps in the set that just ended        share   one breath now, as a part of your resting breath
 * sure    is that breath reading good enough     heard  false when no breath came at all
 * plan    what the twin wants, or null when there is no guess
 * feel    'less', 'more' or null, from you       lost    answers that missed the beat, out of `tries`
 * fresh   very first workout                     halted  you stopped, or we had to ask, during this set
 * trusted  has the twin earned trust? Until then it may add only one rep at a time
 * done    quiet mode, last set: no breath to read, so finishing everything earns one more next time
 */
export function decide({ reps, share, sure = true, heard = true, plan = null, trusted = true, feel = null, lost = 0, tries = 0, fresh = false, halted = false, done = false, max = LIMITS.max }) {
  const by = plan == null ? 'rule' : 'twin';
  let to = plan ?? byRule(reps, share), who = by, held = null;
  const rule = plan == null ? null : decide({ reps, share, sure, lost, tries, fresh, halted, done, max }).to; // what it would be without the twin
  if (!heard) { to = reps; who = 'unheard'; }
  if (plan != null && share >= CLEAR) to = Math.max(to, reps); // a clearly easy set never makes the next one smaller, whatever the chances say
  const breath = to;
  if (done) { to = reps + 1; who = 'done'; }
  if (feel === 'less') { to = Math.min(to - 1, reps - 2); who = 'you'; }
  if (feel === 'more') { to += 1; who = 'you'; }
  const hold = (max, key) => { if (to > max) { to = max; held = key; } };
  if (tries && lost / tries > LIMITS.lost) hold(reps, 'rhythm');
  if (!sure) hold(reps, heard ? 'unsure' : 'unheard');
  if (fresh) hold(reps, 'fresh');
  if (halted) hold(reps, 'halted');
  if (share < BANDS.working) hold(reps, 'hard'); // you may ask for more, but not after a set that took your breath
  if (share < LIMITS.spent) hold(Math.round(reps * 0.6), 'spent');
  if (plan != null && !trusted && feel !== 'more') hold(reps + 1, 'earn');
  hold(reps + LIMITS.step, 'step');
  hold(Math.max(max, reps), 'top');
  to = Math.max(to, share < BANDS.working ? LIMITS.least : Math.min(LIMITS.min, reps)); // whoever does 3 today is not lifted to 4 by the floor
  return { from: reps, to, by: held ?? who, breath, rule, way: to > reps ? 'more' : to < reps ? 'less' : 'same', share, feel, lost, tries };
}

/**
 * What would have changed it? Runs the same decision again with other breaths and returns the
 * nearest one that gives another answer. `planFor(share)` asks the twin the same question again: { plan, trusted }.
 */
export function flip(input, planFor = null) {
  const now = decide(input).to, off = (x) => Math.abs(x - input.share);
  const round = Array.from({ length: 23 }, (_, i) => (i + 1) / 20).filter((x) => off(x) > 0.01 && off(x) <= 0.7).sort((a, b) => off(a) - off(b)); // 5%, 10%, 15%: exactly the numbers it will show
  for (const share of round) {
    const other = decide({ ...input, share, ...(planFor?.(share) ?? {}) }).to;
    if (other !== now) return share > input.share === other > now ? { share, to: other, above: share > input.share } : null; // more breath and fewer reps is true now and then, but explains nothing
  }
  return null;
}

/** The first three workouts, and every gentle one, end a little easier. */
const aimFor = (past, gentle) => (past.length < 3 || gentle ? 0.55 : 0.5);
const BASE = { squat: 7, chair: 6, seated: 8, split: 5 };
export const PAIRS = ['split']; // one leg works more, so each leg gets the same number of sets
const DAY = 864e5, GENTLE = 8, AWAY = 21;
const when = (s) => new Date(s.day).getTime(), size = (s) => s.tries ?? s.reps, most = (list) => Math.max(...list.map(size));
/**
 * How many tries a whole workout may hold: about a third more than the biggest of your last three, and about half more
 * than a week ago. Breath comes back in minutes and legs need days, so an easy breath alone may not load them faster.
 * `floor` is the first day as it was planned. One odd breath may cut that day, but it says nothing about legs, so the limit does not start lower.
 * `strong`: you told us that your legs work hard on most days. `leap`: your muscles were fresh twice in a row. Then only the next step is bigger, not the week.
 */
export const roomFor = (mine, now, strong = false, floor = 0, leap = strong) => {
  const best = Math.max(floor, most(mine.slice(-3))), old = mine.filter((s) => now - when(s) > 6.5 * DAY).slice(-3), week = Math.max(floor, old.length ? most(old) : size(mine[0]));
  const last = size(mine.at(-1)), more = (n) => (leap ? Math.max(n * 1.5, n + 6) : Math.max(n * 1.3, n + 4)), step = last < best ? Math.max(best, more(last)) : more(best), slow = strong ? Math.max(week * 2, week + 12) : Math.max(week * 1.5, week + 6);
  return { room: Math.floor(Math.min(step, slow)), by: slow < step ? 'week' : step <= more(last) ? 'steady' : most(mine.slice(-3)) >= step ? 'back' : 'day-one' };
};
/** The most reps for the next set: what is left for today, shared by the sets that are left. */
export const mostNow = ({ max = LIMITS.max, room = Infinity }, tries, setsLeft) => (setsLeft > 0 && Number.isFinite(room) ? Math.min(max, Math.max(LIMITS.min, Math.floor((room - tries) / setsLeft))) : max);
/** Which step of the same move is next: see HOLD. A new one comes after 15 reps were fine twice in a row. */
const stepOf = (s) => +(s?.slow ?? 0);
function stepFor(mine) {
  const now = stepOf(mine.at(-1)), two = mine.slice(-2), done = two.length > 1 && two.every((s) => stepOf(s) === now && s.ended === 'done' && s.next >= LIMITS.max);
  return { step: Math.min(HOLD.length - 1, now + (done ? 1 : 0)), top: done && now === HOLD.length - 1 };
}
/** Somebody who keeps losing their breath, or keeps hurting, needs a person who can look at them. The health questions come again, too. */
export function seeDoctor(past) {
  const last = past.at(-1), again = (ended) => last?.ended === ended && past.slice(-8).filter((s) => s.ended === ended).length > 1; // good days between do not make it go away
  if (again('spent')) return 'doctor-breath';
  if (again('pain')) return 'doctor-pain';
  return last?.start < LIMITS.min || (past.length > 1 && past.slice(-2).every((s) => tough(s) && s.move === last.move && small(s))) ? 'doctor-hard' : null;
}
/** A workout in which more than half of the sets were too hard by your own breath, or already the first small one. */
const small = (s) => s.start <= LIMITS.min + 1;
const tough = (s) => { const b = s.breaths ?? []; return b.filter((x) => x.share < BANDS.working).length * 2 > b.length || (small(s) && b[0]?.share < BANDS.working); };
const localDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/**
 * How a workout opens: sets, first reps, and why. It starts from your own last time, not from a table.
 * `past` are earlier workouts, oldest first. `active` is your own answer: 'low', 'some' or 'high'.
 * `gentle` is for someone whose doctor said light exercise is fine: always short.
 * `sore` means your legs still ache today. `hurt` that something hurt today. `stay` in the answer means: no workout today.
 */
/** The same question for any day: the start page, the plan after a workout and the workout itself all ask here, with a twin that has slept. */
export function openingOn({ twin, now = Date.now(), ...o }) {
  const rested = new Twin(twin ?? {}), last = (o.past ?? []).at(-1);
  rested.begin({ move: o.move, days: last ? Math.max(0, Math.round((new Date(localDay(now)) - new Date(last.day)) / DAY)) : 0 });
  return { twin: rested, open: opening({ ...o, twin: rested, now }) };
}
/** Breath says nothing about sore legs, so we ask, and the answers count more than what you said about yourself on the first day. */
const freshTwice = (past) => { const told = past.slice(-3).filter((s) => s.legs).slice(-2); return told.length === 2 && told.every((s) => s.legs === 'fresh' && s.ended === 'done'); };
export function opening({ move, past = [], active = 'some', twin = null, gentle = false, sore = false, hurt: ache = false, now = Date.now() }) {
  const last = past.at(-1), all = past.filter((s) => s.move === move), days = last ? (now - when(last)) / DAY : 0;
  // After pain, or after three weeks away, only what you did since then counts, not the big days before it.
  const hurt = past.findLastIndex((s) => s.ended === 'pain'), gap = past.findLastIndex((s, i) => i > 0 && (when(s) - when(past[i - 1])) / DAY > AWAY), since = past.slice(Math.max(hurt + 1, gap, 0));
  const recent = all.filter((s) => since.includes(s)), doneToday = past.filter((s) => s.day === localDay(now));
  let run = 0;
  while (past.some((s) => s.day === localDay(now - (run + 1) * DAY))) run++;
  const row = run % 4 === 3; // every fourth day without a break
  const stiff = last?.legs === 'stiff' && last.legsOn === localDay(now), quick = !gentle && active !== 'low' && freshTwice(past) && !past.slice(-8).some((s) => s.ended === 'pain'), told = past.findLast((s) => s.legs)?.legs;
  const careful = sore || stiff || row || doneToday.length > 0 || (last && last.ended !== 'done'); // such a day never brings a harder step
  const { step, top } = gentle || days > AWAY ? { step: 0 } : careful ? { step: stepOf(recent.at(-1)) } : stepFor(recent), slow = step;
  const mine = recent.filter((s) => stepOf(s) === step), same = mine.at(-1);
  const base = BASE[move] + (active === 'low' || gentle ? -2 : active === 'high' ? 2 : 0);
  const heavy = !!same && tough(same), least = heavy || same?.start < LIMITS.min ? LIMITS.least : LIMITS.min; // the weakest get fewer and smaller sets, not three small ones
  const floor = since.length === past.length && !gentle ? 2 * base : 0;
  const often = past.length > 2 && past.slice(-3).every((s) => ['stiff', 'sore'].includes(s.legs)); // three times in a row: then the plan has to change, not only today
  const used = often && stiff && past.slice(-3).every((s) => s.legs === 'stiff' && s.ended === 'done'); // a little stiff and still finished is how beginners feel, so it may grow very slowly
  const stuck = mine.length > 2 && size(same) <= size(mine.at(-3)); // two sets have not grown for a while, so a short third one comes in
  const early = past.length < 6, max = gentle ? GENTLE : early ? LIMITS.early : LIMITS.max, { room: cap, by } = same ? roomFor(mine, now, active === 'high' && !gentle && (!told || told === 'fresh'), floor, quick || (active === 'high' && !gentle && (!told || told === 'fresh'))) : { room: Infinity };
  const room = stiff && same ? Math.min(cap, size(same) + (used ? 2 : 0)) : cap;
  const doctor = seeDoctor(past);
  const out = (reps, why, two = false) => {
    let n = past.length < 2 || two || heavy || gentle || doctor ? 2 : step === HOLD.length - 1 || PAIRS.includes(move) ? 4 : 3, r = clamp(Math.round(reps), least, max);
    if (n * r > room) { // the whole workout grows slowly, not only each set
      if (n > 2 && room / n < LIMITS.min + (stuck ? 0 : 1)) n = 2;
      const fits = Math.max(LIMITS.min, Math.floor(room / n));
      if (fits < r) { r = fits; if (['last', 'twin'].includes(why)) why = by; }
    }
    if (quick && same && n * r > roomFor(mine, now, false, floor).room && ['last', 'twin', 'steady', 'week'].includes(why)) why = 'legs'; // bigger than it would be without your answers
    return { sets: n, reps: r, why, max, days, room, slow, fresh: !past.length, aim: aimFor(past, gentle) };
  };
  const from = same?.next ?? base, plan = { target: aimFor(past, gentle), max, min: least };
  const flat = (o) => ({ ...o, max: Math.min(o.max, o.reps) }); // no set of such a day grows
  if (ache || doneToday.some((s) => s.ended === 'pain')) return { ...flat(out(LIMITS.min, 'hurt-today', true)), slow: 0, stay: true };
  if (doneToday.some((s) => s.ended === 'spent')) return { ...flat(out(LIMITS.min, doctor ?? 'spent-today', true)), slow: 0, stay: true };
  if (!last) return out(base, 'first');
  if (last.ended === 'pain') return { ...flat(out(Math.min(base, all.at(-1)?.next ?? base) * 0.6, doctor ?? 'pain', true)), slow: 0 };
  if (last.ended === 'spent' || last.ended === 'no-reply') return out(Math.min(base, from) * 0.7, doctor ?? last.ended, true);
  if (last.ended === 'stopped') return out(Math.min(from, same?.start ?? base), 'stopped', true);
  if (doneToday.length) return flat(out(Math.min(from, same?.start ?? base) * (doneToday.length > 1 ? 0.7 : 1), 'again', true)); // not a day to grow twice
  if (sore) return flat(out(Math.min(from, same?.start ?? base) * 0.7, often ? 'sore-often' : 'sore', true));
  if (stiff && same) return flat(out(Math.min(from, (same.start ?? base) + (used ? 1 : 0)), used ? 'stiff-used' : 'stiff'));
  if (row) return flat(out(Math.min(from, same?.start ?? base), 'rest-day', true)); // three days in a row. Legs grow on the days between
  if (days > AWAY) return flat(out(days > 60 ? Math.min(from * 0.5, base) : from * 0.7, 'away', true));
  if (!same) return out(slow ? base + 1 : base, slow ? `slow${slow > 1 ? slow : ''}` : hurt >= 0 ? 'careful' : 'new-move', true);
  if (top) return out(from, 'top');
  const reps = twin?.knows ? Math.min(twin.plan(plan).reps, from + ((twin.may?.(from, plan) ?? twin.on) ? LIMITS.step : 1)) : from;
  return out(reps, doctor ?? (reps < LIMITS.min ? 'doctor-hard' : heavy ? 'tough' : twin?.knows ? 'twin' : 'last'));
}

/** The list of everything that was decided in one workout, newest last. */
export class Ledger {
  constructor() { this.list = []; }
  add(kind, facts = {}) { const e = { kind, ...facts }; this.list.push(e); return e; }
  last(kind) { return this.list.findLast((e) => !kind || e.kind === kind) ?? null; }
}
