import test from 'node:test';
import assert from 'node:assert/strict';
import { MODEL, TRUST, Twin, Usual, ZONE } from '../web/js/twin.js';
import { LIMITS, byRule, decide, easeOff, flip, opening } from '../web/js/why.js';

let seed = 11;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const normal = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());

/** A made-up person: `cost` of one rep, seconds to recover, and a breath that is never twice the same. */
function live(twin, { cost, back, sessions, noise = 0.08, reps = 8 }) {
  const seen = [];
  for (let d = 0; d < sessions; d++) {
    let debt = 0;
    twin.begin({ move: 'squat', days: d ? 2 : 0 });
    for (let s = 0; s < 3; s++) {
      debt = 1 - (1 - debt) * Math.exp(-cost * reps); twin.did(reps);
      debt *= Math.exp(-7 / back); twin.rested(7000);
      seen.push(twin.learn(Math.max(0.05, 1 - debt + noise * normal())));
      debt *= Math.exp(-40 / back); twin.rested(40000);
    }
  }
  return seen;
}

test('it learns two very different people apart', () => {
  const strong = new Twin(), tired = new Twin();
  live(strong, { cost: 0.03, back: 40, sessions: 6 }); live(tired, { cost: 0.12, back: 120, sessions: 6 });
  strong.begin({}); tired.begin({});
  assert.ok(tired.facts().perRep.mid > strong.facts().perRep.mid * 2, `${tired.facts().perRep.mid} ${strong.facts().perRep.mid}`);
  assert.ok(strong.plan().reps > tired.plan().reps + 3, `${strong.plan().reps} ${tired.plan().reps}`);
});

test('its range keeps its promise: about 8 in 10 breaths land inside', () => {
  let hit = 0, n = 0;
  for (let i = 0; i < 25; i++) for (const r of live(new Twin(), { cost: 0.05 * Math.exp(0.5 * normal()), back: 75 * Math.exp(0.5 * normal()), sessions: 3, noise: 0.1 })) { n++; hit += r.hit; }
  assert.ok(hit / n > 0.7 && hit / n < 0.9, `${((100 * hit) / n).toFixed(0)}%`);
});

test('more reps always mean a lower guess, and rest a higher one', () => {
  const t = new Twin();
  let last = 2;
  for (const reps of [0, 4, 8, 12, 16]) { const g = t.guess({ reps }); assert.ok(g.share < last && g.lo <= g.share && g.share <= g.hi); last = g.share; }
  t.did(10);
  assert.ok(t.guess({ ms: 60000 }).share > t.guess({ ms: 5000 }).share);
});

test('it may not add two until it has been right often enough', () => {
  const t = new Twin();
  t.begin({ move: 'squat' });
  let k = 0;
  const right = () => { t.debt.fill(k++ % 2 ? 0.3 : 0.6); const g = t.guess(); return t.learn(g.share + 0.01, { ...g, lo: g.share - 0.15, hi: g.share + 0.15 }); };
  for (let i = 1; i < TRUST.first; i++) { right(); assert.equal(t.on, false, `after ${i}`); }
  right();
  assert.equal(t.on, true);
  const wrong = () => { const g = t.guess(); return t.learn(0.1, { ...g, share: 0.7, lo: 0.6, hi: 0.8 }); };
  wrong(); assert.equal(t.on, true, 'one miss is allowed');
  wrong(); assert.equal(t.on, false, 'two in a row and it is over');
});

test('a coin-flip forecaster is rarely trusted', () => {
  let ever = 0;
  for (let i = 0; i < 1500; i++) {
    const t = Object.assign(Object.create(Twin.prototype), { trusted: {}, move: 'squat', guesses: [] });
    let on = false;
    for (let k = 0; k < 9; k++) {
      const hit = rand() < 0.5, got = 0.3 + 0.4 * rand();
      t.guesses.push({ share: got + (hit ? 0.1 : 0.25), lo: 0.1, hi: 0.4, got, hit, move: 'squat', last: 0.5 });
      on ||= t.judge();
    }
    ever += on;
  }
  assert.ok(ever / 1500 < 0.3, `${((ever / 1500) * 100).toFixed(0)}%`);
});

