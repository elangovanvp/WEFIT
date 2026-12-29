// The workout screen. The caller's word and yours stand in the same place, and the rope wipes one
// into the other. Everything shown here comes from what the session reports, never the other way.
import { INK, Rope } from './rope.js';
import { bar, day, esc, fit, pct, secs } from './ui.js';
import { play, spring, still } from './fx.js';
import { GLOSS, SOUNDS, t, ui, LINES } from './text.js';
import { Figure } from './figure.js';

// Graphite everywhere. The caller's turn has a plain floor, yours has a floor lit jade, and the rope says which by where it lies.
const TWO = { top: INK.call, low: INK.floor, sag: 0, hidden: false };
const SCENES = {
  them: { ...TWO, rays: 0, gap: 0.8, dip: 1.5 },
  you: { ...TWO, low: INK.you, rays: 1, gap: 0.8, dip: 0.6 },
  miss: { ...TWO, rays: 0, gap: 1, dip: 0.6 },
  breath: { ...TWO, line: 0.38, rays: 0, gap: 0.8 },
  rest: { top: INK.rest, low: INK.deep, line: 0.4, rays: 0, gap: 0.5, sag: 0.05, hidden: false },
  alert: { top: INK.alert, low: INK.alert, line: 0, rays: 0, sag: 0, hidden: true },
};
const SIDE = {
  intro: 'them', topic: 'them', 'topic-answer': 'you', 'topic-heard': 'you', practice: 'them', warm: 'them', start: 'them', call: 'them', line: 'them', breath: 'them', cool: 'rest', 'cool-in': 'rest', 'cool-out': 'rest',
  try: 'you', 'warm-answer': 'you', answer: 'you', hold: 'them', repeat: 'you', done: 'you', breathing: 'breath', result: 'breath', miss: 'miss', rest: 'rest', ask: 'alert', pain: 'alert', heavy: 'alert',
};

export class Stage {
  /** `session` is a function, because the screen exists a little before the session does. */
  constructor(root, { lang, pack, motion = true, quiet = false, press = false, move = 'squat', demo = false, session = () => null, onStop }) {
    Object.assign(this, { root, lang, motion, quiet, press, demo, session, state: {} });
    this.keys = new Map(Object.entries(pack.say).map(([k, v]) => [v.text, k])); this.chant = pack.answer.text;
    root.innerHTML = `<div class="stage" data-side="them"><h1 class="sr" tabindex="-1">WEFIT</h1><canvas id="rope" role="img" aria-label="${t('s_rope')}"></canvas>
      <div class="half up" id="up"><div class="band"><p class="cue"></p><p class="word" lang="${lang}"></p><p class="gloss"></p></div><div class="free" hidden></div></div>
      <div class="half down" id="down"><div class="band"><p class="cue"></p><p class="word shout" lang="${lang}"></p><p class="gloss"></p></div><div class="free" hidden></div></div>
      <div class="topbar"><div class="facts"><b id="set"></b><span class="pips" id="pips" aria-hidden="true"></span>${demo ? `<span class="tagline">${t('demo_tag')}</span>` : ''}</div>
        <p id="heard"></p></div>
      <span class="me" id="me" aria-hidden="true" hidden></span>
      <div class="marks" id="marks" hidden><b class="m-rest">${t('at_rest')}</b><b class="m-guess">${t('guess_l')}</b></div>
      <div class="foot"><p id="fact"></p><div class="score">${demo ? `<span class="tagline low">${t('demo_tag')}</span>` : ''}<p class="count" id="count" hidden><em class="hit" aria-hidden="true"></em><b>0</b><span><i>${t('counted')}</i><i id="togo"></i></span></p><button class="btn stop" id="stop">${t('stop')}</button></div></div>
      <div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-h" hidden></div>
      <p class="sr" id="say" role="status"></p><p class="sr" id="alarm" role="alert"></p></div>`;
    this.$ = (s) => root.querySelector(s);
    this.up = this.$('#up'); this.down = this.$('#down');
    this.calm = still(); // the person asked for less motion, on the phone or in the settings
    this.rope = new Rope(this.$('#rope'), { calm: this.calm, onLine: (top, low) => this.wipe(top, low) });
    this.rope.names = [t('s_voice'), t('s_body')];
    this.$('.stage').classList.toggle('large', parseFloat(getComputedStyle(document.documentElement).fontSize) > 23); // very large letters: only what matters stays
    this.$('#stop').onclick = onStop;
    this.move = press ? 'seated' : move; this.figure = new Figure(this.$('#me'), this.move); this.low = 0; this.pose(0);
    this.layout();
    this.rope.scene({ ...SCENES.them, line: this.lines.them, now: true });
    root.querySelector('h1').focus({ preventScroll: true });
    this.onKey = (e) => { // while the dialog is open the keyboard stays in it, and Escape is the same as its last button
      const el = this.$('#sheet');
      if (!el || el.hidden || !['Escape', 'Tab'].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'Escape') return this.$('#shut').click();
      const all = [...el.querySelectorAll('button, a, summary')].filter((x) => x.offsetParent), i = all.indexOf(document.activeElement);
      all.at(e.shiftKey ? Math.max(0, i) - 1 : (i + 1) % all.length).focus();
    };
    document.addEventListener('keydown', this.onKey);
    this.watch = new ResizeObserver(() => this.refit());
    this.watch.observe(this.$('.stage'));
    document.fonts?.ready.then(() => { if (!this.gone) this.refit(); }); // the count and the top line are measured with their real letters
    if (!motion && !quiet) this.fact(t('one_voice'));
    bar(INK.call);
  }
  /** The rope's edge is the only wipe in the app: above it you see one word, below it the other. */
  wipe(top, low) { // the canvas lies under the words, so each word ends at the rope's edge and never lies on it
    this.up.style.clipPath = `inset(0 0 ${Math.max(0, this.rope.H - top).toFixed(1)}px 0)`;
    this.down.style.clipPath = `inset(${Math.max(0, low).toFixed(1)}px 0 0 0)`;
  }
  text(sel, v) { const el = typeof sel === 'string' ? this.$(sel) : sel; if (el && el.textContent !== v) el.textContent = v; }
  /** A short note under the rope. Where it would lie on the rope, it is only read aloud: the caller says it, too. */
  fact(v) { this.text('#fact', v); this.placeFact(); }
  placeFact() {
    const el = this.$('#fact'), side = this.$('.stage').dataset.side, r = this.rope; el.classList.remove('sr');
    if (!el.textContent || !['them', 'you'].includes(side)) return;
    const under = side === 'them' ? r.H * this.lines.them + r.reach(r.named).them.down - 4 : Math.max(0, ...[...this.down.querySelectorAll('.band > *')].map((x) => (x.textContent ? x.getBoundingClientRect().bottom : 0)));
    if (el.getBoundingClientRect().top < under) el.classList.add('sr');
  }
  announce(v) { this.text('#say', v); }
  /** A short spring for something that has just happened: a count, a word, a number. Size only, never the words themselves. */
  pop(el, from = 0.93, kind = 'snappy') { if (el && !this.calm) play(el, [{ transform: `scale(${from})` }, { transform: 'scale(1)' }], { channel: 'pop', ...spring(kind) }); }
  /** One small bar for each set. */
  pips(set, sets) { this.$('#pips').innerHTML = Array.from({ length: sets || 0 }, (_, i) => `<i class="${i < set ? 'on' : ''}"></i>`).join(''); }

