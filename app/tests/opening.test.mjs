import test from 'node:test';
import assert from 'node:assert/strict';
import { LIMITS, decide, easeOff, opening, openingOn, seeDoctor, shortDay } from '../web/js/why.js';
import { Twin } from '../web/js/twin.js';

const DAY = 864e5, NOW = Date.UTC(2027, 0, 30), day = (ago) => new Date(NOW - ago * DAY).toISOString().slice(0, 10);
const w = (ago, sets, start, next, more = {}) => ({ day: day(ago), move: 'squat', sets, start, next, tries: sets * start, reps: sets * start, ended: 'done', ...more });
const open = (past, more = {}) => opening({ move: 'squat', past, now: NOW, ...more }), size = (o) => o.sets * o.reps;

test('after a workout that ended badly, the next one is smaller, and says why', () => {
  const good = [w(8, 2, 7, 9), w(6, 3, 8, 10), w(4, 3, 10, 12)];
  for (const ended of ['pain', 'spent', 'no-reply', 'stopped']) {
    const o = open([...good, w(2, 1, 10, 12, { ended, tries: 8 })]);
    assert.equal(o.why, ended);
    assert.equal(o.sets, 2);
    assert.ok(o.reps <= 10 && size(o) < 30, `${ended}: ${o.sets} x ${o.reps}`);
    if (ended !== 'stopped') assert.ok(o.reps < 7, `${ended}: ${o.reps}`);
  }
});

test('a whole workout never grows by more than a third, or by half for people who move a lot, also when the third set arrives', () => {
  for (const active of ['low', 'some', 'high']) for (const move of ['squat', 'chair', 'seated']) {
    const past = [];
    let before = null;
    for (let i = 0; i < 16; i++) {
      const o = opening({ move, past, active, now: NOW - (32 - 2 * i) * DAY });
      if (before) assert.ok(size(o) <= (active === 'high' ? Math.max(before * 1.5, before + 6) : Math.max(before * 1.34, before + 4)), `${move} ${active} workout ${i + 1}: ${before} to ${size(o)}`);
      before = Math.max(size(o), ...past.slice(-2).map((s) => s.tries));
      past.push({ day: new Date(NOW - (32 - 2 * i) * DAY).toISOString().slice(0, 10), move, slow: o.slow, sets: o.sets, start: o.reps, next: Math.min(o.reps + 2, o.max), tries: size(o), reps: size(o), ended: 'done' }); // someone for whom everything is easy
    }
    assert.ok(past.at(-1).tries > past[0].tries, 'and it does grow');
  }
});

test('after 15 reps were fine twice, the move gets slower instead of longer', () => {
  const o = open([w(12, 3, 12, 14), w(10, 3, 13, 15), w(8, 3, 14, 15), w(6, 3, 15, 15), w(4, 3, 15, 15), w(2, 3, 15, 15)]);
  assert.equal(o.why, 'slow');
  assert.ok(o.slow && o.reps < 10, `${o.reps}`);
  const next = open([w(4, 3, 15, 15), w(3, 3, 15, 15), w(2, 2, o.reps, o.reps + 2, { slow: true })]);
  assert.ok(next.slow && next.why !== 'slow', 'and it stays slow');
});

test('"my doctor said light exercise is fine" always stays gentle', () => {
  const past = Array.from({ length: 12 }, (_, i) => w(26 - 2 * i, 2, 8, 8));
  for (const p of [[], past.slice(0, 1), past]) { const o = open(p, { gentle: true }); assert.ok(o.sets === 2 && o.reps <= 8 && !o.slow, JSON.stringify(o)); }
});

test('finishing a quiet set earns one more, but not on day one and not after a stop', () => {
  const q = { reps: 7, share: 0.5, tries: 7, lost: 0, done: true };
  assert.deepEqual([decide(q).to, decide(q).by], [8, 'done']);
  assert.equal(decide({ ...q, fresh: true }).to, 7);
  assert.equal(decide({ ...q, halted: true }).to, 7);
  assert.equal(decide({ ...q, feel: 'less' }).to, 5);
  assert.equal(decide({ ...q, reps: LIMITS.max }).to, LIMITS.max);
});

