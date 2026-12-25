import test from 'node:test';
import assert from 'node:assert/strict';
import { LIMITS, decide, opening } from '../web/js/why.js';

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

test('a whole workout never grows by more than a third, also when the third set arrives', () => {
  for (const active of ['low', 'some', 'high']) for (const move of ['squat', 'chair', 'seated']) {
    const past = [];
    let before = null;
    for (let i = 0; i < 16; i++) {
      const o = opening({ move, past, active, now: NOW - (32 - 2 * i) * DAY });
      if (before) assert.ok(size(o) <= Math.max(before * 1.34, before + 4), `${move} ${active} workout ${i + 1}: ${before} to ${size(o)}`);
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
