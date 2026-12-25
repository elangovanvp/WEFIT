// Tests for the rise finder. ALL MOVEMENT HERE IS MADE UP: no real phone and no real body.
// The made-up phone has uneven event times, noise, rounding, wrong calibration, hand shake,
// breathing sway, a chest that leans during the squat, and shaking from the shout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RiseTimer } from '../web/js/motion.js';

function rng(seed) {
  let s = seed >>> 0;
  const u = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 5; i++) u();
  u.in = (a, b) => a + (b - a) * u();
  u.of = (list) => list[Math.floor(u() * list.length)];
  u.noise = () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(2 * Math.PI * u());
  return u;
}
const RAMP = 0.3; // "steady" moves at an even speed, with a soft start and end
const EASE = {
  cosine: (p) => 0.5 - 0.5 * Math.cos(Math.PI * p),
  smooth: (p) => p * p * p * (10 - 15 * p + 6 * p * p),
  steady: (p) => (p > 0.5 ? 1 - EASE.steady(1 - p) : (p < RAMP ? (p * p) / (2 * RAMP) : p - RAMP / 2) / (1 - RAMP)),
};
/** legs = [seconds, change, ease]. Returns the value at any time, and the total time. */
function path(legs) {
  const seg = [];
  let t = 0, y = 0, i = 0;
  for (const [s, d, e = 'cosine'] of legs) { seg.push([t, s, y, d, EASE[e]]); t += s; y += d; }
  const at = (T) => {
    if (T <= 0) return 0;
    if (T >= t) return y;
    while (i > 0 && T < seg[i][0]) i--;
    while (i < seg.length - 1 && T >= seg[i + 1][0]) i++;
    const [t0, s, y0, d, e] = seg[i];
    return y0 + d * e((T - t0) / s);
  };
  return { at, total: t };
}
/** n reps. first = 'down' for a squat or chair stand, 'up' for an overhead push. rises = true start times in s. */
function reps(u, n, { depth, down, up, pause = 0, first = 'down', lead = 3 }) {
  const legs = [[lead, 0]], rises = [];
  let t = lead;
  const ease = () => u.of(['cosine', 'smooth', 'steady']), near = () => u.in(0.9, 1.1);
  for (let k = 0; k < n; k++) {
    const D = depth * near(), a = [down * near(), -D, ease()], b = [up * near(), D, ease()], hold = [pause, 0], gap = u.in(0.8, 2.5);
    rises.push(first === 'down' ? t + a[0] + pause : t);
    legs.push(...(first === 'down' ? [a, hold, b] : [b, hold, a]), [gap, 0]);
    t += a[0] + b[0] + pause + gap;
  }
  return { ...path([...legs, [3, 0]]), rises };
}
/** Plays a movement through one made-up phone. Returns the reported rises and the timer. */
function play(u, { at = () => 0, total = 60, rises = [], angle = () => 0, push = () => 0 }, o = {}, watch = null) {
  const p = {
    hz: u.of([30, 50, 60, 100]), noise: u.of([0.03, 0.08, 0.15]), round: u.of([0, 0.01, 0.1]), late: u.of([0, 3, 8]),
    wrong: [u.in(-0.12, 0.12), u.in(-0.12, 0.12), u.in(-0.12, 0.12)], pitch: u.in(-0.2, 1.2), roll: u.in(-0.5, 0.5),
    lean: u.in(0.17, 0.52) * u.of([-1, 1]), shake: u.in(0.05, 0.3), breath: u.in(0.002, 0.006), breathHz: u.in(0.25, 0.5), ...o,
  };
  const d = new RiseTimer(), got = [], H = 0.02, shakeHz = u.in(4, 8), w = 2 * Math.PI * p.breathHz, wait = u.in(0, 6);
  const round = (v) => (p.round ? Math.round(v / p.round) * p.round : v);
  let busy = 0, last = 0;
  for (let i = 0; i / p.hz < total; i++) {
    const T = i / p.hz, y = at(T), shout = rises.some((r) => T > r + 0.2 && T < r + 0.7) ? 0.5 : 0;
    const a = (at(T + H) - 2 * y + at(T - H)) / (H * H) - p.breath * w * w * Math.sin(w * T + wait) + p.shake * Math.sin(2 * Math.PI * shakeHz * T) + push(T);
    const f = 9.81 + a, q = p.pitch + Math.max(-1, Math.min(1, y / 0.4)) * p.lean + angle(T), n = () => u.noise() * (p.noise + shout);
    busy = u() < 0.01 ? 40 : Math.max(0, busy - 1000 / p.hz); // now and then events arrive late, in a bunch
    last = Math.max(last, T * 1000 + busy + u() * p.late);
    const r = d.push(last, round(f * Math.sin(p.roll) * Math.cos(q) + p.wrong[0] + n()), round(f * Math.cos(p.roll) * Math.cos(q) + p.wrong[1] + n()), round(f * Math.sin(q) + p.wrong[2] + n()));
    if (r != null) got.push(r);
    watch?.(d, T);
  }
  return { got, d };
}
/** Reps with one report, and only one, within 0.6 s of the true start. Each report belongs to the nearest rep. */
function good(got, rises) {
  const own = rises.map(() => []);
  for (const g of got) own[rises.reduce((b, r, i) => (Math.abs(g - r * 1000) < Math.abs(g - rises[b] * 1000) ? i : b), 0)].push(g);
  return own.filter((l, i) => l.length === 1 && Math.abs(l[0] - rises[i] * 1000) <= 600).length;
}
const share = (runs) => runs.reduce((s, r) => s + r[0], 0) / runs.reduce((s, r) => s + r[1], 0);

