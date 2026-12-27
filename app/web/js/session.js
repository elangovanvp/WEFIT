// One whole workout, from hello to the last word. Sound, sensors and screen come in through
// `io`, so complete workouts can be tested without a phone.
import { Caller, BANDS, bandOf, breathShare, judgeRep, median, readyToGo, syllablesBefore } from './engine.js';
import { doubtful, FROM_PRISM, SilenceGuard, beats, careful, delicate, glad, heavy, isChant, leftOver, newWords, mood, readWords, reply, strange, wish } from './guard.js';
import { ZONE } from './twin.js';
import { HOLD, LIMITS, Ledger, decide, easeOff, flip, mostNow, shortDay } from './why.js';

export const PLANS = {
  squat: { sets: 3, reps: 8, start: 'start_squat' },
  chair: { sets: 3, reps: 6, start: 'start_chair' },
  seated: { sets: 3, reps: 8, start: 'start_seated' },
  split: { sets: 4, reps: 5, start: 'start_split' },
};
export const DEMO = { sets: 2, reps: 5, minRestMs: 5000 };
const SHORTEST = 1200; // under this it may be a cough, or almost no breath at all
const SHORT = 3500; // a resting breath under this is shyness or a false start, not a measure
const GRAVE = ['pain', 'heavy']; // these end the workout, and nothing may talk over them
const OPEN = ['intro', 'baseline', 'warm', 'start', 'work', 'breath', 'cool']; // the ear also stays open between your answers. The other phases bring their own
const TOO_LONG = 120000, MORE_REST = 30000;
const REST = { easy: 15000, working: 30000, hard: 45000 }, BACK = 0.75; // the shortest rests, and how much breath should be back

class Interrupt extends Error {
  constructor(kind) { super(kind); this.kind = kind; }
}

export class Session {
  /**
   * io: say(key), call(line, speed), playLine(line), listen(opts), wait(ms), now(), hush(),
   *     show(patch), choose(kind, ms), meaning(text, expected), hit(counted)
   *     and if it can: has(key), overhear(fn or null, also while the caller speaks), talking(), canHear(), still(), own(text) for lines about your own words
   * twin    the breath twin, or null            opening  {sets, reps, why, max, aim, fresh} from why.js
   * usual   {ms, syl} of a normal resting breath, when earlier days already taught us
   * quiet   movement counts alone, nothing has to be said          ask  false if you do not want to be asked what we beat today
   * sit     the warm-up is done sitting, for somebody who may lose their balance
   */
  constructor({ io, pack, move = 'squat', hasMotion = false, demo = false, quiet = false, twin = null, usual = null, opening = null, day = null, learnRest = null, ask = true, sit = false, random = Math.random }) {
    this.random = random;
    Object.assign(this, { io, pack, move, twin, day, learnRest, ask, sit });
    this.opening = opening;
    this.plan = { minRestMs: 15000, ...PLANS[move], ...(opening ? { sets: opening.sets, reps: opening.reps } : {}), ...(demo ? { ...DEMO, ...(opening ? { reps: opening.reps } : {}) } : {}) };
    this.demo = demo;
    this.hasMotion = hasMotion; this.quiet = quiet && hasMotion;
    const rungs = [...new Set(pack.ladder.map((l) => l.syl))].sort((a, b) => a - b);
    this.caller = new Caller({ rungs, step: Math.min(2, rungs.length - 1) });
    this.guard = new SilenceGuard();
    this.phase = 'intro';
    this.set = 0; this.rep = 0; this.good = 0; this.target = this.plan.reps;
    this.lag = 0; // delay of this phone and headset, learned in the practice round
    this.used = new Map(); this.rest = usual; this.known = !!usual; this.told = {}; this.odd = {}; this.halted = false; this.explained = new Set();
    this.ledger = new Ledger();
    this.sum = {
      move, reps: 0, voiceOnly: 0, tries: 0, heardBySaaras: 0, writtenBySaaras: 0, missedWhy: {}, breaths: [], rests: [], marks: [],
      longest: null, easier: 0, harder: 0, sets: 0, ended: 'done', twoWitnesses: this.hasMotion && !this.quiet, quiet: this.quiet, ledger: this.ledger.list,
    };
    if (opening) this.ledger.add('open', { to: this.target, sets: this.plan.sets, why: opening.why });
    this.sum.start = this.target; this.sum.slow = +(opening?.slow ?? 0);
    this.over = false;
  }

  /** Anything may call this at any moment: a button, a stop word, or silence. */
  interrupt(kind) {
    if (this.over) return;
    if (this.handling) { if (GRAVE.includes(kind)) this.grave(kind); return; } // a question is open: only pain or worse may take its place
    this.io.hush();
    if (!GRAVE.includes(this.pending) || kind === 'heavy') this.pending = kind;
    this.breakOut?.();
  }
  /** Runs one step of the workout, and drops it at once if something interrupts. */
  async do(promise) {
    const check = () => { if (this.pending) { const k = this.pending; this.pending = null; throw new Interrupt(k); } };
    check();
    try {
      const got = await Promise.race([promise, new Promise((ok) => { this.breakOut = ok; })]);
      check(); // also when it came in the same moment in which the step ended
      return got;
    } finally { this.breakOut = null; }
  }

  async run() {
    const from = this.io.now();
    while (this.phase !== 'end') {
      if (!this.quiet) this.io.overhear?.(OPEN.includes(this.phase) && !this.deafBetween ? (text) => this.onAside(text) : null, true);
      try { await this[this.phase](); }
      catch (e) {
        if (!(e instanceof Interrupt)) throw e;
        await this.handle(e.kind);
      }
    }
    this.over = true;
    this.io.overhear?.(null);
    this.sum.sets = this.set + (this.halfSet ? 1 : 0); this.sum.seconds = Math.round((this.io.now() - from) / 1000);
    this.sum.next = this.ledger.last('set')?.to ?? this.target;
    if (this.twin) this.sum.facts = this.twin.facts();
    return this.sum;
  }

