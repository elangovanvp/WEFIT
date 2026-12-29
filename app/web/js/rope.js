// One rope between two colours. Above it is the caller's side, below it is yours, and it moves
// down and up as you do. Your voice is the jade strand and your body is the ivory one. When both
// come together they twist and tie a knot, and that knot is a rep. Nothing here is decoration:
// every strand, knot and mark is drawn from what the app just heard, felt or guessed.

export const INK = {
  ink: '#101214', call: '#121418', floor: '#1b1f24', you: '#122a22', voice: '#3fb68c', body: '#f4eedd',
  rest: '#13231f', deep: '#0d1816', alert: '#8a2a1f', ray: '#6fc7a3',
};
/** A satin cord: its edge, face, belly, sheen and glint, and the same two colours where it passes behind. All solid, so a frame stays cheap. */
const SATIN = [
  { edge: '#0c3427', face: '#3fb68c', belly: '#309673', sheen: '#80d9b5', glint: '#e6fff4', under: '#2b8567', dim: '#40997a' }, // your voice
  { edge: '#564e3e', face: '#ece3cd', belly: '#cbc1a8', sheen: '#fdf8ea', glint: '#ffffff', under: '#bcb097', dim: '#cdc2a9' }, // your body
];
const SHADE = 'rgba(0, 0, 0, .36)';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const soft = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const css = (c) => `rgb(${c.map(Math.round).join()})`;
const lit = (c, by) => css(c.map((v) => clamp(v + by, 0, 255))); // the same material, with more light on it or less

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
    this.line = new Spring(0.5, 300, 31); this.sag = new Spring(0, 60, 13); this.gap = new Spring(0.8); this.front = new Spring(0, 110, 21); this.slide = new Spring(0, 90, 19);
    this.top = rgb(INK.call); this.low = rgb(INK.floor);
    this.dip = 1.5; this.next = null; // how far the body strand may hang, and a move that waits until the old words have gone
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
    if (this.H < 700) this.D = Math.min(this.D, Math.max(20, this.H * 0.033)); // a low screen needs its height for the words
    const n = clamp(Math.round(this.W / 12), 32, 120);
    if (n !== this.n) { this.n = n; this.w = new Float32Array(n + 1); this.wv = new Float32Array(n + 1); }
  }

  // ---------- what the app tells it ----------
  /** Moves the rope and changes the two colours. Anything left out stays as it is. */
  scene({ line, sag, gap, top, low, rays, hidden, dip, over = 0, wait = 0, now = false }) {
    if (line != null) {
      this.glide = over && !this.calm ? { from: this.line.x, to: line, at: 0, over: over / 1000 } : null;
      this.next = wait && !this.glide && !this.calm && !now ? { to: line, in: wait / 1000 } : null;
      if (!this.glide && !this.next) this.line.to = line;
    }
    if (dip != null) { if (this.next) this.next.dip = dip; else this.dip = dip; } // how far the body may hang changes when the rope sets off, not before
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
    const m = { why, ok: why === 'both' || why === 'voice-only' || why === 'body-only', pop: new Spring(1.9, 520, 26) }; // it comes in large and snaps tight
    m.pop.to = 1;
    if (this.calm) m.pop.jump(1);
    m.age = this.calm || !m.ok ? 1 : 0; // a ring runs out from a knot that was just tied
    this.marks.push(m);
    this.front.to = this.marks.length;
    if (this.calm) this.front.jump(this.front.to);
    this.pluck(this.xOf(this.marks.length - 0.5), m.ok ? 320 : 60);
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
  get tagSize() { return clamp(this.D * 0.62, 16, 24); }
  /** The farthest the loose strands, and their names, reach from the middle of the rope: on the caller's side and on yours. */
  reach(names) {
    const D = this.D, edge = D * 1.05, shake = D * 0.62, tag = names ? this.tagSize * 1.5 : 0;
    return { them: { up: edge + shake + tag, down: edge + D * 1.5 + tag }, you: { up: edge + shake + tag, down: edge + D * 0.6 + tag } };
  }
  /** How far the body strand is from its place: up as you rise, down as you sink, never past the floor it was given. */
  get heave() { return Math.max(-this.dip, this.lift * 1.5) * this.D; }
  get named() { return !!this.names && !this.single && this.marks.length < 3 && !this.untagged && this.H > 480; }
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
    if (![this.line, this.sag, this.gap, this.front, this.slide, this.rays].every((s) => s.still) || this.marks.some((m) => !m.pop.still || m.age < 0.7)) return false;
    if (this.glide || this.next) return false;
    for (let i = 0; i <= this.n; i++) if (Math.abs(this.w[i]) > 0.25 || Math.abs(this.wv[i]) > 4) return false;
    return true;
  }
  step(dt) {
    this.t += dt;
    const p = this.pitch, over = Math.max(0, this.total * p - this.W);
    this.slide.to = clamp(this.front.to * p - this.W * 0.6, 0, over);
    if (this.next && (this.next.in -= dt) <= 0) { this.line.to = this.next.to; this.dip = this.next.dip ?? this.dip; this.next = null; }
    for (const s of [this.line, this.sag, this.gap, this.front, this.slide, this.rays]) s.step(dt);
    for (const m of this.marks) { m.pop.step(dt); if (m.age < 0.7) m.age += dt; }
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
    const { g, W, H, D } = this;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, H * 0.75); sky.addColorStop(0, lit(this.top, 9)); sky.addColorStop(1, css(this.top)); // light from above
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    this.field();
    if (!this.hidden) { this.shadow(); if (this.mode === 'breath') this.drawBreath(); else this.drawSet(); }
    // Where the words must end: the outer edges of the strands, and of their names while they carry them. See strands().
    const y = this.line.x * H, set = this.mode !== 'breath' && !this.hidden;
    let up = 0, down = 0;
    if (set) {
      const edge = D * (0.42 + 0.78 * this.gap.x), shake = this.single ? 0 : this.voice * D * 0.62, heave = this.heave;
      up = edge + Math.max(shake, heave - 1.56 * this.gap.x * D, 0); down = edge + Math.max(0, -heave);
      if (this.named) { const t = this.tagRows(); up = Math.max(up, t.voice); down = Math.max(down, t.body); }
    }
    this.onLine?.(y - up, y + down);
  }
  field() {
    const { g, W, H } = this, step = W / this.n;
    g.save(); g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 1; x += step) g.lineTo(x, this.yAt(x));
    g.lineTo(W, H); g.closePath();
    const from = Math.min(H - 1, Math.max(0, this.line.x * H)), floor = g.createLinearGradient(0, from, 0, H); // the floor catches the light where the rope lies on it
    floor.addColorStop(0, lit(this.low, 14)); floor.addColorStop(0.4, css(this.low)); floor.addColorStop(1, lit(this.low, -7));
    g.fillStyle = floor; g.fill();
    if (this.rays.x > 0.01) { // your own voice, as rings that run out from you, only while it is your turn
      g.clip();
      const cx = W * 0.5, cy = H * 1.03, R = Math.hypot(W * 0.55, H * 0.6), loud = clamp(this.voice, 0, 1);
      g.strokeStyle = INK.ray; g.lineWidth = this.D * (0.16 + 0.6 * loud);
      for (let i = 0; i < 3; i++) {
        const k = (this.spin * 0.9 + (i + 0.5) / 3) % 1;
        g.globalAlpha = clamp(this.rays.x, 0, 1) * (1 - k) * (0.08 + 0.26 * loud);
        g.beginPath(); g.arc(cx, cy, R * (0.2 + 0.8 * k), Math.PI, Math.PI * 2); g.stroke();
      }
    }
    g.restore();
  }
  /** The cord casts a soft shadow on the floor below it, so it lies on that floor and not in it. */
  shadow() {
    const { g, W, D } = this, mid = this.yAt(W / 2), step = Math.max(8, W / this.n), deep = D * 2.4, fall = g.createLinearGradient(0, mid + D * 0.4, 0, mid + deep);
    fall.addColorStop(0, 'rgba(0, 0, 0, .5)'); fall.addColorStop(0.45, 'rgba(0, 0, 0, .17)'); fall.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.beginPath();
    for (let x = 0; x <= W + step; x += step) g.lineTo(x, this.yAt(x));
    for (let x = W + step; x >= 0; x -= step) g.lineTo(x, this.yAt(x) + deep);
    g.closePath(); g.fillStyle = fall; g.fill();
  }
  drawSet() {
    const from = -this.D, to = this.W + this.D, p = this.pitch, f = this.xOf(this.front.x), missed = this.marks.map((m, i) => ({ ...m, x: this.xOf(i + 0.5) })).filter((m) => !m.ok);
    const open = (x) => {
      let o = soft((x - f + p * 0.12) / (p * 0.5));
      for (const m of missed) o = Math.max(o, 0.85 * m.pop.x * Math.exp(-(((x - m.x) / (p * 0.24)) ** 2)));
      return Math.min(1, o);
    };
    const gone = (x, s) => missed.some((m) => Math.abs(x - m.x) < p * 0.27 && (m.why === 'nothing' || m.why === (s ? 'no-move' : 'no-voice') || (this.single && m.why !== 'apart')));
    this.strands(from, to, open, gone);
    this.marks.forEach((m, i) => { if (!m.ok) return; this.knot(this.xOf(i + 0.5), m.pop.x); if (m.age < 0.7) this.ring(this.xOf(i + 0.5), m.age / 0.7); });
    if (this.named) this.tags();
  }
  /** How far from the middle of the rope each name ends, and where its own line of letters starts. */
  tagRows() {
    const D = this.D, size = this.tagSize, gap = D * 0.78 * this.gap.x + D * 0.36 + size * 0.3, voice = gap + this.voice * D * 0.62, body = gap + Math.max(0, -this.heave);
    return { size, voiceAt: voice, bodyAt: gap - this.heave, voice: voice + size * 1.15, body: body + size * 1.15 };
  }
  /** In the first moments each loose strand carries its name: the voice above, the body below. */
  tags() {
    const { g, W } = this, x = W - clamp(W * 0.05, 16, 64), y = this.yAt(x), t = this.tagRows();
    g.font = `800 ${t.size}px Anek, system-ui, sans-serif`; g.textAlign = 'right';
    g.textBaseline = 'alphabetic'; g.fillStyle = '#8fdcba'; g.fillText(this.names[0], x, y - t.voiceAt);
    g.textBaseline = 'top'; g.fillStyle = INK.body; g.fillText(this.names[1], x, y + Math.max(t.bodyAt, t.size * 0.3));
  }
  /** Two strands along the rope. `open` is 0 where they are twisted and 1 where they hang apart. */
  strands(from, to, open, gone = () => false) {
    const { g, D } = this, lam = D * 2.15, A = D * 0.25, wide = D * 0.56, G = D * 0.78 * this.gap.x, dx = lam / 12, back = [], front = [], ghost = [];
    for (const s of this.single ? [0] : [0, 1]) {
      let seg = null, was = null;
      for (let x = from; x <= to; x += dx) {
        const o = open(x), a = ((x + this.slide.x) / lam) * 2 * Math.PI + s * Math.PI;
        let off = mix(this.single ? 0 : A * Math.sin(a), s ? G : -G, o);
        if (o > 0.02) {
          if (s === 0) off -= o * this.voice * D * 0.62 * (this.calm ? 1 : Math.sin(x * 0.115 - this.t * 46)) * soft((to - x) / 60);
          else off -= o * this.heave;
        }
        const kind = gone(x, s) ? ghost : o > 0.5 || this.single || Math.cos(a) > 0 ? front : back;
        const pt = [x, this.yAt(x) + off];
        if (kind !== was) { if (seg) seg.pts.push(pt); seg = { s, pts: [pt] }; kind.push(seg); was = kind; } else seg.pts.push(pt);
      }
    }
    const edge = Math.max(1.5, D * 0.055), strands = this.single ? [0] : [0, 1];
    const gather = (list, s) => { const p = new Path2D(); for (const q of list) if (q.s === s) q.pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); return p; };
    g.lineCap = 'round'; g.lineJoin = 'bevel';
    for (const [list, behind] of [[back, true], [front, false]]) { // one path for each strand and depth, so a frame stays cheap
      const paths = strands.map((s) => gather(list, s));
      if (!behind && this.sharp > 1) { g.save(); g.translate(0, D * 0.2); g.strokeStyle = SHADE; g.lineWidth = wide + edge * 4; for (const p of paths) g.stroke(p); g.restore(); }
      paths.forEach((p, i) => this.cord(p, SATIN[i], wide, edge, behind));
    }
    if (!ghost.length) return;
    g.setLineDash([D * 0.12, D * 0.32]); g.lineWidth = D * 0.14;
    for (const q of ghost) { g.strokeStyle = SATIN[q.s].under; g.stroke(gather([q], q.s)); }
    g.setLineDash([]);
  }
  /** One strand with the light on it from above. A slow phone gets the face and the sheen only. */
  cord(p, m, wide, edge, behind) {
    const { g } = this, fine = this.sharp > 1;
    const line = (width, ink, down) => { g.translate(0, down); g.lineWidth = width; g.strokeStyle = ink; g.stroke(p); g.translate(0, -down); };
    line(wide + edge * 2, m.edge, 0);
    line(wide, behind ? m.under : m.face, 0);
    if (behind) { if (fine) line(wide * 0.45, m.dim, -wide * 0.1); return; }
    if (fine) line(wide * 0.46, m.belly, wide * 0.19); // the belly turns away from the light
    line(wide * 0.46, m.sheen, -wide * 0.12);
    if (fine) line(wide * 0.11, m.glint, -wide * 0.23);
  }
  /** Three tight turns around the rope. Voice, body, voice. */
  knot(x, size) {
    if (size <= 0.02) return;
    const { g, D } = this, y = this.yAt(x), h = D * 0.62, t = D * 0.36, lean = D * 0.2, edge = Math.max(1.5, D * 0.06), slope = Math.atan2(this.yAt(x + 6) - this.yAt(x - 6), 12);
    g.save(); g.translate(x, y); g.rotate(slope); g.scale(size, size); g.lineCap = 'round';
    for (const i of [-1, 1, 0]) {
      const H = i ? h * 0.82 : h, m = SATIN[i || this.single ? 0 : 1], at = i * t * 0.98, p = new Path2D();
      p.moveTo(at - lean, -H); p.lineTo(at + lean, H);
      g.save(); g.translate(D * 0.07, D * 0.11); g.lineWidth = t + edge * 3; g.strokeStyle = SHADE; g.stroke(p); g.restore();
      g.lineWidth = t + edge * 2; g.strokeStyle = m.edge; g.stroke(p);
      g.lineWidth = t; g.strokeStyle = m.face; g.stroke(p);
      g.save(); g.translate(-t * 0.13, -t * 0.05); g.lineWidth = t * 0.46; g.strokeStyle = m.sheen; g.stroke(p); g.translate(-t * 0.1, 0); g.lineWidth = t * 0.11; g.strokeStyle = m.glint; g.stroke(p); g.restore();
    }
    g.restore();
  }
  /** The answer to a counted rep: the knot snaps, short sparks fly off it, and one ring runs out and is gone. */
  ring(x, k) {
    const { g, D } = this, y = this.yAt(x), out = 1 - (1 - k) ** 3;
    g.save(); g.lineCap = 'round'; g.globalAlpha = (1 - k) ** 1.5; g.strokeStyle = '#8fdcba';
    g.lineWidth = D * 0.2 * (1 - k) + 1.5; g.beginPath(); g.arc(x, y, D * (0.8 + 1.7 * out), 0, Math.PI * 2); g.stroke();
    if (k < 0.55) {
      const far = 1 - (1 - k / 0.55) ** 2;
      g.globalAlpha = 1 - k / 0.55; g.strokeStyle = INK.body; g.lineWidth = Math.max(2, D * 0.11); g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (Math.PI / 4), c = Math.cos(a), n = Math.sin(a), from = D * (0.9 + 1.3 * far), to = from + D * 0.7 * (1 - far) + 2; g.moveTo(x + c * from, y + n * from); g.lineTo(x + c * to, y + n * to); }
      g.stroke();
    }
    g.restore();
  }
  drawBreath() {
    const { g, W, D } = this, m = this.mark, end = this.xAt(clamp(m.now, 0, 1.18));
    const flat = this.xAt(1), y1 = this.yAt(flat);
    g.lineCap = 'round';
    // the path still to go
    g.beginPath(); for (let x = Math.max(0, end - 2); x <= W; x += 8) g.lineTo(x, this.yAt(x));
    g.setLineDash([1, D * 0.34]); g.lineWidth = Math.max(3, D * 0.13); g.strokeStyle = 'rgba(241, 236, 225, .5)'; g.stroke(); g.setLineDash([]);
    if (m.lo != null) { // the guess it made before you started
      const a = this.xAt(m.lo), b = this.xAt(m.hi), h = D * 1.25;
      g.save(); g.beginPath();
      for (let x = a; x <= b; x += 6) g.lineTo(x, this.yAt(x) - h);
      g.lineTo(b, this.yAt(b) - h);
      for (let x = b; x >= a; x -= 6) g.lineTo(x, this.yAt(x) + h);
      g.lineTo(a, this.yAt(a) + h); g.closePath();
      g.lineWidth = Math.max(2, D * 0.07); g.strokeStyle = INK.ray; g.fillStyle = 'rgba(127, 209, 174, .16)'; g.fill(); g.clip();
      g.beginPath(); for (let x = a - 3 * h; x < b + h; x += D * 0.36) { g.moveTo(x, this.yAt(a) + 1.4 * h); g.lineTo(x + 2.4 * h, this.yAt(a) - 1.4 * h); }
      g.lineWidth = Math.max(1.5, D * 0.05); g.globalAlpha = 0.5; g.stroke(); g.restore();
      g.beginPath();
      for (const x of [a, b]) { g.moveTo(x, this.yAt(x) - h); g.lineTo(x, this.yAt(x) + h); }
      g.lineWidth = Math.max(3, D * 0.11); g.strokeStyle = INK.body; g.stroke();
    }
    // your own resting breath
    g.beginPath(); g.moveTo(flat, y1 - D * 1.7); g.lineTo(flat, y1 + D * 1.7); g.lineWidth = Math.max(4, D * 0.17); g.strokeStyle = INK.body; g.stroke();
    if (m.now > 0.005) {
      const fray = (x) => (m.over ? soft((x - end + D * 1.1) / (D * 1.1)) * 0.8 : 0);
      this.strands(-D, end, fray);
    }
  }
  /** The same rope, tied with the same knots, printed on any canvas: for the matchbox label. */
  static print(g, { x, y, w, marks, total = marks.length, thick = 34, single = false, grow = 1 }) {
    const r = Object.create(Rope.prototype), at = (v) => ({ x: v, to: v, still: true });
    Object.assign(r, { g, W: w, H: 0, n: 32, total: Math.max(1, total), single, dip: 1.5, line: at(0), sag: at(0), gap: at(0.7), front: at(marks.length), slide: at(0), voice: 0, lift: 0, t: 0, w: new Float32Array(33) });
    r.D = Math.min(thick, w / r.total / 1.75);
    r.marks = marks.map((why, i) => ({ why, ok: why === 'both' || why === 'voice-only' || why === 'body-only', pop: at(i === marks.length - 1 ? grow : 1) }));
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, -thick * 3, w, thick * 6); g.clip();
    r.drawSet(); g.restore();
  }
  close() { this.stopped = true; cancelAnimationFrame(this.raf); this.raf = null; this.watch.disconnect(); }
}
