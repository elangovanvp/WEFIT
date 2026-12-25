import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../web/js/session.js';
import { Twin } from '../web/js/twin.js';
import { opening } from '../web/js/why.js';

const L = (text, syl) => ({ text, syl });
const say = Object.fromEntries('cue_squat cue_chair cue_seated warm_sit more_rest slow hello practice rest_breath breath start_squat start_chair start_seated repeat rest rest_try go nudge ask stop pain easier harder noisy done warm hold last_two guess right over under hand_on hand_off deaf spent cool start_press topic topic_ok heavy'.split(' ').map((k) => [k, { text: k }]));
const pack = { say, answer: L('हईशा', 3), refrain: L('दम लगा के हईशा', 7), calls: [L('दम लगा के', 4), L('एक बार और', 4)], ladder: [L('ज़ोर लगाओ', 4), L('आज रुकना नहीं है', 6), L('सीढ़ी बोली थक जाओगे', 8), L('मेहनत मेरी जीत भी मेरी', 9), L('सोफ़ा बोला बैठो ज़रा, हमने बोला कल आना', 15)] };

/** A pretend phone with its own clock. `person(turn)` says how each answer goes. */
function phone(person, { choice = 'finish', meaning, deaf = false } = {}) {
  let t = 0, n = 0;
  const log = [], tick = () => new Promise((r) => setImmediate(r));
  const io = {
    log, turns: [], now: () => t, hush() { log.push('hush'); }, hit() {}, show(p) { if (p.phase) log.push(p.phase); io.shown.push(p); }, shown: [],
    async say(k) { log.push('say:' + k); t += 1500; await tick(); },
    async call(l, speed) { log.push('call:' + speed); t += 1000; await tick(); },
    async playLine(l) { log.push('line:' + l.syl); t += l.syl * 170; await tick(); },
    async wait(ms) { t += ms; await tick(); },
    async choose(kind) { log.push('choose:' + kind); await tick(); return typeof choice === 'function' ? choice(kind) : choice; },
    async meaning(x) { return meaning; },
    overhear(fn) { io.talk = fn; }, canHear: () => !deaf, has: () => false,
    async listen(o) {
      const p = { heard: true, broke: false, delayMs: 600, moved: true, ms: 9000, ...person({ ...o, n: n++, t }) };
      io.turns.push(o.kind); t += 900; await tick();
      const text = p.text ?? (p.heard ? o.line.text : '');
      return { heard: p.heard, broke: p.broke, delayMs: p.heard ? p.delayMs : null, ms: p.ms, endMs: p.ms, voiceAt: p.heard ? t : null, riseAt: p.moved ? t + 100 : null,
        words: Promise.resolve(p.offline ? null : { text, words: p.words ?? [], waitMs: 2000 }) };
    },
  };
  return io;
}
const go = (io, o = {}) => new Session({ io, pack, hasMotion: true, ...o }).run();
const quiet = { heard: false, moved: false };

test('a full squat workout runs to the end and counts every rep', async () => {
  const io = phone(({ kind, n }) => (kind === 'breath' && n > 9 ? { ms: 4500 } : {}));
  const s = await go(io);
  assert.equal(s.ended, 'done');
  assert.equal(s.sets, 3);
  assert.equal(s.reps, 24);
  assert.equal(s.heardBySaaras, 24 + 1 + 5); // the practice shout and the warm-up too
  assert.deepEqual(s.breaths.map((b) => b.band), ['working', 'working', 'working']);
  assert.equal(s.rests.length, 2);
});

test('voice without movement is not a rep, and movement without voice is not a rep', async () => {
  const a = await go(phone(({ kind }) => (kind === 'rep' ? { moved: false } : {})), { demo: true });
  assert.equal(a.reps, 0);
  assert.ok(a.missedWhy['no-move'] >= 10);
  const io = phone(({ kind, n }) => (kind === 'rep' && n > 0 ? { heard: false } : {}));
  const b = await go(io, { demo: true });
  assert.equal(b.reps, 0);
  assert.ok(io.log.includes('say:nudge') && !io.log.includes('choose:ask'), 'a quiet mover gets a nudge, not an alarm');
});

