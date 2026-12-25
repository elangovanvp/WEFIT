// Finds the upward push of a squat, sit-to-stand, lunge or calf raise from the phone's
// motion sensor. Works at any phone angle because it measures along gravity.

export class RiseTimer {
  constructor({ downSpeed = 0.16, upSpeed = 0.22, minGapMs = 700 } = {}) {
    Object.assign(this, { downSpeed, upSpeed, minGapMs });
    this.g = null; this.last = null; this.v = 0; this.energy = 0;
    this.wentDown = false; this.lastRise = -Infinity;
  }
  /** a = acceleration including gravity, in m/s². Returns the time of a rise, or null. */
  push(t, x, y, z) {
    if (!this.g) { this.g = [x, y, z]; this.last = t; return null; }
    const dt = Math.min(0.1, Math.max(0.001, (t - this.last) / 1000));
    this.last = t;
    const k = Math.exp(-dt / 2.5); // slow average = gravity
    this.g = [this.g[0] * k + x * (1 - k), this.g[1] * k + y * (1 - k), this.g[2] * k + z * (1 - k)];
    const n = Math.hypot(...this.g) || 9.81;
    const up = (x * this.g[0] + y * this.g[1] + z * this.g[2]) / n - n;
    this.energy = this.energy * Math.exp(-dt / 0.8) + up * up * (1 - Math.exp(-dt / 0.8));
    this.v = (this.v + up * dt) * Math.exp(-dt / 1.1); // leaky sum stops drift
    if (this.v < -this.downSpeed) this.wentDown = true;
    if (this.wentDown && this.v > this.upSpeed && t - this.lastRise > this.minGapMs) {
      this.wentDown = false;
      this.lastRise = t;
      return t;
    }
    return null;
  }
  get moving() { return Math.sqrt(this.energy) > 0.45; }
}