test('reps of 25 cm or more: at least 95% counted once, at the right time, fast or slow', (t) => {
  const runs = [], slow = [];
  let seed = 1000;
  for (const depth of [0.25, 0.35, 0.45, 0.55]) for (const down of [0.7, 1.5, 2.5, 3]) for (const up of [0.6, 1.2, 2, 2.5]) for (const pause of [0, 0.5, 1]) {
    const u = rng(++seed), m = reps(u, 4, { depth, down, up, pause }), r = [good(play(u, m).got, m.rises), 4];
    runs.push(r);
    if (down >= 2.5 && up >= 2) slow.push(r);
  }
  t.diagnostic(`all ${(100 * share(runs)).toFixed(1)}%, slow ones only ${(100 * share(slow)).toFixed(1)}%`);
  assert.ok(share(runs) >= 0.95, `all: ${share(runs)}`);
  assert.ok(share(slow) >= 0.88, `slow: ${share(slow)}`);
});

test('the careful squat and the slow chair stand that used to score zero', () => {
  for (const [name, o] of Object.entries({ squat: { depth: 0.3, down: 2.5, up: 2 }, chair: { depth: 0.35, down: 2.5, up: 2.5, pause: 0.5 }, 'long sit': { depth: 0.4, down: 2, up: 1.5, pause: 3 } })) {
    const runs = [];
    for (let i = 0; i < 12; i++) { const u = rng(3000 + i), m = reps(u, 6, o); runs.push([good(play(u, m).got, m.rises), 6]); }
    assert.ok(share(runs) >= 0.9, `${name}: ${share(runs)}`);
  }
});

test('an overhead push while seated gives one rise per push, the first one too', () => {
  const runs = [];
  for (let i = 0; i < 20; i++) { const u = rng(4000 + i), m = reps(u, 6, { depth: 0.4, down: u.in(0.8, 2), up: u.in(0.7, 1.8), pause: u.in(0, 1), first: 'up' }); runs.push([good(play(u, m).got, m.rises), 6]); }
  assert.ok(share(runs) >= 0.95, `${share(runs)}`);
});

// The limits below are what the finder can do today, with some room. The shout shakes the made-up
// phone hard, and that alone sometimes looks like a small rise. Without the shout almost none count.
test('tiny dips mostly do not count, even with a shout', (t) => {
  for (const [depth, most] of [[0.05, 0.15], [0.08, 0.2], [0.1, 0.3]]) {
    let loud = 0, quiet = 0;
    for (let i = 0; i < 30; i++) {
      const u = rng(5000 + i), s = u.in(0.5, 1.5), m = reps(u, 8, { depth, down: s, up: s });
      loud += play(u, m).got.length;
      quiet += play(u, { ...m, rises: [] }).got.length;
    }
    t.diagnostic(`${depth * 100} cm: ${loud} of 240 with a shout, ${quiet} of 240 without`);
    assert.ok(loud / 240 <= most, `${depth * 100} cm with a shout: ${loud} of 240`);
    assert.ok(quiet / 240 <= 0.08, `${depth * 100} cm without: ${quiet} of 240`);
  }
});