const again = (o, i, more = {}) => ({ day: day(60 - 2 * i), move: 'squat', slow: o.slow, sets: o.sets, start: o.reps, next: Math.min(o.reps + 2, o.max), tries: size(o), reps: size(o), ended: 'done', ...more });
test('after pain, only what you did since then counts', () => {
  const past = [];
  for (let i = 0; i < 10; i++) past.push(again(opening({ move: 'squat', past, now: NOW - (60 - 2 * i) * DAY }), i));
  const best = Math.max(...past.map((p) => p.tries));
  past.push({ ...past.at(-1), day: day(6), ended: 'pain', next: 10, tries: 20, reps: 20 });
  const first = open(past);
  assert.equal(first.why, 'pain');
  past.push({ ...again(first, 28), day: day(4) });
  const second = open(past);
  assert.ok(size(second) <= size(first) + 4, `${size(first)} then ${size(second)}, and not back to ${best}`);
});
test('somebody strong finds a next step for a long time, and is told when there is no more', () => {
  const past = [], seen = [];
  for (let i = 0; i < 150; i++) { const o = opening({ move: 'squat', past, now: NOW - (400 - 2 * i) * DAY }); seen.push(o.why); past.push({ ...again(o, 0), day: day(400 - 2 * i) }); }
  const steps = ['slow', 'slow2', 'slow3', 'top'].map((x) => seen.indexOf(x));
  assert.ok(steps.every((x, i) => x > (steps[i - 1] ?? 0)), `${steps}`);
  assert.ok(past.some((p) => p.slow === 3 && p.sets === 4));
});
test('a second workout on the same day adds nothing', () => {
  const past = [w(6, 2, 7, 9), w(3, 3, 8, 10), w(0, 3, 9, 11)], o = open(past);
  assert.equal(o.why, 'again');
  assert.ok(o.reps <= 9 && o.sets === 2 && o.max === o.reps);
});

test('after pain there is no workout until tomorrow, and nothing grows on the next one', () => {
  const past = [w(4, 3, 8, 10), w(2, 3, 9, 11), w(0, 1, 9, 9, { ended: 'pain', tries: 4 })], today = open(past);
  assert.deepEqual([today.stay, today.why], [true, 'hurt-today']);
  assert.equal(open([], { hurt: true }).stay, true, 'also when it hurt before the first rep');
  const tomorrow = opening({ move: 'squat', past, now: NOW + DAY });
  assert.ok(!tomorrow.stay && tomorrow.why === 'pain' && tomorrow.sets === 2 && tomorrow.max === tomorrow.reps, JSON.stringify(tomorrow));
});
test('legs need days: in one week a workout grows by about half at most, or doubles for people who move a lot, however easy the breath', () => {
  for (const every of [1, 2]) for (const active of ['low', 'some', 'high']) {
    const past = [];
    for (let i = 0; i < 24; i += every) {
      const now = NOW - (60 - i) * DAY, o = opening({ move: 'chair', past, active, now }), d = new Date(now).toISOString().slice(0, 10);
      const before = past.filter((s) => (now - new Date(s.day).getTime()) / DAY > 6.5), week = before.length ? Math.max(...before.map((s) => s.tries)) : past[0]?.tries;
      if (week) assert.ok(size(o) <= (active === 'high' ? Math.max(week * 2, week + 12) : Math.max(week * 1.5, week + 6)), `${active} day ${i}: ${week} to ${size(o)}`);
      past.push({ day: d, move: 'chair', slow: o.slow, sets: o.sets, start: o.reps, next: Math.min(o.reps + 2, o.max), tries: size(o), reps: size(o), ended: 'done' });
    }
    assert.ok(past.at(-1).tries > past[0].tries, 'and it does grow');
  }
});
test('sore legs make a short day in which no set grows', () => {
  const o = open([w(4, 3, 8, 10), w(2, 3, 10, 12)], { sore: true });
  assert.deepEqual([o.why, o.sets, o.reps, o.max], ['sore', 2, 7, 7]);
});
test('after a year away it starts small and does not jump back', () => {
  const past = [w(400, 3, 12, 14, { slow: 2 }), w(398, 3, 13, 15, { slow: 2 }), w(396, 3, 14, 15, { slow: 2 })], first = open(past);
  assert.ok(first.why === 'away' && first.sets === 2 && first.reps <= 7 && !first.slow && first.max === first.reps, JSON.stringify(first));
  past.push({ ...w(0, first.sets, first.reps, first.reps), slow: first.slow });
  const second = opening({ move: 'squat', past, now: NOW + 2 * DAY });
  assert.ok(size(second) <= size(first) + 6 && !second.slow, `${size(first)} then ${size(second)}`);
});
test('"more" and "less" always move the number, and safety still has the last word', () => {
  assert.equal(decide({ reps: 8, share: 0.5, feel: 'more' }).to, 9);
  assert.deepEqual([decide({ reps: 8, share: 0.7, feel: 'more' }).to, decide({ reps: 8, share: 0.7, feel: 'more' }).by], [10, 'step']);
  assert.equal(decide({ reps: 8, share: 0.5, plan: 6, feel: 'more' }).to, 7, 'one more than the plan for a hard day, not two');
  assert.equal(decide({ reps: 8, share: 0.7, feel: 'less' }).to, 6);
  assert.equal(decide({ reps: 8, share: 0.3, feel: 'less' }).to, 5);
});