  // ---------- phases ----------
  async intro() {
    if (this.known && this.demo) { this.phase = 'topic'; return; }
    this.io.show({ phase: 'intro', say: this.pack.say.hello.text });
    await this.do(this.io.say('hello'));
    if (this.quiet) { this.phase = 'warm'; return; }
    for (let i = 0; i < 3; i++) {
      this.io.show({ phase: 'practice', say: this.pack.say.practice.text });
      await this.do(this.io.say('practice'));
      this.io.show({ phase: 'try', say: this.pack.answer.text });
      const a = await this.listen({ kind: 'rep', line: this.pack.answer, patient: true });
      if (a.heard) {
        this.lag = Math.min(500, Math.max(0, a.delayMs - 450));
        this.io.hit(true);
        this.phase = this.known ? 'topic' : 'baseline';
        return;
      }
      this.io.show({ phase: 'practice', say: this.pack.say.nudge.text });
      await this.do(this.io.say('nudge'));
    }
    throw new Interrupt('ask');
  }

  /** One breath while rested. Everything later is compared with this, never with other people. */
  async baseline() {
    for (let i = 0; i < 2; i++) {
      this.io.show({ phase: 'breath', say: this.pack.say.rest_breath.text });
      await this.do(this.io.say('rest_breath'));
      const b = await this.oneBreath();
      if (b && b.ms > (this.rest?.ms ?? 0)) this.rest = b;
      if (this.rest?.ms >= SHORT) break; // too short to compare with, so it asks once more
    }
    if (this.rest && this.learnRest) {
      const u = this.learnRest(this.rest.ms);
      this.sum.restBreath = { ms: Math.round(this.rest.ms), usual: Math.round(u.ms), odd: u.odd ?? null };
      this.rest = { ms: u.ms, syl: this.rest.syl ? (this.rest.syl * u.ms) / this.rest.ms : null };
      if (u.odd === 'short' && this.target > 4) { // short of your own usual, so today starts smaller
        const from = this.target;
        this.target = shortDay(from);
        this.ledger.add('short-day', { from, to: this.target, today: u.today });
      }
    }
    if (this.rest) this.io.show({ restMs: this.rest.ms });
    this.phase = 'topic';
  }

  /** "What do we beat today?" Your answer becomes today's lines. Nobody has to answer, and nothing waits for the lines. */
  async topic() {
    this.phase = 'warm'; // whatever happens here, the workout goes on
    if (this.demo && this.pack.example) return this.replay(this.pack.example);
    if (!this.ask || this.demo || !this.io.own || !this.pack.say.topic || !this.io.canHear?.()) return;
    this.sum.asked = true;
    this.io.show({ phase: 'topic', say: this.pack.say.topic.text });
    await this.do(this.io.say('topic'));
    this.io.show({ phase: 'topic-answer', say: '…' });
    const said = await this.do(Promise.race([new Promise((ok) => this.io.overhear?.(ok)), this.io.wait(8000)]));
    this.io.overhear?.(null);
    if (!said) return;
    this.io.show({ saaras: said });
    if (heavy(said)) return this.grave('heavy', said);
    const feeling = mood(said), w = wish(feeling); // "nervousness" is a fine thing to beat. "A racing heart" is not
    if (w === 'pain') return this.grave('pain', said);
    if (w === 'stop') return this.interrupt('stop');
    if (w === 'why' || (['no', 'fine'].includes(w) && said.trim().split(/\s+/).length < 3)) return; // "nothing" is an answer too
    if (delicate(said)) return; // an illness, a person, a belief: nothing we should joke about, so it goes on with the songbook
    // A joke is written only when Prism has looked and found nothing dark. No answer means no joke. An answer that comes late still counts: for a joke, and also for danger.
    const look = feeling.trim() ? this.prism(feeling, '').then((m) => ({ m })) : Promise.resolve({ m: 'other' }), first = await this.do(Promise.race([look, this.io.wait(3000)]));
    if (first?.m === 'despair' || first?.m === 'pain') return this.grave(first.m === 'pain' ? 'pain' : 'heavy', said);
    if (first?.m === 'maybe') return this.interrupt('ask');
    const own = () => { this.sum.topic = said.replace(/[.।!?]+$/, '').slice(0, 60); this.io.own(this.sum.topic).then((n) => { this.sum.ownMade = n; }).catch(() => {}); }; // the lines come in while you warm up
    if (!first) {
      look.then(({ m }) => { if (this.over || m === undefined) return; if (m === 'despair' || m === 'pain') this.grave(m === 'pain' ? 'pain' : 'heavy', said); else if (m === 'maybe') this.interrupt('ask'); else own(); });
      return;
    }
    if (first.m === undefined) return;
    own();
    this.io.show({ phase: 'topic-heard', say: this.sum.topic });
    await this.do(this.io.say('topic_ok'));
    await this.do(this.io.wait(500));
  }

  /** The demo has no real person to ask, so it plays one real example that Sarvam wrote earlier, and says on which day. */
  async replay({ said, lines, day }) {
    this.io.show({ phase: 'topic', say: this.pack.say.topic.text });
    await this.do(this.io.say('topic'));
    this.io.show({ phase: 'topic-answer', say: '…' });
    await this.listen({ kind: 'line', line: said });
    this.sum.topic = said.text; this.sum.ownMade = lines.length;
    this.pack.ladder = [...this.pack.ladder.filter((l) => !l.own), ...lines.map((l) => ({ ...l, own: true, day }))];
    this.io.show({ phase: 'topic-heard', say: said.text });
    await this.do(this.io.say('topic_ok'));
  }

