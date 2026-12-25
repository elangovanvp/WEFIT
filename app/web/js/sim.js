// A pretend person for demos and tests: a recorded voice goes into the app's microphone and
// made-up movement into its motion sensor. The rest of the app, and Saaras, cannot tell.
//
// The pretend person has hidden lungs: one rep costs them so much breath, and it comes back so
// fast. The app is never told these numbers. It has to find them out, as it does with a real person.
import { Twin, Usual } from './twin.js';

const VOICE = 1.12, REFRAINS = 6; // rested, they say the refrain six times on one breath
// The demo's day: 7 reps as last time, but today every rep costs them 2.3 times as much, as after a very bad night. The app is not told.
export const TODAY = { reps: 7, tires: 2.3 };
/** These lungs do not follow the app's own formula, or its good guesses would prove nothing: later reps cost more, and breath comes back fast at first, then slowly. */
export class Lungs {
  constructor(tires = 1) { this.tires = tires; this.fast = 0; this.slow = 0; this.k = 0; }
  get debt() { return Math.min(0.97, this.fast + this.slow); }
  rep(n = 1) { while (n--) { const add = (1 - this.debt) * Math.min(0.9, this.tires * (0.075 + 0.008 * this.k++)); this.fast += add * 0.8; this.slow += add * 0.2; } }
  rest(s) { this.fast *= Math.exp(-s / 40); this.slow *= Math.exp(-s / 170); if (s > 5) this.k = 0; }
}

/** One set at the pace of the app: a rep every three seconds, a long line after the fourth, then the way to the breath check. */
function live(lungs, twin, reps) {
  const pass = (s) => { lungs.rest(s); twin.rested(s * 1000); };
  for (let k = 1; k <= reps; k++) { if (k > 1) pass(k === 5 ? 12 : 3); lungs.rep(); twin.did(1); }
  pass(8.4);
}
/** Three earlier workouts of the pretend person, lived through the real twin. Only for the demo, and always labelled. */
export function madeUpPast(move, restMs, now = Date.now()) {
  const twin = new Twin(), usual = new Usual(), wobble = [0.05, -0.04, 0.03, -0.05, 0.02, -0.03], sessions = [], n = TODAY.reps;
  for (const [i, days] of [8, 5, 2].entries()) {
    const day = new Date(now - days * 864e5).toISOString().slice(0, 10), breaths = [];
    const lungs = new Lungs();
    twin.begin({ move, days: i ? 3 : 0 });
    usual.add(restMs * (1 + wobble[i] / 2), 3);
    for (let set = 1; set <= 2; set++) {
      live(lungs, twin, n);
      const guess = twin.guess(), got = 1 - lungs.debt + wobble[i * 2 + set - 1], r = twin.learn(got, guess, day);
      breaths.push({ set, share: got, lo: r.lo, hi: r.hi, guess: r.share, restMs, ms: got * restMs });
      lungs.rest(35); twin.rested(35000);
    }
    sessions.push({ day, n: i + 1, move, reps: 2 * n, sets: 2, next: n, ended: 'done', breaths, facts: twin.facts(), marks: [Array(n).fill('both'), Array(n).fill('both')] });
  }
  return { twin, usual, sessions };
}

