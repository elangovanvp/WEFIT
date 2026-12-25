// Does the twin size sets better than a simple rule? A study on MADE-UP people, for our own choices.
// It says nothing about real bodies. Run it with:  node tests/twin.study.mjs [people] [seed] [typical cost of one rep]
// The twin starts from the belief that one squat costs about 5% of a breath. Give 0.03 or 0.08 to see people for whom that is wrong.
//
// Every person has a hidden cost for one rep and a hidden recovery time. The app never sees them.
// In most worlds the body does NOT follow the twin's own formula, to be fair to its rivals: a simple rule, and a plain
// average of "how much breath did one rep cost" that needs no twin at all. All of them obey the same safety rules.
import { Twin } from '../web/js/twin.js';
import { decide, mostNow, opening } from '../web/js/why.js';

/** The rival without a twin: the middle of the last eight costs, and one division. */
class Average {
  constructor() { this.cost = []; this.on = false; }
  begin() {} rested() {} guess() { return null; }
  did(n) { this.reps = n; }
  learn(got) { this.cost.push(-Math.log(Math.min(0.97, Math.max(0.08, got))) / this.reps); this.on = this.cost.length >= 5; }
  plan({ target = 0.5, min = 4, max = 15 }) { const c = this.cost.slice(-8).sort((a, b) => a - b); return { reps: Math.max(min, Math.min(max, Math.round(-Math.log(target) / c[Math.floor(c.length / 2)]))) }; }
}
const [, , PEOPLE = '60', SEED = '7', CENTRE = '0.05'] = process.argv, SESSIONS = 9, LATE = 3;
let s;
const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32), normal = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());
const WORLDS = {
  'as the twin assumes': { rep: (d, c) => 1 - (1 - d) * Math.exp(-c), rest: (d, t, b) => d * Math.exp(-t / b) },
  'every rep costs the same': { rep: (d, c) => Math.min(0.92, d + c * 0.8), rest: (d, t, b) => d * Math.exp(-t / b) },
  'late reps cost much more': { rep: (d, c, k) => 1 - (1 - d) * Math.exp(-c * (k > 5 ? 1.6 : 1)), rest: (d, t, b) => d * Math.exp(-t / b) },
  'fast, then slow recovery': { rep: (d, c) => 1 - (1 - d) * Math.exp(-c), rest: (d, t, b) => d * (0.6 * Math.exp(-t / (b * 0.4)) + 0.4 * Math.exp(-t / (b * 2.5))) },
  'readings vary twice as much': { noise: 0.2 },
  'one day in three is hard': { hardDay: 1.8 },
  'breath grows with practice': { gain: 0.05 },
  'slow recovery': { back: 150 },
};
const FIRST = WORLDS['as the twin assumes'];

function run(world, policy) {
  s = SEED * 7919;
  const W = { ...FIRST, ...WORLDS[world] }, out = { sets: 0, zone: 0, hard: 0, easy: 0, guesses: 0, hits: 0, miss: 0, led: 0 };
  for (let p = 0; p < +PEOPLE; p++) {
    const cost = +CENTRE * Math.exp(0.6 * normal()), back = (W.back ?? 75) * Math.exp(0.5 * normal()), twin = policy === 'average' ? new Average() : new Twin(), past = [];
    for (let day = 0; day < SESSIONS; day++) {
      const now = Date.UTC(2027, 0, 1 + day * 2), date = new Date(now).toISOString().slice(0, 10);
      twin.begin({ move: 'squat', days: day ? 2 : 0 });
      const open = opening({ move: 'squat', past, twin: ['twin', 'average'].includes(policy) ? twin : null, now }), today = cost * (W.hardDay && rand() < 1 / 3 ? W.hardDay : 1);
      let debt = 0, tries = 0, reps = policy === 'fixed' ? 8 : open.reps;
      const start = reps;
      for (let set = 1; set <= open.sets; set++) {
        for (let k = 1; k <= reps; k++) debt = W.rep(debt, today, k);
        tries += reps; twin.did(reps); debt = W.rest(debt, 7, back); twin.rested(7000);
        const share = 1 - debt, seen = share * (1 + (W.gain ?? 0) * day), read = rand() < 0.04 ? Math.max(0.1, seen * 0.5) : Math.max(0.05, seen + (W.noise ?? 0.1) * normal()); // breaths vary, and some readings are nonsense
        const guess = twin.guess(), verdict = twin.learn(read, guess), last = set === open.sets, max = mostNow(open, tries, open.sets - set), pause = 30 + 30 * rand();
        if (guess) { out.guesses++; out.hits += verdict.hit; out.miss += Math.abs(guess.share - read); }
        if (day >= LATE) { out.sets++; out[share < 0.4 ? 'hard' : share < 0.6 ? 'zone' : 'easy']++; out.led += twin.on; }
        const plan = (policy === 'twin' || policy === 'average') && twin.on ? twin.plan({ rest: 45000, max, target: open.aim, fresh: last }).reps : null;
        if (policy !== 'fixed') reps = decide({ reps, share: read, plan, fresh: open.fresh, max }).to;
        debt = W.rest(debt, pause, back); twin.rested(pause * 1000);
      }
      past.push({ day: date, move: 'squat', start, tries, reps: tries, next: reps, ended: 'done' });
    }
  }
  return out;
}
const pc = (a, b) => `${((100 * a) / b).toFixed(0)}%`.padStart(5);
console.log(`MADE-UP people: ${PEOPLE}, one rep costs them about ${(CENTRE * 100).toFixed(0)}% of a breath, ${SESSIONS} workouts each. Sets from workout ${LATE + 1} on. The aim is a breath between 40% and 60% of rest.\n`);
console.log('world'.padEnd(28), 'who decides'.padEnd(13), 'in zone', 'too hard', 'too easy', '| range held', 'mean miss', 'twin led');
for (const w of Object.keys(WORLDS)) for (const policy of ['fixed', 'rule', 'average', 'twin']) {
  const r = run(w, policy);
  console.log(w.padEnd(28), { fixed: '8 reps always', rule: 'simple rule', average: 'an average', twin: 'WEFIT' }[policy].padEnd(13), pc(r.zone, r.sets), '  ', pc(r.hard, r.sets), '   ', pc(r.easy, r.sets), '  |   ', r.guesses ? pc(r.hits, r.guesses) : '     ', '    ', r.guesses ? (r.miss / r.guesses).toFixed(3) : '     ', '  ', policy === 'twin' ? pc(r.led, r.sets) : '');
}