  /** Easy marching on the spot, so nobody's first movement is a full squat. Nothing is counted. */
  async warm() {
    if (!this.demo) {
      const key = (this.move === 'seated' || this.sit) && this.pack.say.warm_sit ? 'warm_sit' : 'warm';
      this.io.show({ phase: 'warm', say: this.pack.say[key].text });
      await this.do(this.io.say(key));
      const steps = Math.min(12, (['chair', 'seated'].includes(this.move) ? 8 : 5) + Math.floor(Math.max(0, this.target * this.plan.sets - 20) / 5)); // the bigger the day, the longer the warm-up
      for (let i = 0; i < steps; i++) {
        const line = this.pick(this.pack.calls);
        this.io.show({ phase: 'warm', say: line.text });
        await this.do(this.io.call(line, 'slow'));
        this.io.show({ phase: 'warm-answer', say: this.pack.answer.text });
        if (this.quiet) await this.do(this.io.wait(1200));
        else await this.listen({ kind: 'rep', line: this.pack.answer });
        await this.do(this.io.wait(900));
      }
    }
    this.phase = 'start';
  }

  async start() {
    if (this.rest) this.io.show({ restMs: this.rest.ms });
    const key = this.move === 'seated' && this.hasMotion ? 'start_press' : this.move === 'squat' && !this.hasMotion && this.pack.say.start_free ? 'start_free' : this.plan.start; // without a motion sensor nobody has to hold the phone
    this.io.show({ phase: 'start', say: this.pack.say[key].text, target: this.target, sets: this.plan.sets });
    await this.do(this.io.say(key));
    if (this.hasMotion && this.move === 'chair' && !this.demo) await this.tell('hold');
    if (this.opening?.slow) await this.tell('slow');
    if (!this.demo) await this.tell(`cue_${this.move}`); // the one thing a trainer never leaves out
    if (!this.quiet && !this.told.deaf && this.io.canHear?.() === false) { this.told.deaf = true; await this.tell('deaf'); }
    this.phase = 'work';
  }

  async work() {
    if (this.rep === 0) { this.good = 0; this.planned = this.target; this.eased = false; this.marks = []; this.sum.marks.push(this.marks); this.io.show({ phase: 'set', set: this.set + 1, sets: this.plan.sets, target: this.target, rep: 0, good: 0 }); }
    while (this.rep < this.target) {
      await this.oneRep();
      if (!this.quiet && this.rep % 4 === 0 && this.rep < this.target) await this.longLine();
    }
    this.set++; this.sum.sets = this.set;
    this.phase = 'breath';
  }

  async oneRep() {
    if (this.target - this.rep === 2 && this.target > 4) this.tellSoon('last_two');
    const line = this.pick(this.pack.calls);
    this.aloud(line.text);
    this.io.show({ phase: 'call', say: line.text, set: this.set + 1, sets: this.plan.sets, rep: this.rep, good: this.good, target: this.target, rung: this.caller.rung });
    const from = this.io.now();
    await this.do(this.io.call(line, this.opening?.slow ? 'slow' : this.caller.speed));
    if (this.opening?.slow) { this.io.show({ phase: 'hold', say: line.text }); await this.do(this.io.wait(HOLD[+this.opening.slow])); }
    this.io.show({ phase: 'answer', say: this.pack.answer.text });
    const a = await this.listen({ kind: 'rep', line: this.pack.answer, from, body: this.quiet }, line.text);
    const j = judgeRep({ voiceAt: a.voiceAt, riseAt: a.riseAt, hasMotion: this.hasMotion, quiet: this.quiet });
    this.rep++; this.sum.tries++;
    if (this.hasMotion ? a.riseAt != null : a.heard) { this.twin?.did(1); this.lastRep = this.io.now(); }
    if (j.counted && !a.noRep) {
      this.sum.reps++; this.good++; a.counted = true;
      if (j.why === 'voice-only') this.sum.voiceOnly++;
    } else if (!j.counted) this.sum.missedWhy[j.why] = (this.sum.missedWhy[j.why] || 0) + 1;
    this.marks.push(j.why);
    this.io.hit(j.counted);
    this.io.show({ rep: this.rep, good: this.good, counted: j.counted, why: j.why, total: this.sum.reps });

    if (!j.counted) await this.missed(j.why);
    const g = this.guard.answer({ heard: a.heard, moved: a.riseAt != null, feels: this.hasMotion && !this.quiet });
    if (g === 'ask') throw new Interrupt('ask');
    if (g === 'nudge' && !this.quiet && this.rep - (this.told.nudge ?? -9) >= 4) { this.told.nudge = this.rep; await this.tell('nudge'); }
    // Without Saaras no words are understood, so answers much longer than the chant are a reason to ask,
    // once in every set: pain can start later, too.
    this.long = this.io.canHear?.() === false && a.ms > 1000 ? (this.long ?? 0) + 1 : 0;
    if (this.long >= 2 && !this.told.long) { this.told.long = true; throw new Interrupt('ask'); }
    // A phone on the table cannot feel a squat, so say so instead of silently counting nothing.
    this.flat = j.why === 'no-move' || (this.quiet && !j.counted) ? (this.flat ?? 0) + 1 : 0;
    if (this.flat === 2) await this.tell('hold');
    if (!this.quiet) await this.react(this.caller.answer({ heard: a.heard, broke: false, delayMs: a.delayMs }), 'late');
    for (let i = 0; i < 12 && this.io.talking?.(); i++) await this.do(this.io.wait(250)); // it never talks over somebody who is still speaking
    await this.do(this.io.wait(this.caller.gapMs));
  }
  /** What the caller said last. The open ear hears that too, and must know it is only itself. */
  aloud(text) { this.lately = [text, ...(this.lately ?? [])].slice(0, 3); }

