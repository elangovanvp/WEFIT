// One whole workout, from hello to the last word. Sound, sensors and screen come in through
// `io`, so complete workouts can be tested without a phone.
import { Caller, bandOf, breathShare, judgeRep, readyToGo, syllablesBefore } from './engine.js';
import { SilenceGuard, isChant, readWords } from './guard.js';

export const PLANS = {
  squat: { sets: 3, reps: 8, body: true, start: 'start_squat' },
  chair: { sets: 3, reps: 6, body: true, start: 'start_chair' },
  seated: { sets: 3, reps: 8, body: false, start: 'start_seated' },
};
export const DEMO = { sets: 2, reps: 5, minRestMs: 5000 };

class Interrupt extends Error {
  constructor(kind) { super(kind); this.kind = kind; }
}

export class Session {
  /**
   * io: say(key), call(line, speed), playLine(line), listen(opts), wait(ms), now(), hush(),
   *     show(patch), choose(kind, ms), meaning(text, expected), hit(counted)
   */
  constructor({ io, pack, move = 'squat', hasMotion = false, demo = false }) {
    Object.assign(this, { io, pack, move });
    this.plan = { minRestMs: 15000, ...PLANS[move], ...(demo ? DEMO : {}) };
    this.hasMotion = hasMotion && this.plan.body;
    const rungs = [...new Set(pack.ladder.map((l) => l.syl))].sort((a, b) => a - b);
    this.caller = new Caller({ rungs, step: Math.min(2, rungs.length - 1) });
    this.guard = new SilenceGuard();
    this.phase = 'intro';
    this.set = 0; this.rep = 0; this.target = this.plan.reps;
    this.lag = 0; // delay of this phone and headset, learned in the practice round
    this.used = new Map(); this.rest = null; this.told = {};
    this.sum = {
      move, reps: 0, voiceOnly: 0, tries: 0, heardBySaaras: 0, missedWhy: {}, breaths: [], rests: [],
      longest: null, easier: 0, harder: 0, sets: 0, ended: 'done', twoWitnesses: this.hasMotion,
    };
    this.over = false;
  }

  /** Anything may call this at any moment: a button, a stop word, or silence. */
  interrupt(kind) {
    if (this.over || this.handling === 'pain') return;
    if (this.handling && kind !== 'pain') return;
    this.io.hush();
    if (this.breakOut) this.breakOut(new Interrupt(kind));
    else this.pending = kind;
  }
  /** Runs one step of the workout, and drops it at once if something interrupts. */
  async do(promise) {
    if (this.pending) { const k = this.pending; this.pending = null; throw new Interrupt(k); }
    try {
      return await Promise.race([promise, new Promise((_, no) => { this.breakOut = no; })]);
    } finally { this.breakOut = null; }
  }

  async run() {
    while (this.phase !== 'end') {
      try { await this[this.phase](); }
      catch (e) {
        if (!(e instanceof Interrupt)) throw e;
        await this.handle(e.kind);
      }
    }
    this.over = true;
    this.sum.sets = this.set + (this.halfSet ? 1 : 0);
    return this.sum;
  }

  // ---------- phases ----------
  async intro() {
    this.io.show({ phase: 'intro', say: this.pack.say.hello.text });
    await this.do(this.io.say('hello'));
    for (let i = 0; i < 3; i++) {
      this.io.show({ phase: 'practice', say: this.pack.say.practice.text });
      await this.do(this.io.say('practice'));
      const a = await this.listen({ kind: 'rep', line: this.pack.answer, patient: true });
      if (a.heard) {
        this.lag = Math.min(500, Math.max(0, a.delayMs - 450));
        this.io.hit(true);
        this.phase = 'baseline';
        return;
      }
      this.io.show({ phase: 'practice', say: this.pack.say.nudge.text });
      await this.do(this.io.say('nudge'));
    }
    throw new Interrupt('ask');
  }

  async baseline() {
    this.io.show({ phase: 'breath', say: this.pack.say.rest_breath.text });
    await this.do(this.io.say('rest_breath'));
    const b = await this.oneBreath();
    if (b) { this.rest = b; this.io.show({ restMs: b.ms }); }
    this.phase = 'start';
  }

  async start() {
    this.io.show({ phase: 'intro', say: this.pack.say[this.plan.start].text });
    await this.do(this.io.say(this.plan.start));
    this.phase = 'work';
  }

  async work() {
    while (this.rep < this.target) {
      await this.oneRep();
      if (this.rep % 4 === 0 && this.rep < this.target) await this.longLine();
    }
    this.set++; this.sum.sets = this.set;
    this.phase = 'breath';
  }