test('it survives being saved, broken data, and a new movement', () => {
  const t = new Twin();
  live(t, { cost: 0.09, back: 60, sessions: 4 });
  const again = new Twin(JSON.parse(JSON.stringify(t)));
  again.begin({ move: 'squat' }); t.begin({ move: 'squat' });
  assert.ok(Math.abs(again.guess({ reps: 8 }).share - t.guess({ reps: 8 }).share) < 0.01);
  assert.equal(again.on, t.on);
  assert.doesNotThrow(() => new Twin({ moves: { squat: [1, 2] }, guesses: [] }).guess({ reps: 5 }));
  again.begin({ move: 'chair' });
  assert.equal(again.on, false, 'trust in squats is not trust in chair stands');
  assert.ok(JSON.stringify(t).length < 12000);
});

test('"what if" answers never change what it believes', () => {
  const t = new Twin();
  t.begin({}); t.did(8); t.rested(7000); t.learn(0.5);
  const before = t.guess({ reps: 5 }).share;
  const low = t.ifBreath(0.25, 40000);
  assert.ok(low.reps < t.ifBreath(0.8, 40000).reps); assert.equal(low.trusted, false, 'it has earned nothing yet, so it may add only one');
  assert.equal(t.guess({ reps: 5 }).share, before);
  for (let i = 0; i < 6; i++) { t.begin({}); t.did(8); t.rested(7000); t.learn(0.55 + 0.02 * (i % 2)); }
  assert.ok(t.on);
  const kept = JSON.stringify(t), at = t.guess({ reps: 5 }).share, a = t.ifBreath(0.45, 40000), b = t.ifBreath(0.7, 40000);
  assert.ok(b.reps >= a.reps, `${b.reps} ${a.reps}`);
  assert.deepEqual([JSON.stringify(t), t.guess({ reps: 5 }).share], [kept, at]);
});

test('the usual resting breath is steadied by earlier days, and an unusually short one is noticed', () => {
  const u = new Usual();
  for (const ms of [9000, 9600, 8800, 9200, 9100]) u.add(ms, 2);
  const today = u.add(5200, 2);
  assert.equal(today.odd, 'short');
  assert.ok(today.ms > 5200 && today.ms < 9200);
  assert.equal(new Usual(JSON.parse(JSON.stringify(u))).n, 6);
});

// ---------- decisions ----------
test('safety beats you, you beat the twin, the twin beats the rule', () => {
  assert.deepEqual([decide({ reps: 8, share: 0.7 }).to, decide({ reps: 8, share: 0.7 }).by], [10, 'rule']);
  assert.deepEqual([decide({ reps: 8, share: 0.7, plan: 9 }).to, decide({ reps: 8, share: 0.7, plan: 9 }).by], [9, 'twin']);
  assert.deepEqual([decide({ reps: 8, share: 0.7, plan: 9, feel: 'less' }).to, decide({ reps: 8, share: 0.7, plan: 9, feel: 'less' }).by], [6, 'you']);
  const spent = decide({ reps: 10, share: 0.2, plan: 14, feel: 'more' });
  assert.deepEqual([spent.to, spent.by], [6, 'spent']);
});

test('no path adds more than two reps, or grows after a lost beat, a doubtful breath, a stop, or on day one', () => {
  for (let share = 0; share <= 1.2; share += 0.1) for (const plan of [null, 4, 9, 15]) for (const feel of [null, 'less', 'more']) for (const reps of [4, 8, 14, 15]) {
    const d = decide({ reps, share, plan, feel });
    assert.ok(d.to >= (share < LIMITS.spent ? LIMITS.least : LIMITS.min) && d.to <= Math.min(reps + 2, LIMITS.max), JSON.stringify(d));
    for (const hold of [{ sure: false }, { fresh: true }, { halted: true }, { lost: 4, tries: 8 }]) assert.ok(decide({ reps, share, plan, feel, ...hold }).to <= reps);
  }
});

test('a spent person gets fewer reps, also from the smallest set, and may not ask for more', () => {
  assert.equal(decide({ reps: 4, share: 0.11 }).to, 2);
  assert.ok(decide({ reps: 8, share: 0.26, feel: 'more' }).to <= 8);
});