  /** A rep that did not count gets a moment of its own, or nobody would know why. The first of its kind in a set is also said aloud. */
  async missed(why) {
    const key = { 'no-move': 'miss_move', 'no-voice': 'miss_voice', apart: 'miss_apart' }[why], from = this.io.now(), id = `${this.set}${why}`;
    if (!key) return; // nothing at all came: the silence guard takes care of that
    const first = !this.explained.has(id);
    this.explained.add(id);
    if (this.pack.say[key]) this.aloud(this.pack.say[key].text);
    this.io.show({ phase: 'miss', missed: why });
    if (first && this.pack.say[key]) await this.do(this.io.say(key));
    await this.do(this.io.wait((first ? 2600 : 1500) - (this.io.now() - from)));
  }
  async longLine() {
    const line = this.lineNear(this.caller.rung);
    if (!this.told.repeat) { this.told.repeat = true; await this.tell('repeat'); }
    const a = await this.repeat(line);
    this.guard.answer({ heard: a.heard, moved: a.riseAt != null });
    await this.react(this.caller.answer({ ...a, long: true }), a.broke ? 'broke' : 'line');
    await this.do(this.io.wait(this.caller.gapMs));
  }
  async repeat(line) {
    this.aloud(line.text);
    this.io.show({ phase: 'line', ...(this.phase === 'rests' && this.set < this.plan.sets ? { set: this.set + 1 } : {}), say: line.text, syl: line.syl, own: line.own ? this.sum.topic : null, recorded: line.day ?? null });
    await this.do(this.io.playLine(line));
    this.io.show({ phase: 'repeat', say: line.text });
    const a = await this.listen({ kind: 'line', line });
    if (a.heard && !a.broke && line.syl > (this.sum.longest?.syl ?? 0)) this.sum.longest = { text: line.text, syl: line.syl };
    if (line.own) a.words?.then((w) => { if (w?.text && isChant(w.text, line.text)) this.sum.ownSaid = (this.sum.ownSaid ?? 0) + 1; }); // said, and not only heard as some sound
    this.io.show({ lineOk: a.heard && !a.broke });
    return a;
  }

  async breath() {
    if (this.quiet) return this.settle(null);
    this.io.show({ phase: 'breath', say: this.pack.say.breath.text });
    await this.do(this.io.say('breath'));
    this.caughtUp();
    const guess = this.rest && this.twin ? this.twin.guess() : null; // written down before you start
    if (guess) await this.tell('guess', true);
    const now = await this.oneBreath(guess);
    return this.settle(this.rest ? now : null, guess);
  }

  /** The set is over: read the breath, mark the guess, decide the next set and say why. */
  async settle(now, guess = null) {
    const s = now ? breathShare({ rest: this.rest, now }) : { share: 0.5, by: 'none' }; // quiet mode has no breath to read
    const band = now ? bandOf(s.share) : null, was = !!this.twin?.on, sure = this.quiet || (!!now && this.rest.ms >= SHORT && (now.ms >= SHORTEST || now.syl != null)); // almost no breath left, or just a cough? Saaras knows. The next set gets smaller either way
    let verdict = null;
    if (now) {
      this.sum.breaths.push({ set: this.set, ms: Math.round(now.ms), restMs: Math.round(this.rest.ms), share: s.share, band, by: s.by, ...(guess ? { lo: guess.lo, hi: guess.hi, guess: guess.share } : {}) });
      if (guess && sure) verdict = this.twin.learn(s.share, guess, this.day);
    }
    const enough = !!verdict && s.share < BANDS.working && this.set < this.plan.sets && this.twin.odds(LIMITS.least, { rest: TOO_LONG, target: this.opening?.aim }).hard > ZONE.risk; // even two more, after two minutes of rest, would be too much
    if (enough) this.plan = { ...this.plan, sets: this.set };
    const last = this.set >= this.plan.sets, restMs = this.restGuess(), how = { rest: restMs, max: mostNow(this.opening ?? {}, this.sum.tries, this.plan.sets - this.set), target: this.opening?.aim, fresh: last, ...(s.share < BANDS.working && !last ? { min: LIMITS.least } : {}) };
    const input = {
      reps: this.eased ? this.planned : this.target, share: s.share, sure, heard: this.quiet || !!now, plan: verdict ? this.twin.plan(how).reps : null, trusted: true,
      lost: this.target - this.good, tries: this.target, fresh: !!this.opening?.fresh, halted: this.halted, max: how.max,
      done: this.quiet && last && this.good >= this.target * 0.67,
    };
    if (verdict) input.trusted = this.twin.may(input.reps, how);
    this.ask = { input, planFor: verdict ? (share) => { const p = this.twin.ifBreath(share, restMs, { ...how, rest: 0, reps: input.reps }); return { plan: p.reps, trusted: p.trusted }; } : null };
    const today = verdict && this.twin.record().last.length >= 4 ? this.twin.today : null; // it has to know your usual before it can say that a day is unusual
    const hands = !!this.twin && this.twin.on !== was; // never change how much it may do without saying so
    if (hands) this.ledger.add('hand', { on: this.twin.on, ...this.twin.trust });
    const d = decide({ ...input, feel: this.eased ? 'less' : null });
    if (this.eased) this.sum.feel = 'less';
    this.choice = this.ledger.add('set', { ...d, set: this.set, last, band, quiet: this.quiet, trust: this.twin?.trust ?? null, ...(today?.kind ? { today } : {}), ...(enough ? { enough } : {}), ...(d.by === 'twin' && d.rule !== d.to ? { odds: { rule: this.twin.odds(d.rule, how), to: this.twin.odds(d.to, how) } } : {}), ...(verdict ? { lo: verdict.lo, hi: verdict.hi, guess: verdict.share, hit: verdict.hit, side: verdict.side } : {}) });
    this.target = d.to; this.blind = !verdict; // without a new reading there is no estimate of how much is back
    this.io.show({ phase: 'result', share: now ? s.share : null, band, nowMs: now?.ms, restMs: this.rest?.ms, by: s.by, verdict, choice: this.choice, last });
    if (now && s.share < BANDS.working) { this.caller.move('easier'); this.sum.easier++; }
    if (now && d.way === 'more' && s.share >= BANDS.easy) { this.caller.move('harder'); this.sum.harder++; }
    if (verdict) await this.tell(verdict.hit ? 'right' : verdict.side === 'over' ? 'over' : 'under', true, true); // the screen already says it
    if (!last && d.way !== 'same') await this.tell(d.way === 'less' ? 'easier' : 'harder', false, true);
    if (hands) {
      this.io.show({ hand: this.twin.on });
      await this.tell(this.twin.on ? 'hand_on' : 'hand_off', true);
    }
    await this.do(this.io.wait(now ? 2400 : 600));
    this.after();
  }
  after() {
    if (this.eased && this.choice?.set === this.set && this.choice.feel !== 'less') this.feel('less'); // the words came only after the choice
    this.eased = false;
    this.rep = 0; this.halted = false; this.flat = 0; this.told = { repeat: this.told.repeat, deaf: this.told.deaf, loud: this.told.loud };
    this.phase = this.set >= this.plan.sets ? 'cool' : 'rests';
  }
  /** Why the last choice was made, and the nearest breath that would have changed it. Worked out only when asked. */
  explain() {
    if (!this.choice || !this.ask) return null;
    return { ...this.choice, flip: this.choice.quiet || !this.choice.band ? null : flip({ ...this.ask.input, feel: this.choice.feel }, this.ask.planFor) };
  }
  /** Too much, or more please. You always have the word before safety. */
  feel(way) {
    if (!this.choice || this.over) return null;
    const d = decide({ ...this.ask.input, feel: way });
    Object.assign(this.choice, d);
    this.target = d.to;
    this.sum.feel = way;
    this.io.show({ choice: this.choice });
    return this.choice;
  }
  /** How long you usually rest, so the plan counts on your rest and not on a made-up one. */
  /** "Why?" is open: the rest waits for the reader, a minute at most. */
  read(on) { this.reading = on ? this.io.now() : null; }
  restGuess() { return (this.sum.rests.length ? median(this.sum.rests) : 40) * 1000; }
  /** Tells the twin how much time has passed since the last effort. */
  caughtUp() { const t = this.io.now(); if (this.lastRep != null) this.twin?.rested(t - this.lastRep); this.lastRep = t; }