  /** The word fills its place. The same word always gets the same size. */
  word(half, cue, say, talk) {
    const box = half.querySelector('.band'), w = box.querySelector('.word'), c = box.querySelector('.cue');
    half.querySelector('.free').hidden = true; box.hidden = false;
    const aloud = ui() === 'en' && half === this.down && SOUNDS[say], g = aloud ? `“${aloud}”` : this.gloss(say), chant = g && say === this.chant;
    this.text(c, chant ? `${cue} ${g}` : cue); this.text(w, say ?? '');
    this.text(box.querySelector('.gloss'), chant ? '' : g);
    w.classList.toggle('talk', !!talk);
    this.fill(box);
    if (say) this.pop(w);
    this.arrive(box);
  }
  /** When the rope has to travel, the new words wait until it is nearly there, so it never runs through them. */
  arrive(el) { if (this.moving) play(el, [{ opacity: 0 }, { opacity: 1 }], { channel: 'arrive', delay: 220, duration: 130, easing: 'linear' }); }
  fill(box) {
    const w = box.querySelector('.word'), used = box.querySelector('.cue').offsetHeight + box.querySelector('.gloss').offsetHeight;
    fit(w, { w: box.clientWidth, h: Math.max(60, box.clientHeight - used - 8), max: w.classList.contains('talk') ? 52 : 340 });
  }
  /** With English screens, a small line under the caller's words says what they mean. Under your own words it says how they sound. */
  gloss(say) {
    if (ui() !== 'en' || !say) return '';
    return say === this.chant ? GLOSS[this.lang === 'ta' ? 'ailasa' : 'haisha'] : GLOSS[this.keys.get(say)] ?? LINES[say] ?? '';
  }
  free(half, html) { half.querySelector('.band').hidden = true; const f = half.querySelector('.free'); f.hidden = false; f.innerHTML = html; if (html) this.arrive(f); return f; }
  refit() {
    this.rope.fit(); this.rope.draw();
    this.layout();
    const side = this.$('.stage').dataset.side;
    if (['them', 'you', 'miss'].includes(side)) this.rope.scene({ line: this.lines[side === 'them' ? 'them' : 'you'], now: true });
    for (const h of [this.up, this.down]) { const b = h.querySelector('.band'), w = b.querySelector('.word'); if (!b.hidden && w.textContent) this.fill(b); }
    if (!this.$('#marks').hidden) this.labels();
  }
  /** How far from the top the rope would like to stop, and from the bottom. A wide screen gives more room to the word. */
  get edge() { return this.rope.W > this.rope.H ? 0.23 : 0.28; }
  get foot() { return Math.max(this.edge, (92 + this.rope.D * 2.7) / this.rope.H); }
  /** Where the rope may stand on each side, measured from what is really on the screen: neither strand, nor its
   *  name, may lie on the count below or on the line at the top. The words get the room that is left. */
  layout() {
    const stage = this.$('.stage'), r = this.rope, H = r.H, zero = stage.getBoundingClientRect().top;
    const box = (el) => { const was = el.hidden; el.hidden = false; const b = el.getBoundingClientRect(); el.hidden = was; return b; };
    if (this.$('.foot').hidden) return; // the alarm has no rope, and the last places still hold
    const count = this.$('#count'), was = count.hidden; count.hidden = false; const foot = this.$('.score').getBoundingClientRect().top - zero; count.hidden = was;
    const wide = matchMedia('(min-width: 900px) and (min-height: 560px)').matches, short = H <= 480;
    const top = box(this.$('.topbar')).bottom - zero, me = wide || short ? 0 : box(this.$('#me')).bottom - zero, clear = Math.max(top, me);
    const reach = r.reach(!short && !r.single);
    const you = Math.max(this.edge * H, clear + reach.you.up + 8), them = Math.max(you, Math.min((1 - this.foot) * H, foot - reach.them.down - 8));
    this.lines = { them: them / H, you: you / H };
    const put = (k, v) => stage.style.setProperty(k, `${Math.round(v)}px`), upEnd = them - reach.them.up - 8, downTop = you + reach.you.down + 8;
    put('--up-top', clear + 8); put('--up-bottom', H - upEnd); put('--down-top', downTop); put('--down-bottom', H - foot + 8);
    const meTop = you + r.D * 1.7 + 8; put('--me-top', meTop); put('--me-height', Math.max(60, them - r.D * 2 - meTop)); // on a wide screen the figure stands between the two places of the rope
  }
  scene(name, more = {}) {
    const el = this.$('.stage');
    el.dataset.side = name;
    this.rope.untagged = name === 'miss'; // that page names both strands itself
    if (['them', 'you', 'miss'].includes(name)) { this.layout(); more = { line: this.lines[name === 'them' ? 'them' : 'you'], ...more }; }
    const to = more.line ?? SCENES[name].line, from = this.rope.next?.to ?? this.rope.line.to;
    this.moving = !this.calm && name !== 'alert' && to != null && !more.over && Math.abs(to - from) > 0.08; // a question about your safety never waits
    this.rope.scene({ ...SCENES[name], ...more, wait: this.moving ? 90 : 0 }); // the old words fade first
    bar(more.top ?? SCENES[name].top);
  }
  cue(phase) {
    if (!this.motion && this.press && ['call', 'answer'].includes(phase)) return t(`cue.${phase}_v`);
    if (this.press && this.motion && ['call', 'answer'].includes(phase)) return t(`cue.${phase}_press`);
    if (this.quiet && phase === 'answer') return t('cue.answer_q');
    if (this.press && phase.startsWith('warm')) return t(`cue.${phase === 'warm' ? 'warm_sit' : 'warm_sit_a'}`);
    return t(`cue.${phase}`);
  }

