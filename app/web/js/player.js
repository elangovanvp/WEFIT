// Everything you hear: the caller's voice, the drum, and your crew.
// The drum is made from plain tones here, so there is no recorded music to license.
export class Player {
  constructor(ctx) {
    this.ctx = ctx;
    this.out = ctx.createDynamicsCompressor();
    this.out.connect(ctx.destination);
    this.cache = new Map(); this.playing = new Set(); this.loaded = new Set();
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  get now() { return this.ctx.currentTime * 1000; }

  load(url) {
    if (!this.cache.has(url)) {
      const job = (async () => {
        for (let i = 0; i < 3; i++) {
          try {
            const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
            if (r.ok) { const clip = trim(await this.ctx.decodeAudioData(await r.arrayBuffer())); this.loaded.add(url); return clip; }
            if (r.status === 404 || r.status === 503) break; // the server already retried
          } catch { /* weak network, try again */ }
          await new Promise((ok) => setTimeout(ok, 600 * (i + 1)));
        }
        this.cache.delete(url);
        return null;
      })();
      this.cache.set(url, job);
    }
    return this.cache.get(url);
  }

  /** Plays a decoded clip. Returns when its last sound ends, in ms on the audio clock. */
  start(clip, { at = this.ctx.currentTime + 0.03, gain = 1, pan = 0 } = {}) {
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner();
    src.buffer = clip.buffer; g.gain.value = gain; p.pan.value = pan;
    src.connect(g).connect(p).connect(this.out);
    src.start(at, clip.from, clip.to - clip.from);
    this.playing.add(src);
    src.onended = () => this.playing.delete(src);
    return (at + clip.to - clip.from) * 1000;
  }
  hush() { for (const s of this.playing) { try { s.stop(); } catch { /* already over */ } } this.playing.clear(); }

  /** One dhol stroke: 'dha' is the deep side, 'ti' the sharp side. */
  drum(kind, at = this.ctx.currentTime + 0.01, gain = 0.8) {
    const c = this.ctx, g = c.createGain();
    g.connect(this.out);
    if (kind === 'dha') {
      const o = c.createOscillator();
      o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(62, at + 0.13);
      g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.34);
      o.connect(g); o.start(at); o.stop(at + 0.36);
    } else {
      const n = c.createBufferSource(), f = c.createBiquadFilter();
      n.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 2.2;
      g.gain.setValueAtTime(gain * 0.7, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.08);
      n.connect(f).connect(g); n.start(at); n.stop(at + 0.1);
    }
  }
  /** A short dhol phrase under the call. It ends before the answer, so the mic hears only you. */
  beat(seconds) {
    const t = this.ctx.currentTime + 0.03, s = Math.max(0.17, seconds / 6);
    ['dha', 'ti', 'ti', 'dha', 'ti'].forEach((k, i) => this.drum(k, t + i * s, 0.42));
  }
}

/** Finds where the voice really starts and ends inside a clip. */
function trim(buffer) {
  const d = buffer.getChannelData(0), sr = buffer.sampleRate, w = Math.round(sr * 0.01);
  let peak = 0;
  for (let i = 0; i < d.length; i += 4) peak = Math.max(peak, Math.abs(d[i]));
  const loud = (i) => { for (let k = i; k < Math.min(d.length, i + w); k += 2) if (Math.abs(d[k]) > peak * 0.04) return true; return false; };
  let a = 0, b = d.length - w;
  while (a < b && !loud(a)) a += w;
  while (b > a && !loud(b)) b -= w;
  return { buffer, from: Math.max(0, a / sr - 0.02), to: Math.min(buffer.duration, (b + w) / sr + 0.04), get ms() { return (this.to - this.from) * 1000; } };
}
