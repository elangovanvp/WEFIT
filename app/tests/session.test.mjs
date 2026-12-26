import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../web/js/session.js';
import { Twin } from '../web/js/twin.js';
import { opening } from '../web/js/why.js';

const L = (text, syl) => ({ text, syl });
const say = Object.fromEntries('start_split other_leg cue_split cue_squat cue_chair cue_seated warm_sit more_rest slow hello practice rest_breath breath start_squat start_chair start_seated repeat rest rest_try go nudge ask stop pain easier harder noisy done warm hold last_two guess right over under hand_on hand_off deaf spent cool start_press topic topic_ok heavy'.split(' ').map((k) => [k, { text: k }]));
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
  assert.equal(a.missedWhy['no-move'], 3);
  assert.equal(a.ended, 'stopped', 'a voice without any movement may be a television: after three rounds it asks');
  const io = phone(({ kind, n }) => (kind === 'rep' && n > 0 ? { heard: false } : {}));
  const b = await go(io, { demo: true });
  assert.equal(b.reps, 0);
  assert.ok(io.log.includes('say:nudge') && !io.log.includes('choose:ask'), 'a quiet mover gets a nudge, not an alarm');
});

test('the twin gets exactly the time that passed, not more', async () => {
  const io = phone(() => ({})), twin = new Twin(), real = twin.rested.bind(twin), did = twin.did.bind(twin); twin.begin({ move: 'squat' });
  let at = null, rests = 0; twin.did = (n) => { at = io.now(); did(n); };
  twin.rested = (ms) => { assert.equal(ms, io.now() - at, 'since the last rep, or since it was told the last time'); at = io.now(); rests += ms; real(ms); };
  const s = await go(io, { twin }); assert.equal(s.ended, 'done'); assert.ok(rests > 60000, `${rests}`);
});
test('three reps a set are a whole workout, on a sore day too', async () => {
  const past = [5, 3].map((d) => ({ day: `2027-01-0${8 - d}`, move: 'chair', sets: 2, start: 3, next: 3, tries: 6, reps: 6, ended: 'done', legs: 'sore', breaths: [{ share: 0.32 }] })), twin = new Twin(); twin.begin({ move: 'chair' });
  const plan = opening({ move: 'chair', past, sore: true, twin, now: new Date('2027-01-08T12:00').getTime() }); assert.ok(plan.reps <= 3 && plan.max <= 3, JSON.stringify(plan));
  const s = await go(phone(() => ({})), { move: 'chair', twin, opening: plan }); assert.equal(s.ended, 'done'); assert.ok(s.reps > 0 && s.reps <= plan.sets * 3, `${s.reps}`);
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

test('unclear words go to Prism. Only a clear answer decides, and a doubt about danger leads to a question', async () => {
  const odd = ({ kind, n }) => (kind === 'rep' && n === 13 ? { text: 'मम्मी आ रहा हूँ' } : {});
  assert.equal((await go(phone(odd, { meaning: { meaning: 'stop', confidence: 0.9 } }))).ended, 'stopped');
  assert.equal((await go(phone(odd, { meaning: { meaning: 'other', confidence: 0.9 } }))).ended, 'done');
  for (const meaning of [{ meaning: 'pain', confidence: 0.2 }, { meaning: 'despair', confidence: 0.4 }, { meaning: 'stop', confidence: 0.3 }, { meaning: 'other', confidence: 0.4 }, undefined]) {
    const io = phone(odd, { meaning, choice: 'continue' }), s = await go(io);
    assert.ok(io.log.includes('choose:ask'), `${meaning?.meaning} ${meaning?.confidence}: it asks`);
    assert.equal(s.ended, 'done', 'and goes on when all is well');
  }
});

test('between two answers it asks about words nobody understands once, and about a possible danger every time', async () => {
  const run = async (meaning) => {
    const io = phone(({ n }) => { if ([9, 12, 15].includes(n)) io.talk?.('कुछ तो अजब सी बात हुई'); return {}; }, { meaning, choice: 'continue' });
    await go(io);
    return io.log.filter((x) => x === 'choose:ask').length;
  };
  assert.equal(await run({ meaning: 'other', confidence: 0.9 }), 0);
  assert.equal(await run(undefined), 1, 'a television may talk for a long time');
  assert.equal(await run({ meaning: 'pain', confidence: 0.3 }), 3);
});

test('a wrong "pain" has a way back, but only by a tap, and only when words did it', async () => {
  const cry = ({ kind, n }) => (kind === 'rep' && n === 13 ? { text: 'घुटने में दर्द है' } : {});
  const io = phone(cry, { choice: 'misheard' }), s = await go(io);
  assert.equal(s.ended, 'done');
  assert.deepEqual(s.stops, ['misheard']);
  const by = phone(() => ({}), { choice: (k) => (k === 'pain' ? 'misheard' : 'hurt') }), run = new Session({ io: by, pack, hasMotion: true });
  setTimeout(() => run.interrupt('stop'), 5);
  assert.equal((await run.run()).ended, 'pain', 'you said it with a button, so nothing was misheard');
});

test('pain found by Prism while another question is open ends the workout, too', async () => {
  const io = phone(() => ({})), run = new Session({ io, pack, hasMotion: true });
  io.choose = async (kind) => { io.log.push('choose:' + kind); if (kind === 'ask') run.interrupt('pain'); await new Promise((r) => setTimeout(r, 5)); return 'continue'; };
  setTimeout(() => run.interrupt('ask'), 5);
  assert.equal((await run.run()).ended, 'pain');
});

test('pain said while another question is open ends the workout', async () => {
  const io = phone(() => ({})), run = new Session({ io, pack, hasMotion: true });
  io.choose = async (kind) => { io.log.push('choose:' + kind); io.talk?.('सीने में दर्द है'); await new Promise((r) => setTimeout(r, 5)); return 'continue'; };
  setTimeout(() => run.interrupt('ask'), 5);
  assert.equal((await run.run()).ended, 'pain');
});

test('"too much" in the middle of a set: two more at most', async () => {
  const io = phone(({ kind, n }) => (kind === 'rep' && n === 8 ? { text: 'बहुत ज़्यादा है' } : {})), s = await go(io);
  const set = s.marks.findIndex((m) => m.length), first = s.marks[set];
  assert.equal(s.easier >= 1, true);
  assert.ok(first.length < s.start, `${first.length} of ${s.start}`);
});

test('almost no breath left is a hard set, not a missing one', async () => {
  const run = async (ms, words) => { const io = phone(({ kind, n }) => (kind === 'breath' && n > 2 ? { ms, words } : {})); const s = await go(io, { twin: new Twin() }); return { s, io }; };
  for (const ms of [900, 1100]) {
    const { s } = await run(ms);
    assert.ok(s.breaths.length >= 2 && s.breaths.every((b) => b.band === 'hard'), JSON.stringify(s.breaths));
    assert.ok(s.marks[1].length < s.marks[0].length && s.marks[1].length <= Math.round(s.marks[0].length * 0.7), s.marks.map((m) => m.length).join());
    assert.equal(s.ledger.filter((e) => e.kind === 'set' && e.guess != null).length, 0, 'a cough teaches the twin nothing');
  }
});

test('a breath that was not heard keeps the number, says so, and leaves the buttons on the rest page', async () => {
  let k = 0;
  const io = phone(({ kind }) => (kind === 'breath' && ++k === 2 ? { heard: false } : {})), run = new Session({ io, pack, hasMotion: true, twin: new Twin() });
  const s = await run.run(), e = s.ledger.find((x) => x.kind === 'set');
  assert.deepEqual([e.by, e.to === e.from, e.band], ['unheard', true, null]);
  assert.equal(s.marks[1].length, s.marks[0].length);
});

test('quiet mode: "30 seconds more" makes the rest longer, however early you tap', async () => {
  const io = phone(() => ({ heard: false })), run = new Session({ io, pack, hasMotion: true, quiet: true });
  let asked = false; const show = io.show; io.show = (p) => { show(p); if (p.phase === 'rest' && !asked) { asked = true; run.moreRest(); } };
  const wait = io.wait; io.wait = async (ms) => { await wait(Math.min(ms, 5000)); };
  const s = await run.run();
  assert.ok(s.rests[0] >= 74 && s.rests[1] < 52, s.rests.join());
});

test('in quiet mode the ear never opens, also not between two answers', async () => {
  const io = phone(() => ({ heard: false }));
  let opened = 0; io.overhear = (fn, over) => { if (fn && over) opened++; };
  assert.equal((await go(io, { quiet: true })).ended, 'done');
  assert.equal(opened, 0);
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

test('a line that never comes back whole leads to a question after two minutes of rest, not later', async () => {
  const at = [], io = phone(({ kind }) => (kind === 'line' && io.log.includes('rest') ? { broke: true } : {}), { choice: (k) => { at.push([k, (io.now() - io.shown.findLast((p) => p.restFrom != null).restFrom) / 1000]); return 'finish'; } });
  await runIn(io);
  assert.equal(at[0][0], 'spent');
  assert.ok(at[0][1] >= 60 && at[0][1] <= 150, `${at[0][1]} s`);
});
test('split squats: an even number of sets, and the other foot in front after each one', async () => {
  const past = Array.from({ length: 6 }, (_, i) => ({ day: new Date(Date.now() - (14 - 2 * i) * 864e5).toISOString().slice(0, 10), move: 'split', reps: 20 + i, tries: 20 + i, start: 6, next: 6, ended: 'done' }));
  assert.equal(opening({ move: 'split', past: [] }).sets, 2);
  const o = opening({ move: 'split', past });
  assert.equal(o.sets, 4);
  const io = phone(() => ({})), s = await go(io, { move: 'split', opening: o });
  assert.equal(s.sets, 4);
  assert.equal(io.log.filter((x) => x === 'say:other_leg').length, 3);
  assert.ok(io.log.includes('say:start_split') && io.log.includes('say:cue_split'));
});
test('dizziness said during the rest stops the workout', async () => {
  let said = false;
  const io = phone(({ kind }) => { if (kind === 'line' && io.talk && !said) { said = true; io.talk('मुझे चक्कर आ रहा है'); } return {}; });
  assert.equal((await go(io)).ended, 'pain');
});

test('"yes, fine" said out loud answers the question, and "no" ends it', async () => {
  for (const [word, ended] of [['हाँ चलो', 'done'], ['नहीं', 'stopped']]) {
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
  const io = phone(({ kind, n }) => { if (kind === 'line' && sess.phase === 'rests' && !io.done) { io.done = true; io.talk('थोड़ा कम'); } return kind === 'breath' && n > 9 ? { ms: 4700 } : {}; });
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
  const io = phone(person, { meaning: { meaning: 'other', confidence: 0.9 }, ...o }), mine = { ...pack, ladder: [...pack.ladder] }, over = io.overhear;
  io.sent = [];
  io.own = async (text) => { io.sent.push(text); mine.ladder.push({ ...L('आलस बोला सो जाओ', 7), own: true }, { ...L('आज हम, आलस कल', 7), own: true }); return 2; };
  let first = true;
  io.overhear = (fn, always) => { over(fn); if (fn && !always && first) { first = false; if (said) setImmediate(() => fn(said)); } };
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
test('nobody writes a joke before Prism has looked: no answer means no joke, and a late answer still counts', async () => {
  const silent = asked('मुझे सब छोड़ देना है', () => ({}), { meaning: null }), s = await silent.run();
  assert.deepEqual([silent.io.sent, s.topic, s.ended], [[], undefined, 'done'], 'Prism is away');
  for (const [meaning, sent, ended] of [[{ meaning: 'despair', confidence: 0.9 }, 0, 'heavy'], [{ meaning: 'pain', confidence: 0.9 }, 0, 'pain'], [{ meaning: 'other', confidence: 0.9 }, 1, 'done']]) {
    const late = asked('मुझे सब छोड़ देना है'); late.io.meaning = async () => { await late.io.wait(5000); return meaning; };
    const r = await late.run();
    assert.deepEqual([late.io.sent.length, r.ended], [sent, ended], `${meaning.meaning}, after five seconds`);
  }
  const sad = asked('मुझे सब छोड़ देना है', () => ({}), { meaning: { meaning: 'despair', confidence: 0.9 } });
  assert.deepEqual([(await sad.run()).ended, sad.io.sent.length], ['heavy', 0]);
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
  io.overhear = (fn, always) => { over(fn); if (fn && !always && !n++) setImmediate(() => fn('मैं मरना चाहता हूँ')); };
  assert.equal((await go(io)).ended, 'heavy');
  const b = phone(({ n: k }) => (k > 5 ? quiet : {}), { choice: (k) => (k === 'heavy' ? 'finish' : new Promise(() => {})) }), o2 = b.overhear;
  b.overhear = (fn, always) => { o2(fn); if (fn && !always) setImmediate(() => fn('आत्महत्या')); };
  assert.equal((await go(b)).ended, 'heavy');
});

// ---------- what AI reviewers found on 25 December ----------
/** Somebody whose breath never comes back, and who answers the question with `word`. */
const spentAnd = (word) => { const io = phone(({ kind }) => (kind === 'line' && io.sess?.phase === 'rests' ? { broke: true } : {}), { choice: (k) => { if (k === 'spent') setImmediate(() => io.talk?.(word)); return new Promise((ok) => setTimeout(ok, 300, null)); } }); return io; };
const runIn = async (io, o = {}) => { io.sess = new Session({ io, pack, hasMotion: true, ...o }); return io.sess.run(); };

test('"shall we stop here today?" "yes": then it stops', async () => {
  for (const word of ['हाँ', 'ஆமா', 'yes', 'நிறுத்தலாம்', 'हाँ यहीं रुकते हैं']) {
    const io = spentAnd(word), s = await runIn(io);
    assert.deepEqual([s.ended, s.sets, io.log.filter((x) => x === 'choose:spent').length], ['spent', 1, 1], word);
  }
});
test('"no, I need more rest" is one long breath, and still no reason to start the next set', async () => {
  let n = 0;
  const io = phone(({ kind }) => (kind === 'line' && io.sess.phase === 'rests' && n++ < 1 ? { text: 'नहीं, और आराम चाहिए' } : {}));
  const s = await runIn(io);
  assert.ok(s.ledger.some((e) => e.kind === 'more-rest'));
  assert.ok(s.rests[0] >= s.rests[1] + 25, `${s.rests}`);
  assert.equal(s.ended, 'done');
});
test('"that was too much" in the rest line makes the next set smaller', async () => {
  let n = 0;
  const io = phone(({ kind }) => (kind === 'line' && io.sess.phase === 'rests' && n++ < 1 ? { text: 'ज़्यादा हो गया' } : {})), s = await runIn(io), set = s.ledger.find((e) => e.kind === 'set');
  assert.equal(set.way, 'less');
});
test('"I can not" and "I am not okay" in the rest are never passed over', async () => {
  for (const [word, page] of [['எனக்கு முடியல', 'choose:ask'], ['मैं ठीक नहीं हूँ', 'choose:pain']]) {
    let n = 0;
    const io = phone(({ kind }) => (kind === 'line' && io.sess.phase === 'rests' && n++ < 1 ? { text: word } : {}));
    await runIn(io);
    assert.ok(io.log.includes(page), word);
  }
});
test('"okay" after "okay, we stopped" does not start the workout again', async () => {
  let once = false;
  const io = phone(({ kind, n }) => (kind === 'rep' && n === 13 && !once ? ((once = true), { text: 'रुको' }) : {}), { choice: () => { setImmediate(() => io.talk?.('ठीक है')); return new Promise((ok) => setTimeout(ok, 300, null)); } });
  const s = await runIn(io);
  assert.equal(s.ended, 'stopped');
  assert.equal(s.sets, 1);
});
test('words that come late, while a question is open, still count when they are about pain or worse', async () => {
  for (const [word, ended] of [['घुटने में दर्द है', 'pain'], ['मैं मरना चाहता हूँ', 'heavy']]) {
    let tell;
    const io = phone(() => ({}), { choice: (k) => { if (k === 'stop') setImmediate(() => tell({ text: word, words: [] })); return k === 'stop' ? new Promise((ok) => setTimeout(ok, 40, 'finish')) : 'finish'; } }), listen = io.listen;
    let n = 0;
    io.listen = async (o) => { const a = await listen(o); if (o.kind === 'rep' && ++n === 9) { a.words = new Promise((ok) => { tell = ok; }); setImmediate(() => io.sess.interrupt('stop')); } return a; };
    assert.equal((await runIn(io)).ended, ended, word);
  }
});
test('distress behind the chant word reaches Prism, and the workout stops', async () => {
  const io = phone(({ kind, n }) => (kind === 'rep' && n > 8 ? { text: 'हईशा मुझे कुछ अजीब लग रहा' } : {}), { meaning: { meaning: 'pain', confidence: 0.9 } }), s = await runIn(io);
  assert.equal(s.ended, 'pain');
});
test('a television with no movement in front of it is asked, not trained', async () => {
  const io = phone(({ kind, n }) => (n > 8 && kind === 'rep' ? { moved: false, text: 'और अब समाचार' } : {}), { choice: null, meaning: { meaning: 'other', confidence: 0.9 } }), s = await runIn(io);
  assert.equal(s.ended, 'no-reply');
  assert.equal(s.missedWhy['no-move'], 3);
});
test('something said while the caller speaks is heard, and the caller does not hear itself', async () => {
  const io = phone(() => ({})), call = io.call;
  let n = 0;
  io.call = async (l, v) => { if (io.sess.phase === 'work' && ++n < 3) io.talk(l.text); if (n === 5) io.talk('दर्द है'); return call(l, v); };
  const s = await runIn(io);
  assert.deepEqual([s.ended, s.reps], ['pain', 4]);
});
test('the button "something hurts" ends it as pain, also without a microphone', async () => {
  let once = false;
  const io = phone(() => (once ? {} : {}), { choice: (k) => (k === 'stop' ? 'hurt' : 'finish') }), wait = io.wait;
  io.wait = async (ms) => { if (!once && io.sess.phase === 'work' && io.sess.rep === 2) { once = true; io.sess.interrupt('stop'); } return wait(ms); };
  const s = await runIn(io, { quiet: true });
  assert.equal(s.ended, 'pain');
});
test('"too much" during a set makes this set and the next ones smaller', async () => {
  const run = (words) => { let sets = 0; const io = phone((o) => (words && o.kind === 'rep' && o.n > 5 && (sets++ % 7) === 1 ? { text: words } : {})); return go(io).then((s) => ({ s, io })); };
  const calm = (await run(null)).s;
  for (const w of ['बहुत ज़्यादा है', 'ரொம்ப கஷ்டமா இருக்கு', 'मैं थक गया हूँ']) {
    const { s } = await run(w);
    assert.ok(s.tries < calm.tries && s.next < calm.next, `${w}: ${s.tries} and ${s.next}, without it ${calm.tries} and ${calm.next}`);
    assert.equal(s.feel, 'less');
  }
});

// ---------- what the fifth round of AI reviewers found ----------
const answering = (kinds, words) => { const io = phone(({ kind, n }) => (kind === 'rep' && n === 13 ? { text: 'रसोई में दूध उबल गया' } : {}), { choice: (k) => { kinds.push(k); const w = words.shift(); if (w?.tap) return w.tap; if (w) setImmediate(() => io.talk?.(w)); return new Promise((ok) => setTimeout(ok, 200, null)); } }); return io; };
test('a bare "no" is asked once more, and only a yes to "is something wrong?" opens the red page, with a way back', async () => {
  for (const [words, pages, ended] of [[['नहीं', 'नहीं'], ['ask', 'sure'], 'done'], [['नहीं', 'ठीक है'], ['ask', 'sure'], 'done'], [['नहीं', 'हाँ', { tap: 'misheard' }], ['ask', 'sure', 'pain'], 'done'], [['नहीं', 'हाँ', { tap: 'finish' }], ['ask', 'sure', 'pain'], 'pain'], [['कोई दिक्कत नहीं'], ['ask'], 'done'], [['नहीं'], ['ask', 'sure'], 'no-reply'], [['घुटने में दर्द है', { tap: 'misheard' }], ['ask', 'pain'], 'done']]) {
    const kinds = [], io = answering(kinds, [...words]), s = await go(io);
    assert.deepEqual([kinds, s.ended], [pages, ended], JSON.stringify(words));
    if (kinds.includes('pain')) assert.ok(kinds.length > 1);
  }
});
test('"not much pain" said in the rest stops, and never makes the next set bigger', async () => {
  let once = false;
  const io = phone(({ kind }) => { if (kind === 'line' && io.talk && !once) { once = true; io.talk('ज़्यादा दर्द नहीं है'); } return {}; });
  assert.equal((await go(io)).ended, 'pain');
});
test('one misheard word does not make it deaf between your answers. The second one does', async () => {
  for (const [times, open] of [[1, true], [2, false]]) {
    let left = times; const io = phone(({ kind }) => (kind === 'rep' && left > 0 ? (left--, { text: 'घुटने में दर्द है' }) : {}), { choice: 'misheard' }), run = new Session({ io, pack, hasMotion: true });
    const over = io.overhear; let ears = 0; io.overhear = (fn, always) => { over(fn); if (always && left === 0 && run.sum?.stops?.length === times && fn) ears++; };
    const s = await run.run(); assert.equal(s.ended, 'done'); assert.equal(s.stops.length, times); assert.equal(ears > 0, open, `${times}: ${ears}`);
  }
});
test('heavy words that were misheard have a way back too', async () => {
  const io = phone(({ kind, n }) => (kind === 'rep' && n === 13 ? { text: 'मैं मरना चाहता हूँ' } : {}), { choice: 'misheard' }), s = await go(io);
  assert.equal(s.ended, 'done'); assert.deepEqual(s.stops, ['misheard']);
});
test('a loud room does not switch the second look off: it comes back after half a minute, and says so', async () => {
  let t = 0; const seen = [], io = new Proxy({ now: () => t, show: (p) => seen.push(p), meaning: async () => { seen.push('prism'); return { meaning: 'other', confidence: 0.9 }; } }, { get: (o, k) => o[k] ?? (() => {}) });
  const s = new Session({ io, pack: { ...pack, say: { ...pack.say, loud: { text: 'loud' } } }, hasMotion: true }), say = () => s.onWords({ text: 'बाहर कौन आया देखो' }, pack.answer.text, 'aside'), looks = () => seen.filter((x) => x === 'prism').length;
  for (let i = 0; i < 9; i++) await say();
  assert.equal(looks(), 6); assert.equal(seen.filter((x) => x.note === 'loud').length, 1);
  t += 31000; await say(); await say(); assert.equal(looks(), 7);
});
test('a whole strange sentence in a long line, or two long Tamil words, are asked about once', async () => {
  for (const [kind, text] of [['line', 'सब कुछ काला काला दिखता'], ['rep', 'கண்ணெல்லாம் எரியுது']]) {
    const kinds = []; let left = 2; const io = phone((o) => (o.kind === kind && o.n > 8 && left-- > 0 ? { text } : {}), { choice: (k) => { kinds.push(k); return 'continue'; } });
    await go(io); assert.ok(kinds.includes('ask'), kind);
  }
});
test('"too much" in a set leaves at most two more reps', async () => {
  const s = new Session({ io: new Proxy({}, { get: () => () => {} }), pack, hasMotion: true }); Object.assign(s, { phase: 'work', target: 9, rep: 3 }); s.tooMuch(); assert.equal(s.target, 5);
});

test('an alarm in the very moment a step ends is never lost', async () => {
  for (const kind of ['breath', 'line', 'rep']) for (const ticks of [0, 1, 2, 3, 4, 5, 6]) {
    let once = false;
    const io = phone((o) => { if (o.kind === kind && o.n > 8 && !once) { once = true; return { late: true }; } return {}; }), run = new Session({ io, pack, hasMotion: true }), listen = io.listen;
    io.listen = async (o) => { const a = await listen(o); if (once && !io.sent) { io.sent = true; (async () => { for (let i = 0; i < ticks; i++) await null; run.interrupt('pain'); })(); } return a; };
    assert.equal((await run.run()).ended, 'pain', `${kind}, ${ticks} ticks later`);
  }
});