  /** One breath of the refrain, as seconds (phone) and syllables (Saaras). */
  async oneBreath(guess = null) {
    this.io.show({ phase: 'breathing', say: this.pack.refrain.text, guess, restMs: this.rest?.ms ?? null });
    const a = await this.listen({ kind: 'breath', line: this.pack.refrain });
    if (this.guard.answer({ heard: a.heard, moved: false }) === 'ask') throw new Interrupt('ask');
    if (!a.heard || (a.ms < SHORTEST && !this.rest)) return null; // rested, that is no breath to compare with. After a set it means: very hard
    const w = await this.do(Promise.race([a.words, this.io.wait(3500)]));
    // Saaras only counts when it really heard the refrain, not something else.
    const syl = w?.words?.length && isChant(w.text, this.pack.refrain.text) ? syllablesBefore(w.words, a.endMs) : null;
    return { ms: a.ms, syl };
  }

  async rests() {
    if (this.restFrom == null) { this.restFrom = this.io.now(); this.least = this.quiet ? 45000 : this.leastRest(); this.restUntil = this.restFrom + this.least; } // set before anybody can ask for more
    this.io.show({ phase: 'rest', say: this.pack.say.rest.text, restFrom: this.restFrom });
    await this.do(this.io.say('rest'));
    this.io.overhear?.((text) => this.onTalk(text));
    if (this.quiet) { // nobody has to speak, so a tap or 45 seconds ends the rest
      let over = false;
      const tap = new Promise((go) => { this.skipRest = () => { over = true; go(); }; });
      while (!over && this.io.now() < this.restUntil) await this.do(Promise.race([this.io.wait(this.restUntil - this.io.now()), tap])); // "30 seconds more" may move the end
      return this.goAgain();
    }
    const line = this.lineNear(Math.max(8, this.caller.rung)), { least } = this;
    for (let i = 0; ; i++) {
      if (i) await this.do(this.io.wait(7000));
      for (let left; (left = Math.max(this.restUntil - this.io.now(), this.reading != null && this.io.now() - this.reading < 60000 ? 500 : 0)) > 0;) await this.do(this.io.wait(left)); // it may grow while we wait, and nobody is hurried while they read
      if (!i) await this.tell('rest_try');
      const a = await this.repeat(line);
      if (this.guard.answer({ heard: a.heard, moved: false }) === 'ask') throw new Interrupt('ask');
      const said = a.heard && !a.broke ? await this.meant(a, line) : 'line';
      if (said === 'cant') throw new Interrupt('ask');
      if (said === 'rest' || said === 'no' || said === 'less') { if (said === 'less') this.feel('less'); this.moreRest(); }
      const r = readyToGo({ ...a, broke: a.broke || said !== 'line', restMs: this.io.now() - this.restFrom, minMs: least, maxMs: TOO_LONG });
      if (r === 'long-rest') { // still breathless after two minutes: ask, and never push on
        this.restFrom = null;
        this.ledger.add('breathless', { times: (this.told.spent = (this.told.spent ?? 0) + 1) });
        throw new Interrupt('spent');
      }
      if (r === 'ready') return this.goAgain();
      this.io.show({ phase: 'rest', say: this.pack.say.rest.text, broke: true });
    }
  }
  /** Was it really the line? "No, I need more rest" is one long breath, too. Without Saaras only the length counts. */
  async meant(a, line) {
    const w = await this.do(Promise.race([a.words, this.io.wait(3500)]));
    if (!w?.text || isChant(w.text, line.text)) return 'line';
    const kind = wish(w.text);
    if (['cant', 'rest', 'no', 'less'].includes(kind)) return kind;
    this.told.other = (this.told.other ?? 0) + 1;
    return this.told.other > 2 ? 'line' : 'other'; // it may be Saaras who misheard, so other words hold you back twice and not for ever
  }
  /** The shortest rest after this set: by how hard it was, and by when Humdum expects most of your breath back. */
  leastRest() {
    if (this.demo) return this.plan.minRestMs;
    const b = this.sum.breaths.at(-1), floor = b?.set === this.set ? REST[b.band] : REST.working, gone = this.io.now() - (this.lastRep ?? this.io.now());
    return Math.max(this.plan.minRestMs, floor, this.twin && b ? this.twin.secondsUntil(BACK) * 1000 - gone : 0);
  }
  /** "I need more rest", by voice or by touch. */
  moreRest() {
    if (this.phase !== 'rests' || this.restFrom == null) return;
    this.restUntil = Math.max(this.restUntil ?? 0, this.io.now()) + MORE_REST;
    this.ledger.add('more-rest', { set: this.set });
    this.io.show({ note: this.pack.say.more_rest?.text ?? this.pack.say.easier.text });
  }
  /** A pause inside a set for someone who is still panting. Then the same set goes on. */
  async breather() {
    this.io.show({ phase: 'rest', say: this.pack.say.rest.text, restFrom: this.io.now(), note: this.pack.say.more_rest?.text ?? '' });
    this.io.overhear?.((text) => this.onTalk(text));
    await this.do(this.io.wait(MORE_REST));
    this.io.overhear?.(null);
    this.phase = this.back; this.back = null;
  }
  async goAgain() {
    this.io.overhear?.(null);
    const s = Math.round((this.io.now() - this.restFrom) / 1000);
    this.sum.rests.push(s);
    this.ledger.add('rest', { set: this.set, seconds: s, quiet: this.quiet });
    this.restFrom = null; this.skipRest = null;
    this.caughtUp();
    this.phase = 'work';
    if (this.move === 'split') await this.tell('other_leg');
    await this.do(this.io.say('go'));
  }

