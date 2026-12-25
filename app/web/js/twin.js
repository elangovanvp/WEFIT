// Humdum, the breath twin. "Ham" is together and "dam" is breath: the one who breathes with you.
//
// It knows one thing only: how long you can chant on one breath, compared with your own rest.
// That is the "share". 1 means fully rested. What is missing from 1 is the breath debt.
//   Reps add debt:   share after n reps = share before * exp(-cost * n)
//   Rest pays back:  debt after t seconds = debt before * exp(-t / back)
// `cost` and `back` differ from person to person, so it keeps a weight for every pair of values on
// a grid and lets each measured breath move the weights (Bayes' rule, no training, no network).
// Two more things differ between people and days, so it learns them as well: how steady your breath is
// (the width of every range comes from that), and whether today every rep costs you more than usual.
// Before every breath check it must commit to a guess with a range. It may size your
// sets only while its own recent guesses were right. This is not a heart rate or a medical measure.

/** Every number the model rests on, in one place. Sources: see "The science" in the README. */
export const MODEL = {
  cost: { squat: { mid: 0.05, spread: 0.7 }, chair: { mid: 0.035, spread: 0.7 }, seated: { mid: 0.008, spread: 0.8 },
    squat_slow: { mid: 0.07, spread: 0.7 }, chair_slow: { mid: 0.05, spread: 0.7 }, seated_slow: { mid: 0.012, spread: 0.8 },
    squat_slow2: { mid: 0.09, spread: 0.7 }, chair_slow2: { mid: 0.065, spread: 0.7 }, seated_slow2: { mid: 0.016, spread: 0.8 } }, // the same moves with a stop at the bottom, then a longer one
  back: { mid: 75, spread: 0.7 }, // seconds until about a third of the debt is left
  noise: { size: [0.06, 0.1, 0.16, 0.25], first: [0.2, 0.42, 0.25, 0.13] }, // how much one breath varies when nothing else changed: it learns which of these is you
  today: { times: [0.7, 1, 1.4, 2], first: [0.12, 0.62, 0.18, 0.08] }, // a rep may cost less or more than usual today: bad sleep, heat, a cold. Every workout starts from here again
  wild: 0.06, // chance that a reading means nothing (a cough, a laugh, giving up early)
  forgetDays: 75, // old knowledge slowly loosens, because people change
};
const COSTS = grid(0.003, 0.3, 40), BACKS = grid(10, 300, 28), CELLS = COSTS.length * BACKS.length;
const { size: SIZES } = MODEL.noise, { times: TIMES } = MODEL.today, N = CELLS * TIMES.length;
const BINS = 260, TOP = 1.3; // shares are handled in steps of half a percent
/**
 * How it earns the right to size your sets. Its range promises to hold 8 breaths in 10, so it needs
 * at least 5 scored guesses, no more than 1 wrong (2 once there are 8), a range narrow enough to be
 * useful, and smaller misses than the lazy guess "same as last time". Two wrong in a row and it is out.
 */
export const TRUST = { first: 5, last: 8, wrong: 1, wrongFull: 2, width: 0.42 };