test('"with X% it would have been N" is true for every X it can show', () => {
  let n = 0;
  for (const reps of [4, 6, 8, 11, 15]) for (let share = 0.05; share <= 1.1; share += 0.013) {
    const f = flip({ reps, share });
    if (f) { n++; assert.equal(decide({ reps, share: f.share }).to, f.to, `${reps} ${share}`); assert.ok(Math.abs(f.share * 20 - Math.round(f.share * 20)) < 1e-9); }
  }
  assert.ok(n > 200);
});

test('"what would have changed it" is the same rule run again', () => {
  const input = { reps: 8, share: 0.5 }, f = flip(input);
  assert.notEqual(decide({ ...input, share: f.share }).to, decide(input).to);
  assert.ok(Math.abs(f.share - 0.5) <= 0.15);
});

test('a workout opens from your own last time, gently after pain or a long break', () => {
  const now = new Date('2026-12-25').getTime(), at = (day, more) => ({ day, move: 'squat', reps: 20, next: 11, ended: 'done', ...more });
  const open = (past, more) => opening({ move: 'squat', past, now, ...more });
  assert.equal(open([]).why, 'first');
  assert.equal(open([], { active: 'low' }).reps, 5);
  assert.deepEqual([open([at('2026-12-23')]).reps, open([at('2026-12-23')]).why], [11, 'last']);
  assert.deepEqual([open([at('2026-11-01')]).reps, open([at('2026-11-01')]).why], [8, 'away']);
  const hurt = open([at('2026-12-23', { ended: 'pain' })]);
  assert.ok(hurt.reps <= 5 && hurt.sets === 2 && hurt.why === 'pain');
  assert.equal(open([at('2026-12-23')], { move: 'chair' }).why, 'new-move');
});

test('the simple rule and the zones agree with each other', () => {
  assert.equal(byRule(8, ZONE.high), 10); assert.equal(byRule(8, ZONE.aim), 8); assert.equal(byRule(10, 0.2), 7);
  assert.ok(MODEL.cost.seated.mid < MODEL.cost.chair.mid && MODEL.cost.chair.mid < MODEL.cost.squat.mid);
});

test('three made-up bodies start alike and end apart, inside the safety limits', async () => {
  const { BODIES, future } = await import('../web/js/bodies.js'), r = Object.fromEntries(Object.entries(BODIES).map(([k, c]) => [k, future(c)]));
  assert.ok(Math.max(...Object.values(r).map((v) => v[0])) - Math.min(...Object.values(r).map((v) => v[0])) <= 4, JSON.stringify(r));
  assert.ok(r.slow.at(-1) > 1.5 * r.middle.at(-1) && r.middle.at(-1) > r.fast.at(-1), JSON.stringify(r));
  for (const v of Object.values(r)) for (let i = 1; i < v.length; i++) assert.ok(v[i] <= Math.max(v[i - 1] * 1.34, Math.max(...v.slice(Math.max(0, i - 3), i)) + 4), JSON.stringify(v));
});

test('it learns how steady a breath is, so its range fits people who vary a lot', () => {
  let x = 5; const normal = () => { let a = 0; for (let i = 0; i < 12; i++) { x = (x * 1664525 + 1013904223) >>> 0; a += x / 2 ** 32; } return a - 6; };
  const train = (noise) => { const t = new Twin(); for (let i = 0; i < 14; i++) { t.begin({ days: 2 }); t.did(8); t.rested(7000); t.learn(Math.max(0.05, 0.6 + noise * normal())); } t.begin({ days: 2 }); t.did(8); t.rested(7000); return t; };
  const calm = train(0.04), wild = train(0.22), wide = (t) => { const g = t.guess(); return g.hi - g.lo; };
  assert.ok(calm.varies < 0.1 && wild.varies > 0.14, `${calm.varies} ${wild.varies}`);
  assert.ok(wide(wild) > wide(calm) * 1.5, `${wide(wild)} ${wide(calm)}`);
  assert.ok(Math.abs(new Twin(JSON.parse(JSON.stringify(wild))).varies - wild.varies) < 0.01, 'and it remembers');
});