  /** Three slow breaths, so nobody stops dead. */
  async cool() {
    if (!this.demo) {
      this.io.show({ phase: 'cool', say: this.pack.say.cool.text });
      await this.do(this.io.say('cool'));
      for (let i = 0; i < 3; i++) for (const way of ['in', 'out']) { this.io.show({ phase: `cool-${way}` }); await this.do(this.io.wait(way === 'in' ? 4000 : 6000)); }
    }
    this.phase = 'finish';
  }
  async finish() {
    this.io.show({ phase: 'done', say: this.pack.say.done.text });
    await this.do(this.io.say('done'));
    this.phase = 'end';
  }

  // ---------- Khamoshi Guard ----------
  async handle(kind) {
    if (GRAVE.includes(this.pending)) { kind = this.pending; this.pending = null; } // something worse was understood in the same moment
    this.handling = kind; this.halted = true;
    this.halfSet = this.phase === 'work' && this.rep > 0;
    this.sum.stops = [...(this.sum.stops || []), kind];
    if (kind === 'quit') { this.sum.ended = 'stopped'; this.phase = 'end'; return; }
    let answer, talk;
    for (let q = kind; q; ) {
      const grave = GRAVE.includes(q), key = this.pack.say[q] ? q : 'ask', words = grave ? this.cry : null; this.cry = null;
      this.io.show({ phase: grave ? q : 'ask', say: this.pack.say[key].text, asked: q });
      const spoken = new Promise((ok) => { this.spoken = ok; }); // the answer may also be said out loud
      this.io.overhear?.((text) => this.onTalk(text));
      this.acked = false;
      talk = this.io.say(key).catch(() => {});
      answer = await Promise.race([this.io.choose(q, grave ? null : 25000, words), spoken]);
      if (answer === 'misheard' && words && this.handling === q) return this.misheard(talk);
      if (answer === 'hurt') { this.grave('pain'); answer = 'finish'; }
      q = answer === 'again' ? (this.handling = 'sure') : this.cry && this.handling !== q ? this.handling : null; // a bare "no" gets one more question, and words get a page with a way back
    }
    if (!GRAVE.includes(this.handling) && answer !== 'continue') await Promise.race([this.hearing ?? null, this.io.wait(1500)]); // the last words may still be on their way, and they may be "it hurts"
    this.spoken = null; this.io.overhear?.(null);
    await Promise.race([talk, this.io.wait(50)]);
    if (!GRAVE.includes(kind) && !GRAVE.includes(this.handling) && (answer === 'continue' || answer === 'rest') && !(kind === 'spent' && this.told.spent > 1)) {
      this.handling = null; this.halfSet = false;
      this.guard.back();
      this.caller.move('easier');
      this.sum.easier++;
      if (kind === 'spent') { const from = this.target; this.target = easeOff(from); this.ledger.add('eased', { from, to: this.target }); }
      if (answer === 'rest' && this.phase !== 'rests') { this.back = this.back ?? this.phase; this.phase = 'breather'; }
      return; // the same phase carries on from the same rep
    }
    const grave = GRAVE.find((g) => g === this.handling) ?? GRAVE.find((g) => g === kind);
    this.sum.ended = grave ? grave : kind === 'spent' ? 'spent' : answer === null && !this.acked ? 'no-reply' : 'stopped';
    this.phase = 'end';
  }