function grid(a, b, n) { return Float64Array.from({ length: n }, (_, i) => a * (b / a) ** (i / (n - 1))); }
const bell = (x, mid, spread) => Math.exp(-0.5 * (Math.log(x / mid) / spread) ** 2);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function level(w) { let s = 0; for (const v of w) s += v; for (let i = 0; i < w.length; i++) w[i] /= s; return w; }
/** Chance that a normal value is below z. */
function below(z) {
  if (z > 5) return 1;
  if (z < -5) return 0;
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
function prior(move, backs = null) {
  const c = MODEL.cost[move] ?? MODEL.cost.squat, w = new Float64Array(CELLS);
  for (let i = 0; i < COSTS.length; i++) for (let j = 0; j < BACKS.length; j++) w[i * BACKS.length + j] = bell(COSTS[i], c.mid, c.spread) * (backs ? backs[j] : bell(BACKS[j], MODEL.back.mid, MODEL.back.spread));
  return level(w);
}
/** What it believes about you, spread over the kinds of day it may be. And back again: you, whatever day it is. */
const spread = (you, day) => Float64Array.from({ length: N }, (_, i) => you[i % CELLS] * day[Math.floor(i / CELLS)]);
function gather(w) { const you = new Float64Array(CELLS); for (let i = 0; i < N; i++) you[i % CELLS] += w[i]; return you; }

export class Twin {
  constructor(saved = {}) {
    this.moves = {}; // one set of weights per movement
    for (const [m, w] of Object.entries(saved.moves ?? {})) if (w?.length === CELLS) this.moves[m] = level(Float64Array.from(w, (v) => Math.max(0, v) + 1e-12));
    this.guesses = (saved.guesses ?? []).slice(-40); // {share, lo, hi, got, hit, move, day}
    this.trusted = { ...(saved.trusted ?? {}) }; // per movement
    this.sway = level(Float64Array.from(saved.sway?.length === SIZES.length ? saved.sway : MODEL.noise.first, (v) => Math.max(0, v) + 1e-6)); // how unsteady one breath is. The same for every movement
    this.begin({ move: 'squat' });
  }
  toJSON() {
    const moves = {};
    for (const [m, w] of Object.entries(this.moves)) { const top = Math.max(...w); moves[m] = Array.from(w, (v) => Math.round((v / top) * 1e4)); }
    return { v: 1, moves, guesses: this.guesses, trusted: this.trusted, sway: Array.from(this.sway, r3) };
  }

  get on() { return !!this.trusted[this.move]; }
  set on(v) { this.trusted[this.move] = v; }

  // ---------- one workout ----------
  /** Starts a workout with no breath debt. `days` since the last one loosens old knowledge a little. */
  begin({ move = 'squat', days = 0 } = {}) {
    this.move = move;
    const first = prior(move, this.backs(move)), had = this.moves[move];
    if (had) {
      const loose = clamp(1 - Math.exp(-days / MODEL.forgetDays), 0, 0.6);
      this.w = spread(Float64Array.from(had, (v, i) => v * (1 - loose) + first[i] * loose), MODEL.today.first);
    } else this.w = spread(first, MODEL.today.first);
    this.debt = new Float64Array(N);
    this.reps = 0;
  }
  /** What another movement already taught us about recovery is a fair starting point for a new one. */
  backs(move) {
    const other = Object.entries(this.moves).filter(([m]) => m !== move).map(([, w]) => w)[0];
    if (!other) return null;
    const b = new Float64Array(BACKS.length);
    for (let i = 0; i < CELLS; i++) b[i % BACKS.length] += other[i];
    return b.map((v, j) => 0.7 * v + 0.3 * bell(BACKS[j], MODEL.back.mid, MODEL.back.spread) / 6);
  }
  did(reps = 1) { this.debt = this.after(this.debt, reps, 0); this.reps += reps; }
  rested(ms) { this.debt = this.after(this.debt, 0, ms); }
  after(debt, reps, ms) {
    const B = BACKS.length, keep = TIMES.flatMap((k) => Array.from(COSTS, (c) => Math.exp(-c * k * reps))), fade = Array.from(BACKS, (b) => Math.exp(-ms / 1000 / b));
    return debt.map((d, i) => (1 - (1 - d) * keep[Math.floor(i / B)]) * fade[i % B]);
  }

  // ---------- guessing ----------
  /** The share it expects if you do `reps` more and then wait `ms`: the middle, and where 8 in 10 should land. */
  guess({ reps = 0, ms = 0, debt = this.debt, w = this.w } = {}) {
    const d = this.after(debt, reps, ms), bins = new Float64Array(BINS), under = this.table();
    let hard = 0, easy = 0;
    for (let i = 0; i < N; i++) {
      const s = 1 - d[i];
      bins[Math.min(BINS - 1, Math.floor((s / TOP) * BINS))] += w[i];
      if (s < ZONE.low) hard += w[i]; else if (s >= ZONE.high) easy += w[i];
    }
    const at = [0.1, 0.5, 0.9], out = [];
    for (let i = 0, prev = 0; i < BINS && out.length < 3; i++) {
      let cdf = 0;
      for (let b = 0; b < BINS; b++) if (bins[b]) cdf += bins[b] * under[i - b + FAR];
      while (out.length < 3 && cdf >= at[out.length]) out.push((i + 0.5 - (cdf - at[out.length]) / Math.max(1e-9, cdf - prev)) * STEP);
      prev = cdf;
    }
    while (out.length < 3) out.push(TOP);
    const [lo, share, hi] = out.map((v) => clamp(v, 0.02, 1.2));
    return { share, lo, hi, hard, easy };
  }
  /** The real breath arrives. It scores the guess it had made, then learns from the truth. */
  learn(got, guess = this.guess(), day = null) {
    this.before = { w: this.w, sway: this.sway, on: this.on, day }; // kept so "what if my breath had been longer?" can be answered honestly
    const hit = got >= guess.lo && got <= guess.hi, side = hit ? 'in' : got > guess.hi ? 'over' : 'under';
    [this.w, this.sway] = this.weigh(got);
    this.moves[this.move] = gather(this.w);
    const last = this.guesses.findLast((g) => g.move === this.move)?.got; // the lazy guess it has to beat
    this.guesses.push({ share: r3(guess.share), lo: r3(guess.lo), hi: r3(guess.hi), got: r3(got), hit, move: this.move, ...(last == null ? {} : { last }), ...(day ? { day } : {}) });
    this.guesses = this.guesses.slice(-40);
    this.judge();
    return { ...guess, got, hit, side, trusted: this.on };
  }
  /** Bayes' rule: every pair of values counts more if it expected what really happened. So does every size of "a breath varies". */
  weigh(got) {
    const w = new Float64Array(N), sway = new Float64Array(SIZES.length);
    for (let k = 0; k < SIZES.length; k++) {
      const flat = MODEL.wild / 1.2, high = (1 - MODEL.wild) / (SIZES[k] * 2.5066);
      for (let i = 0; i < N; i++) { const p = this.w[i] * this.sway[k] * (high * Math.exp(-0.5 * ((got - (1 - this.debt[i])) / SIZES[k]) ** 2) + flat); w[i] += p; sway[k] += p; }
    }
    return [level(w), level(sway)];
  }
  /** The plan if that last breath had been `got` instead, or null if the simple rule would then decide. Changes nothing. */
  ifBreath(got, restMs, options) {
    const { w, sway, debt, guesses, trusted } = this, b = this.before;
    this.guesses = [...guesses]; this.trusted = { ...trusted };
    if (b) { const g = guesses.at(-1); Object.assign(this, { w: b.w, sway: b.sway }); this.on = b.on; this.guesses[this.guesses.length - 1] = { ...g, got, hit: got >= g.lo && got <= g.hi }; this.judge(); }
    [this.w, this.sway] = this.weigh(got); this.debt = this.after(debt, 0, restMs);
    const p = this.on || !b ? this.plan(options) : null;
    Object.assign(this, { w, sway, debt, guesses, trusted });
    return p;
  }
  /** Marks its own homework after every breath. See TRUST above. */
  judge() {
    const { last, wrong } = this.record();
    if (last.length >= 2 && !last.at(-1).hit && !last.at(-2).hit) this.on = false;
    else if (wrong > TRUST.wrongFull) this.on = false;
    else if (!this.on) this.on = this.passes();
    return this.on;
  }
  record(move = this.move) {
    const last = this.guesses.filter((g) => g.move === move).slice(-TRUST.last);
    return { last, wrong: last.filter((g) => !g.hit).length };
  }
  passes() {
    const { last, wrong } = this.record();
    if (last.length < TRUST.first || !last.at(-1).hit || wrong > (last.length < TRUST.last ? TRUST.wrong : TRUST.wrongFull)) return false;
    if (last.at(-1).hi - last.at(-1).lo > TRUST.width) return false;
    const both = last.filter((g) => g.last != null), miss = (k) => both.reduce((a, g) => a + Math.abs(g[k] - g.got), 0);
    return miss('share') <= miss('last');
  }
  get trust() {
    const { last, wrong } = this.record();
    return { on: this.on, scored: last.length, right: last.length - wrong, need: Math.max(0, TRUST.first - last.length) };
  }

  /** Is a rep dearer or cheaper than usual today? 'hard' or 'easy' only when it is fairly sure, and by how much. */
  get today() {
    const p = TIMES.map((_, k) => { let sum = 0; for (let i = k * CELLS; i < (k + 1) * CELLS; i++) sum += this.w[i]; return sum; }), side = (f) => p.reduce((a, v, k) => a + (f(TIMES[k]) ? v : 0), 0);
    return { times: p.reduce((a, v, k) => a + v * TIMES[k], 0), kind: side((x) => x > 1) > 0.6 ? 'hard' : side((x) => x < 1) > 0.6 ? 'easy' : null };
  }
  /** How much one of your breaths varies, as it believes now. */
  get varies() { return this.sway.reduce((a, v, k) => a + v * SIZES[k], 0); }
  /** For every step away from the middle: the chance that a breath ends below it. */
  table() {
    if (this.swayed !== this.sway) { this.swayed = this.sway; this.lookup = TABLES[0].map((_, i) => this.sway.reduce((a, v, k) => a + v * TABLES[k][i], 0)); }
    return this.lookup;
  }

  /** Seconds from now until it expects this much of your breath to be back. */
  secondsUntil(share, most = 75) { let s = 0; while (s < most && this.guess({ ms: s * 1000 }).share < share) s += 5; return s; }

  // ---------- planning ----------
  /** What it believes when the next set starts: after this much rest, or on another day. */
  ahead({ rest = 0, fresh = false } = {}) {
    if (fresh) return { w: spread(gather(this.w), MODEL.today.first), debt: new Float64Array(N) }; // another day is another kind of day
    return { w: this.w, debt: rest ? this.after(this.debt, 0, rest) : this.debt };
  }
  /** The breath it expects to be left after a next set of so many reps. */
  ending(reps, { ms = 7000, ...when } = {}) { return this.guess({ reps, ms, ...this.ahead(when) }).share; }
  /**
   * How many reps should the next set have? The most that lands nearest your target share while the
   * chance of a set that is too hard stays under one in four. `fresh` plans for another day, fully rested.
   */
  plan({ target = ZONE.aim, min = 4, max = 15, ms = 7000, ...when } = {}) {
    const { w, debt } = this.ahead(when);
    let best = null;
    for (let reps = min; reps <= max; reps++) {
      const g = this.guess({ reps, ms, debt, w });
      if (best && g.hard > ZONE.risk) break;
      const off = Math.abs(g.share - target);
      if (!best || off <= best.off) best = { reps, off, guess: g };
      if (g.share < target - 0.1) break;
    }
    return best;
  }
  /** The whole workout as it expects it: one point per rep and every few seconds of rest. */
  curve({ sets = 3, reps = 8, restMs = 45000, repMs = 3500, checkMs = 7000 } = {}) {
    const out = [];
    let debt = new Float64Array(N), t = 0;
    const add = (kind, set) => { const g = this.guess({ debt }); out.push({ t, kind, set, share: g.share, lo: g.lo, hi: g.hi }); };
    add('start', 0);
    for (let s = 1; s <= sets; s++) {
      for (let r = 0; r < reps; r++) { debt = this.after(debt, 1, 0); t += repMs; add('rep', s); }
      debt = this.after(debt, 0, checkMs); t += checkMs; add('check', s);
      if (s === sets) break;
      for (let k = 0; k < 4; k++) { debt = this.after(debt, 0, restMs / 4); t += restMs / 4; add('rest', s); }
    }
    return out;
  }
  /** What it believes about you, in two plain facts: the breath one rep costs, and seconds to get half back. */
  facts(move = this.move) {
    const w = move === this.move ? gather(this.w) : this.moves[move] ?? prior(move, this.backs(move)), B = BACKS.length;
    const c = new Float64Array(COSTS.length), b = new Float64Array(B);
    for (let i = 0; i < CELLS; i++) { c[Math.floor(i / B)] += w[i]; b[i % B] += w[i]; }
    const pick = (p, xs, q) => { let s = 0; for (let i = 0; i < p.length; i++) { s += p[i]; if (s >= q) return xs[i]; } return xs.at(-1); };
    const three = (p, xs, f) => ({ mid: f(pick(p, xs, 0.5)), lo: f(pick(p, xs, 0.1)), hi: f(pick(p, xs, 0.9)) });
    return { perRep: three(c, COSTS, (v) => 1 - Math.exp(-v)), halfBack: three(b, BACKS, (v) => v * Math.LN2), seen: this.guesses.filter((g) => g.move === move).length };
  }
}
/** Where a good set should leave your breath. The middle is the aim, the edges are too hard and too easy. */
export const ZONE = { low: 0.4, high: 0.6, aim: 0.5, risk: 0.25 };
const STEP = TOP / BINS, FAR = 2 * BINS;
const TABLES = SIZES.map((size) => Float64Array.from({ length: 2 * FAR + 1 }, (_, i) => below(((i - FAR) * STEP) / size))); // worked out once, so a guess stays fast
const r3 = (x) => Math.round(x * 1000) / 1000;

/**
 * Your usual resting breath. One reading is shaky, so today's is weighed against earlier days
 * (a small Kalman filter on the logarithm of the seconds).
 */
export class Usual {
  constructor(saved = null) { Object.assign(this, { mid: null, var: null, n: 0 }, saved); }
  add(ms, days = 0) {
    const x = Math.log(ms), noise = 0.15 ** 2;
    if (this.mid == null) { this.mid = x; this.var = noise; this.n = 1; return { ms, today: 1, odd: null }; }
    const wide = this.var + 0.0006 * Math.max(1, days), z = (x - this.mid) / Math.sqrt(wide + noise), k = wide / (wide + noise);
    const usual = Math.exp(this.mid);
    this.mid += k * (x - this.mid); this.var = (1 - k) * wide; this.n++;
    return { ms: Math.exp(this.mid), usual, today: ms / usual, odd: this.n >= 4 && z < -1.8 ? 'short' : null };
  }
  toJSON() { return { mid: this.mid, var: this.var, n: this.n }; }
}