test('a hard day is noticed after two breaths, and forgotten the next day', () => {
  const t = new Twin();
  for (let i = 0; i < 8; i++) { t.begin({ days: 2 }); t.did(8); t.rested(7000); t.learn(0.62); }
  t.begin({ days: 2 });
  assert.equal(t.today.kind, null);
  const usual = t.plan({}).reps;
  for (let i = 0; i < 2; i++) { t.did(8); t.rested(7000); t.learn(i ? 0.22 : 0.36); t.rested(60000); }
  assert.equal(t.today.kind, 'hard');
  assert.ok(t.today.times > 1.2);
  assert.ok(t.plan({ fresh: true }).reps >= usual - 2, 'one hard day does not make you a weaker person');
  t.begin({ days: 2 });
  assert.equal(t.today.kind, null);
});

test('until it has earned trust it adds one rep at most, and it may always take reps away', () => {
  const p = { reps: 8, share: 0.7, plan: 12 };
  assert.deepEqual([decide({ ...p, trusted: false }).to, decide({ ...p, trusted: false }).by], [9, 'earn']);
  assert.deepEqual([decide({ ...p, trusted: true }).to, decide({ ...p, trusted: true }).by], [10, 'step']);
  const mid = { reps: 8, share: 0.55, plan: 5, trusted: false };
  assert.deepEqual([decide(mid).to, decide(mid).by], [5, 'twin']);
  assert.equal(decide({ ...mid, share: 0.9 }).to, 8, 'but not after a set that was clearly easy');
});
test('it picks the number with the best chance of a good set, and never one with a big risk', () => {
  const t = new Twin();
  live(t, { cost: 0.07, back: 70, sessions: 4 });
  t.begin({ move: 'squat' }); t.did(8); t.rested(7000);
  const how = { rest: 45000 }, p = t.plan(how), all = Array.from({ length: 12 }, (_, i) => [i + 4, t.odds(i + 4, how)]).filter(([n, o]) => n === 4 || o.hard <= ZONE.risk);
  assert.ok(all.every(([, o]) => o.good <= p.good + 1e-9), JSON.stringify(all));
  assert.ok(p.reps === 4 || p.hard <= ZONE.risk);
  assert.ok(t.plan({ ...how, target: 0.55 }).reps <= p.reps, 'the first days aim for an easier set');
});

test('the promise about risk is kept: never a number with more than a quarter chance of too hard, while a smaller one is safer', () => {
  assert.ok(ZONE.risk <= 0.25);
  for (const cost of [0.04, 0.07, 0.11]) { const t = new Twin(); live(t, { cost, back: 90, sessions: 4 }); t.begin({}); t.did(6); t.rested(30000); const p = t.plan(); assert.ok(p.reps === LIMITS.min || t.guess({ reps: p.reps, ms: 7000 }).hard <= 0.27, `${cost}: ${p.reps}`); }
});

test('after a long break old knowledge counts less, and a new move starts with what is known about your recovery', () => {
  const t = new Twin(); live(t, { cost: 0.13, back: 200, sessions: 6 });
  const mid = (days) => { t.begin({ days }); return t.facts().perRep; }, soon = mid(1), late = mid(300);
  assert.ok(late.mid < soon.mid && late.hi - late.lo > soon.hi - soon.lo, JSON.stringify([soon, late]));
  const fresh = new Twin(); fresh.begin({ move: 'chair' }); t.begin({ move: 'chair' });
  assert.ok(t.facts().halfBack.mid > fresh.facts().halfBack.mid * 1.1, `${t.facts().halfBack.mid} ${fresh.facts().halfBack.mid}`);
});

test('gentle people never get more than 8, and two minutes without breath always mean fewer', () => {
  const past = Array.from({ length: 12 }, (_, i) => ({ day: new Date(Date.now() - (26 - 2 * i) * 864e5).toISOString().slice(0, 10), move: 'chair', reps: 30, tries: 30, start: 14, next: 14, ended: 'done' }));
  assert.ok(opening({ move: 'chair', past, gentle: true }).reps <= 8);
  assert.ok(opening({ move: 'chair', past }).reps > 8);
  for (let n = LIMITS.min + 2; n <= 15; n++) assert.ok(easeOff(n) < n && easeOff(n) >= LIMITS.min);
});

test('after a set that took your breath, asking for more changes nothing', () => {
  for (const plan of [null, 9, 12]) for (const share of [0.2, 0.3, 0.39]) assert.ok(decide({ reps: 8, share, plan, feel: 'more' }).to <= 8, `${plan} ${share}`);
  assert.equal(decide({ reps: 8, share: 0.55, plan: 9, feel: 'more' }).to, 10);
});
