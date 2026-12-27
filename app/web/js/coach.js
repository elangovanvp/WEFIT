// Connects a Session to the real world: speaker, microphone, motion sensor and Saaras.
// All times are milliseconds on the audio clock, so sound and movement can be compared.
import { FRAME, VoiceTimer, firstBreath, levelDb } from './voice.js';
import { RiseTimer } from './motion.js';
import { readWords } from './guard.js';

const LONGEST = 40000; // no breath is cut short: a strong one must not look like a weak one

export class Coach {
  constructor({ ctx, player, ear, pack, show, choose, crew = null, sim = null }) {
    Object.assign(this, { ctx, player, ear, pack, show, choose, crew, sim });
    this.voice = new VoiceTimer(); this.rise = new RiseTimer();
    this.rises = []; this.timers = []; this.turn = null; this.ids = 0; this.level = 0;
    this.side = new VoiceTimer(); this.before = []; this.talk = null; this.busyUntil = 0;
  }

  // ---------- inputs ----------
  async openMic(source) {
    await this.ctx.audioWorklet.addModule(new URL('./mic-worklet.js', import.meta.url));
    this.node = new AudioWorkletNode(this.ctx, 'frames', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
    source.connect(this.node);
    const mute = this.ctx.createGain();
    mute.gain.value = 0;
    this.node.connect(mute).connect(this.ctx.destination); // keeps the graph running, silently
    this.node.port.onmessage = ({ data }) => this.frame(data.f, data.t);
  }
  /** Phone movement. Event times are moved from the page clock to the audio clock. */
  onMotion(e) {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    this.moveAt(performance.now() - (this.skew ?? 0), a.x, a.y, a.z);
  }
  moveAt(t, x, y, z) {
    this.moved = true;
    const r = this.rise.push(t, x, y, z);
    if (r != null) { this.rises.push(r); this.rises = this.rises.slice(-6); }
    const v = this.rise.speed ?? 0, dt = Math.min(0.1, Math.max(0, (t - (this.felt ?? t)) / 1000));
    const moving = Math.abs(v) > 0.08; // below that it is only noise
    this.felt = t; this.lift = Math.max(-0.6, Math.min(0.6, (this.lift ?? 0) + (moving ? v * dt : 0))) * Math.exp(-dt / (moving ? 5 : 2.5)); // metres above or below where you stand, only drawn
    this.onBody?.(v, this.lift);
  }
  /** True when the phone has not moved for a while, so it is probably lying on a table. */
  still() { return !!this.rise.still; }

  frame(f, t) {
    const now = t + 20;
    const skew = performance.now() - now;
    this.skew = this.skew == null ? skew : Math.min(this.skew + 0.05, skew);
    this.sim?.tick(now, this);
    for (const x of this.timers.filter((x) => now >= x.at)) { this.timers.splice(this.timers.indexOf(x), 1); x.done(); }
    if (this.room) this.room.push(f);
    if (this.turn && t >= this.turn.openAt) this.hear(f, t);
    else if (this.onOverheard && (this.talk || (!this.turn && (now > this.busyUntil || this.over)))) this.overhearing(f, t);
    const level = this.turn && this.voice.speaking ? Math.min(1, Math.max(0, (levelDb(f) - this.voice.floor - 6) / 26)) : 0;
    if (level || this.level) { this.level = level; this.onVoice?.(level); } // only drawn, never scored
  }

  // ---------- listening between turns ----------
  /** While you rest, and between your answers, it still hears "stop", "dizzy" or "why?". `over`: also while the caller speaks. */
  overhear(fn, over = false) {
    if (!fn && this.talk) { this.ear?.stop(); this.talk = null; }
    this.onOverheard = fn; this.over = over;
    if (this.talk) return; // somebody is in the middle of a sentence
    this.before = []; this.side.floor = this.voice.floor; this.side.reset();
  }
  talking() { return !!this.talk; }
  /** Sends only speech, with the half second before it. Silence never leaves the phone. */
  overhearing(f, t) {
    this.side.marginDb = t < this.busyUntil ? 18 : 9; // over the caller's own voice you have to be louder than what is left of it
    const was = this.side.push(f, t);
    if (!this.talk) {
      this.before.push(f); this.before = this.before.slice(-25);
      if (was !== 'on' || !this.ear) return;
      const talk = this.talk = { from: t };
      talk.words = this.ear.start(++this.ids);
      talk.words.then((w) => { if (w?.text && !talk.turn) this.onOverheard?.(w.text); });
      for (const x of this.before) this.ear.audio(x);
      this.before = [];
      return void talk;
    }
    this.ear.audio(f);
    if (t - this.side.lastVoice > 500 || t - this.talk.from > 6000) { this.ear.stop(); this.talk = null; this.side.reset(); }
  }
  canHear() { return this.ear?.status === 'ready'; }

  /** Learns the room's own noise. Must run while nobody is talking. */
  async calibrate(ms = 800) {
    this.room = [];
    await this.wait(ms);
    const floor = this.voice.calibrate(this.room);
    this.room = null;
    return { floor, tooNoisy: this.voice.tooNoisy };
  }

  // ---------- one listening turn ----------
  listen({ kind, line, lag = 0, from = null, patient = false, body = false }) {
    const openAt = Math.max(this.now(), this.player.now) + 40, going = kind !== 'breath' && this.talk ? this.talk : null; // already speaking: that sentence is heard to its end
    if (going) going.turn = true; else if (this.talk) this.ear?.stop();
    this.talk = null;
    const id = ++this.ids;
    const expect = line.ms ?? line.syl * 190;
    const wait = (patient ? 4500 : body ? 2600 : kind === 'rep' ? 1900 : 2600) + lag;
    this.voice.reset();
    return new Promise((resolve) => {
      this.turn = { id, kind, line, openAt, expect, resolve, giveUpAt: openAt + wait, from: from ?? openAt - 800, pcm: [], body, before: [], sending: !!going };
      this.turn.words = going ? going.words : new Promise((ok) => { this.turn.got = ok; });
      this.sim?.onTurn(this.turn, this);
    });
  }
  /** Silence stays on the phone: sound is sent from half a second before somebody makes a sound, and only then. */
  send(T, f, t) {
    if (T.sending) return this.ear?.audio(f);
    T.before.push(f); if (T.before.length > 25) T.before.shift();
    T.loud = levelDb(f) > this.voice.floor + 5 ? (T.loud ?? 0) + 1 : 0; // lower than what counts as a voice, so a whispered "stop" goes too
    if (!this.ear || (!this.voice.speaking && T.loud < 3)) return;
    T.sending = true;
    const late = t - T.openAt - (T.before.length - 1) * 20; // Saaras counts its times from the first sound it gets
    this.ear.start(T.id).then((w) => T.got(w && { ...w, words: (w.words ?? []).map((x) => ({ ...x, start: x.start == null ? null : x.start + late, end: x.end == null ? null : x.end + late })) }));
    for (const x of T.before) this.ear.audio(x);
  }
  hear(f, t) {
    const T = this.turn, v = this.voice;
    if (T.closing) { // a little extra audio, and time for the body to finish rising
      v.push(f, t); T.last = v.lastVoice; // is somebody still speaking when the answer is over?
      if (T.pcm.length < 1500) { T.pcm.push(f); this.send(T, f, t); }
      // A slow rise is only sure a second after it began, so a body on its way up gets time to finish.
      const rising = T.kind === 'rep' && this.nearestRise(T) == null && (this.rise.down || this.rise.speed > 0.07) && t < T.onset + 2600;
      if (t >= T.closing && !rising) this.finishTurn();
      return;
    }
    // Some people need three seconds to go down with care, so it waits while the body is still on its way.
    const slow = T.kind === 'rep' && (this.rise.down || this.rise.speed > 0.07) && t < T.giveUpAt + 2500;
    if (T.body) { if (this.nearestRise(T) != null || (t >= T.giveUpAt && !slow)) this.finishTurn(); return; }
    const was = v.push(f, t);
    T.pcm.push(f); this.send(T, f, t);
    if (was === 'on') { T.onset ??= v.start; this.show({ voice: true }); if (T.kind === 'rep') this.crew?.answer(T.onset); }
    if (was === 'off') this.show({ voice: false });

    const said = T.onset != null, quiet = t - v.lastVoice;
    let end = false;
    if (!said) end = t >= T.giveUpAt && v.run === 0 && !slow;
    else if (T.kind === 'rep') end = !v.speaking || t - T.onset > 1000;
    else if (T.kind === 'breath') { end = quiet > 700 || t - T.onset > LONGEST; this.show({ breathMs: v.lastVoice - T.onset }); }
    else {
      const enough = v.lastVoice - T.onset > T.expect * 0.65;
      end = quiet > (enough ? 600 : 1500) || t - T.onset > T.expect * 2.2 + 2500;
    }
    if (!end) return;
    T.closing = t + 100;
    const late = this.moved && T.kind === 'rep' && this.nearestRise(T) == null;
    if (late) T.closing = t + 700;
  }
  nearestRise(T) {
    const near = this.rises.filter((r) => r >= T.from);
    if (!near.length) return null;
    return T.onset == null ? near.at(-1) : near.reduce((a, b) => (Math.abs(b - T.onset) < Math.abs(a - T.onset) ? b : a));
  }
  finishTurn() {
    const T = this.turn, v = this.voice;
    this.turn = null;
    if (!T.sending) T.got?.(null);
    else if (T.kind === 'rep' && this.onOverheard && T.last > this.now() - 200) { // still speaking: "my knee hurts" must not end at "my knee"
      this.talk = { from: this.now(), words: T.words, turn: true }; this.side.reset(); this.side.speaking = true; this.side.lastVoice = this.now();
    } else this.ear?.stop();
    v.finish();
    const b = firstBreath(v.segments);
    this.show({ voice: false });
    const total = b ? b.end - b.start : 0;
    const out = {
      heard: !!b, broke: false, delayMs: b ? b.start - T.openAt + 40 : null, ms: total,
      endMs: b ? b.end - T.openAt : null, voiceAt: b ? b.start : null, riseAt: this.nearestRise(T), words: T.words,
    };
    if (b && T.kind === 'line') out.broke = b.broke || total < T.expect * 0.55;
    if (b && T.kind === 'rep') { out.pcm = this.cut(T, b); this.offerToCrew(T, out.pcm); }
    T.resolve(out);
  }
  /** Just the shout itself, without the silence around it. */
  cut(T, b) {
    const i = Math.max(0, Math.floor((b.start - T.openAt - 60) / 20)), k = Math.ceil((b.end - T.openAt + 80) / 20);
    const part = T.pcm.slice(i, k), pcm = new Float32Array(part.length * FRAME);
    part.forEach((f, n) => pcm.set(f, n * FRAME));
    return pcm;
  }
  /** Keeps a shout for the crew only if Saaras heard the chant and nothing else. */
  async offerToCrew(T, pcm) {
    if (!this.crew?.saving) return;
    const w = await T.words;
    if (!w || w.words.length > 2 || readWords(w.text, T.line.text) !== 'chant') return;
    this.crew.keep(pcm);
  }

  // ---------- what a Session needs ----------
  now() { return this.ctx.currentTime * 1000; }
  wait(ms) { return ms <= 0 ? Promise.resolve() : new Promise((done) => this.timers.push({ at: this.now() + ms, done })); }

  /** A clip that is ready now. The beat never waits for the network: after a moment the drum takes over. */
  ready(url) { return url ? Promise.race([this.player.load(url), new Promise((no) => setTimeout(no, 700, null))]) : null; }
  async speak(clip, syl) {
    if (!clip) { // no voice clip: keep the rhythm with the drum, and the words stay on screen
      this.player.drum('dha');
      this.busyUntil = this.now() + 500;
      await this.wait(Math.max(700, syl * 190));
      return;
    }
    const end = this.player.start(clip);
    this.busyUntil = end + 250; // it must not overhear itself
    await this.wait(end - this.now());
  }
  has(key) { return this.player.loaded.has(this.pack.say[key]?.url); }
  async say(key) {
    const s = this.pack.say[key], clip = await this.ready(s.url);
    return (!clip && (await this.ownVoice(s.text))) || this.speak(clip, s.text.length / 2.2);
  }
  /** A line whose sound is missing, or did not come: the phone's own voice says it, if it has one for this language. Not in the demo. */
  async ownVoice(text) {
    const synth = globalThis.speechSynthesis, voice = !this.sim && synth?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(this.pack.lang));
    if (!voice) return false;
    const u = Object.assign(new SpeechSynthesisUtterance(text), { voice, lang: voice.lang }), most = 2500 + text.length * 140;
    const ended = new Promise((ok) => { u.onend = u.onerror = ok; });
    this.busyUntil = this.now() + most;
    synth.speak(u);
    await Promise.race([ended, this.wait(most)]);
    this.busyUntil = this.now() + 250;
    return true;
  }
  async call(line, speed) {
    const clip = await this.ready(line.clips[speed] ?? line.clips.normal);
    this.player.beat(clip ? clip.ms / 1000 : 1);
    this.sim?.onCall(this.now(), clip ? clip.ms : 1000);
    await this.speak(clip, line.syl);
  }
  async playLine(line) {
    const clip = await this.ready(line.clips.normal);
    if (clip) line.ms = clip.ms;
    await this.speak(clip, line.syl);
  }
  hit(counted) { this.busyUntil = this.now() + 450; if (counted) { this.player.drum('dha', undefined, 0.9); navigator.vibrate?.(30); } else this.player.drum('ti', undefined, 0.35); }
  hush() {
    this.player.hush(); this.busyUntil = 0; globalThis.speechSynthesis?.cancel();
    if (this.turn) { this.turn = null; this.ear?.stop(); this.show({ voice: false }); }
  }
  /** Sends the few words about today. The lines that come back join the others once their sound is here. Returns how many. */
  async own(text) {
    const r = await fetch(`api/own/${this.pack.lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
    let n = 0;
    for (const l of r.ok ? (await r.json()).lines : []) if (await this.player.load(l.clips.normal)) { this.pack.ladder.push({ ...l, own: true }); n++; }
    return n;
  }
  async meaning(text, expected) {
    if (!this.canHear()) return null;
    const r = await fetch('api/meaning', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, expected }), signal: AbortSignal.timeout(6000) }).catch(() => ({ ok: false })); // maybe it is about pain: go on without Prism
    return r.ok ? r.json() : null;
  }
  close() { this.overhear(null); this.hush(); this.ear?.close(); if (this.node) { this.node.port.onmessage = null; this.node.disconnect(); } }
}