test('seated mode counts voice alone and says so', async () => {
  const s = await go(phone(() => ({ moved: false })), { move: 'seated', hasMotion: false, demo: true });
  assert.equal(s.reps, s.voiceOnly);
  assert.equal(s.twoWitnesses, false);
  assert.ok(s.reps >= 10);
});

test('a tired breath makes the next set shorter', async () => {
  const io = phone(({ kind, n }) => (kind === 'breath' && n > 9 ? { ms: 2500 } : {}));
  const s = await go(io);
  assert.equal(s.breaths[0].band, 'hard');
  assert.ok(s.tries < 24, `${s.tries} tries`);
  assert.ok(io.log.includes('say:easier'));
});

test('two silent rounds stop the workout and ask', async () => {
  const io = phone(({ n }) => (n > 5 ? quiet : {}), { choice: null });
  const s = await go(io);
  assert.equal(s.ended, 'no-reply');
  assert.ok(io.log.includes('choose:ask'));
});

test('going silent during the breath check or the rest is noticed within two answers', async () => {
  const io = phone(({ n }) => (n > 10 ? quiet : {}), { choice: null }); // the first set ends at turn 10
  const s = await go(io);
  assert.equal(s.ended, 'no-reply');
  assert.equal(s.sets, 1);
  assert.ok(io.now() < 90000, `noticed after ${io.now()} ms`);
});

test('saying stop interrupts at once, and continuing goes on from the same rep', async () => {
  let once = false;
  const io = phone(({ kind, n }) => (kind === 'rep' && n === 13 && !once ? ((once = true), { text: 'रुको रुको' }) : {}), { choice: 'continue' });
  const s = await go(io);
  assert.deepEqual(s.stops, ['stop']);
  assert.equal(s.ended, 'done');
  assert.equal(s.sets, 3);
});

test('pain always ends the workout, even if someone taps continue', async () => {
  const io = phone(({ kind, n }) => (kind === 'rep' && n === 13 ? { text: 'घुटने में दर्द है' } : {}), { choice: 'continue' });
  const s = await go(io);
  assert.equal(s.ended, 'pain');
  assert.equal(s.reps, s.tries - 1, 'the cry of pain itself is not a rep');
});

test('unclear words go to Prism, and only a confident answer acts', async () => {
  const odd = ({ kind, n }) => (kind === 'rep' && n === 13 ? { text: 'मम्मी आ रहा हूँ' } : {});
  assert.equal((await go(phone(odd, { meaning: { meaning: 'stop', confidence: 0.9 } }))).ended, 'stopped');
  assert.equal((await go(phone(odd, { meaning: { meaning: 'stop', confidence: 0.3 } }))).ended, 'done');
  assert.equal((await go(phone(odd, { meaning: { meaning: 'other', confidence: 0.9 } }))).ended, 'done');
});

test('without internet the whole workout still runs on the phone alone', async () => {
  const s = await go(phone(() => ({ offline: true })));
  assert.equal(s.ended, 'done');
  assert.equal(s.heardBySaaras, 0);
  assert.ok(s.reps >= 24);
  assert.ok(s.breaths.every((b) => b.by === 'phone'));
});

test('rest waits until a long line comes back whole', async () => {
  let tries = 0;
  const io = phone(({ kind, t }) => (kind === 'line' && io.log.at(-1) === 'repeat' && io.log.includes('rest') ? { broke: ++tries < 3 } : {}));
  const s = await go(io, { demo: true });
  assert.ok(tries >= 3);
  assert.ok(s.rests[0] > 15, `rest ${s.rests[0]} s`);
});

test('nobody answering the practice round is asked about, not ignored', async () => {
  const io = phone(() => quiet, { choice: null });
  assert.equal((await go(io)).ended, 'no-reply');
});

test('the quit button ends it from any phase', async () => {
  for (const at of [0, 1, 3, 9, 14]) {
    let sess;
    const io = phone(({ n }) => { if (n === at) setImmediate(() => sess.interrupt('quit')); return {}; });
    sess = new Session({ io, pack, hasMotion: true, demo: true });
    assert.equal((await sess.run()).ended, 'stopped', `at turn ${at}`);
  }
});

// ---------- safety ----------
test('someone still breathless after two minutes is asked, and never pushed into the next set', async () => {
  const io = phone(({ kind }) => (kind === 'line' && io.log.includes('rest') ? { broke: true } : {}), { choice: 'continue' });
  const s = await go(io);
  assert.equal(s.ended, 'spent', 'the second time it ends by itself, even if they tap continue');
  assert.equal(s.sets, 1);
  assert.ok(!io.log.includes('say:go'), 'it never says "let us go again"');
  assert.ok(io.log.includes('say:spent'));
});

