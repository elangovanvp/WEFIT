import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { getElementById: () => null, documentElement: {} };
const { firstShout, wav } = await import('../web/js/crew.js');

const R = 16000;
/** A sound: [from, to, loudness] in seconds, over a quiet room. */
const sound = (seconds, parts, room = 0.002) => {
  let s = 1;
  const x = Float32Array.from({ length: seconds * R }, () => ((s = (s * 48271) % 2147483647) / 2147483647 - 0.5) * 2 * room);
  for (const [a, b, loud] of parts) for (let i = Math.round(a * R); i < b * R; i++) x[i] += loud * Math.sin((2 * Math.PI * 220 * i) / R);
  return x;
};

test('one shout is cut out of a long voice note: the strongest one, without the talk around it', () => {
  const out = firstShout(sound(8, [[0.5, 1.1, 0.1], [3, 3.9, 0.6], [6, 6.4, 0.1]]));
  assert.ok(Math.abs(out.length / R - 0.98) < 0.1, `${out.length / R} s`);
  assert.ok(Math.max(...out) > 0.5);
});

test('a very long shout is shortened, and ends softly', () => {
  const out = firstShout(sound(9, [[1, 8, 0.5]], 0.002));
  assert.ok(out.length / R < 2.3);
  assert.ok(Math.abs(out.at(-1)) < 0.01);
});

test('a file that is nothing but the shout is kept, as when a friend sends their own', () => {
  const mine = firstShout(sound(4, [[1, 1.7, 0.5]])), again = firstShout(mine);
  assert.ok(again && Math.abs(again.length - mine.length) < 0.12 * R, `${mine.length}, ${again?.length}`);
});

test('silence, one click and even noise are not a shout', () => {
  assert.equal(firstShout(sound(4, [])), null);
  assert.equal(firstShout(sound(4, [[2, 2.05, 0.9]])), null);
  assert.equal(firstShout(sound(4, [], 0.3)), null);
  assert.equal(firstShout(new Float32Array(0)), null);
});

test('the file for a friend is a normal WAV file', () => {
  const v = new DataView(wav(Float32Array.of(0, 1, -1, 5))), word = (at) => String.fromCharCode(...[0, 1, 2, 3].map((i) => v.getUint8(at + i)));
  assert.deepEqual([word(0), word(8), word(36)], ['RIFF', 'WAVE', 'data']);
  assert.equal(v.getUint32(24, true), 16000);
  assert.equal(v.byteLength, 52);
  assert.deepEqual([44, 46, 48, 50].map((i) => v.getInt16(i, true)), [0, 32767, -32767, 32767]);
});