  // ---------- news from the session ----------
  show(p) {
    Object.assign(this.state, p);
    if (this.gone) return;
    const s = this.state;
    if (p.phase === 'set') { this.rope.begin({ total: p.target, single: !this.motion || this.quiet }); if ((p.set ?? s.set ?? 1) > 1) this.rope.names = null; }
    else if (p.phase) this.phase(p);
    if (p.set) { this.text('#set', t('set_n', { a: s.set, b: s.sets })); this.pips(s.set, s.sets); }
    if (p.good != null) { const n = this.$('#count b'), more = p.good > +n.textContent; this.$('#count').hidden = false; this.text(n, String(p.good)); this.text('#togo', t(s.rep > p.good ? 'to_go_m' : 'to_go', { n: Math.max(0, s.target - s.rep), m: s.rep - p.good })); if (more) this.counted(n); }
    if (p.why) {
      this.rope.tie(p.why);
      const bad = p.counted ? '' : t(`why.${p.why}`);
      this.fact(p.why === 'nothing' ? bad : ''); // the others get a scene of their own
      if (bad) this.announce(bad);
      this.label();
    }
    if (p.recorded !== undefined) this.text('.topbar .tagline', p.recorded ? t('rec_on', { d: day(p.recorded, { day: 'numeric', month: 'short' }) }) : t('demo_tag'));
    if (p.note != null) { const n = this.gloss(p.note) || p.note; if (s.phase === 'rest') this.asks(n); else this.fact(n); if (n) this.announce(n); }
    if (p.breathMs != null && s.phase === 'breathing') this.breathing(p.breathMs);
    if (p.choice && !p.phase) this.nextSet();
    if (p.hand != null) this.announce(t(p.hand ? 'log.hand_on' : 'log.hand_off'));
    if (p.asksWhy) this.why();
    if (p.ear === 'offline') this.text('#heard', this.quiet || this.demo ? '' : t('offline')); else if (p.ear === 'ready' && this.$('#heard').textContent === t('offline')) this.text('#heard', '');
    if (p.saaras) this.$('#heard').innerHTML = `Saaras: <q lang="${this.lang}">${esc(p.saaras)}</q>${p.saarasMs ? ` ${secs(p.saarasMs)}` : ''}`;
    if (p.prism) this.$('#heard').insertAdjacentHTML('beforeend', `. Prism: ${esc(p.prism)}`);
  }
  /** A rep has just counted: the number lands, lights jade, and a ring runs out from behind it. */
  counted(n) {
    this.pop(n, 1.35, 'bouncy');
    if (this.calm) return;
    const hit = this.$('#count .hit');
    hit.style.left = `${n.offsetLeft + n.offsetWidth / 2}px`; hit.style.top = `${n.offsetTop + n.offsetHeight / 2}px`;
    play(hit, [{ opacity: 0.9, transform: 'scale(.45)' }, { opacity: 0, transform: 'scale(1.6)' }], { channel: 'hit', duration: 640 });
    play(n, [{ color: '#7fd1ae' }, { color: '#7fd1ae', offset: 0.35 }, { color: '#fbf7ec' }], { channel: 'flash', duration: 900, easing: 'linear' });
  }
  /** The picture in words, for people who do not see it. */
  label() {
    const s = this.state;
    this.$('#rope').setAttribute('aria-label', `${t('counted')}: ${s.good ?? 0} / ${s.target ?? ''}. ${s.why && !s.counted ? t(`why.${s.why}`) : ''}`);
  }