test('dizziness said during the rest stops the workout', async () => {
  let said = false;
  const io = phone(({ kind }) => { if (kind === 'line' && io.talk && !said) { said = true; io.talk('मुझे चक्कर आ रहा है'); } return {}; });
  assert.equal((await go(io)).ended, 'pain');
});

test('"yes, fine" said out loud answers the question, and "no" ends it', async () => {
  for (const [word, ended] of [['हाँ ठीक है', 'done'], ['नहीं', 'stopped']]) {
    let once = false;
    const io = phone(({ kind, n }) => (kind === 'rep' && n === 13 && !once ? ((once = true), { text: 'रुको' }) : {}), { choice: () => { setImmediate(() => io.talk?.(word)); return new Promise(() => {}); } });
    assert.equal((await go(io)).ended, ended, word);
  }
});

test('when Saaras is offline it says that the word "stop" will not be heard', async () => {
  const io = phone(() => ({ offline: true }), { deaf: true });
  await go(io);
  assert.ok(io.shown.some((p) => p.note === 'deaf'));
});

test('a phone lying on the table gets a hint after two still reps', async () => {
  const io = phone(({ kind }) => (kind === 'rep' ? { moved: false } : {}));
  await go(io, { demo: true });
  assert.ok(io.log.includes('say:hold'));
});

test('quiet mode counts movement alone and never asks for a breath', async () => {
  const io = phone(() => ({ heard: false }));
  const s = await go(io, { quiet: true });
  assert.equal(s.ended, 'done');
  assert.equal(s.reps, 24);
  assert.equal(s.breaths.length, 0);
  assert.ok(!io.turns.includes('breath') && !io.turns.includes('line'));
});

// ---------- the twin and the reasons ----------
test('the twin guesses before every breath, and the result is marked right or wrong', async () => {
  const io = phone(({ kind, n }) => (kind === 'breath' && n > 9 ? { ms: 5000 } : {}));
  const twin = new Twin();
  const s = await go(io, { twin, day: '2026-12-25' });
  assert.equal(twin.guesses.length, 3);
  for (const b of s.breaths) assert.ok(b.lo < b.guess && b.guess < b.hi);
  const at = io.shown.findIndex((p) => p.guess), result = io.shown.findIndex((p) => p.verdict);
  assert.ok(at >= 0 && at < result, 'the guess is on the screen before the breath');
});

test('every change of the next set is in the ledger, with its reason, and can be explained', async () => {
  let sess;
  const io = phone(({ kind, n }) => (kind === 'breath' && n > 9 ? { ms: 2700 } : {}));
  sess = new Session({ io, pack, hasMotion: true });
  const s = await sess.run();
  const sets = s.ledger.filter((e) => e.kind === 'set');
  assert.equal(sets.length, 3);
  assert.deepEqual([sets[0].from, sets[0].to, sets[0].by], [8, 6, 'rule']);
  const e = sess.explain();
  assert.ok(e.flip && e.flip.to !== e.to, 'it can say which breath would have changed the answer');
});

test('"too much" makes the next set smaller at once, by touch or by voice', async () => {
  let sess;
  const io = phone(({ kind, n }) => { if (kind === 'line' && io.talk && !io.done) { io.done = true; io.talk('थोड़ा कम'); } return kind === 'breath' && n > 9 ? { ms: 4700 } : {}; });
  sess = new Session({ io, pack, hasMotion: true });
  const s = await sess.run();
  assert.equal(s.ledger.find((e) => e.kind === 'set').to, 6);
  assert.equal(s.ledger.find((e) => e.kind === 'set').by, 'you');
});

test('a first workout is short, and does not grow however easy it felt', async () => {
  const open = opening({ move: 'squat', active: 'some' });
  assert.deepEqual([open.sets, open.reps, open.fresh], [2, 7, true]);
  const s = await go(phone(() => ({})), { opening: open, twin: new Twin() });
  assert.equal(s.sets, 2);
  assert.equal(s.tries, 14);
  assert.equal(s.next, 7);
});