  async oneRep() {
    const line = this.pick(this.pack.calls);
    this.io.show({ phase: 'call', say: line.text, set: this.set + 1, sets: this.plan.sets, rep: this.rep, target: this.target, rung: this.caller.rung });
    const from = this.io.now();
    await this.do(this.io.call(line, this.caller.speed));
    this.io.show({ phase: 'answer', say: this.pack.answer.text });
    const a = await this.listen({ kind: 'rep', line: this.pack.answer, from });
    const j = judgeRep({ voiceAt: a.voiceAt, riseAt: a.riseAt, hasMotion: this.hasMotion });
    this.rep++; this.sum.tries++;
    if (j.counted && !a.noRep) {
      this.sum.reps++; a.counted = true;
      if (j.why === 'voice-only') this.sum.voiceOnly++;
    } else if (!j.counted) this.sum.missedWhy[j.why] = (this.sum.missedWhy[j.why] || 0) + 1;
    this.io.hit(j.counted);
    this.io.show({ rep: this.rep, counted: j.counted, why: j.why, total: this.sum.reps });

    const g = this.guard.answer({ heard: a.heard, moved: a.riseAt != null });
    if (g === 'ask') throw new Interrupt('ask');
    if (g === 'nudge' && this.rep - (this.told.nudge ?? -9) >= 4) { this.told.nudge = this.rep; await this.tell('nudge'); }
    await this.react(this.caller.answer({ heard: a.heard, broke: false, delayMs: a.delayMs }));
    await this.do(this.io.wait(this.caller.gapMs));
  }

  async longLine() {
    const line = this.lineNear(this.caller.rung);
    if (!this.told.repeat) { this.told.repeat = true; await this.tell('repeat'); }
    const a = await this.repeat(line);
    this.guard.answer({ heard: a.heard, moved: a.riseAt != null });
    await this.react(this.caller.answer({ ...a, long: true }));
    await this.do(this.io.wait(this.caller.gapMs));
  }
  async repeat(line) {
    this.io.show({ phase: 'line', say: line.text, syl: line.syl });
    await this.do(this.io.playLine(line));
    this.io.show({ phase: 'repeat', say: line.text });
    const a = await this.listen({ kind: 'line', line });
    if (a.heard && !a.broke && line.syl > (this.sum.longest?.syl ?? 0)) this.sum.longest = { text: line.text, syl: line.syl };
    this.io.show({ lineOk: a.heard && !a.broke });
    return a;
  }

  async breath() {
    const last = this.set >= this.plan.sets;
    this.io.show({ phase: 'breath', say: this.pack.say.breath.text });
    await this.do(this.io.say('breath'));
    const now = await this.oneBreath();
    if (now && this.rest) {
      const s = breathShare({ rest: this.rest, now });
      const band = bandOf(s.share);
      this.sum.breaths.push({ set: this.set, ms: Math.round(now.ms), restMs: Math.round(this.rest.ms), share: s.share, band, by: s.by });
      const before = this.target;
      this.target = this.caller.nextSet(before, s.share);
      this.io.show({ phase: 'result', share: s.share, band, nowMs: now.ms, restMs: this.rest.ms, by: s.by, target: this.target, before, last });
      if (band === 'hard') this.sum.easier++;
      if (band === 'easy') this.sum.harder++;
      if (!last && band !== 'working') await this.tell(band === 'hard' ? 'easier' : 'harder');
      await this.do(this.io.wait(1800));
    }
    this.rep = 0; this.told = { repeat: this.told.repeat };
    this.phase = last ? 'finish' : 'rests';
  }

  /** One breath of the refrain, as seconds (phone) and syllables (Saaras). */
  async oneBreath() {
    this.io.show({ phase: 'breathing', say: this.pack.refrain.text });
    const a = await this.listen({ kind: 'breath', line: this.pack.refrain });
    if (this.guard.answer({ heard: a.heard, moved: false }) === 'ask') throw new Interrupt('ask');
    if (!a.heard || a.ms < 1200) return null;
    const w = await this.do(Promise.race([a.words, this.io.wait(3500)]));
    // Saaras only counts when it really heard the refrain, not something else.
    const syl = w?.words?.length && isChant(w.text, this.pack.refrain.text) ? syllablesBefore(w.words, a.endMs) : null;
    return { ms: a.ms, syl };
  }