const easy = (ago, more = {}) => ({ day: new Date(NOW - ago * DAY).toISOString().slice(0, 10), move: 'squat', slow: 0, sets: 3, start: 15, next: 15, tries: 45, reps: 45, ended: 'done', ...more });

test('a careful day never brings a harder step: after a break, with sore legs, twice a day, or after a bad end', () => {
  const ready = [easy(5), easy(3), easy(1)];
  assert.equal(opening({ move: 'squat', past: ready, now: NOW }).slow, 1, 'on a normal day the next step comes');
  assert.equal(opening({ move: 'squat', past: ready, sore: true, now: NOW }).slow, 0);
  assert.equal(opening({ move: 'squat', past: [easy(5), easy(3), easy(0)], now: NOW }).slow, 0);
  assert.equal(opening({ move: 'squat', past: [...ready.slice(0, 2), easy(1, { ended: 'stopped' })], now: NOW }).slow, 0);
  for (const slow of [0, 1, 2]) { const o = opening({ move: 'squat', past: [easy(46, { slow }), easy(44, { slow })], now: NOW }); assert.equal(o.slow, 0, 'after six weeks the plain move comes first'); assert.equal(o.why, 'away'); assert.ok(o.sets * o.reps <= 24); }
});

test('breath that does not come back twice, or pain again, leads to a doctor and never just to the next workout', () => {
  const spent = (ago) => easy(ago, { ended: 'spent', tries: 8, reps: 8, start: 4, next: 4 }), pain = (ago) => easy(ago, { ended: 'pain' });
  assert.equal(seeDoctor([easy(5), spent(3)]), null);
  assert.equal(seeDoctor([spent(5), spent(3)]), 'doctor-breath');
  assert.equal(seeDoctor([pain(7), easy(5), pain(3)]), 'doctor-pain');
  assert.equal(seeDoctor([pain(7), pain(5), easy(3)]), null);
  for (const bad of [pain, spent]) assert.ok(seeDoctor([bad(9), easy(7), easy(5), easy(4), bad(2)]), 'good days between do not make it go away');
  assert.equal(opening({ move: 'squat', past: [spent(5), spent(3)], now: NOW }).why, 'doctor-breath');
  assert.ok(opening({ move: 'squat', past: [easy(5), spent(0)], now: NOW }).stay, 'and no second try on the same day');
});

test('every fourth day in a row is short, and says that legs need days between', () => {
  const o = opening({ move: 'squat', past: [easy(3), easy(2), easy(1)].map((s) => ({ ...s, start: 8, next: 9, tries: 24 })), now: NOW });
  assert.deepEqual([o.why, o.sets, o.max === o.reps], ['rest-day', 2, true]);
  assert.notEqual(opening({ move: 'squat', past: [easy(4), easy(2), easy(1)], now: NOW }).why, 'rest-day');
});

