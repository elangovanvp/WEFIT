// Finds the upward push of a squat, chair stand or overhead push from the phone's motion sensor.
// It uses only the LENGTH of the acceleration, so the angle of the phone does not matter and the
// chest may lean. Length minus its slow average = up/down acceleration. Summed once that is speed,
// summed twice it is height. Both sums leak slowly, so small sensor errors cannot pile up.
// The numbers below were tuned on made-up movement (tests/motion.test.mjs), not on real people.

const LEARN = 2;      // s of quiet learning at the start, and after the phone is turned in the hand
const REST = 18;      // s, average that gives the phone's own "9.81"
const SPEED_LEAK = 6; // s
const HEIGHT_LEAK = 7; // s
const PULL = 0.045;   // pulls height back to the middle, stops slow drift
const MIN_RISE = 0.15; // m, smaller rises do not count
const MIN_SPEED = 0.065; // m/s
const MAX_PUSH = 1900; // ms, a real rise gets this far in less time. Drift does not
const MIN_FALL = 0.045; // m, the body must come down again before the next rise can count
const TURNED = 0.7;   // about 40 degrees within a second: the phone was turned, not the chest

export class RiseTimer {
  /**
   * size = rough height of the last rise in metres. It keeps growing until the rise ends, so read it
   * when the next way down begins, not at the moment push() reports. In made-up tests it was mostly
   * within 30% of the truth, sometimes 45% off. Use the middle of several reps, only against the same
   * person's own first reps. Never show it as centimetres.
   */
  constructor() { this.last = null; this.beat = 16.7; this.size = 0; this.past = []; }

  /** Forget the movement so far and learn the rest value again. `d` = direction of gravity in the phone. */
  restart(t, m, d) {
    Object.assign(this, { last: t, clock: t, age: 0, rest: m, v: 0, h: 0, y: 0, low: 0, top: 0, peak: 0, up: false, energy: 0, fast: 0, slow: 0, d1: [...d], d2: [...d], movedAt: t, downAt: -Infinity });
    this.past.length = 0; // time, speed, height of the last 3 seconds
  }

  /**
   * t in ms, acceleration including gravity in m/s². Returns null, or the time in ms when a rise STARTED.
   * A rise is noticed 0.3 to 1.3 s after its start (slow rises later), so the time returned is in the past.
   */
  push(t, x, y, z) {
    const m = Math.hypot(x, y, z) || 1, d = [x / m, y / m, z / m];
    if (this.last == null || t - this.last > 700) { this.restart(t, m, d); return null; } // first value, or a long hole
    // The sensor ticks evenly but the browser hands the values over late or in bunches. So we keep
    // our own even clock and let it follow the given times slowly.
    const off = t - this.clock - this.beat;
    const step = Math.abs(off) > 150 ? t - this.clock : Math.max(1, this.beat + 0.2 * off);
    this.beat = Math.min(100, Math.max(4, this.beat + 0.02 * off));
    this.clock += step; this.last = t;
    if (!(step > 0)) return null;
    const dt = step / 1000;
    this.age += dt;
    const part = (s) => 1 - Math.exp(-dt / s), p1 = part(0.15), p2 = part(1);
    let turn = 0;
    for (let i = 0; i < 3; i++) {
      this.d1[i] += (d[i] - this.d1[i]) * p1; this.d2[i] += (d[i] - this.d2[i]) * p2;
      turn += (this.d1[i] - this.d2[i]) ** 2;
    }
    if (turn > TURNED ** 2) { this.restart(t, m, d); return null; }

    const learning = this.age < LEARN, still = this.still; // when still, the speed is surely zero
    this.rest += (m - this.rest) * (learning ? dt / this.age : part(REST));
    const a = m - this.rest;
    this.v = (this.v + (a - PULL * this.h) * dt) * Math.exp(-dt / (learning ? 0.3 : still ? 1 : SPEED_LEAK));
    this.h = (this.h + this.v * dt) * Math.exp(-dt / (learning ? 0.5 : HEIGHT_LEAK));
    this.y += this.v * dt; // height without the leak, only used to compare two moments
    this.energy += (a * a - this.energy) * part(0.8);
    this.fast += (a - this.fast) * part(0.2); this.slow += (a - this.slow) * part(1.5);
    if (Math.abs(this.fast - this.slow) > 0.1 || this.energy > 0.09 || turn > 0.0025) this.movedAt = t;
    if (!(t - this.past.at(-3) < 38)) this.past.push(t, this.v, this.y);
    while (t - this.past[0] > 3000) this.past.splice(0, 3);
    if (learning) { this.low = this.top = this.peak = this.y; return null; }

    if (this.v > -0.02) this.peak = this.y;
    if (this.v < -0.05 && this.peak - this.y > 0.07) this.downAt = t;
    if (this.up) { // already reported: wait until the body comes down again
      if (this.y > this.top) { this.top = this.y; this.size = this.top - this.low; }
      if (this.top - this.y > MIN_FALL) { this.up = false; this.low = this.y; }
      return null;
    }
    this.low = Math.min(this.low, this.y);
    if (this.v < MIN_SPEED || this.y - this.low < MIN_RISE) return null;
    const [from, v0, h0] = this.pushStart();
    if (this.v - v0 < MIN_SPEED || this.y - h0 < MIN_RISE || t - from > MAX_PUSH) return null;
    this.up = true; this.top = this.y; this.low = h0; this.size = this.y - h0; this.downAt = -Infinity;
    return from;
  }

  /** Walks back from now to where the speed began to grow. Returns [time, speed, height] there. */
  pushStart() {
    const a = this.past; let least = this.v, at = this.last, i = a.length - 3;
    for (; i >= 0; i -= 3) {
      if (a[i + 1] < least - 0.04 * this.v) { least = a[i + 1]; at = a[i]; }
      if (a[i + 1] < 0 || (a[i + 1] < this.v && at - a[i] > 185)) break; // going down, or no longer getting slower
    }
    least = Math.max(0, least);
    for (i = a.length - 3; i > 0 && a[i + 1] > least + 0.09 * (this.v - least);) i -= 3;
    return [a[i], Math.max(0, a[i + 1]), a[i + 2]];
  }

  /** Any clear movement, shaking included. */
  get moving() { return this.last != null && (Math.sqrt(this.energy) > 0.45 || Math.abs(this.v) > 0.12); }
  /** Up/down speed now in m/s, up is positive. Good for drawing, not for measuring. */
  get speed() { return this.still ? 0 : this.v ?? 0; }
  /** Clearly on the way down. Stays true for up to 1 s at the bottom, or until the rise is reported. */
  get down() { return this.last - this.downAt < 1000; }
  /** The phone has not really moved for 2 s: on a table, or held quietly. Standing still looks the same. */
  get still() { return this.last != null && this.last - this.movedAt > 2000; }
}
