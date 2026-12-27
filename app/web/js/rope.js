// One rope between two colours. Above it is the caller's side, below it is yours, and it moves
// down and up as you do. Your voice is the red strand and your body is the pale one. When both
// come together they twist and tie a knot, and that knot is a rep. Nothing here is decoration:
// every strand, knot and mark is drawn from what the app just heard, felt or guessed.

export const INK = {
  ink: '#150f3a', call: '#1f1759', you: '#ffc629', voice: '#e8352c', body: '#fff0cf',
  rest: '#0c6f74', deep: '#07484d', alert: '#c9182f', ray: '#ffb81a',
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const soft = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const css = (c) => `rgb(${c.map(Math.round).join()})`;

/** A value that is pulled to its target like something on a rope: quick, a little overshoot, then still. */
export class Spring {
  constructor(x, pull = 130, drag = 17) { this.x = x; this.to = x; this.v = 0; this.pull = pull; this.drag = drag; }
  step(dt) {
    for (let n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; n > 0; n--) { this.v += ((this.to - this.x) * this.pull - this.v * this.drag) * h; this.x += this.v * h; }
    if (this.still) { this.x = this.to; this.v = 0; }
    return this.x;
  }
  jump(x) { this.x = this.to = x; this.v = 0; }
  get still() { return Math.abs(this.to - this.x) < 5e-4 && Math.abs(this.v) < 5e-3; }
}

export class Rope {
  /** `calm` means the person asked for less motion: everything goes straight to its place. */
  constructor(canvas, { calm = false, onLine = null } = {}) {
    Object.assign(this, { canvas, calm, onLine });
    this.g = canvas.getContext('2d', { alpha: false });
    this.line = new Spring(0.5, 150, 21); this.sag = new Spring(0, 60, 13); this.gap = new Spring(0.8); this.front = new Spring(0, 110, 21); this.slide = new Spring(0, 90, 19);
    this.top = rgb(INK.call); this.low = rgb(INK.you);
    this.rays = new Spring(0, 60, 14);
    this.mode = 'reps'; this.total = 8; this.marks = []; this.single = false;
    this.live = { voice: 0, lift: 0 }; this.voice = 0; this.lift = 0; this.t = 0;
    this.mark = null; // breath mode: {now, lo, hi, over}
    this.slow = 0; this.sharp = 2; this.spin = 0; this.hidden = false; this.glide = null;
    this.fit();
    this.watch = new ResizeObserver(() => { this.fit(); this.draw(); });
    this.watch.observe(canvas);
  }
  fit() {
    const b = this.canvas.getBoundingClientRect(), d = Math.min(this.sharp, globalThis.devicePixelRatio || 1);
    this.W = Math.max(1, b.width); this.H = Math.max(1, b.height); this.dpr = d;
    this.canvas.width = Math.round(this.W * d); this.canvas.height = Math.round(this.H * d);
    this.D = clamp(17 + this.W * 0.021, 24, 46); // thickness of the rope
    const n = clamp(Math.round(this.W / 12), 32, 120);
    if (n !== this.n) { this.n = n; this.w = new Float32Array(n + 1); this.wv = new Float32Array(n + 1); }
  }

  // ---------- what the app tells it ----------
  /** Moves the rope and changes the two colours. Anything left out stays as it is. */
  scene({ line, sag, gap, top, low, rays, hidden, over = 0, now = false }) {
    if (line != null) { this.glide = over && !this.calm ? { from: this.line.x, to: line, at: 0, over: over / 1000 } : null; if (!this.glide) this.line.to = line; }
    if (hidden != null) this.hidden = hidden;
    if (sag != null) this.sag.to = sag;
    if (gap != null) this.gap.to = gap;
    if (rays != null) this.rays.to = rays;
    if (top) this.top = rgb(top); // colours change with a cut: the rope's edge is the only wipe
    if (low) this.low = rgb(low);
    if (now || this.calm) { for (const s of [this.line, this.sag, this.gap, this.rays]) s.jump(s.to); }
    this.wake();
  }
  /** A new set: `total` places for knots. `single` is voice-only mode, with one strand. */
  begin({ total, single = false }) {
    Object.assign(this, { mode: 'reps', total, single, marks: [], mark: null });
    this.front.jump(0); this.slide.jump(0);
    this.wake();
  }
  /** One rep is over. `why` comes straight from judgeRep, so the rope can never disagree with the count. */
  tie(why) {
    const m = { why, ok: why === 'both' || why === 'voice-only' || why === 'body-only', pop: new Spring(0.6, 260, 32) }; // tied tight, no bounce
    m.pop.to = 1;
    if (this.calm) m.pop.jump(1);
    this.marks.push(m);
    this.front.to = this.marks.length;
    if (this.calm) this.front.jump(this.front.to);
    this.pluck(this.xOf(this.marks.length - 0.5), m.ok ? 260 : 60);
    this.wake();
  }
  /** Breath mode: the rope grows as long as one breath lasts. Shares are parts of your resting breath. */
  breath(mark) {
    if (mark) { this.mode = 'breath'; this.mark = { now: 0, lo: null, hi: null, over: false, ...this.mark, ...mark }; } else { this.mode = 'reps'; this.mark = null; }
    this.wake();
  }
  /** Pushes the rope at x. Positive goes down. */
  pluck(x, speed = 200) {
    if (this.calm) return;
    const c = (x / this.W) * this.n;
    for (let i = 1; i < this.n; i++) this.wv[i] += speed * Math.exp(-(((i - c) / 2.6) ** 2));
    this.wake();
  }

  // ---------- where things are ----------
  get pitch() { return Math.max(this.W / this.total, this.D * 1.75); }
  xOf(u) { return u * this.pitch - this.slide.x; }
  /** Breath mode: where a share of the resting breath sits on the screen. */
  xAt(share) { const m = this.D * 0.9; return m + (share / 1.18) * (this.W - 2 * m); }
  yAt(x) {
    const p = clamp((x / this.W) * this.n, 0, this.n), i = Math.min(this.n - 1, Math.floor(p)), k = (2 * x) / this.W - 1;
    return this.line.x * this.H + this.sag.x * this.H * (1 - k * k) + mix(this.w[i], this.w[i + 1], p - i);
  }

  // ---------- time ----------
  wake() { if (this.raf || this.stopped) return; this.last = null; this.raf = requestAnimationFrame((t) => this.tick(t)); }
  tick(now) {
    this.raf = null;
    const dt = this.last == null ? 1 / 60 : (now - this.last) / 1000;
    this.last = now;
    // A slow phone gets a simpler picture instead of a jerky one.
    if (dt > 0.024 && dt < 0.2) { if (++this.slow === 25 && this.sharp > 1) { this.sharp = 1; this.fit(); } } else if (this.slow > 0) this.slow--;
    this.step(Math.min(0.05, dt));
    this.draw();
    if (!this.quiet) this.raf = requestAnimationFrame((t) => this.tick(t));
  }
  get quiet() {
    if (this.live.voice > 0.01 || this.voice > 0.01 || Math.abs(this.lift) > 0.01 || this.idle) return false;
    if (![this.line, this.sag, this.gap, this.front, this.slide, this.rays].every((s) => s.still) || this.marks.some((m) => !m.pop.still)) return false;
    if (this.glide) return false;
    for (let i = 0; i <= this.n; i++) if (Math.abs(this.w[i]) > 0.25 || Math.abs(this.wv[i]) > 4) return false;
    return true;
  }
  step(dt) {
    this.t += dt;
    const p = this.pitch, over = Math.max(0, this.total * p - this.W);
    this.slide.to = clamp(this.front.to * p - this.W * 0.6, 0, over);
    for (const s of [this.line, this.sag, this.gap, this.front, this.slide, this.rays]) s.step(dt);
    for (const m of this.marks) m.pop.step(dt);
    if (this.glide) { const q = this.glide; q.at += dt; this.line.jump(mix(q.from, q.to, soft(q.at / q.over))); if (q.at >= q.over) this.glide = null; }
    if (!this.calm) this.spin += dt * this.voice * 0.5; // the sun turns only while you are heard
    this.voice = mix(this.voice, this.live.voice, 1 - Math.exp(-dt * (this.live.voice > this.voice ? 30 : 9)));
    this.lift = mix(this.lift, clamp(this.live.lift, -1, 1), 1 - Math.exp(-dt * 14));
    // The rope itself: every point is pulled by its neighbours and by its own place.
    const w = this.w, v = this.wv, n = this.n;
    for (let q = Math.max(1, Math.ceil(dt / 0.006)), h = dt / q; q > 0; q--) {
      for (let i = 1; i < n; i++) v[i] += ((w[i - 1] - 2 * w[i] + w[i + 1]) * 2600 - w[i] * 70 - v[i] * 5.2) * h;
      for (let i = 1; i < n; i++) w[i] = clamp(w[i] + v[i] * h, -60, 60);
    }
  }

  // ---------- drawing ----------
  draw() {
    const { g, W, H } = this;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = css(this.top); g.fillRect(0, 0, W, H);
    this.field();
    if (!this.hidden) { if (this.mode === 'breath') this.drawBreath(); else this.drawSet(); }
    const y = this.line.x * H, set = this.mode !== 'breath' && !this.hidden, G = this.gap.x, up = 1.5 * this.lift; // the edges of the strands, see strands()
    this.onLine?.(y - (set ? this.D * (0.42 + 0.78 * G + Math.max(0, up - 1.56 * G)) : 0), y + (set ? this.D * (0.42 + 0.78 * G + Math.max(0, -up)) : 0));
  }
  field() {
    const { g, W, H } = this, step = W / this.n;
    g.save(); g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 1; x += step) g.lineTo(x, this.yAt(x));
    g.lineTo(W, H); g.closePath();
    g.fillStyle = css(this.low); g.fill();
    if (this.rays.x > 0.01) { // the sun on a matchbox label, only while it is your turn
      g.clip(); g.globalAlpha = clamp(this.rays.x, 0, 1); g.fillStyle = INK.ray;
      const cx = W * 0.5, cy = H * 1.02, R = Math.hypot(W, H), n = 13, turn = this.spin;
      g.beginPath();
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + turn, b = a + Math.PI / n; g.moveTo(cx, cy); g.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); g.lineTo(cx + R * Math.cos(b), cy + R * Math.sin(b)); g.closePath(); }
      g.fill();
    }
    g.restore();
  }
  drawSet() {
    const from = -this.D, to = this.W + this.D, p = this.pitch, f = this.xOf(this.front.x), missed = this.marks.map((m, i) => ({ ...m, x: this.xOf(i + 0.5) })).filter((m) => !m.ok);
    const open = (x) => {
      let o = soft((x - f + p * 0.12) / (p * 0.5));
      for (const m of missed) o = Math.max(o, 0.85 * m.pop.x * Math.exp(-(((x - m.x) / (p * 0.24)) ** 2)));
      return o;
    };
    const gone = (x, s) => missed.some((m) => Math.abs(x - m.x) < p * 0.27 && (m.why === 'nothing' || m.why === (s ? 'no-move' : 'no-voice') || (this.single && m.why !== 'apart')));
    this.strands(from, to, open, gone);
    this.marks.forEach((m, i) => { if (m.ok) this.knot(this.xOf(i + 0.5), m.pop.x); });
    if (this.names && !this.single && this.marks.length < 3 && !this.untagged) this.tags();
  }
  /** In the first moments each loose strand carries its name: the voice above, the body below. */
  tags() {
    const { g, W, D } = this, x = W - clamp(W * 0.05, 16, 64), y = this.yAt(x), G = D * 0.78 * this.gap.x + D * 0.36, size = clamp(D * 0.62, 16, 24);
    g.font = `700 ${size}px Anek, system-ui, sans-serif`; g.textAlign = 'right';
    g.textBaseline = 'alphabetic'; g.fillStyle = this.ink(this.top); g.fillText(this.names[0], x, y - G - size * 0.28 - this.voice * D * 0.62);
    g.textBaseline = 'top'; g.fillStyle = this.ink(this.low); g.fillText(this.names[1], x, y + G + size * 0.18 + Math.max(0, -this.lift) * D * 1.5);
  }
  ink([r, g, b]) { return r * 0.3 + g * 0.59 + b * 0.11 > 140 ? INK.ink : INK.body; }
  /** Two strands along the rope. `open` is 0 where they are twisted and 1 where they hang apart. */
  strands(from, to, open, gone = () => false) {
    const { g, D } = this, lam = D * 2.15, A = D * 0.25, wide = D * 0.56, G = D * 0.78 * this.gap.x, dx = lam / 14, back = [], front = [], ghost = [];
    for (const s of this.single ? [0] : [0, 1]) {
      let seg = null, was = null;
      for (let x = from; x <= to; x += dx) {
        const o = open(x), a = ((x + this.slide.x) / lam) * 2 * Math.PI + s * Math.PI;
        let off = mix(this.single ? 0 : A * Math.sin(a), s ? G : -G, o);
        if (o > 0.02) {
          if (s === 0) off -= o * this.voice * D * 0.62 * (this.calm ? 1 : Math.sin(x * 0.115 - this.t * 46)) * soft((to - x) / 60);
          else off -= o * this.lift * D * 1.5;
        }
        const kind = gone(x, s) ? ghost : o > 0.5 || this.single || Math.cos(a) > 0 ? front : back;
        const pt = [x, this.yAt(x) + off];
        if (kind !== was) { if (seg) seg.pts.push(pt); seg = { s, pts: [pt] }; kind.push(seg); was = kind; } else seg.pts.push(pt);
      }
    }
    const path = (q) => { g.beginPath(); q.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    const edge = Math.max(2, D * 0.085);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const list of [back, front]) {
      for (const q of list) {
        path(q); g.lineWidth = wide + edge * 2; g.strokeStyle = INK.ink; g.stroke();
        g.lineWidth = wide; g.strokeStyle = q.s ? INK.body : INK.voice; g.stroke();
      }
    }
    g.setLineDash([D * 0.12, D * 0.32]); g.lineWidth = D * 0.13;
    for (const q of ghost) { path(q); g.strokeStyle = q.s ? INK.body : INK.voice; g.stroke(); }
    g.setLineDash([]);
  }
  /** Three tight turns around the rope. Voice, body, voice. */
  knot(x, size) {
    if (size <= 0.02) return;
    const { g, D } = this, y = this.yAt(x), h = D * 0.6, t = D * 0.36, lean = D * 0.2, edge = Math.max(2, D * 0.085), slope = Math.atan2(this.yAt(x + 6) - this.yAt(x - 6), 12);
    g.save(); g.translate(x, y); g.rotate(slope); g.scale(size, size); g.lineCap = 'round';
    for (const [w, ink] of [[t + edge * 2.4, true], [t, false]]) {
      for (const i of [-1, 1, 0]) {
        const H = i ? h * 0.82 : h;
        g.beginPath(); g.moveTo(i * t * 0.98 - lean, -H); g.lineTo(i * t * 0.98 + lean, H);
        g.lineWidth = w; g.strokeStyle = ink ? INK.ink : i || this.single ? INK.voice : INK.body; g.stroke();
      }
    }
    g.restore();
  }
  drawBreath() {
    const { g, W, D } = this, m = this.mark, end = this.xAt(clamp(m.now, 0, 1.18));
    const flat = this.xAt(1), y1 = this.yAt(flat);
    g.lineCap = 'round';
    // the path still to go
    g.beginPath(); for (let x = Math.max(0, end - 2); x <= W; x += 8) g.lineTo(x, this.yAt(x));
    g.setLineDash([1, D * 0.34]); g.lineWidth = Math.max(3, D * 0.13); g.strokeStyle = INK.ink; g.stroke(); g.setLineDash([]);
    if (m.lo != null) { // the guess it made before you started
      const a = this.xAt(m.lo), b = this.xAt(m.hi), h = D * 1.25;
      g.save(); g.beginPath();
      for (let x = a; x <= b; x += 6) g.lineTo(x, this.yAt(x) - h);
      g.lineTo(b, this.yAt(b) - h);
      for (let x = b; x >= a; x -= 6) g.lineTo(x, this.yAt(x) + h);
      g.lineTo(a, this.yAt(a) + h); g.closePath();
      g.lineWidth = Math.max(2.5, D * 0.09); g.strokeStyle = INK.ink; g.fillStyle = INK.body; g.fill(); g.clip();
      g.beginPath(); for (let x = a - 3 * h; x < b + h; x += D * 0.36) { g.moveTo(x, this.yAt(a) + 1.4 * h); g.lineTo(x + 2.4 * h, this.yAt(a) - 1.4 * h); }
      g.lineWidth = Math.max(1.5, D * 0.05); g.globalAlpha = 0.5; g.stroke(); g.restore();
      g.beginPath();
      for (const x of [a, b]) { g.moveTo(x, this.yAt(x) - h); g.lineTo(x, this.yAt(x) + h); }
      g.lineWidth = Math.max(3, D * 0.11); g.strokeStyle = INK.ink; g.stroke();
    }
    // your own resting breath: light on the dark half, dark on the light half
    for (const [to, c] of [[y1 - D * 1.7, INK.body], [y1 + D * 1.7, INK.ink]]) { g.beginPath(); g.moveTo(flat, y1); g.lineTo(flat, to); g.lineWidth = Math.max(4, D * 0.17); g.strokeStyle = c; g.stroke(); }
    if (m.now > 0.005) {
      const fray = (x) => (m.over ? soft((x - end + D * 1.1) / (D * 1.1)) * 0.8 : 0);
      this.strands(-D, end, fray);
    }
  }
  /** The same rope, tied with the same knots, printed on any canvas: for the matchbox label. */
  static print(g, { x, y, w, marks, total = marks.length, thick = 34, single = false }) {
    const r = Object.create(Rope.prototype), at = (v) => ({ x: v, to: v, still: true });
    Object.assign(r, { g, W: w, H: 0, n: 32, total: Math.max(1, total), single, line: at(0), sag: at(0), gap: at(0.7), front: at(marks.length), slide: at(0), voice: 0, lift: 0, t: 0, w: new Float32Array(33) });
    r.D = Math.min(thick, w / r.total / 1.75);
    r.marks = marks.map((why) => ({ why, ok: why === 'both' || why === 'voice-only' || why === 'body-only', pop: at(1) }));
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, -thick * 3, w, thick * 6); g.clip();
    r.drawSet(); g.restore();
  }
  close() { this.stopped = true; cancelAnimationFrame(this.raf); this.raf = null; this.watch.disconnect(); }
}