test('the plan after a workout and the start page of that day ask the same question, with a rested twin', () => {
  const twin = new Twin(); twin.begin({ move: 'squat' });
  const past = [];
  for (const d of [1, 3, 5, 7, 9, 11]) { twin.begin({ move: 'squat', days: 2 }); for (let i = 0; i < 2; i++) { twin.did(7); twin.rested(7000); twin.learn(0.55); twin.rested(45000); } past.push({ day: `2027-01-${String(d).padStart(2, '0')}`, move: 'squat', start: 7, tries: 14, reps: 14, next: 8, ended: 'done' }); }
  const now = new Date('2027-01-13T12:00').getTime(), ask = (t) => { const { open: o } = openingOn({ twin: t, move: 'squat', past, now }); return `${o.sets}x${o.reps} ${o.why}`; };
  const rested = ask(twin.toJSON());
  twin.did(12); assert.equal(ask(twin.toJSON()), rested, 'still out of breath from today, but the plan is for another day');
  assert.equal(opening({ twin: (() => { const t = new Twin(twin.toJSON()); t.begin({ move: 'squat', days: 2 }); return t; })(), move: 'squat', past, now }).reps, +rested.match(/x(\d+)/)[1]);
});

test('your muscles have a say: fresh twice grows faster, one answer does not, and stiff today means not bigger', () => {
  const past = (a, b, more = {}) => [w(16, 2, 7, 7, more), w(13, 2, 7, 8, more), w(10, 3, 8, 10, more), w(8, 3, 9, 11, more), w(5, 3, 10, 13, { ...more, legs: a }), w(2, 3, 11, 15, { ...more, legs: b })];
  const plain = open(past()), fresh = open(past('fresh', 'fresh'));
  assert.match(plain.why, /^(steady|week)$/); assert.equal(size(fresh), size(plain), 'fresh muscles do not lift the limit for the week');
  const flat = (a, b, more = {}) => [16, 13, 10, 8, 5, 2].map((ago, i) => w(ago, 3, 8, 13, { ...more, legs: [a, b][i - 4] })), slow = open(flat()), fast = open(flat('fresh', 'fresh'));
  assert.equal(fast.why, 'legs'); assert.ok(size(fast) > size(slow) && size(fast) <= 24 * 1.5, `${size(slow)} ${size(fast)}`);
  assert.equal(size(open([...flat('fresh', 'fresh').slice(0, 2), w(10, 1, 8, 8, { ended: 'pain' }), ...flat('fresh', 'fresh').slice(3)])) <= 32, true, 'no quick step soon after pain');
  assert.equal(size(open(past(undefined, 'fresh'))), size(plain), 'one answer is not enough');
  assert.equal(size(open(past('fresh', 'fresh'), { active: 'low' })), size(plain));
  assert.ok(size(open(past('fresh', 'fresh'), { gentle: true })) <= 16);
  for (const legs of ['stiff', 'sore']) assert.equal(size(open(past('fresh', legs), { active: 'high' })), size(plain), 'what your legs say counts more than what you said about yourself');
  const stiff = open([...past('fresh', 'fresh').slice(0, -1), w(2, 3, 11, 15, { legs: 'stiff', legsOn: day(0) })]);
  assert.ok(size(stiff) <= 33 && stiff.max === stiff.reps, JSON.stringify(stiff)); assert.equal(stiff.why, 'stiff');
  assert.notEqual(open([...past('fresh', 'fresh').slice(0, -1), w(2, 3, 11, 15, { legs: 'stiff', legsOn: day(1) })]).why, 'stiff', 'yesterday\'s answer is not today\'s');
});

test('three stiff or sore days in a row change the plan, not only the day', () => {
  const days = (all, more = {}) => all.map((legs, i) => w(2 * (all.length - i), 2, 8, 12, { legs, ...(i === all.length - 1 ? { legsOn: day(0) } : {}), ...more }));
  assert.equal(open(days(['stiff', 'fresh', 'stiff'])).why, 'stiff');
  const used = open(days(['stiff', 'stiff', 'stiff'])); assert.deepEqual([used.why, used.sets * used.reps], ['stiff-used', 18], 'one more in a set, and no set grows'); assert.equal(used.max, used.reps);
  assert.equal(open(days(['stiff', 'stiff', 'stiff'], { ended: 'stopped' })).why, 'stopped');
  const sore = open(days(['sore', 'stiff', 'sore']), { sore: true }); assert.equal(sore.why, 'sore-often'); assert.ok(size(sore) < 16);
  assert.equal(open(days(['fresh', 'stiff', 'sore']), { sore: true }).why, 'sore');
});