  phase(p) {
    const s = this.state, side = SIDE[p.phase];
    clearInterval(this.clock);
    // The word that leaves stays where it is, and the rope wipes it away.
    if (side !== 'breath' && side !== 'rest') for (const h of [this.up, this.down]) if (h.querySelector('.band').hidden) this.free(h, '');
    this.guide(p.phase);
    if (side !== 'breath') { this.$('#marks').hidden = true; if (this.rope.mode === 'breath') this.rope.breath(null); }
    this.$('.foot').hidden = side === 'alert';
    this.$('.topbar').hidden = side === 'alert' || side === 'rest';
    this.$('#count').hidden = !['call', 'answer', 'line', 'repeat'].includes(p.phase) || s.good == null || !!s.resting;
    if (p.phase === 'call') { s.resting = false; }
    if (['rest', 'breath', 'cool', 'miss'].includes(p.phase)) this.fact('');
    if (p.phase !== 'rest') { this.sheet(null); this.asks(''); }
    switch (p.phase) {
      case 'breathing': return this.breathStart(p);
      case 'result': return this.result(p);
      case 'miss': return this.miss(p.missed);
      case 'rest': s.resting = true; return this.rest(p);
      case 'cool-in': case 'cool-out': {
        this.scene('rest', { line: p.phase === 'cool-in' ? 0.3 : 0.62, over: p.phase === 'cool-in' ? 3800 : 5800, sag: 0.02 });
        this.free(this.up, ''); return void this.free(this.down, `<p class="big" style="margin-top:18vh">${t(`cue.${p.phase}`)}</p>`);
      }
      case 'cool': this.scene('rest', { line: 0.72 }); this.free(this.down, ''); return this.word(this.up, t('cue.cool'), p.say, true);
      case 'ask': case 'pain': case 'heavy': this.alarm(p.phase); return;
      default:
    }
    this.scene(side); this.keepPlace();
    const talk = ['intro', 'topic', 'practice', 'warm', 'start', 'breath', 'done'].includes(p.phase) && (p.say ?? '').length > 14;
    this.word(side === 'you' ? this.down : this.up, p.own ? t('cue.own', { w: p.own.length > 22 ? `${p.own.slice(0, 20)}…` : p.own }) : this.cue(p.phase), p.say, talk);
    this.placeFact(); this.arrive(this.$('#fact'));
  }
  /** Why the last one did not count: as large as the word it replaces, and the sun goes out. */
  miss(why) {
    const voice = why !== 'no-voice', body = why !== 'no-move';
    this.scene('miss');
    const again = this.missed?.why === why && this.missed.rep === this.state.rep - 1; // the same twice in a row: the reason alone does not help, so it says once more how to do it
    this.missed = { why, rep: this.state.rep };
    this.free(this.down, `<p class="miss">${t(`why.${why}`)}</p>${again ? `<p class="lead">${this.cue('call')} → ${this.cue('answer')} “${esc(this.state.say)}”</p>` : ''}<p class="two" aria-hidden="true"><span class="strand v${voice ? ' on' : ''}">${t('s_voice')}</span><span class="strand b${body ? ' on' : ''}">${t('s_body')}</span></p>`);
    this.pop(this.down.querySelector('.miss'), 0.9);
  }
  /** After a button has gone, the reader's place would fall back to the start of the page. */
  keepPlace() { if (!document.activeElement || document.activeElement === document.body) this.root.querySelector('h1')?.focus({ preventScroll: true }); }

