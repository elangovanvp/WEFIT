// The rules of WEFIT. No sound, screen or network in here, so every rule can be tested.

/** Do Gawah: a rep needs two witnesses, a voice and a rise, close together in time. */
export function judgeRep({ voiceAt, riseAt, hasMotion, windowMs = 1100 }) {
  const voice = voiceAt != null, rise = riseAt != null;
  if (!hasMotion) return { counted: voice, why: voice ? 'voice-only' : 'nothing' };
  if (voice && rise) {
    const gap = voiceAt - riseAt;
    return Math.abs(gap) <= windowMs ? { counted: true, why: 'both', gap } : { counted: false, why: 'apart', gap };
  }
  return { counted: false, why: voice ? 'no-move' : rise ? 'no-voice' : 'nothing' };
}

/** How much of a line came out before the first breath. `words` carry syllables and times in ms. */
export function syllablesBefore(words, untilMs) {
  let n = 0;
  for (const w of words) {
    if (w.start == null || w.start < untilMs) n += w.syl;
    else break;
  }
  return n;
}

export const BANDS = { easy: 0.6, working: 0.4 };
export const bandOf = (share) => (share >= BANDS.easy ? 'easy' : share >= BANDS.working ? 'working' : 'hard');

/**
 * Saans Seedhi: compares one breath now with one breath at rest, for the same person.
 * Seconds come from the phone and syllables from Saaras. Both must roughly agree.
 */
export function breathShare({ rest, now }) {
  const bySeconds = now.ms / rest.ms;
  if (!now.syl || !rest.syl) return { share: clamp(bySeconds, 0, 1.2), sure: false, by: 'phone' };
  const bySyl = now.syl / rest.syl;
  const agree = Math.abs(bySyl - bySeconds) <= 0.3;
  return { share: clamp(agree ? (bySyl + bySeconds) / 2 : bySeconds, 0, 1.2), sure: agree, by: agree ? 'both' : 'phone' };
}

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

/** One number per answer: 1 strong, 0 fine, -1 struggling, -2 missing. */
export function answerScore({ heard, broke, delayMs }) {
  if (!heard) return -2;
  if (broke) return -1;
  if (delayMs > 1100) return -1;
  return delayMs < 550 ? 1 : 0;
}

/**
 * Zinda Caller: decides the next line. The middle value of the last three answers moves it
 * one step at a time, so a single bad reading changes nothing.
 */
export class Caller {
  constructor({ rungs, step = 1, gapMs = 700 } = {}) {
    this.rungs = rungs; // sorted syllable counts that have lines
    this.step = clamp(step, 0, rungs.length - 1);
    this.gapMs = gapMs;
    this.recent = [];
    this.change = 'hold';
    this.proof = false; // short shouts alone never make it harder: a long line must be answered first
  }
  get rung() { return this.rungs[this.step]; }
  get speed() { return this.gapMs <= 450 ? 'fast' : this.gapMs <= 950 ? 'normal' : 'slow'; }

  answer(a) {
    this.recent = [...this.recent, answerScore(a)].slice(-3);
    this.change = 'hold';
    if (a.long) this.proof = answerScore(a) >= 0;
    if (this.recent.length < 3) return this.change;
    const m = median(this.recent);
    if (m <= -1) this.move('easier');
    else if (m >= 1 && this.proof) this.move('harder');
    return this.change;
  }
  move(way) {
    const d = way === 'harder' ? 1 : -1;
    this.step = clamp(this.step + d, 0, this.rungs.length - 1);
    this.gapMs = clamp(this.gapMs - d * 150, 300, 1500);
    this.change = way;
    this.proof = false;
    this.recent = [];
  }
  /** After a breath check, size the next set. */
  nextSet(reps, share) {
    const band = bandOf(share);
    if (band === 'easy') { this.move('harder'); return clamp(reps + 2, 4, 20); }
    if (band === 'hard') { this.move('easier'); return clamp(Math.round(reps * 0.7), 4, 20); }
    return reps;
  }
}

/** Rest ends when you can answer a long line unbroken and promptly, not when a timer rings. */
export function readyToGo({ heard, broke, delayMs, restMs, minMs = 15000, maxMs = 120000 }) {
  if (restMs >= maxMs) return 'long-rest';
  if (restMs < minMs) return 'wait';
  return heard && !broke && delayMs < 1100 ? 'ready' : 'wait';
}