test('no day is too small for the twin: two and three reps are planned, played and never lifted to four', () => {
  const twin = new Twin();
  for (const max of [1, 2, 3, 4]) assert.equal(twin.plan({ max }).reps <= max, true, `${max}`);
  for (const start of [2, 3]) for (const more of [{ sore: true }, { gentle: true }, {}]) for (const legs of ['stiff', 'sore', 'fresh', undefined]) {
    const o = open([w(6, 2, 4, 4), w(4, 2, start, start, { breaths: [{ share: 0.3 }] }), w(2, 2, start, start, { legs, legsOn: day(0), breaths: [{ share: 0.3 }] })], more);
    assert.ok(o.reps >= 2 && o.sets === 2, JSON.stringify(o));
    const plan = twin.plan({ max: o.max }); assert.ok(plan, 'there is always a plan');
    for (const share of [0.3, 0.5, 0.7, 0.95]) { const to = decide({ reps: o.reps, share, plan: plan.reps, max: o.max }).to; assert.ok(to >= 2 && to <= Math.max(o.max, o.reps), `${o.why} ${o.reps} ${share}: ${to}`); }
  }
  assert.equal(decide({ reps: 3, share: 0.5, max: 3 }).to, 3); assert.deepEqual([shortDay(3), easeOff(2), shortDay(8), easeOff(4)], [3, 2, 6, 4]);
});

test('on a day that says "talk to a doctor" there are two sets, whatever the reason', () => {
  const o = open([w(12, 3, 7, 7, { ended: 'pain' }), w(8, 3, 7, 8), w(6, 3, 7, 8), w(4, 3, 7, 8, { ended: 'pain' })]); assert.deepEqual([o.why, o.sets], ['doctor-pain', 2]);
  const p = open([w(12, 3, 7, 7), w(8, 3, 7, 8), w(6, 3, 7, 8), w(4, 3, 3, 5)]); assert.deepEqual([p.why, p.sets], ['doctor-hard', 2]);
});

test('"your usual size" is what you did lately, not one big day long ago', () => {
  const o = open([w(12, 1, 11, 9), w(9, 1, 8, 9), w(6, 1, 8, 9), w(3, 1, 8, 9)]); assert.equal(o.why, 'day-one'); assert.ok(size(o) <= 14, JSON.stringify(o));
  assert.equal(open([w(12, 2, 7, 9), w(9, 2, 8, 9), w(6, 2, 8, 9), w(3, 1, 8, 9)]).why, 'back');
});

test('when even the smallest sets take too much breath, the next day has two small sets, and then a doctor is named', () => {
  const hard = (ago, start) => w(ago, 2, start, 4, { breaths: [{ share: 0.39 }, { share: 0.32 }] }), fine = (ago) => w(ago, 3, 6, 6, { breaths: [{ share: 0.55 }, { share: 0.5 }, { share: 0.38 }] });
  const one = open([fine(9), fine(7), hard(2, 6)]), two = open([fine(9), hard(5, 5), hard(2, 4)]);
  assert.deepEqual([one.sets, one.why], [2, 'tough']); assert.deepEqual([two.sets, two.why], [2, 'doctor-hard']);
  assert.equal(open([fine(9), fine(7), w(2, 2, 3, 3, { breaths: [{ share: 0.5 }] })]).why, 'doctor-hard', 'three chair stands are enough for a workout, and a reason to ask a doctor');
  assert.equal(open([fine(9), fine(7), fine(2)]).sets, 3, 'one hard set at the end is a normal day');
});

test('after a short day the plan goes back to your usual size, never above it, and only says "a little more" when that is true', () => {
  const usual = [w(16, 2, 7, 7), w(14, 2, 7, 8), w(10, 3, 7, 7), w(8, 3, 7, 7), w(6, 3, 7, 9), w(4, 3, 7, 12)], o = open([...usual, w(2, 2, 4, 12)]);
  assert.equal(o.why, 'back'); assert.ok(size(o) <= 21, `${size(o)}`);
  for (let last = 4; last <= 45; last++) for (let best = 8; best <= 45; best++) {
    const n = open([...usual.slice(0, 4), w(4, 1, best, 14), w(2, 1, last, 14)]), more = size(n) - last;
    if (n.why === 'steady') assert.ok(more <= Math.max(4, last * 0.34), `${best} ${last} ${size(n)}`);
    assert.ok(size(n) <= Math.max(best, 21, last * 1.34, last + 4), `${best} ${last}: ${size(n)} ${n.why}`);
  }
});