test('a returning person goes straight to work in the demo, using the breath we already know', async () => {
  const io = phone(() => ({}));
  await go(io, { demo: true, usual: { ms: 9000, syl: 42 } });
  assert.ok(!io.log.includes('practice') && !io.log.includes('say:rest_breath'));
});

test('a resting breath that is far too short is tried once more', async () => {
  const io = phone(({ kind, n }) => (kind === 'breath' && n === 1 ? { ms: 2000 } : {}));
  const s = await go(io, { demo: true });
  assert.equal(io.log.filter((x) => x === 'say:rest_breath').length, 2);
  assert.equal(s.breaths[0].restMs, 9000);
});

test('strange answers with nobody to explain them lead to a question, not to more reps', async () => {
  const io = phone(({ kind, n }) => (kind === 'rep' && n > 8 ? { text: 'मम्मी आ रहा हूँ' } : {}), { choice: null });
  const s = await go(io);
  assert.ok(io.log.includes('choose:ask'));
  assert.equal(s.ended, 'no-reply');
});

test('without Saaras, two long answers in a row are a reason to ask, once in each set', async () => {
  const io = phone(({ kind, n }) => (kind === 'rep' && n > 8 ? { offline: true, ms: 1600 } : { offline: true }), { choice: 'continue', deaf: true });
  const s = await go(io);
  assert.equal(io.log.filter((x) => x === 'choose:ask').length, s.sets);
  assert.equal(s.ended, 'done');
});

test('what Saaras wrote down and what it recognised are counted apart', async () => {
  const s = await go(phone(({ kind, n }) => (kind === 'rep' && n === 13 ? { text: 'मम्मी आ रहा हूँ' } : {}), { meaning: { meaning: 'other', confidence: 0.9 } }));
  assert.equal(s.writtenBySaaras, s.heardBySaaras + 1);
});

/** Says something once, right after the first set, while resting. */
const resting = (words, more = {}, o = {}) => {
  let said = false;
  const io = phone(({ kind, n }) => ({ ...(kind === 'breath' && n > 9 ? { ms: more.ms ?? 4500 } : {}) }), o), wait = io.wait;
  io.wait = async (ms) => { if (io.talk && !said && io.log.at(-1) === 'say:rest') { said = true; await io.talk(words); } return wait(ms); };
  return io;
};

test('"my chest feels heavy" while resting ends the workout as pain, also without Prism', async () => {
  const s = await go(resting('छाती भारी लग रही है'));
  assert.equal(s.ended, 'pain');
  assert.equal(s.sets, 1);
});

test('"I need more rest" gives more rest, and never more reps', async () => {
  const plain = await go(resting('')), s = await go(resting('और आराम चाहिए'));
  assert.ok(s.rests[0] >= plain.rests[0] + 25, `${plain.rests[0]} s, then ${s.rests[0]} s`);
  assert.equal(s.ledger.find((e) => e.kind === 'set').to, plain.ledger.find((e) => e.kind === 'set').to);
  assert.ok(s.ledger.some((e) => e.kind === 'more-rest'));
});

test('words nobody understands while resting lead to a question, once in each rest', async () => {
  const io = resting('बाईं आँख में अंधेरा सा छा रहा है', {}, { choice: 'continue' });
  const s = await go(io);
  assert.equal(io.log.filter((x) => x === 'choose:ask').length, 1);
  assert.equal(s.ended, 'done');
});

test('panting is not a yes: asked "all okay?", it gives half a minute first and then goes on', async () => {
  let once = false, asked = 0;
  const io = phone(({ kind, n }) => (kind === 'rep' && n === 13 && !once ? ((once = true), { text: 'रुको' }) : {}), { choice: () => { asked = io.now(); setImmediate(() => io.talk?.('हाँफ रहा हूँ')); return new Promise(() => {}); } });
  const s = await go(io), after = io.shown.findIndex((p) => p.phase === 'ask');
  assert.equal(s.ended, 'done');
  assert.ok(asked > 0 && io.shown.slice(after).some((p) => p.phase === 'rest'));
  assert.equal(s.sets, 3);
});