export class PretendPerson {
  constructor({ ctx, player, pack, body = true, act = {}, known = false }) {
    Object.assign(this, { ctx, player, pack, body, act });
    this.out = ctx.createGain();
    this.loud = ctx.createGain(); // so the people watching hear the answer too
    this.loud.gain.value = act.mute ? 0 : 1.3;
    this.loud.connect(player.out);
    this.hiss = ctx.createBufferSource(); // a quiet room, so the app has some noise to learn
    this.hiss.buffer = player.noise; this.hiss.loop = true;
    const low = ctx.createGain();
    low.gain.value = 0.0015;
    this.hiss.connect(low).connect(this.out);
    this.hiss.start();
    this.turns = 0; this.tired = 0; this.lungs = new Lungs(TODAY.tires); this.at = null; this.calls = 0; this.winded = false; this.known = known; this.dips = []; this.last = null;
  }
  async ready() {
    const got = await Promise.all([this.pack.answer.clips.normal, this.pack.refrain.clips.normal].map((u) => this.player.load(u)));
    return got.every(Boolean);
  }
  voice(clip, at, { seconds = Infinity, gain = 0.5 } = {}) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), n = Math.min(clip.to - clip.from, seconds);
    s.buffer = clip.buffer; s.playbackRate.value = VOICE; // the same AI voice as the caller, but higher, so you hear two people
    g.gain.value = gain;
    s.connect(g).connect(this.out); g.connect(this.loud);
    s.start(at, clip.from, n);
    return at + n / VOICE;
  }
  pant(at, n = 3) {
    for (let i = 0; i < n; i++) {
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = at + i * 0.55;
      s.buffer = this.player.noise;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + 0.28);
      s.connect(g).connect(this.out); g.connect(this.loud); s.start(t); s.stop(t + 0.29);
    }
  }
  /** How long this person says the refrain when rested, in ms. */
  async restMs() { const c = await this.player.load(this.pack.refrain.clips.normal); return REFRAINS * (((c.to - c.from) * 1000) / VOICE + 50); }
  rest(now) { if (this.at != null) this.lungs.rest((now - this.at) / 1000); this.at = now; }
  onCall(now, ms) {
    this.calls++;
    const lazy = this.act.lazy === this.calls; // once, they only shout and do not move
    if (this.body && !lazy) { this.rest(now); this.lungs.rep(); }
    if (this.body && !lazy && this.act.still !== true) this.dips.push({ from: now + 80, low: now + ms + 150, up: now + ms + 1100 });
  }

  async onTurn(T) {
    const n = this.turns++, at = T.openAt / 1000;
    const special = this.act.at?.[n];
    if (special === 'silent' || (this.act.silentFrom != null && n >= this.act.silentFrom)) return;
    if (special) { const c = await this.player.load(special); if (c) this.voice(c, Math.max(this.ctx.currentTime, at + 0.3)); return; }
    if (T.kind === 'rep') {
      this.tired = Math.min(1, this.tired + 0.09);
      this.voice(await this.player.load(this.pack.answer.clips.normal), at + 0.3 + this.tired * 0.3);
    } else if (T.kind === 'line') {
      const c = await this.player.load(T.line.clips.normal), len = c.to - c.from, short = this.winded;
      this.winded = false;
      const end = this.voice(c, Math.max(this.ctx.currentTime, at + 0.35 + this.tired * 0.3), { seconds: short ? len * 0.45 : Infinity });
      if (short) this.pant(end + 0.15); // breaks off halfway: the rest is not over yet
      this.tired = Math.max(0, this.tired - 0.25);
    } else { // as many refrains as the breath that is left
      const c = await this.player.load(this.pack.refrain.clips.normal), len = c.to - c.from;
      this.rest(T.openAt);
      const times = Math.max(0.4, REFRAINS * (1 - this.lungs.debt));
      this.winded = times < REFRAINS * 0.45;
      let t = Math.max(this.ctx.currentTime, at + 0.4);
      for (let left = times; left > 0.05; left--) t = this.voice(c, t, { seconds: len * Math.min(1, left) }) + 0.05;
      this.pant(t + 0.2, times < REFRAINS * 0.9 ? 3 : 1);
      this.tired = Math.max(0, this.tired - 0.3);
    }
  }
  /** Called on every microphone frame, so it keeps time even in a background tab. */
  tick(now, coach) {
    if (!this.body) return;
    this.last ??= now;
    for (; this.last < now; this.last += 1000 / 60) {
      const t = this.last, d = this.dips.at(-1);
      let a = 0;
      const push = (t0, t1, dir) => { const w = (t1 - t0) / 1000, p = (t - t0) / (t1 - t0); if (p >= 0 && p < 1) a += (dir * 0.35 * Math.PI ** 2 * Math.cos(Math.PI * p)) / (2 * w * w); };
      if (d) { push(d.from, d.low, -1); push(d.low, d.up, 1); }
      const r = () => (Math.random() - 0.5) * 0.3;
      coach.moveAt(t, (9.81 + a) * 0.39 + r(), (9.81 + a) * 0.92 + r(), r());
    }
  }
}
