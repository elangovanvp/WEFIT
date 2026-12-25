// "Kyun?" means "why?". Every change to a workout is decided here and nowhere else, and every
// decision is written down with its reason. The reason is the rule that really ran, so the app
// never has to make up a story afterwards.
import { BANDS, clamp } from './engine.js';

export const LIMITS = { min: 4, max: 15, early: 12, step: 2, spent: 0.25, least: 2, lost: 1 / 3 };
/** Two more moments that change a number. They stand here too, so this file really is the only place. */
export const shortDay = (reps) => Math.max(LIMITS.min, Math.round(reps * 0.75)); // your resting breath is far shorter than your own usual
export const easeOff = (reps) => Math.max(LIMITS.min, Math.round(reps * 0.7)); // two minutes of rest were not enough
/** The next steps once 15 are easy: a stop at the bottom, then a longer one, then a fourth set. In ms, by step. */
export const HOLD = [0, 1500, 3000, 3000];

/** The simple rule that works before the twin has earned anything. */
export const byRule = (reps, share) => (share >= BANDS.easy ? reps + 2 : share < BANDS.working ? Math.round(reps * 0.7) : reps);

/**
 * How many reps next? Breath proposes a number. You can move it. Rhythm and safety can only hold
 * it back, and safety speaks last.
 *
 * reps    reps in the set that just ended        share   one breath now, as a part of your resting breath
 * sure    is that breath reading good enough     plan    what the twin wants, or null while it may not decide
 * feel    'less', 'more' or null, from you       lost    answers that missed the beat, out of `tries`
 * fresh   very first workout                     halted  you stopped, or we had to ask, during this set
 * done    quiet mode, last set: no breath to read, so finishing everything earns one more next time
 */
export function decide({ reps, share, sure = true, plan = null, feel = null, lost = 0, tries = 0, fresh = false, halted = false, done = false, max = LIMITS.max }) {
  const by = plan == null ? 'rule' : 'twin';
  let to = plan ?? byRule(reps, share), who = by, held = null;
  const rule = plan == null ? null : decide({ reps, share, sure, lost, tries, fresh, halted, done, max }).to; // what it would be without the twin
  const breath = to;
  if (done) { to = reps + 1; who = 'done'; }
  if (feel === 'less') { to = Math.min(to, reps - 2); who = 'you'; }
  if (feel === 'more') { to = Math.max(to, reps + 1); who = 'you'; }
  const hold = (max, key) => { if (to > max) { to = max; held = key; } };
  if (tries && lost / tries > LIMITS.lost) hold(reps, 'rhythm');
  if (!sure) hold(reps, 'unsure');
  if (fresh) hold(reps, 'fresh');
  if (halted) hold(reps, 'halted');
  if (share < BANDS.working) hold(reps, 'hard'); // you may ask for more, but not after a set that took your breath
  if (share < LIMITS.spent) hold(Math.round(reps * 0.6), 'spent');
  hold(reps + LIMITS.step, 'step');
  hold(Math.max(max, reps), 'top');
  to = Math.max(to, share < LIMITS.spent ? LIMITS.least : LIMITS.min);
  return { from: reps, to, by: held ?? who, breath, rule, way: to > reps ? 'more' : to < reps ? 'less' : 'same', share, feel, lost, tries };
}

/**
 * What would have changed it? Runs the same decision again with other breaths and returns the
 * nearest one that gives another answer. `planFor(share)` asks the twin the same question again.
 */
export function flip(input, planFor = null) {
  const now = decide(input).to, off = (x) => Math.abs(x - input.share);
  const round = Array.from({ length: 23 }, (_, i) => (i + 1) / 20).filter((x) => off(x) > 0.01 && off(x) <= 0.7).sort((a, b) => off(a) - off(b)); // 5%, 10%, 15%: exactly the numbers it will show
  for (const share of round) {
    const other = decide({ ...input, share, plan: planFor ? planFor(share) : input.plan }).to;
    if (other !== now) return { share, to: other, above: share > input.share };
  }
  return null;
}

