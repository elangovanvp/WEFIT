// A pretend person for demos and tests: a recorded voice goes into the app's microphone and
// made-up movement into its motion sensor. The rest of the app, and Saaras, cannot tell.
export class PretendPerson {
  constructor({ ctx, player, pack, body = true, act = {} }) {
    Object.assign(this, { ctx, player, pack, body, act });
    this.out = ctx.createGain();
    this.hiss = ctx.createBufferSource(); // a quiet room, so the app has some noise to learn
    this.hiss.buffer = player.noise; this.hiss.loop = true;
    const low = ctx.createGain();
    low.gain.value = 0.0015;
    this.hiss.connect(low).connect(this.out);
    this.hiss.start();
    this.turns = 0; this.tired = 0; this.breaths = 0; this.winded = false; this.dips = []; this.last = null;
  }
  async ready() {
    const got = await Promise.all([this.pack.answer.clips.normal, this.pack.refrain.clips.normal].map((u) => this.player.load(u)));
    return got.every(Boolean);
  }
  voice(clip, at, { seconds = Infinity, gain = 0.5 } = {}) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), n = Math.min(clip.to - clip.from, seconds);
    s.buffer = clip.buffer; g.gain.value = gain;
    s.connect(g).connect(this.out);
    s.start(at, clip.from, n);
    return at + n;
  }
  pant(at, n = 3) {
    for (let i = 0; i < n; i++) {
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = at + i * 0.55;
      s.buffer = this.player.noise;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + 0.28);
      s.connect(g).connect(this.out); s.start(t); s.stop(t + 0.29);
    }
  }
  onCall(now, ms) { this.callEnd = now + ms; if (this.body && this.act.still !== true) this.dips.push({ from: now + 80, low: now + ms + 150, up: now + ms + 1100 }); }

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
    } else { // long breath at rest, very short after set 1, better after the easier set 2
      const c = await this.player.load(this.pack.refrain.clips.normal), len = c.to - c.from;
      const times = [4, 1.45, 2.6, 2.2][Math.min(3, this.breaths++)];
      this.winded = times < 2;
      let t = Math.max(this.ctx.currentTime, at + 0.4);
      for (let left = times; left > 0.05; left--) t = this.voice(c, t, { seconds: len * Math.min(1, left) }) + 0.05;
      this.pant(t + 0.2, times < 4 ? 3 : 1);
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
