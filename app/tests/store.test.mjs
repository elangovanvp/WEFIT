import test from 'node:test';
import assert from 'node:assert/strict';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
const { blank, copyOf, draft, historyCleared, load, restore, save, wipe } = await import('../web/js/store.js');
const { Twin, Usual } = await import('../web/js/twin.js');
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

test('deleting a history prevents stale saves even after starting a new one', async () => {
  fresh();
  const me = { ...blank(), sessions: [one(1)] };
  save(me);
  const stale = load();
  draft.put({ rec: one(2) });
  await wipe(me);
  save(stale);
  assert.equal(box.size, 0);
  Object.assign(me, blank(), { sessions: [one(3)] });
  save(me); save(stale);
  assert.deepEqual(load().sessions.map(x => x.id), [3]);
  const event = { storageArea: localStorage, key: 'wefit.v1', newValue: null };
  assert.ok(historyCleared(event) && historyCleared({ ...event, key: null }));
  assert.ok(!historyCleared({ ...event, newValue: '{}' }) && !historyCleared({ ...event, key: 'unrelated' }));
});

test('malformed history records do not throw or change the current history', () => {
  const me = { ...blank(), sessions: [one(1)], okOn: '2026-12-25' }, before = JSON.stringify(me);
  for (const change of [{ marks: 'broken' }, { marks: [[3]] }, { verse: 11 }, { breaths: 'broken' },
    { breaths: [null] }, { breaths: [{ share: -1 }] }, { day: '2026-02-30' }, { day: '2026-13-01' },
    { reps: -1 }, { next: 3.5 }, { facts: {} }]) {
    assert.equal(restore(me, copyOf({ sessions: [one(2, change)] })), null, JSON.stringify(change));
    assert.equal(JSON.stringify(me), before);
  }
  for (const twin of [{ guesses: 'oops' }, { guesses: [null] }, { moves: { chair: [1, 'oops'] } },
    { trusted: { squat: 'no' } }, { sway: [0.3, -1] }, { v: 1, guesses: [{}] }]) {
    assert.equal(restore(me, copyOf({ sessions: [one(2)], twin })), null);
  }
  assert.equal(restore(me, copyOf({ sessions: [one(2)], usual: { mid: 'oops' } })), null);
  assert.equal(JSON.stringify(me), before);
});

test('a real twin round-trips, repeated IDs merge once, and new data restarts screening', () => {
  const twin = new Twin(), usual = new Usual();
  twin.learn(0.48); usual.add(5400);
  const newer = one(2, { breaths: [{ share: 0.48 }], facts: twin.facts() });
  const me = { ...blank(), sessions: [one(1)], okOn: '2026-12-25', okAt: 9 };
  const backup = copyOf({ sessions: [newer, newer], twin, usual });
  assert.equal(restore(me, backup), 1);
  assert.deepEqual(me.sessions, [one(1), newer]);
  assert.deepEqual(me.twin, twin.toJSON());
  assert.deepEqual(me.usual, usual.toJSON());
  assert.deepEqual([me.okAt, me.okOn], [null, null]);
  me.okOn = '2026-12-26';
  assert.equal(restore(me, backup), 1);
  assert.equal(me.okOn, '2026-12-26', 'no new records this time');
});
