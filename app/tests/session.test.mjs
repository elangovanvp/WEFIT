import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../web/js/session.js';

const L = (text, syl) => ({ text, syl });
const say = Object.fromEntries('hello practice rest_breath breath start_squat start_chair start_seated repeat rest rest_try go nudge ask stop pain easier harder noisy done'.split(' ').map((k) => [k, { text: k }]));
const pack = { say, answer: L('हईशा', 3), refrain: L('दम लगा के हईशा', 7), calls: [L('दम लगा के', 4), L('एक बार और', 4)], ladder: [L('ज़ोर लगाओ', 4), L('आज रुकना नहीं है', 6), L('सीढ़ी बोली थक जाओगे', 8), L('मेहनत मेरी जीत भी मेरी', 9), L('सोफ़ा बोला बैठो ज़रा, हमने बोला कल आना', 15)] };

/** A pretend phone with its own clock. `person(turn)` says how each answer goes. */
function phone(person, { choice = 'finish', meaning } = {}) {
  let t = 0, n = 0;
  const log = [], tick = () => new Promise((r) => setImmediate(r));
  const io = {
    log, turns: [], now: () => t, hush() { log.push('hush'); }, hit() {}, show(p) { if (p.phase) log.push(p.phase); },
    async say(k) { log.push('say:' + k); t += 1500; await tick(); },
    async call(l, speed) { log.push('call:' + speed); t += 1000; await tick(); },
    async playLine(l) { log.push('line:' + l.syl); t += l.syl * 170; await tick(); },
    async wait(ms) { t += ms; await tick(); },
    async choose(kind) { log.push('choose:' + kind); await tick(); return typeof choice === 'function' ? choice(kind) : choice; },
    async meaning(x) { return meaning; },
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
  const io = phone(({ kind, n }) => (kind === 'breath' && n > 2 ? { ms: 4500 } : {}));
  const s = await go(io);
  assert.equal(s.ended, 'done');
  assert.equal(s.sets, 3);
  assert.equal(s.reps, 24);
  assert.equal(s.heardBySaaras, 24 + 1); // the practice shout too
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
  const s = await go(phone(() => ({ moved: false })), { move: 'seated', demo: true });
  assert.equal(s.reps, s.voiceOnly);
  assert.equal(s.twoWitnesses, false);
  assert.ok(s.reps >= 10);
});

test('a tired breath makes the next set shorter', async () => {
  const io = phone(({ kind, n }) => (kind === 'breath' && n > 2 ? { ms: 2500 } : {}));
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
  const io = phone(({ kind, n }) => (kind === 'rep' && n === 5 && !once ? ((once = true), { text: 'रुको रुको' }) : {}), { choice: 'continue' });
  const s = await go(io);
  assert.deepEqual(s.stops, ['stop']);
  assert.equal(s.ended, 'done');
  assert.equal(s.sets, 3);
});

test('pain always ends the workout, even if someone taps continue', async () => {
  const io = phone(({ kind, n }) => (kind === 'rep' && n === 5 ? { text: 'घुटने में दर्द है' } : {}), { choice: 'continue' });
  const s = await go(io);
  assert.equal(s.ended, 'pain');
  assert.equal(s.reps, s.tries - 1, 'the cry of pain itself is not a rep');
});

test('unclear words go to Prism, and only a confident answer acts', async () => {
  const odd = ({ kind, n }) => (kind === 'rep' && n === 5 ? { text: 'मम्मी आ रहा हूँ' } : {});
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