  async rests() {
    this.restFrom ??= this.io.now();
    this.io.show({ phase: 'rest', say: this.pack.say.rest.text });
    await this.do(this.io.say('rest'));
    const line = this.lineNear(Math.max(8, this.caller.rung));
    for (let i = 0; ; i++) {
      const past = this.io.now() - this.restFrom;
      await this.do(this.io.wait(i ? 7000 : Math.max(0, this.plan.minRestMs - past)));
      if (!i) await this.tell('rest_try');
      const a = await this.repeat(line);
      if (this.guard.answer({ heard: a.heard, moved: false }) === 'ask') throw new Interrupt('ask');
      const restMs = this.io.now() - this.restFrom;
      const r = readyToGo({ ...a, restMs, minMs: this.plan.minRestMs });
      if (r === 'long-rest') { this.caller.move('easier'); this.sum.easier++; this.target = Math.max(4, this.target - 2); }
      if (r !== 'wait') {
        this.sum.rests.push(Math.round(restMs / 1000));
        break;
      }
      this.io.show({ phase: 'rest', say: this.pack.say.rest.text });
    }
    this.restFrom = null;
    await this.do(this.io.say('go'));
    this.phase = 'work';
  }

  async finish() {
    this.io.show({ phase: 'done', say: this.pack.say.done.text });
    await this.do(this.io.say('done'));
    this.phase = 'end';
  }

  // ---------- Khamoshi Guard ----------
  async handle(kind) {
    this.handling = kind;
    this.halfSet = this.phase === 'work' && this.rep > 0;
    this.sum.stops = [...(this.sum.stops || []), kind];
    if (kind === 'quit') { this.sum.ended = 'stopped'; this.phase = 'end'; return; }
    this.io.show({ phase: kind === 'pain' ? 'pain' : 'ask', say: this.pack.say[kind].text });
    const talk = this.io.say(kind).catch(() => {});
    const answer = await this.io.choose(kind, kind === 'pain' ? null : 25000);
    await Promise.race([talk, this.io.wait(50)]);
    if (kind !== 'pain' && this.handling !== 'pain' && answer === 'continue') {
      this.handling = null; this.halfSet = false;
      this.guard.missed = 0;
      this.caller.move('easier');
      this.sum.easier++;
      return; // the same phase carries on from the same rep
    }
    this.sum.ended = kind === 'pain' ? 'pain' : answer === null ? 'no-reply' : 'stopped';
    this.phase = 'end';
  }

  /** Runs when Saaras has written down an answer. It can be seconds late, so it never blocks. */
  async onWords(w, expected, kind, a = {}) {
    if (this.over || !w) return;
    const read = readWords(w.text, expected);
    this.io.show({ saaras: w.text, saarasMs: w.waitMs });
    if (read === 'pain' || read === 'stop') { this.takeBack(a); return this.interrupt(read); }
    if (read === 'chant') { if (kind === 'rep') this.sum.heardBySaaras++; return; }
    if (read !== 'unsure') return;
    const m = await this.io.meaning(w.text, expected).catch(() => null);
    if (!m || m.confidence < 0.6 || this.over) return;
    this.io.show({ prism: m.meaning });
    if (m.meaning === 'pain' || m.meaning === 'stop') { this.takeBack(a); this.interrupt(m.meaning); }
    else if (m.meaning === 'slower' || m.meaning === 'tired') { this.caller.move('easier'); this.sum.easier++; this.sayEasier = true; }
  }

  /** A cry to stop is not a rep, even if it came while rising. */
  takeBack(a) {
    if (a.counted) { a.counted = false; this.sum.reps--; if (!this.hasMotion) this.sum.voiceOnly--; }
    a.noRep = true;
  }

  // ---------- helpers ----------
  async listen(opts) {
    const a = await this.do(this.io.listen({ ...opts, lag: this.lag }));
    a.delayMs = a.heard ? Math.max(0, a.delayMs - this.lag) : null;
    a.words?.then((w) => this.onWords(w, opts.line.text, opts.kind, a));
    return a;
  }
  async tell(key) { this.io.show({ note: this.pack.say[key].text }); await this.do(this.io.say(key)); this.io.show({ note: '' }); }
  async react(change) {
    if (change === 'easier') this.sum.easier++;
    if (change === 'harder') this.sum.harder++;
    const say = this.sayEasier ? 'easier' : change;
    this.sayEasier = false;
    if (say !== 'hold' && !this.told[say]) { this.told[say] = true; await this.tell(say); }
  }
  pick(lines) {
    const least = Math.min(...lines.map((l) => this.used.get(l.text) ?? 0));
    const l = lines.find((x) => (this.used.get(x.text) ?? 0) === least);
    this.used.set(l.text, least + 1);
    return l;
  }
  lineNear(syl) {
    const gap = Math.min(...this.pack.ladder.map((l) => Math.abs(l.syl - syl)));
    return this.pick(this.pack.ladder.filter((l) => Math.abs(l.syl - syl) === gap));
  }
}