const BASE = { squat: 7, chair: 6, seated: 8 };
const DAY = 864e5, GENTLE = 8;
/** How many tries a whole workout may hold: about a third more than the biggest of your last three, never a leap. */
const roomFor = (mine) => { const best = Math.max(...mine.slice(-3).map((s) => s.tries ?? s.reps)); return Math.floor(Math.max(best * 1.3, best + 4)); };
/** The most reps for the next set: what is left for today, shared by the sets that are left. */
export const mostNow = ({ max = LIMITS.max, room = Infinity }, tries, setsLeft) => (setsLeft > 0 && Number.isFinite(room) ? Math.min(max, Math.max(LIMITS.min, Math.floor((room - tries) / setsLeft))) : max);
/** Which step of the same move is next: see HOLD. A new one comes after 15 reps were fine twice in a row. */
const stepOf = (s) => +(s?.slow ?? 0);
function stepFor(mine) {
  const now = stepOf(mine.at(-1)), two = mine.slice(-2), done = two.length > 1 && two.every((s) => stepOf(s) === now && s.ended === 'done' && s.next >= LIMITS.max);
  return { step: Math.min(HOLD.length - 1, now + (done ? 1 : 0)), top: done && now === HOLD.length - 1 };
}
const localDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/**
 * How a workout opens: sets, first reps, and why. It starts from your own last time, not from a table.
 * `past` are earlier workouts, oldest first. `active` is your own answer: 'low', 'some' or 'high'.
 * `gentle` is for someone whose doctor said light exercise is fine: always short.
 */
export function opening({ move, past = [], active = 'some', twin = null, gentle = false, now = Date.now() }) {
  const last = past.at(-1), all = past.filter((s) => s.move === move), { step, top } = gentle ? { step: 0 } : stepFor(all), slow = step;
  const hurt = past.findLastIndex((s) => s.ended === 'pain'), since = past.slice(hurt + 1); // after pain only what you did since then counts, not the big days before it
  const mine = all.filter((s) => stepOf(s) === step && since.includes(s)), same = mine.at(-1), days = last ? (now - new Date(last.day).getTime()) / DAY : 0;
  const base = BASE[move] + (active === 'low' || gentle ? -2 : active === 'high' ? 2 : 0);
  const early = past.length < 6, max = gentle ? GENTLE : early ? LIMITS.early : LIMITS.max, room = same ? roomFor(mine) : Infinity;
  const out = (reps, why, two = false) => {
    let n = past.length < 2 || two || gentle ? 2 : step === HOLD.length - 1 ? 4 : 3, r = clamp(Math.round(reps), LIMITS.min, max);
    if (n * r > room) { // the whole workout grows slowly, not only each set
      if (n > 2 && room / n < LIMITS.min + 1) n = 2;
      const fits = Math.max(LIMITS.min, Math.floor(room / n));
      if (fits < r) { r = fits; if (['last', 'twin'].includes(why)) why = 'steady'; }
    }
    return { sets: n, reps: r, why, max, days, room, slow, fresh: !past.length, aim: early || gentle ? 0.55 : 0.5 };
  };
  const from = same?.next ?? base;
  if (!last) return out(base, 'first');
  if (last.ended === 'pain') return { ...out(Math.min(base, all.at(-1)?.next ?? base) * 0.6, 'pain', true), slow: 0 };
  if (last.ended === 'spent' || last.ended === 'no-reply') return out(Math.min(base, from) * 0.7, last.ended, true);
  if (last.ended === 'stopped') return out(Math.min(from, same?.start ?? base), 'stopped', true);
  const today = past.filter((s) => s.day === localDay(now)).length;
  if (today) { const o = out(Math.min(from, same?.start ?? base) * (today > 1 ? 0.7 : 1), 'again', true); return { ...o, max: Math.min(max, o.reps) }; } // not a day to grow twice
  if (days > 21) return out(from * 0.7, 'away', true);
  if (!same) return out(slow ? base + 1 : base, slow ? `slow${slow > 1 ? slow : ''}` : hurt >= 0 ? 'careful' : 'new-move', true);
  if (top) return out(from, 'top');
  if (twin?.on) return out(Math.min(twin.plan({ target: early || gentle ? 0.55 : 0.5, max }).reps, from + LIMITS.step), 'twin');
  return out(from, 'last');
}

/** The list of everything that was decided in one workout, newest last. */
export class Ledger {
  constructor() { this.list = []; }
  add(kind, facts = {}) { const e = { kind, ...facts }; this.list.push(e); return e; }
  last(kind) { return this.list.findLast((e) => !kind || e.kind === kind) ?? null; }
}
