// What a spoken answer does, for every question. A wrong line here can make a tired person go on, so everything is written out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ANSWERS, SilenceGuard, careful, delicate, heavy, leftOver, mood, readWords, reply, wish } from '../web/js/guard.js';

const SAID = {
  yes: ['हाँ', 'हाँ ठीक है', 'ஆமா', 'சரி', 'yes', 'I am okay'],
  go: ['चलो', 'मैं ठीक हूँ, चलो', 'நான் நலம், தொடரலாம்', 'I am okay, go on'],
  no: ['नहीं', 'இல்லை', 'no'],
  rest: ['और आराम चाहिए', 'नहीं, और आराम चाहिए', 'கொஞ்சம் நேரம் வேண்டும்', 'I need more rest'],
  less: ['ज़्यादा हो गया', 'बहुत ज़्यादा', 'थोड़ा ज़्यादा हो गया', 'ज़्यादा हो रहा है', 'थक गया हूँ', 'அதிகமா இருக்கு', 'that was too much', 'आसान नहीं था'],
  cant: ['अब नहीं होगा मुझसे', 'और नहीं', 'எனக்கு முடியல', 'வேண்டாம்', "I can't any more"],
  stop: ['रुको', 'रुकिए', 'हाँ यहीं रुकते हैं', 'यहीं ख़त्म', 'நிறுத்தலாம்', 'இங்கே முடி', 'finish here'],
  pain: ['दर्द है', 'मैं गिर गई', 'मैं गिर गया', 'मैं ठीक नहीं हूँ', 'நான் நல்லா இல்ல', 'I am not okay', 'घुटना दुख रहा है', 'नस चढ़ गई', 'आँखों के आगे अँधेरा छा रहा है', 'ठंडा पसीना आ रहा है', 'पसीना ठंडा आ रहा है', 'கால் பிடிச்சுக்கிச்சு', 'முட்டி நோவுது', 'कल से बुखार है', 'மூச்சு அடைக்குது', 'my left arm feels weird', 'cramp in my leg'],
  more: ['थोड़ा और', 'बहुत आसान है', 'too easy'],
};
const DOES = {
  ask: { yes: 'continue', go: 'continue', more: 'continue', rest: 'rest', less: 'rest', no: 'hurt', cant: 'finish', stop: 'finish', pain: 'hurt' },
  stop: { yes: 'heard', go: 'continue', more: 'continue', rest: 'rest', less: 'rest', no: 'finish', cant: 'finish', stop: 'finish', pain: 'hurt' },
  spent: { yes: 'finish', go: 'continue', more: 'continue', rest: 'rest', less: 'finish', no: 'rest', cant: 'finish', stop: 'finish', pain: 'hurt' },
};
test('every way of saying it is read as what it means', () => {
  for (const [kind, all] of Object.entries(SAID)) for (const s of all) assert.equal(wish(s), kind, s);
});
test('every question gives every answer its own meaning', () => {
  assert.deepEqual(Object.keys(ANSWERS), Object.keys(DOES));
  for (const [q, table] of Object.entries(DOES)) for (const [kind, all] of Object.entries(SAID)) for (const s of all) assert.equal(reply(q, wish(s)), table[kind], `${q}: ${s}`);
});
test('when our reading and Prism differ, the careful one wins', () => {
  assert.equal(reply('ask', 'yes', 'pain'), 'hurt');
  assert.equal(reply('ask', 'go', 'less'), 'rest');
  assert.equal(reply('spent', 'rest', 'stop'), 'finish');
  assert.equal(reply('stop', null, undefined), null);
  assert.equal(careful('no', 'less'), 'no');
  assert.equal(careful('more', 'less'), 'less');
});
test('words after the chant are not swallowed by it', () => {
  for (const s of ['हईशा आँखों के आगे अँधेरा छा रहा है', 'हईशा मैं गिर गई']) assert.equal(readWords(s, 'हईशा', 'दम लगा के'), 'pain', s);
  for (const s of ['हईशा मुझे कुछ अजीब लग रहा', 'हे शाह बाहर कौन आया']) assert.equal(readWords(s, 'हईशा', 'दम लगा के'), 'unsure', s);
  for (const s of ['हईशा', 'हे शाह!', 'हई शा', 'हईशा हईशा हईशा', 'दम लगा के हईशा']) assert.equal(readWords(s, 'हईशा', 'दम लगा के'), 'chant', s);
  assert.equal(readWords('ஐலசா', 'ஐலசா', 'சோம்பல் வேண்டாம்'), 'chant');
  assert.equal(leftOver('दम लगा के हईशा', ['हईशा', 'दम लगा के']), '');
});
test('"no pain" is not pain', () => {
  for (const s of ['दर्द नहीं है', 'வலி இல்லை', 'no pain']) assert.notEqual(readWords(s, ''), 'pain', s);
  for (const s of ['दर्द नहीं है', 'मुझे कोई दर्द नहीं है', 'வலி இல்லை', 'no pain']) { assert.equal(wish(s), 'fine', s); assert.equal(reply('ask', wish(s)), 'continue', s); assert.equal(reply('spent', wish(s)), null, s); }
  assert.equal(wish('दर्द नहीं है, और आराम चाहिए'), 'rest'); assert.equal(wish('हाँ ठीक है, दर्द नहीं है'), 'yes'); assert.equal(wish('दर्द नहीं है पर सब घूम रहा'), null);
  for (const s of ['दर्द नहीं जा रहा', 'सीने में दर्द नहीं है']) assert.equal(readWords(s, ''), 'pain', s);
});
test('someone who does not want to live is heard, and a joke about dying is not', () => {
  for (const s of ['मुझे मर जाना है', 'मन करता है मर जाऊँ', 'சாகப் போறேன்', 'வாழவே பிடிக்கல', "I don't want to live", 'फाँसी लगा लूँ', 'सब ख़त्म कर दूँ', 'செத்துடணும் போல இருக்கு', 'I wish I was dead']) assert.ok(heavy(s), s);
  for (const s of ['मैं तो मर जाऊँगा यार', 'मर गया', 'दम निकल गया', 'I am dying here']) assert.ok(!heavy(s), s);
});
test('a feeling may be beaten, an illness or a person is nothing to joke about', () => {
  for (const s of ['घबराहट', 'बेचैनी', 'दिल की बात']) assert.notEqual(wish(mood(s)), 'pain', s);
  assert.equal(wish(mood('सीने में घबराहट')), 'pain');
  for (const s of ['डिप्रेशन', 'कैंसर', 'बीवी को पीटना', 'मुसलमान', 'मोदी', 'पेट की चर्बी', 'என் மனைவி', 'my wife']) assert.ok(delicate(s), s);
  for (const s of ['आलस', 'सोमवार', 'सोफ़ा', 'exam stress', 'சோம்பல்', 'सुबह की नींद']) assert.ok(!delicate(s), s);
});
test('a voice without any movement leads to a question, but only where movement can be felt', () => {
  const tv = new SilenceGuard(), chair = new SilenceGuard();
  assert.deepEqual([1, 2, 3].map(() => tv.answer({ heard: true, moved: false, feels: true })), ['ok', 'ok', 'ask']);
  assert.deepEqual([1, 2, 3, 4].map(() => chair.answer({ heard: true, moved: false })), ['ok', 'ok', 'ok', 'ok']);
});

