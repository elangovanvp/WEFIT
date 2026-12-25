import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
globalThis.document ??= { documentElement: {} };
const { GLOSS, LINES, SOUNDS, _all } = await import('../web/js/text.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

/** Every name in an object, with the names around it. The later of two equal names would silently win, and a screen would show "cue.rest". */
function twice(src) {
  const open = [], found = [];
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (src.startsWith('/*', i)) { i = src.indexOf('*/', i) + 1; continue; }
    if (src.startsWith('//', i)) { i = src.indexOf('\n', i); continue; }
    if (c === "'" || c === '`' || c === '"') {
      let j = i + 1; while (src[j] !== c) j += src[j] === '\\' ? 2 : 1;
      if (/^\s*:/.test(src.slice(j + 1, j + 4)) && open.at(-1)?.kind === '{') note(src.slice(i + 1, j));
      i = j; continue;
    }
    if (c === '{' || c === '[' || c === '(') { open.push({ kind: c, names: new Set() }); continue; }
    if (c === '}' || c === ']' || c === ')') { open.pop(); continue; }
    const m = /^[A-Za-z_]\w*/.exec(src.slice(i, i + 40));
    if (m) { if (/^\s*:/.test(src.slice(i + m[0].length, i + m[0].length + 3)) && open.at(-1)?.kind === '{') note(m[0]); i += m[0].length - 1; }
  }
  function note(name) { const box = open.at(-1).names; if (box.has(name)) found.push(name); box.add(name); }
  return found;
}
test('no name stands twice in the texts', () => {
  assert.deepEqual(twice("x = { a: { b: 1, 'c': 2, b: 3 }, d: 'a: 1', a: 4 }"), ['b', 'a'], 'the check itself works');
  assert.deepEqual(twice(read('../web/js/text.js')), []);
});
test('every line that is said back has Latin letters for people who read only English', () => {
  for (const l of ['hi', 'ta']) { const p = JSON.parse(read(`../web/pack/${l}.json`)); for (const x of [p.refrain, ...p.ladder]) assert.match(SOUNDS[x.text] ?? '', /^[a-z ,]+$/, x.text); }
});
test('all three languages have the same texts', () => {
  const names = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? names(v, `${at}${k}.`) : [`${at}${k}`])).sort();
  const [en, hi, ta] = ['en', 'hi', 'ta'].map((l) => names(_all[l]));
  assert.deepEqual(hi.filter((k) => !en.includes(k)).concat(en.filter((k) => !hi.includes(k))), []);
  assert.deepEqual(ta.filter((k) => !en.includes(k)).concat(en.filter((k) => !ta.includes(k))), []);
});
test('every text the code asks for by name exists', () => {
  const has = (k) => k.split('.').reduce((o, p) => o?.[p], _all.en) !== undefined;
  for (const f of readdirSync(new URL('../web/js/', import.meta.url)).filter((x) => x.endsWith('.js') && x !== 'text.js')) {
    for (const [, k] of read(`../web/js/${f}`).matchAll(/\bt\('([\w.-]+)'/g)) assert.ok(has(k), `${f}: ${k}`);
  }
  for (const phase of ['start', 'call', 'answer', 'line', 'repeat', 'breath', 'breathing', 'rest', 'cool', 'cool-in', 'cool-out', 'warm', 'warm-answer', 'intro', 'practice', 'try', 'ask', 'pain', 'heavy', 'spent', 'topic', 'topic-answer', 'topic-heard', 'done', 'hold']) assert.ok(has(`cue.${phase}`), `cue.${phase}`);
});
test('people who read English only get the sense of every line', () => {
  const bank = JSON.parse(read('../server/lines.json'));
  for (const p of Object.values(bank)) {
    for (const l of [p.refrain, ...p.calls, ...p.ladder, ...p.couplets.flat()]) assert.ok(LINES[l], l);
    for (const k of Object.keys(p.say)) assert.ok(GLOSS[k], k);
  }
});
