import test from 'node:test';
import assert from 'node:assert/strict';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
const { blank, copyOf, draft, load, restore, save } = await import('../web/js/store.js');
const { readWords } = await import('../web/js/guard.js');
const fresh = () => box.clear();

test('a workout saved in another tab is never lost', () => {
  fresh();
  const a = load(), b = load();
  b.sessions.push({ id: 2, day: '2026-12-25', reps: 9 }); b.twin = { guesses: [1, 2] }; save(b);
  a.lang = 'ta'; save(a); // this tab knows nothing about workout 2
  const now = load();
  assert.deepEqual([now.lang, now.sessions.map((s) => s.id), now.twin.guesses.length], ['ta', [2], 2]);
  a.sessions.push({ id: 1, reps: 4 }); save(a);
  assert.deepEqual(load().sessions.map((s) => s.id), [1, 2]);
});

test('a workout cut off by a dead phone is found again, but not while it is still running', () => {
  fresh();
  const real = Date.now, rec = { rec: { id: 5, reps: 7 } };
  draft.put(rec);
  assert.equal(draft.take(), null, 'it may be running in another tab');
  Date.now = () => real() + 200000;
  try { assert.equal(draft.take().rec.id, 5); assert.equal(draft.take(), null, 'given back once'); } finally { Date.now = real; }
});

test('broken or missing storage still gives a working app', () => {
  fresh(); box.set('wefit.v1', '{oops');
  assert.deepEqual(load().sessions, []);
  assert.equal(draft.take(), null);
});

test('calls for help stop the workout even without Prism', () => {
  for (const w of ['बचाओ बचाओ', 'कोई मदद करो', 'मैं गिर गया', 'help me', 'உதவி செய்யுங்க', 'கீழே விழுந்துட்டேன்']) assert.equal(readWords(w, 'हईशा'), 'pain', w);
});

test('a stop word that belongs to the call itself does not stop, but said alone it does', () => {
  assert.equal(readWords('நில்லு', 'ஐலசா', 'நேரா நில்லு') === 'stop', false);
  assert.equal(readWords('நில்லு', 'ஐலசா', 'ஏலேலோ'), 'stop');
});

const one = (id, o = {}) => ({ id, day: '2026-12-25', move: 'squat', reps: 14, start: 7, next: 8, marks: [['both']], verse: ['a', 'b'], lang: 'hi', ...o });
test('a copy of the history brings everything back on a new phone, but the health questions are asked again', () => {
  const old = { ...blank(), okOn: '2026-12-01', gentle: true, move: 'chair', sessions: [one(1), one(2)], twin: { guesses: [1, 2, 3] }, usual: { ms: 9 } }, now = blank();
  assert.equal(restore(now, copyOf(old)), 2);
  assert.deepEqual([now.sessions, now.twin, now.move, now.okOn, now.gentle], [old.sessions, old.twin, 'chair', null, false]);
  assert.equal(restore(now, copyOf(old)), 2);
  assert.equal(now.sessions.length, 2, 'twice is once');
});
test('a copy never takes away what is here, and a strange file changes nothing', () => {
  const now = { ...blank(), sessions: [one(5)], twin: { guesses: [1, 2, 3, 4] } };
  restore(now, copyOf({ ...blank(), sessions: [one(1)], twin: { guesses: [1] } }));
  assert.deepEqual([now.sessions.map((s) => s.id), now.twin.guesses.length], [[1, 5], 4]);
  const before = JSON.stringify(now);
  for (const x of ['', '{}', '[1]', 'null', '{"wefit":1}', '{"wefit":1,"sessions":[{"id":1}]}', '{"wefit":2,"sessions":[]}']) assert.equal(restore(now, x), null, x);
  assert.equal(JSON.stringify(now), before);
});
test('nothing in a copy can become part of a page', () => {
  const now = blank();
  restore(now, JSON.stringify({ wefit: 1, twin: { a: '<img src=x>' }, sessions: [one(1, { lang: '"><img src=x onerror=alert(1)>', verse: ['<b>'], extra: { '<i>': 1 } }), one(2, { day: '<b>' }), one(3, { reps: '<b>' })] }));
  assert.equal(now.sessions.length, 1);
  assert.ok(!/[<>]/.test(JSON.stringify(now)));
});