  // ---------- the small figure ----------
  /** 0 is up, 1 is down. With a motion sensor it copies you: it is what the phone feels. */
  pose(k) { this.low = k; this.figure.pose(k); }
  /** Without a sensor it shows the way instead: down on the call, up on the answer. */
  guide(phase) {
    const on = ['start', 'call', 'answer', 'hold', 'miss', 'warm', 'warm-answer'].includes(phase);
    this.$('#heard').hidden = on && phase !== 'start' && this.$('#heard').textContent === t('offline'); // said once is enough while you move
    this.$('#me').hidden = !on; this.$('.stage').classList.toggle('with-me', on);
    const warm = phase.startsWith('warm');
    if (warm !== !!this.marching) { // marching on the spot feels like nothing to the sensor, so here it always shows the way
      this.marching = warm; cancelAnimationFrame(this.raf); if (this.move !== 'seated' && !this.session()?.sit) this.figure = new Figure(this.$('#me'), warm ? 'march' : this.move); this.pose(0);
      const step = (now) => { this.pose((1 - Math.cos(now / 175)) / 2); this.raf = requestAnimationFrame(step); };
      if (warm) this.calm ? this.pose(0.8) : (this.raf = requestAnimationFrame(step));
    }
    if (this.motion || warm) return;
    cancelAnimationFrame(this.raf);
    const to = this.press ? (phase === 'answer' ? 0 : 1) : phase === 'call' || phase === 'hold' ? 1 : 0;
    if (this.calm) return this.pose(to);
    const from = this.low, t0 = performance.now(), go = (now) => { const p = Math.min(1, (now - t0) / 900); this.pose(from + (to - from) * p * p * (3 - 2 * p)); if (p < 1) this.raf = requestAnimationFrame(go); };
    this.raf = requestAnimationFrame(go);
  }
  /** Your voice, as loud as the microphone hears it: the strand shakes and the word grows wider. */
  voice(level) {
    this.rope.live.voice = level; this.rope.wake();
    if (this.calm) return;
    const w = Math.round((82 + 18 * Math.min(1, level * 1.3)) / 3) * 3;
    if (w !== this.wide) { this.wide = w; this.root.style.setProperty('--wide', `${Math.min(100, w)}%`); }
  }
  body(speed, lift = 0) {
    const k = Math.min(1, Math.max(0, this.press ? 1 - lift / 0.3 : -lift / 0.3));
    if (Math.abs(k - this.low) > 0.02 && !this.$('#me').hidden && !this.marching) this.pose(k);
    this.rope.live.lift = Math.max(-1, Math.min(1, speed * 1.4)); if (Math.abs(speed) > 0.05) this.rope.wake(); }