test('shouting while standing still is rarely taken for a rise', (t) => {
  let n = 0;
  for (let i = 0; i < 20; i++) n += play(rng(5500 + i), { rises: Array.from({ length: 15 }, (_, k) => 4 + k * 3.5) }).got.length;
  t.diagnostic(`${n} of 300 shouts`);
  assert.ok(n / 300 <= 0.08, `${n} of 300`);
});

test('standing, breathing hard, shaking, turning the phone, or a table: no reps', () => {
  const turns = (u) => { const legs = [[3, 0]]; for (let i = 0; i < 12; i++) legs.push([u.in(0.4, 1.5), u.in(1.5, 3.1) * (i % 2 ? -1 : 1)], [u.in(1, 5), 0]); return { angle: path(legs).at }; };
  const cases = {
    standing: [() => ({}), {}],
    'breathing hard': [() => ({}), { breath: 0.01, breathHz: 0.6 }],
    shaking: [() => ({ push: (T) => 3 * Math.sin(2 * Math.PI * 5 * T) }), {}],
    turning: [turns, { lean: 0 }],
    table: [() => ({}), { shake: 0, breath: 0, noise: 0.03 }],
  };
  for (const [name, [make, o]] of Object.entries(cases)) {
    let n = 0;
    for (let i = 0; i < 8; i++) { const u = rng(6000 + i); n += play(u, make(u), o).got.length; }
    assert.ok(n <= (name === 'turning' ? 2 : 0), `${name}: ${n} reps in 8 minutes`);
  }
});

test('marching on the spot gives few reps', (t) => {
  let n = 0;
  for (let i = 0; i < 10; i++) { const u = rng(7000 + i), hz = u.in(1.5, 2.2), h = u.in(0.02, 0.04); n += play(u, { at: (T) => h * Math.sin(2 * Math.PI * hz * T) }).got.length; }
  t.diagnostic(`${n} reps in 10 minutes of marching`);
  assert.ok(n <= 30, `${n}`);
});

test('speed, down, still and size tell what the body does', () => {
  const u = rng(8), m = reps(u, 4, { depth: 0.35, down: 2.5, up: 1.5, pause: 0.5 }), wrong = [], sizes = [];
  let downSeen = 0, stillWhileMoving = 0, k = 0;
  const { d } = play(u, m, {}, (d, T) => {
    const v = (m.at(T + 0.01) - m.at(T - 0.01)) / 0.02;
    if (T > 3) wrong.push(Math.abs(d.speed - v));
    if (v < -0.05 && d.still) stillWhileMoving++;
    if (k < 4 && T > m.rises[k] - 0.3) { if (d.down) downSeen++; k++; }
    if (k > sizes.length && T > m.rises[k - 1] + 1.9) sizes.push(d.size);
  });
  wrong.sort((a, b) => a - b);
  assert.ok(wrong[Math.floor(wrong.length * 0.9)] < 0.12, 'speed is near the true speed');
  assert.equal(downSeen, 4, 'a slow way down is seen before the rise');
  assert.equal(stillWhileMoving, 0);
  for (const s of sizes) assert.ok(s > 0.2 && s < 0.55, `size ${s}`);
  assert.equal(d.down, false);

  const table = play(rng(9), { total: 10 }, { shake: 0, breath: 0, noise: 0.03 }).d;
  assert.deepEqual([table.still, table.moving, table.down, table.speed], [true, false, false, 0]);
  const shaken = play(rng(9), { total: 10, push: (T) => 3 * Math.sin(30 * T) }).d;
  assert.deepEqual([shaken.still, shaken.moving], [false, true]);
});

test('a new timer, repeated times and a long hole do not break it', () => {
  const d = new RiseTimer();
  assert.deepEqual([d.speed, d.down, d.still, d.moving, d.size], [0, false, false, false, 0]);
  for (let i = 0; i < 300; i++) assert.equal(d.push(Math.floor(i / 3) * 50, 0, 9.8, 0), null); // three values share one time
  assert.equal(d.push(60000, 0, 0, 9.8), null);
  assert.equal(d.push(59000, 0, 0, 9.8), null); // a clock that steps back
  assert.ok(Number.isFinite(d.speed));
});
