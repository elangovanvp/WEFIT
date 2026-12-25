// The end of the demo: three MADE-UP bodies do nine workouts each, worked out right now with the real twin and the real rules.
// It shows in a few seconds what a real person would notice after three weeks: the same app, another workout.
import { Lungs } from './sim.js';
import { Twin } from './twin.js';
import { decide, mostNow, opening } from './why.js';

export const BODIES = { slow: 0.45, middle: 1, fast: 2.1 }; // how much one rep costs them, against the person in the demo

/** All reps of each workout, for one body. `tires` is hidden from the rules, just as it is with a real person. */
export function future(tires, { move = 'squat', workouts = 9 } = {}) {
  const twin = new Twin(), past = [];
  for (let day = 0; day < workouts; day++) {
    const now = Date.UTC(2027, 0, 1 + day * 2), lungs = new Lungs(tires);
    twin.begin({ move, days: day ? 2 : 0 });
    const open = opening({ move, past, twin, now });
    let reps = open.reps, tries = 0;
    for (let set = 1; set <= open.sets; set++) {
      lungs.rep(reps); lungs.rest(7); twin.did(reps); twin.rested(7000); tries += reps;
      const share = 1 - lungs.debt, last = set === open.sets, max = mostNow(open, tries, open.sets - set);
      twin.learn(share);
      reps = decide({ reps, share, max, fresh: open.fresh, plan: twin.plan({ rest: 45000, max, target: open.aim, fresh: last }).reps, trusted: twin.may(reps, { rest: 45000, target: open.aim, fresh: last }) }).to;
      lungs.rest(45); twin.rested(45000);
    }
    past.push({ day: new Date(now).toISOString().slice(0, 10), move, start: open.reps, tries, reps: tries, next: reps, ended: 'done' });
  }
  return past.map((s) => s.reps);
}