  // ---------- breath ----------
  breathStart(p) {
    const g = p.guess;
    this.scene('breath');
    this.rope.breath({ now: 0, lo: g?.lo ?? null, hi: g?.hi ?? null, over: false });
    this.free(this.down, `<p class="cue">${t('cue.breathing')}</p><p class="word" lang="${this.lang}">${esc(p.say)}</p>${ui() === 'en' && SOUNDS[p.say] ? `<p class="gloss">“${SOUNDS[p.say]}”</p>` : ''}`);
    const w = this.down.querySelector('.free .word');
    const box = w.parentElement;
    fit(w, { w: box.clientWidth, h: Math.max(60, box.clientHeight - box.querySelector('.cue').offsetHeight - (box.querySelector('.gloss')?.offsetHeight ?? 0) - 28), max: 170 });
    this.free(this.up, `<p class="big num"><span id="now">0.0</span><small>\u00A0${t('u_s')}</small></p>`);
    this.$('.topbar').hidden = true;
    this.$('#marks').hidden = false;
    this.$('.m-guess').hidden = !g; this.$('.m-rest').hidden = !p.restMs;
    this.labels();
  }
  labels() {
    const y = this.rope.H * SCENES.breath.line, r = this.$('.m-rest'), g = this.$('.m-guess'), m = this.state.guess, D = this.rope.D;
    const put = (el, x, up) => { const w = el.offsetWidth; el.style.transform = `translate(${Math.min(this.rope.W - w - 12, Math.max(12, x - w / 2))}px, ${y - up - el.offsetHeight}px)`; };
    put(r, this.rope.xAt(1), D * 1.9);
    if (m) put(g, this.rope.xAt((m.lo + m.hi) / 2), D * 1.9 + (Math.abs(this.rope.xAt(1) - this.rope.xAt((m.lo + m.hi) / 2)) < (r.offsetWidth + g.offsetWidth) / 2 + 12 ? r.offsetHeight + 4 : 0));
  }
  breathing(ms) {
    const rest = this.state.restMs;
    this.text('#now', (ms / 1000).toFixed(1));
    this.rope.breath({ now: rest ? ms / rest : Math.min(1.1, ms / 12000) });
  }
  result(p) {
    const v = p.verdict, c = p.choice, head = t(`band.${p.band}`); // the same breath always gets the same word. Why the next set may still be smaller stands below
    this.scene('breath');
    if (p.share == null) { this.$('#marks').hidden = true; this.rope.breath(null); } else this.rope.breath({ now: p.share, over: true });
    const words = v ? t(v.hit ? (v.hi - v.lo > 0.45 ? 'r_wide' : 'r_in') : v.side === 'over' ? 'r_over' : 'r_under', { a: pct(v.lo), b: pct(v.hi) }) : '';
    this.$('.topbar').hidden = true;
    this.free(this.up, p.share == null ? (this.quiet ? '' : `<p class="lead">${t('w.unheard')}</p>`) : `<p class="big">${head}</p><p class="lead">${t('of_rest', { p: `<span class="num">${pct(p.share)}</span>` })}</p>`);
    const f = this.free(this.down, `<p class="next huge"><span>${t(p.last ? (this.quiet ? 'next_time' : 'allows') : 'next')}</span> ${this.change(c)}</p>${words ? `<p class="lead">${words}</p>` : ''}${this.because(c, p.band)}`);
    for (const x of [...f.querySelectorAll('.extra')].reverse()) if (f.scrollHeight > f.clientHeight + 2) x.remove(); // on a small screen the number and the guess come first
    this.pop(f.querySelector('.next.huge b'), 0.6, 'bouncy');
    this.announce(`${p.share == null ? '' : `${head}, ${t('of_rest', { p: pct(p.share) })}`}. ${words} ${t(p.last ? (this.quiet ? 'next_time' : 'allows') : 'next')}: ${c.to}`);
  }
  /** One line when the number would surprise you: the simple rule disagrees, or an easy set changes nothing. */
  because(c, band) {
    if (c.enough) return `<p class="lead extra">${t('w.enough')}</p>`;
    const s = c.by === 'twin' && c.rule !== c.to ? [!c.last && c.way === 'less' ? t('r_less', { n: c.to, rule: c.rule }) : t('r_rule', { n: c.rule }), c.today && t(`w.day_${c.today.kind}`)] : c.last && c.today?.kind === 'hard' && c.way === 'more' ? t('r_hope') : !c.last && c.way === 'less' && band === 'working' ? t(c.by === 'twin' ? 'r_start' : `w.${c.by}`, { n: c.to, lost: c.lost, tries: c.tries }) : c.way === 'same' && band === 'easy' && ['fresh', 'rhythm', 'unsure', 'halted', 'top'].includes(c.by) ? t(`w.${c.by}`, { n: c.to, lost: c.lost, tries: c.tries }) : '';
    return [s].flat().filter(Boolean).map((x) => `<p class="lead extra">${x}</p>`).join('');
  }
  change(c) { return c.to === c.from ? `<b>${c.to}</b> <span>${t('same')}</span>` : `<b><s aria-hidden="true">${c.from}</s> ${c.to}</b>`; }