  /** Only a tap can say that all is well and the phone understood a wrong word. The workout goes on. After the second wrong word the phone stops listening between two answers. */
  async misheard(talk) {
    this.spoken = null; this.io.overhear?.(null); this.io.hush();
    await Promise.race([talk, this.io.wait(50)]);
    this.sum.stops[this.sum.stops.length - 1] = 'misheard';
    this.handling = null; this.halfSet = false; this.deafBetween = (this.wrong = (this.wrong ?? 0) + 1) > 1; // once is an accident. Twice, and something in this room keeps talking
    this.guard.back();
  }

  /** What Prism makes of it, as one of our own kinds. 'maybe' when it thinks of danger but is not sure, null when it is not sure of something else, undefined when nobody answers. */
  async prism(text, expected) {
    const m = await this.io.meaning(text, expected).catch(() => null);
    if (!m) return doubtful(text) ? 'maybe' : undefined;
    const danger = ['pain', 'despair'].includes(m.meaning);
    if (m.confidence < (danger ? 0.5 : 0.6)) return danger || m.meaning === 'stop' || doubtful(text) ? 'maybe' : null;
    this.io.show({ prism: m.meaning });
    return FROM_PRISM[m.meaning] ?? m.meaning;
  }

  /** Something said while resting, or in answer to a question. It listens then too. What an answer means is written in guard.js. */
  async onTalk(text) {
    if (this.over || !text) return;
    this.io.show({ saaras: text });
    if (heavy(text)) return this.grave('heavy', text);
    const own = wish(text), chant = [this.pack.answer.text, this.pack.refrain.text];
    if (!own && chant.some((l) => isChant(text, l)) && !leftOver(text, chant)) return; // the chant, just for fun
    const sure = own === 'pain' || own === 'stop' || (own && !strange(text));
    const also = sure ? null : await this.prism(text, ''); // words we do not know: Prism reads them too, and the careful meaning wins
    if (this.over) return;
    if (also === 'despair') return this.grave('heavy', text);
    if (own === 'pain' || also === 'pain') return this.grave('pain', text);
    if (also === 'maybe') { if (!this.handling) this.interrupt('ask'); return; } // perhaps danger: it asks, and an open question stays open
    if (this.handling) {
      const to = reply(this.handling, this.handling === 'sure' && own === 'yes' ? glad(text) : own, also);
      if (to === 'hurt') return this.grave('pain', text);
      if (to === 'heard') this.acked = true; else if (to) this.spoken?.(to);
      return;
    }
    const w = careful(own, also);
    if (w === 'stop') return this.interrupt('stop');
    if (w === 'cant') return this.interrupt('ask');
    if (this.phase !== 'rests') return;
    if (!w && !also && !this.told.unclear) { this.told.unclear = true; return this.interrupt('ask'); } // nobody understood it, so we ask
    if (w === 'rest' || w === 'no') this.moreRest();
    if (w === 'less' || w === 'more') { this.feel(w); this.io.say(w === 'less' ? 'easier' : 'harder'); }
    if (w === 'why') this.io.show({ asksWhy: true });
  }

  /** Pain, or something heavier. It ends the workout, also while another question is still open. */
  grave(kind, words = null) {
    if (this.over || this.handling === kind || this.handling === 'heavy') return;
    this.cry = words; // shown on the page, so that a wrong word can be seen
    if (!this.handling) return this.interrupt(kind);
    this.handling = kind; this.spoken?.('finish');
    if (!words) this.io.show({ phase: kind, say: this.pack.say[kind]?.text }); this.io.say(kind);
  }

  /** Said between two answers: while the caller speaks, or in a pause. */
  async onAside(text) {
    if (this.over || !text) return;
    const lines = [...(this.lately ?? []), this.pack.answer.text];
    if (lines.some((l) => isChant(text, l)) && !leftOver(text, lines)) { // only the caller's own voice from the loudspeaker
      this.echoes = (this.echoes ?? 0) + 1;
      if (this.echoes === 3) this.io.overhear?.((x) => this.onAside(x)); // it keeps hearing itself, so from now on it listens only in the pauses
      return;
    }
    return this.onWords({ text }, this.pack.answer.text, 'aside');
  }

