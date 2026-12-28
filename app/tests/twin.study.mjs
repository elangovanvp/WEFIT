// Does the twin pick better sets than something simpler? A study on MADE-UP people, for our own choices.
// It says nothing about real bodies. Run it with:  node tests/twin.study.mjs [people] [seed] [typical cost of one rep] [--json]
// The twin starts from the belief that one squat costs about 5% of a breath. Give 0.03 or 0.08 to see people for whom that is wrong.
//
// Every person has a hidden cost for one rep and a hidden recovery time. The app never sees them. In most worlds the
// body does NOT follow the twin's own formula, to be fair to its rivals. The rivals: always 8 reps, a simple rule, a plain
// average of "how much breath did one rep cost", and two such averages, one for first sets and one for later sets, that
// lead from the first breath. (An AI reviewer wrote that last one, and it beat an earlier version of our twin.)
// Everybody has the same luck: the same people, the same breaths that go wrong, the same rests.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Twin } from '../web/js/twin.js';
import { decide, mostNow, opening } from '../web/js/why.js';

const costOf = (got) => -Math.log(Math.min(0.97, Math.max(0.08, got)));
const fit = (c, { target = 0.5, min = 4, max = 15 }) => ({ reps: Math.max(min, Math.min(max, Math.round(-Math.log(target) / c))) });
class Rival { knows = false; begin() { this.set = 0; } rested() {} guess() { return null; } did(n) { this.reps = n; this.set++; } }
class Average extends Rival {
  cost = [];
  learn(got) { this.cost.push(costOf(got) / this.reps); this.on = this.knows = this.cost.length >= 5; }
  plan(o) { const c = this.cost.slice(-8).sort((a, b) => a - b); return fit(c[Math.floor(c.length / 2)], o); }
}
class TwoAverages extends Rival {
  first = []; later = []; on = true;
  learn(got) { (this.set === 1 ? this.first : this.later).push(costOf(got) / this.reps); this.knows = true; }
  plan(o) { const fresh = o.fresh || this.set === 0, l = (fresh ? this.first : this.later).slice(-6); return fit((2 * (fresh ? 0.06 : 0.075) + l.reduce((a, b) => a + b, 0)) / (l.length + 2), o); }
}
const WHO = { fixed: ['8 reps always'], rule: ['simple rule'], average: ['an average', Average], two: ['two averages', TwoAverages], twin: ['WEFIT', Twin] };
const tire = (d, c) => 1 - (1 - d) * Math.exp(-c), rest = (d, t, b) => d * Math.exp(-t / b);
const WORLDS = {
  'as the twin assumes': {},
  'every rep costs the same': { rep: (d, c) => Math.min(0.92, d + c * 0.8) },
  'late reps cost much more': { rep: (d, c, k) => tire(d, c * (k > 5 ? 1.6 : 1)) },
  'fine, then a sudden wall': { rep: (d, c, k, wall) => tire(d, c * (k <= wall ? 0.3 : 2.5)) },
  'every set costs 30% more': { setCost: 0.3 },
  'fast, then slow recovery': { rest: (d, t, b) => d * (0.6 * Math.exp(-t / (b * 0.4)) + 0.4 * Math.exp(-t / (b * 2.5))) },
  'slow recovery': { back: 150 },
  'readings vary twice as much': { noise: 0.2 },
  'one in four gives up early': { quit: 0.25 },
  'one day in three is hard': { hardDay: 1.8 },
  'gets fitter every workout': { fitter: 0.93 },
};
/** A number for every question about a person, so all rivals meet the same luck. */
function luck(seed) { let a = seed >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }; return { r, normal: () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()) }; }
const SESSIONS = 9, LATE = 3;

