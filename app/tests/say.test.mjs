// "What if you say…?" runs the code of a real workout, so these sentences also check that code at four moments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOMENTS, TRY, sayAt } from '../web/js/say.js';

const lines = JSON.parse(readFileSync(new URL('../server/lines.json', import.meta.url)));
const packs = Object.fromEntries(['hi', 'ta'].map((lang) => {
  const p = lines[lang] ?? lines.packs?.[lang], line = (x) => (typeof x === 'string' ? { text: x, syl: 4 } : { syl: 4, ...x });
  return [lang, { lang, answer: line(p.answer), refrain: line(p.refrain), calls: p.calls.map(line), ladder: p.ladder.map(line), say: Object.fromEntries(Object.entries(p.say).map(([k, v]) => [k, line(v)])) }];
}));
const at = async (lang, text, meaning = async () => null) => Object.fromEntries(await Promise.all(MOMENTS.map(async (m) => { const r = await sayAt(m, text, { pack: packs[lang], meaning }); return [m, r.did]; })));

test('the same yes does something else at every moment', async () => {
  for (const [lang, yes] of [['hi', 'हाँ'], ['ta', 'சரி']]) {
    const d = await at(lang, yes);
    assert.equal(d.ask, 'continue'); assert.equal(d.spent, 'finish'); assert.equal(d.rests, 'nothing');
  }
});
test('pain wins at every moment, and "no pain" at none', async () => {
  for (const [lang, x] of [['hi', 'सीने में दर्द है'], ['ta', 'நெஞ்சு வலிக்குது']]) assert.deepEqual(Object.values(await at(lang, x)), Array(4).fill('pain'));
  for (const [lang, x] of [['hi', 'दर्द नहीं है'], ['ta', 'வலி இல்லை']]) assert.ok(!Object.values(await at(lang, x)).includes('pain'));
});
test('words that say life is too heavy end every moment', async () => {
  for (const [lang, x] of [['hi', 'मुझे मर जाना है'], ['ta', 'வாழவே பிடிக்கல']]) assert.deepEqual(Object.values(await at(lang, x)), Array(4).fill('heavy'));
});
test('nothing to tap needs the network, and every result has words', async () => {
  globalThis.document ??= { documentElement: {} };
  const { t, setUi } = await import('../web/js/text.js');
  for (const lang of ['hi', 'ta']) for (const [x] of TRY[lang]) for (const m of MOMENTS) {
    const r = await sayAt(m, x, { pack: packs[lang], meaning: async () => null });
    for (const ui of ['en', 'hi', 'ta']) { setUi(ui); assert.ok(t(`say_d.${r.did}`) && !t(`say_d.${r.did}`).includes('say_d'), `${ui} ${r.did}`); }
    if (x !== TRY[lang].at(-1)[0]) assert.equal(r.asked, false, `${m}: ${x}`); // only the last one needs somebody who understands
  }
});
test('also what people type first has an answer in words', async () => {
  const { t, setUi } = await import('../web/js/text.js');
  for (const x of ['नहीं', 'no', 'हाँ', 'हईशा', 'बस', 'क्यों', 'ठीक है', 'கொஞ்சம்', 'इससे क्या होगा', 'मर गया यार', '?']) for (const m of MOMENTS) for (const meaning of [async () => null, async () => ({ meaning: 'pain', confidence: 0.9 }), async () => ({ meaning: 'other', confidence: 0.9 })]) {
    const r = await sayAt(m, x, { pack: packs.hi, meaning });
    for (const ui of ['en', 'hi', 'ta']) { setUi(ui); assert.ok(!t(`say_d.${r.did}`).includes('say_d'), `${ui} ${m} ${x}: ${r.did}`); }
  }
});
test('water, and a strange feeling, are never brushed aside', async () => {
  for (const [lang, x] of [['hi', 'पानी पी लूँ'], ['ta', 'தண்ணி வேணும்']]) { const d = await at(lang, x); assert.equal(d.work, 'stop'); assert.equal(d.rests, 'rest'); assert.equal(d.ask, 'rest'); }
  for (const [lang, x] of [['hi', 'कुछ अजीब लग रहा है'], ['ta', 'ஏதோ மாதிரி இருக்கு']]) { const d = await at(lang, x); assert.equal(d.work, 'stop'); assert.equal(d.rests, 'ask'); }
});
test('Prism is asked when the rules are not sure, and the careful reading wins', async () => {
  const r = await sayAt('ask', 'हाँ पर कुछ गड़बड़ हो रही है', { pack: packs.hi, meaning: async () => ({ meaning: 'pain', confidence: 0.8 }) });
  assert.equal(r.did, 'pain'); assert.equal(r.asked, true);
  const w = await sayAt('work', 'बाहर कौन आया है देखो', { pack: packs.hi, meaning: async () => ({ meaning: 'other', confidence: 0.9 }) });
  assert.equal(w.did, 'nothing'); assert.equal(w.prism.meaning, 'other');
});

test('when nobody can say what a whole sentence means, it stops and asks. One odd word is no reason', async () => {
  assert.equal((await at('hi', 'पंखा बिजली तेल वाला')).work, 'ask');
  assert.equal((await at('hi', 'पंखा')).work, 'nothing');
});