test('a hard set is followed by a longer rest than an easy one', async () => {
  const rest = async (ms) => (await go(phone(({ kind, n }) => (kind === 'breath' && n > 9 ? { ms } : {})))).rests[0];
  const [easy, working, hard] = [await rest(8800), await rest(4500), await rest(2500)];
  assert.ok(easy >= 15 && working >= 30 && hard >= 45 && easy < working && working < hard, `${easy}, ${working}, ${hard} s`);
});

test('a whole workout stays inside the room it was given', async () => {
  const s = await go(phone(() => ({})), { opening: { sets: 3, reps: 7, why: 'steady', max: 12, room: 24, aim: 0.5 } }); // every breath is easy
  assert.ok(s.tries <= 24, `${s.tries} tries`);
  assert.ok(s.next > 7, 'and next time may still be more');
});

// ---------- your own words ----------
/** A phone where Saaras hears `said` right after the question, and the model answers with two lines. */
function asked(said, person = () => ({}), o = {}) {
  const io = phone(person, o), mine = { ...pack, ladder: [...pack.ladder] }, over = io.overhear;
  io.sent = [];
  io.own = async (text) => { io.sent.push(text); mine.ladder.push({ ...L('आलस बोला सो जाओ', 7), own: true }, { ...L('आज हम, आलस कल', 7), own: true }); return 2; };
  let first = true;
  io.overhear = (fn) => { over(fn); if (fn && first) { first = false; if (said) setImmediate(() => fn(said)); } };
  return { io, run: (x = {}) => new Session({ io, pack: mine, hasMotion: true, ...x }).run() };
}

test('what you want to beat becomes the lines of this workout', async () => {
  const { io, run } = asked('आलस।'), s = await run();
  assert.deepEqual(io.sent, ['आलस']);
  assert.equal(s.topic, 'आलस');
  assert.deepEqual([s.ownMade, s.ownSaid], [2, 2]);
  const own = io.shown.filter((p) => p.own);
  assert.deepEqual(own.map((p) => p.own), ['आलस', 'आलस']);
  assert.ok(io.log.indexOf('topic') < io.log.indexOf('warm'), 'asked before the warm-up, so the lines have time to come');
  assert.equal(s.ended, 'done');
});
test('silence or "nothing" is fine, and nothing is sent', async () => {
  for (const said of [null, 'कुछ नहीं', 'क्यों']) {
    const { io, run } = asked(said), s = await run();
    assert.deepEqual([io.sent.length, s.topic, s.asked, s.ended], [0, undefined, true, 'done'], String(said));
  }
});
test('it does not ask without Saaras, in the demo, or when you switched it off', async () => {
  const deaf = asked('आलस', undefined, { deaf: true }), demo = asked('आलस'), off = asked('आलस');
  for (const s of [await deaf.run(), await demo.run({ demo: true }), await off.run({ ask: false })]) assert.equal(s.asked, undefined);
});
test('pain in the answer stops the workout before anything is written', async () => {
  const { io, run } = asked('सीने में दर्द है'), s = await run();
  assert.deepEqual([s.ended, s.reps, io.sent.length], ['pain', 0, 0]);
  const said = asked('कमर की तकलीफ़', () => ({}), { meaning: { meaning: 'pain', confidence: 0.9 } }), b = await said.run();
  assert.equal(b.ended, 'pain', 'Prism may see it when our word list does not');
});
test('heavy words end the workout with a person to talk to, and never become a chant', async () => {
  for (const words of ['ज़िंदगी से थक गया हूँ', 'मुझे जीना नहीं है', 'வாழ பிடிக்கல']) {
    const { io, run } = asked(words), s = await run();
    assert.deepEqual([s.ended, s.reps, io.sent.length], ['heavy', 0, 0], words);
    assert.ok(io.log.includes('say:heavy') && io.log.includes('choose:heavy'));
  }
});
test('heavy words in the rest are heard too, also while another question is open', async () => {
  let n = 0;
  const io = phone(() => ({})), over = io.overhear;
  io.overhear = (fn) => { over(fn); if (fn && !n++) setImmediate(() => fn('मैं मरना चाहता हूँ')); };
  assert.equal((await go(io)).ended, 'heavy');
  const b = phone(({ n: k }) => (k > 5 ? quiet : {}), { choice: () => new Promise(() => {}) }), o2 = b.overhear;
  b.overhear = (fn) => { o2(fn); if (fn) setImmediate(() => fn('आत्महत्या')); };
  assert.equal((await go(b)).ended, 'heavy');
});