  // ---------- rest ----------
  rest(p) {
    this.scene('rest', this.rope.H < 700 ? { line: 0.32 } : {});
    this.free(this.up, `<p class="cue">${t('cue.rest')}</p><div class="restring" aria-hidden="true"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="46"/><circle class="arc" cx="50" cy="50" r="46" pathLength="100"/></svg><b></b></div><p class="big" id="back"></p><p id="est"></p>`);
    this.nextSet(p.broke);
    const twin = this.session()?.twin, from = p.restFrom ?? this.state.restFrom, now = () => this.session()?.io.now() ?? 0;
    const tick = () => {
      const se = this.session();
      if (!se || !this.$('#back')) return;
      if (twin && !this.quiet) {
        const g = twin.guess({ ms: Math.max(0, now() - (se.lastRep ?? now())) });
        const until = se.restUntil > from ? se.restUntil : null, left = until && Math.ceil((until - now()) / 5000) * 5; // a whole line follows, so this is honest: about
        this.text('#back', !until ? '' : left > 0 ? t('rest_left', { s: left }) : p.broke ? '' : t('rest_line')); // after a broken line the words below say what comes
        this.text('#est', p.broke || se.blind ? '' : t('rest_back', { n: Math.round(Math.min(1, g.share) * 100) })); // your broken line knows better than the guess
        this.rope.scene({ sag: 0.015 + 0.09 * Math.max(0, 1 - g.share) });
        this.ring(until ? (now() - from) / Math.max(1, until - from) : g.share, until && left > 0 ? String(left) : ''); // the ring says what the words beside it say, and nothing more
      } else { const gone = Math.max(0, Math.round((now() - from) / 1000)); this.text('#back', `${gone}\u00A0s`); this.$('#back').classList.add('sr'); this.ring(1, `${gone}<small>${t('u_s')}</small>`); }
    };
    tick(); this.clock = setInterval(tick, 1000);
    if (this.demo && !this.shown) { this.shown = true; setTimeout(() => { if (this.state.phase === 'rest' && !this.gone) { this.why(); this.later = setTimeout(() => this.sheet(null), 13000); } }, 1800); } // the demo opens "Why?" by itself, once
  }
  /** How much of the rest has gone by, as a ring, with a number large enough to read from the floor. */
  ring(share, n) {
    const el = this.up.querySelector('.restring');
    if (!el) return;
    el.querySelector('.arc').style.strokeDashoffset = String(100 - 100 * Math.min(1, Math.max(0, share || 0)));
    const b = el.querySelector('b');
    if (b.innerHTML !== n) b.innerHTML = n;
  }
  nextSet(broke = false) {
    const c = this.session()?.choice, quiet = this.quiet;
    if (this.state.phase !== 'rest') return;
    this.free(this.down, `${c ? `<p class="next"><span>${t('next')}</span> ${this.change(c)}</p>
      <div class="row"><button class="btn" id="why">${t('ask_why', { n: c.to })}</button><button class="btn" id="less" ${c.feel === 'less' ? 'aria-pressed="true"' : ''}>${t('less')}</button><button class="btn" id="more" ${c.feel === 'more' ? 'aria-pressed="true"' : ''}>${t('more')}</button><button class="btn" id="longer">${t('longer')}</button></div>` : ''}
      <p class="lead" id="ask" hidden></p><p class="rule">${t(quiet ? 'rest_quiet' : broke ? 'rest_broke' : 'rest_rule')}</p>${quiet ? `<button class="btn fill" id="go">${t('ready')}</button>` : ''}`);
    this.asks(this.asked ?? '');
    if (this.$('#longer')) this.$('#longer').onclick = () => { this.session()?.moreRest?.(); this.$('#longer').disabled = true; this.announce(t('longer_ok')); };
    if (c) {
      this.$('#why').onclick = () => this.why();
      for (const w of ['less', 'more']) this.$(`#${w}`).onclick = () => { this.session().feel(w); this.announce(`${t('next')}: ${this.session().choice.to}`); this.$(`#${w}`)?.focus(); };
    }
    if (quiet) this.$('#go').onclick = () => this.session()?.skipRest?.();
  }
  /** What the caller asks of you while you rest. It takes the place of the rule and the small buttons, so it never lies on top of them. */
  asks(words) {
    this.asked = words;
    const el = this.$('#ask');
    if (!el) return;
    el.textContent = words; el.hidden = !words;
    this.$('.stage').classList.toggle('asking', !!words);
  }
  /** "Kyun?": the rule that really ran, in words, and what would have changed it. */
  why() {
    const e = this.session()?.explain();
    if (!e) return;
    const s = this.session(), b = s.sum.breaths.find((x) => x.set === e.set);
    s.read(true); // the rest waits while you read
    const side = e.to < e.rule ? 'hard' : 'good'; // fewer than the rule: because more could get too hard. More: because fewer would be too easy
    const all = reasons(e, b), key = (e.quiet ? all : [all[0], e.today && b ? all[3] : all[b ? 2 : 0], e.flip && all[(b ? 3 : 1) + (e.today ? 1 : 0)]]).filter(Boolean), short = [...new Set(key)], more = all.filter((x) => !short.includes(x));
    this.sheet(`<h2 tabindex="-1">${t('ask_why', { n: e.to })}</h2>${e.by === 'twin' && e.rule !== e.to ? `<div class="versus"><p><b>${e.rule}</b><span>${t('vs_rule')}${e.odds ? `<br>${t(`vs_${side}`, { pct: pct(e.odds.rule[side]) })}` : ''}</span></p><p><b>${e.to}</b><span>${t('vs_you')}${e.odds ? `<br>${t(`vs_${side}`, { pct: pct(e.odds.to[side]) })}` : ''}</span></p></div>` : ''}${short.map((x) => `<p>${x}</p>`).join('')}${more.length ? `<details><summary><b>${t('why_all')}</b></summary>${more.map((x) => `<p>${x}</p>`).join('')}</details>` : ''}<button class="btn" id="shut">${t('close')}</button>`);
  }
  sheet(html) {
    const el = this.$('#sheet'), was = !el.hidden;
    el.hidden = !html;
    for (const x of ['.half.up', '.half.down', '.topbar', '.foot']) this.$(x).inert = !!html;
    if (!html) { clearTimeout(this.later); this.session()?.read?.(false); if (was) (this.$('#why') ?? this.root.querySelector('h1')).focus({ preventScroll: true }); return; }
    el.innerHTML = html;
    el.querySelector('h2').id = 'sheet-h';
    el.querySelector('h2').focus();
    this.$('#shut').onclick = () => this.sheet(null);
  }

