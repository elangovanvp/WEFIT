// Finds a human voice in short audio frames. It never scores loudness: a frame counts as
// voice when it is above the room noise AND has a pitch, so panting and fans are ignored.

export const FRAME = 320; // 20 ms at 16 kHz
const SR = 16000;

/** Strength of the strongest pitch between 80 and 400 Hz, from 0 (noise) to 1 (steady tone). */
export function pitchStrength(x) {
  let mean = 0;
  for (const v of x) mean += v;
  mean /= x.length;
  let best = 0;
  for (let lag = SR / 400; lag <= SR / 80; lag += 2) {
    let ab = 0, aa = 0, bb = 0;
    for (let i = 0; i + lag < x.length; i++) {
      const a = x[i] - mean, b = x[i + lag] - mean;
      ab += a * b; aa += a * a; bb += b * b;
    }
    const r = ab / (Math.sqrt(aa * bb) + 1e-9);
    if (r > best) best = r;
  }
  return best;
}

export function levelDb(x) {
  let s = 0;
  for (const v of x) s += v * v;
  return 10 * Math.log10(s / x.length + 1e-10);
}

/**
 * Turns frames into voice segments. Call calibrate() with a second of room noise first.
 * push(frame, t) returns 'on', 'off' or null. t is the frame's start time in ms.
 */
export class VoiceTimer {
  constructor({ marginDb = 9, minPitch = 0.45, onFrames = 3, offMs = 260 } = {}) {
    Object.assign(this, { marginDb, minPitch, onFrames, offMs });
    this.floor = -60;
    this.reset();
  }
  reset() {
    this.run = 0; this.speaking = false; this.lastVoice = -Infinity; this.start = 0;
    this.segments = [];
  }
  calibrate(frames) {
    const d = frames.map(levelDb).sort((a, b) => a - b);
    this.floor = d.length ? d[Math.floor(d.length * 0.6)] : -60;
    return this.floor;
  }
  /** A room this loud drowns the answers, so the app should ask for earphones. */
  get tooNoisy() { return this.floor > -32; }

  push(frame, t) {
    const db = levelDb(frame);
    const voiced = db > this.floor + this.marginDb && pitchStrength(frame) > this.minPitch;
    if (voiced) {
      if (this.run === 0) this.runStart = t;
      this.run++;
      this.lastVoice = t + 20;
      if (!this.speaking && this.run >= this.onFrames) {
        this.speaking = true;
        this.start = this.runStart;
        return 'on';
      }
    } else {
      if (t - this.lastVoice > 40) this.run = 0;
      if (this.speaking && t - this.lastVoice >= this.offMs) return this.finish();
    }
    return null;
  }
  finish() {
    if (!this.speaking) return null;
    this.speaking = false; this.run = 0;
    this.segments.push({ start: this.start, end: this.lastVoice });
    return 'off';
  }
}

/** Joins segments split by gaps shorter than a breath, and returns the first unbroken stretch. */
export function firstBreath(segments, breathMs = 450) {
  if (!segments.length) return null;
  let { start, end } = segments[0];
  for (const s of segments.slice(1)) {
    if (s.start - end >= breathMs) return { start, end, broke: true };
    end = s.end;
  }
  return { start, end, broke: false };
}