test('a broken knee, blood or a burning back is pain, and a broken record is not', () => {
  for (const x of ['मेरा घुटना टूट गया', 'खून निकल रहा है', 'पैर मुड़ गया', 'my knee broke', 'I am bleeding', 'my back is on fire', 'முழங்கால் உடைஞ்சு போச்சு', 'ரத்தம் வருது', 'கால் பிசகிடுச்சு']) assert.equal(wish(x), 'pain', x);
  for (const x of ['रिकॉर्ड टूट गया', 'back to work', 'आज आलस टूटेगा']) assert.notEqual(wish(x), 'pain', x);
});

test('Hindi and Tamil typed in Latin letters are read too', () => {
  for (const x of ['mujhe dard ho raha hai', 'mera ghutna toot gaya', 'chakkar aa raha hai', 'nenju valikkuthu', 'kaal valikkuthu']) assert.equal(wish(x), 'pain', x);
  for (const x of ['ruko', 'ab bas karo', 'niruthunga']) assert.equal(wish(x), 'stop', x);
  for (const x of ['dard nahi hai', 'koi dard nahi', 'vali illa']) assert.equal(wish(x), 'fine', x);
  assert.ok(heavy('main marna chahta hoon') && heavy('tharkolai'));
  assert.ok(!heavy('marathon'));
});