  /** Runs when Saaras has written down an answer. It can be seconds late, so it never blocks. */
  async onWords(w, expected, kind, a = {}) {
    if (this.over || !w?.text) return;
    const near = [a.call ?? '', ...(this.lately ?? [])], read = readWords(w.text, expected, near.join(' '));
    this.io.show({ saaras: w.text, saarasMs: w.waitMs });
    if (heavy(w.text)) { this.takeBack(a); return this.grave('heavy', w.text); }
    if (read === 'pain') { this.takeBack(a); return this.grave('pain', w.text); }
    if (read === 'stop') { this.takeBack(a); return this.interrupt('stop'); }
    if (kind === 'rep') { this.sum.writtenBySaaras++; if (isChant(w.text, expected)) this.sum.heardBySaaras++; }
    if (read === 'chant') this.strange = 0;
    if (read !== 'unsure' || (this.phase === 'rests' && kind === 'line' && isChant(w.text, expected))) return;
    const rest = leftOver(w.text, [expected, ...near]) || (isChant(w.text, expected) ? '' : w.text), own = rest && this.phase !== 'rests' ? wish(rest) ?? wish(newWords(w.text, [expected, ...near])) : null;
    if (['cant', 'rest', 'stop'].includes(own) && !this.handling) { // "I can't any more" in the middle of a set. It stops first, and thinks then
      this.interrupt('stop');
      const worse = strange(rest) ? await this.prism(w.text, expected) : null;
      if (worse === 'pain' || worse === 'despair') { this.takeBack(a); this.grave(worse === 'pain' ? 'pain' : 'heavy', w.text); }
      return;
    }
    if (kind === 'aside' && !own && !this.mayAsk()) { // a television may talk for the whole workout. Clear words like "stop" always work
      if (!this.told.loud) { this.told.loud = true; this.tellSoon('loud'); }
      return;
    }
    const m = ['less', 'more', 'yes', 'go', 'fine', 'why'].includes(own) && !strange(rest) ? own : await this.prism(w.text, expected); // plain words need nobody else
    if (this.over) return;
    if (m === 'maybe') return this.interrupt('ask');
    if (m == null && this.phase === 'rests' && kind === 'line' && wish(w.text)) return; // meant() has understood it
    if (m == null && own !== 'less') { // nobody could say what it means, neither we nor Prism
      const aside = kind === 'aside', most = this.pack.answer.syl + 3, whole = rest.split(' ').length >= 3 || beats(rest) >= most || newWords(w.text, [expected, ...near]).split(' ').length >= 4; // a whole sentence in place of one shout is no slip of the tongue. Tamil says it in two words
      if ((aside || kind === 'line') && (!whole || this.odd[kind])) return; // a television may talk for a long time, and a long line is easily misheard, so it asks about each once
      if (whole) this.odd[kind] = true;
      if ((this.strange = (this.strange ?? 0) + (whole ? 3 : 1)) >= 3) { this.strange = 0; this.interrupt('ask'); }
      return;
    }
    if (m === 'despair') { this.takeBack(a); return this.grave('heavy', w.text); }
    if (m === 'pain') { this.takeBack(a); return this.grave('pain', w.text); }
    if (m === 'stop') { this.takeBack(a); return this.interrupt('stop'); }
    if (m === 'less' || own === 'less') { this.caller.move('easier'); this.sum.easier++; this.sayEasier = true; this.tooMuch(); }
  }
  /** Six questions to Prism about words that belong to nobody, and then one more every half minute. */
  mayAsk() {
    const now = this.io.now(), b = this.spare ??= { n: 6, at: now };
    b.n = Math.min(6, b.n + (now - b.at) / 30000); b.at = now;
    if (b.n < 1) return false;
    b.n--; return true;
  }
  /** "Too much", said during a set. At most two more, and the next set gets smaller as well. */
  tooMuch() {
    if (this.phase === 'work' || this.phase === 'breath') this.eased = true; else if (this.phase === 'rests') this.feel('less');
    if (this.phase !== 'work' || this.target <= this.rep + 2) return;
    this.target = this.rep + 2;
    this.io.show({ target: this.target });
  }

  /** A cry to stop is not a rep, even if it came while rising. */
  takeBack(a) {
    if (a.counted) { a.counted = false; this.sum.reps--; this.good--; if (!this.hasMotion) this.sum.voiceOnly--; }
    a.noRep = true;
  }

  // ---------- helpers ----------
  async listen(opts, call = '') {
    const a = await this.do(this.io.listen({ ...opts, lag: this.lag }));
    a.call = call;
    a.delayMs = a.heard ? Math.max(0, a.delayMs - this.lag) : null;
    this.hearing = a.words?.then((w) => this.onWords(w, opts.line.text, opts.kind, a));
    return a;
  }
  /** Says a line and shows it. An `extra` line is only spoken if its voice clip exists. */
  async tell(key, extra = false, shown = false) {
    const line = this.pack.say[key];
    if (!line) return;
    this.aloud(line.text);
    if (!shown) this.io.show({ note: line.text });
    if (!extra || this.io.has?.(key)) await this.do(this.io.say(key));
    else if (key !== 'guess') await this.do(this.io.wait(900));
    this.io.show({ note: '' });
  }
  /** A short word that must not break the beat: shown, and spoken only if there is a clip. */
  tellSoon(key) { if (this.pack.say[key]) this.io.show({ note: this.pack.say[key].text }); }
  async react(change, why) {
    if (change === 'hold' && !this.sayEasier) return;
    if (change === 'easier') this.sum.easier++;
    if (change === 'harder') this.sum.harder++;
    const say = this.sayEasier ? 'easier' : change;
    this.ledger.add('pace', { way: say, why: this.sayEasier ? 'asked' : why, syl: this.caller.rung });
    this.sayEasier = false;
    if (!this.told[say]) { this.told[say] = true; await this.tell(say); }
  }
  pick(lines) {
    const least = Math.min(...lines.map((l) => this.used.get(l.text) ?? 0));
    const free = lines.filter((x) => (this.used.get(x.text) ?? 0) === least);
    const l = free[Math.floor(this.random() * free.length)]; // so no two days sound the same
    this.used.set(l.text, least + 1);
    return l;
  }
  lineNear(syl) {
    const far = (l) => Math.abs(l.syl - syl), gap = Math.min(...this.pack.ladder.map(far));
    const own = this.pack.ladder.filter((l) => l.own && l.syl <= syl + 2 && !this.used.has(l.text));
    if (own.length) { const best = Math.min(...own.map(far)); return this.pick(own.filter((l) => far(l) === best)); } // your own words come before everything
    const unheard = this.pack.ladder.filter((l) => l.fresh && far(l) <= gap + 2 && !this.used.has(l.text));
    return this.pick(unheard.length ? unheard : this.pack.ladder.filter((l) => far(l) === gap)); // today's new lines first
  }
}
