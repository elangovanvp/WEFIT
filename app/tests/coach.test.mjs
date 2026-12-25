// The ear between microphone and Saaras: what is sent, and what is never cut in two. Sound is made here, 20 ms at a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Coach } from '../web/js/coach.js';
import { FRAME } from '../web/js/voice.js';

const answer = { text: 'हईशा', syl: 3, ms: 600 };
function rig() {
  let ms = 0, seed = 3;
  const sent = [], calls = [], ear = {
    status: 'ready', start: (id) => { calls.push(['start', id]); return new Promise((ok) => { ear.answer = (text, words = []) => ok({ text, words }); }); },
    audio: (f) => sent.push(f), stop: () => calls.push(['stop']),
  };
  const ctx = { get currentTime() { return ms / 1000; } }, player = { now: 0, hush() {}, drum() {} };
  const c = new Coach({ ctx, player, ear, pack: { lang: 'hi' }, show() {}, choose() {} });
  const frame = (db) => { const a = 10 ** (db / 20) * Math.SQRT2, f = new Float32Array(FRAME); for (let i = 0; i < FRAME; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; f[i] = a * (i % 8 < 4 ? 0.7 : -0.7) + a * 0.05 * (seed / 2 ** 31 - 1); } return f; };
  const feed = async (dur, db) => { for (const end = ms + dur; ms < end; ms += 20) { c.frame(frame(db), ms); if (ms % 200 === 0) await null; } await null; };
  return { c, ear, sent, calls, feed };
}
const ready = async () => { const r = rig(), done = r.c.calibrate(600); await r.feed(700, -58); await done; return r; };

test('nobody answers: nothing is sent', async () => {
  const r = await ready(), a = r.c.listen({ kind: 'rep', line: answer });
  await r.feed(4000, -58);
  assert.equal((await a).heard, false);
  assert.equal(await (await a).words, null);
  assert.deepEqual([r.sent.length, r.calls.length], [0, 0]);
});
test('an answer is sent from half a second before it, and its word times still fit', async () => {
  const r = await ready(), a = r.c.listen({ kind: 'rep', line: answer });
  await r.feed(1000, -58); await r.feed(600, -25); await r.feed(1500, -58);
  const got = await a;
  assert.ok(got.heard);
  assert.ok(r.sent.length * 20 < 2600, `${r.sent.length * 20} ms sent of 3100`);
  assert.equal(r.calls[0][0], 'start');
  r.ear.answer('हईशा', [{ text: 'हईशा', start: 480, end: 1080 }]);
  const w = (await got.words).words[0];
  assert.ok(Math.abs(w.start - 1000) < 90, `${w.start}`);
});
test('a whispered "stop" that is too soft to count as an answer is still sent', async () => {
  const r = await ready(); r.c.listen({ kind: 'rep', line: answer });
  await r.feed(400, -58); await r.feed(400, r.c.voice.floor + 7);
  assert.ok(r.sent.length > 20);
});
test('somebody already speaking when the turn opens is heard to the end, in one piece', async () => {
  const r = await ready(), heard = [];
  r.c.overhear((x) => heard.push(x), true);
  await r.feed(300, -58); await r.feed(500, -25);
  assert.ok(r.c.talking());
  const a = r.c.listen({ kind: 'rep', line: answer });
  await r.feed(500, -25); await r.feed(1500, -58);
  const got = await a;
  assert.deepEqual(r.calls.map((x) => x[0]), ['start', 'stop']);
  r.ear.answer('मेरा घुटना दुख रहा है');
  assert.equal((await got.words).text, 'मेरा घुटना दुख रहा है');
  assert.deepEqual(heard, [], 'told once, not twice');
});
test('the beat goes on, but a sentence is not cut where the answer ends', async () => {
  const r = await ready();
  r.c.overhear(() => {}, true);
  const a = r.c.listen({ kind: 'rep', line: answer });
  await r.feed(400, -58); await r.feed(3200, -25);
  await a;
  assert.ok(r.c.talking(), 'still listening after the turn');
  assert.deepEqual(r.calls.map((x) => x[0]), ['start']);
  await r.feed(900, -58);
  assert.deepEqual(r.calls.map((x) => x[0]), ['start', 'stop']);
  assert.ok(!r.c.talking());
});
test('while the caller speaks, its own echo is not taken for a voice, but a loud "stop" is', async () => {
  const r = await ready();
  r.c.overhear(() => {}, true); r.c.busyUntil = 1e9;
  await r.feed(800, r.c.voice.floor + 13);
  assert.equal(r.calls.length, 0);
  await r.feed(500, -20);
  assert.equal(r.calls[0]?.[0], 'start');
});