/** `free` leaves out the limits for legs and beginners, so only the skill of picking a number is measured. */
function run(world, who, { people, seed, centre, free }) {
  const W = { rep: tire, rest, back: 75, noise: 0.1, ...WORLDS[world] }, out = { sets: 0, zone: 0, hard: 0, guesses: 0, hits: 0 }, Kind = WHO[who][1];
  for (let p = 0; p < people; p++) {
    const me = luck(seed * 1e6 + p), cost = centre * Math.exp(0.6 * me.normal()), back = W.back * Math.exp(0.5 * me.normal()), wall = 4 + Math.floor(me.r() * 7), twin = Kind ? new Kind() : null, past = [];
    for (let day = 0; day < SESSIONS; day++) {
      const l = luck(seed * 1e6 + p * 1000 + day * 10 + 7), sets = Array.from({ length: 4 }, () => ({ z: l.normal(), odd: l.r(), quit: l.r(), how: l.r(), pause: 30 + 30 * l.r() })), today = cost * (l.r() < 1 / 3 ? W.hardDay ?? 1 : 1) * (W.fitter ?? 1) ** day;
      const now = Date.UTC(2027, 0, 1 + day * 2);
      twin?.begin({ move: 'squat', days: day ? 2 : 0 });
      let open = opening({ move: 'squat', past, twin, now });
      if (free) open = { ...open, sets: day < 2 ? 2 : 3, max: 15, room: Infinity, reps: twin?.knows ? twin.plan({ max: 15, target: open.aim }).reps : past.at(-1)?.next ?? open.reps };
      const breaths = [];
      let debt = 0, tries = 0, reps = who === 'fixed' ? 8 : open.reps;
      const start = reps;
      for (let set = 1; set <= open.sets; set++) {
        const L = sets[set - 1], last = set === open.sets;
        for (let k = 1; k <= reps; k++) debt = W.rep(debt, today * (1 + (W.setCost ?? 0) * (set - 1)), k, wall);
        tries += reps; twin?.did(reps); debt = W.rest(debt, 7, back); twin?.rested(7000);
        const share = 1 - debt, read = Math.min(1.2, Math.max(0.05, (L.odd < 0.04 ? share * 0.5 : share + W.noise * L.z) * (L.quit < (W.quit ?? 0) ? 0.5 + 0.4 * L.how : 1))); // breaths vary, and some readings are nonsense
        const guess = twin?.guess(), verdict = twin?.learn(read, guess ?? undefined), max = free ? 15 : mostNow(open, tries, open.sets - set);
        if (guess) { out.guesses++; out.hits += verdict.hit; }
        if (day >= LATE) { out.sets++; out.zone += share >= 0.4 && share < 0.6; out.hard += share < 0.4; }
        breaths.push({ share: read });
        const low = read < 0.4 && !last ? { min: 2 } : {}, plan = twin?.knows ? twin.plan({ rest: 45000, max, target: open.aim, fresh: last, ...low }).reps : null;
        if (who !== 'fixed') reps = decide({ reps, share: read, plan, trusted: twin?.may?.(reps, { rest: 45000, target: open.aim, fresh: last }) ?? true, fresh: open.fresh && !free, max }).to;
        debt = W.rest(debt, L.pause, back); twin?.rested(L.pause * 1000);
      }
      past.push({ day: new Date(now).toISOString().slice(0, 10), move: 'squat', start, tries, reps: tries, next: reps, ended: 'done', breaths });
    }
  }
  return { world, who, free, ...out };
}

if (!isMainThread) parentPort.on('message', (job) => parentPort.postMessage(run(job.world, job.who, { ...workerData, free: job.free })));
else {
  const args = process.argv.slice(2), [people = '60', seed = '1', centre = '0.05'] = args.filter(x => x !== '--json');
  const input = { people: +people, seed: +seed, centre: +centre }, done = [];
  const jobs = [true, false].flatMap((free) => Object.keys(WORLDS).flatMap((world) => Object.keys(WHO).map((who) => ({ world, who, free }))));
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: input }), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.terminate(); ok(); } };
    w.on('message', (r) => { done.push(r); next(); }); w.on('error', no); next();
  })));
  if (args.includes('--json')) {
    // Keep raw denominators. Worker completion order varies between runs.
    done.sort((a, b) => Number(b.free) - Number(a.free) || a.world.localeCompare(b.world, 'en') || a.who.localeCompare(b.who, 'en'));
    console.log(JSON.stringify({ input, done }));
  } else printStudy(input, done);
}

function printStudy({ people, centre }, done) {
  const pc = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '').padStart(4), of = (free, world, who) => done.filter((d) => d.free === free && d.who === who && (!world || d.world === world)).reduce((a, d) => ({ sets: a.sets + d.sets, zone: a.zone + d.zone, hard: a.hard + d.hard, guesses: a.guesses + d.guesses, hits: a.hits + d.hits }));
  console.log(`MADE-UP people: ${people}, one rep costs them about ${(centre * 100).toFixed(0)}% of a breath, ${SESSIONS} workouts each. Sets from workout ${LATE + 1} on.\nEach number: sets that end with a breath between 40% and 60% of rest. In brackets: sets that were too hard.`);
  for (const free of [true, false]) {
    console.log(`\n${free ? 'REP PICKER without the weekly limit for the legs' : 'WORKOUT SIMULATION with progression limits enabled'}\n${''.padEnd(28)}${Object.values(WHO).map(([n]) => n.padStart(15)).join('')}   its range held`);
    for (const world of [...Object.keys(WORLDS), null]) console.log((world ?? 'ALL TOGETHER').padEnd(28) + Object.keys(WHO).map((who) => { const r = of(free, world, who); return `${pc(r.zone, r.sets)} (${pc(r.hard, r.sets).trim()})`.padStart(15); }).join('') + ((r) => pc(r.hits, r.guesses).padStart(12))(of(free, world, 'twin')));
  }
}
