// "Kyun?" means "why?". Every change to a workout is decided here and nowhere else, and every
// decision is written down with its reason. The reason is the rule that really ran, so the app
// never has to make up a story afterwards.
import { BANDS, clamp } from './engine.js';

export const LIMITS = { min: 4, max: 15, early: 12, step: 2, spent: 0.25, lost: 1 / 3 };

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
 */
export function decide({ reps, share, sure = true, plan = null, feel = null, lost = 0, tries = 0, fresh = false, halted = false, max = LIMITS.max }) {
  const by = plan == null ? 'rule' : 'twin';
  let to = plan ?? byRule(reps, share), who = by, held = null;
  const breath = to;
  if (feel === 'less') { to = Math.min(to, reps - 2); who = 'you'; }
  if (feel === 'more') { to = Math.max(to, reps + 1); who = 'you'; }
  const hold = (max, key) => { if (to > max) { to = max; held = key; } };
  if (tries && lost / tries > LIMITS.lost) hold(reps, 'rhythm');
  if (!sure) hold(reps, 'unsure');
  if (fresh) hold(reps, 'fresh');
  if (halted) hold(reps, 'halted');
  if (share < LIMITS.spent) hold(Math.round(reps * 0.6), 'spent');
  hold(reps + LIMITS.step, 'step');
  hold(Math.max(max, reps), 'top');
  to = Math.max(to, LIMITS.min);
  return { from: reps, to, by: held ?? who, breath, way: to > reps ? 'more' : to < reps ? 'less' : 'same', share, feel, lost, tries };
}

/**
 * What would have changed it? Runs the same decision again with other breaths and returns the
 * nearest one that gives another answer. `planFor(share)` asks the twin the same question again.
 */
export function flip(input, planFor = null) {
  const now = decide(input).to;
  for (let d = 0.05; d <= 0.7; d += 0.05) {
    for (const share of [input.share + d, input.share - d]) {
      if (share < 0.05 || share > 1.15) continue;
      const other = decide({ ...input, share, plan: input.plan == null ? null : planFor?.(share) ?? input.plan }).to;
      if (other !== now) return { share: Math.round(share * 20) / 20, to: other, above: share > input.share };
    }
  }
  return null;
}

const BASE = { squat: 7, chair: 6, seated: 8 };
const DAY = 864e5;
/**
 * How a workout opens: sets, first reps, and why. It starts from your own last time, not from a table.
 * `past` are earlier workouts, oldest first. `active` is your own answer: 'low', 'some' or 'high'.
 */
export function opening({ move, past = [], active = 'some', twin = null, now = Date.now() }) {
  const last = past.at(-1), same = past.findLast((s) => s.move === move), days = last ? (now - new Date(last.day).getTime()) / DAY : 0;
  const base = BASE[move] + (active === 'low' ? -2 : active === 'high' ? 2 : 0);
  const early = past.length < 6, max = early ? LIMITS.early : LIMITS.max, sets = past.length < 2 ? 2 : 3;
  const out = (reps, why, more = {}) => ({ sets, reps: clamp(Math.round(reps), LIMITS.min, max), why, max, days, fresh: !past.length, aim: early ? 0.55 : 0.5, ...more });
  if (!last) return out(base, 'first');
  if (last.ended === 'pain') return out(Math.min(base, same?.next ?? base) * 0.6, 'pain', { sets: 2 });
  if (days > 21) return out((same?.next ?? base) * 0.7, 'away', { sets: 2 });
  if (!same) return out(base, 'new-move');
  if (twin?.on) return out(Math.min(twin.plan({ target: early ? 0.55 : 0.5, max }).reps, (same.next ?? base) + LIMITS.step), 'twin');
  return out(same.next ?? base, 'last');
}

/** The list of everything that was decided in one workout, newest last. */
export class Ledger {
  constructor() { this.list = []; }
  add(kind, facts = {}) { const e = { kind, ...facts }; this.list.push(e); return e; }
  last(kind) { return this.list.findLast((e) => !kind || e.kind === kind) ?? null; }
}