  // ---------- are you okay? ----------
  /** Red for pain and for silence. A tap on Stop and heavy words get the calm colour. */
  alarm(kind) { this.scene('alert', kind === 'heavy' || kind === 'stop' ? { top: INK.rest, low: INK.rest } : {}); }
  choose(kind, ms, wait, words = null) {
    return new Promise((done) => {
      const pain = kind === 'pain', spent = kind === 'spent', grave = kind === 'heavy';
      this.alarm(kind);
      const head = t(grave ? 'cue.heavy' : pain ? 'cue.pain' : spent ? 'cue.spent' : kind === 'stop' ? 'paused' : kind === 'sure' ? 'cue.sure' : 'cue.ask');
      const call = pain ? `<a class="btn fill" href="tel:112">${t('call_112')}</a>` : grave ? `<a class="btn fill" href="tel:14416">${t('call_14416')}</a>` : ''; // above the text, so it is on the first screen with very large letters, too
      const f = this.free(this.down, `<h2 class="big" tabindex="-1">${head}</h2>${call}<p>${pain ? t('pain_p') : grave ? t('heavy_p') : spent ? t('spent_p') : this.session()?.io.canHear?.() ? t('say_too') : t('tap_too')}</p>
        <div class="stack">${pain || grave ? '' : `${spent ? '' : `<button class="btn fill" id="ok">${t('im_ok')}</button><button class="btn" id="hold">${t('rest_first')}</button>`}`}<button class="btn${spent ? ' fill' : ''}" id="end">${t('finish')}</button>${pain || grave ? '' : `${spent ? `<button class="btn" id="ok">${t('im_ok')}</button>` : ''}<button class="btn" id="hurts">${t('hurts')}</button>`}</div>${ms ? `<p class="small">${t('auto')}</p>` : ''}${words ? `<p class="small">${t('heard_as', { x: esc(words.slice(0, 80)) })}</p><button class="btn" id="wrong">${t(pain ? 'misheard' : 'misheard_ok')}</button>` : ''}`);
      this.text('#alarm', `${head}. ${pain ? t('pain_p') : grave ? t('heavy_p') : ''}`);
      if (this.$('#ok')) this.$('#ok').onclick = () => done('continue');
      if (this.$('#hold')) this.$('#hold').onclick = () => done('rest');
      if (this.$('#hurts')) this.$('#hurts').onclick = () => done('hurt');
      if (this.$('#wrong')) this.$('#wrong').onclick = () => done('misheard');
      this.$('#end').onclick = () => done('finish');
      f.querySelector('h2').focus();
      if (ms) wait(ms).then(() => done(null));
    });
  }
  /** The phone took the sound away, for a call perhaps. Everything waits until a tap brings it back. */
  paused(resume) {
    if (!resume) return this.sheet(null);
    this.sheet(`<h2 tabindex="-1">${t('paused')}</h2><p>${t('paused_p')}</p><button class="btn fill" id="shut">${t('resume')}</button>`);
    this.$('#shut').onclick = resume;
  }
  close() { this.gone = true; clearTimeout(this.later); clearInterval(this.clock); cancelAnimationFrame(this.raf); document.removeEventListener('keydown', this.onKey); this.watch.disconnect(); this.rope.close(); this.root.style.removeProperty('--wide'); }
}

/** One decision, told as short sentences. Used on the stage and again on the summary. */
export function reasons(e, breath = null) {
  const w = (k, v) => t(`w.${k}`, v), out = [];
  if (e.quiet) return [...(e.by === 'rule' ? [] : [w(e.by, { n: e.to })]), w('none')].map(esc);
  if (breath) out.push(w('now', { now: secs(breath.ms), rest: secs(breath.restMs), pct: pct(e.share) }), w(e.share < 0.4 ? 'low' : e.share >= 0.6 ? 'high' : 'mid'));
  if (e.enough) out.push(w('enough'));
  out.push(w(e.by, { n: e.to, lost: e.lost, tries: e.tries }));
  if (e.today) out.push(w(`day_${e.today.kind}`));
  if (e.flip) out.push(w('flip', { pct: pct(e.flip.share), n: e.flip.to }));
  if (e.by === 'twin' && e.trust) out.push(w('trust', { r: e.trust.right, n: e.trust.scored }));
  return out.map(esc);
}
