// What a spoken answer does, for every question. A wrong line here can make a tired person go on, so everything is written out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ANSWERS, SilenceGuard, beats, careful, delicate, glad, heavy, leftOver, mood, readWords, reply, wish } from '../web/js/guard.js';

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
  ask: { yes: 'continue', go: 'continue', more: 'continue', rest: 'rest', less: 'rest', no: 'again', cant: 'finish', stop: 'finish', pain: 'hurt' },
  sure: { yes: 'hurt', go: 'continue', more: 'continue', rest: 'rest', less: 'rest', no: 'continue', cant: 'finish', stop: 'finish', pain: 'hurt' },
  stop: { yes: 'heard', go: 'continue', more: 'continue', rest: 'rest', less: 'rest', no: 'finish', cant: 'finish', stop: 'finish', pain: 'hurt' },
  spent: { yes: 'finish', go: null, more: 'continue', rest: 'rest', less: 'finish', no: 'rest', cant: 'finish', stop: 'finish', pain: 'hurt' },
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
  assert.equal(wish('दर्द नहीं है, और आराम चाहिए'), 'rest'); assert.equal(wish('हाँ ठीक है, दर्द नहीं है'), 'yes'); assert.equal(wish('दर्द नहीं है पर सब घूम रहा'), 'pain');
  for (const s of ['दर्द नहीं जा रहा', 'सीने में दर्द नहीं है']) assert.equal(readWords(s, ''), 'pain', s);
});
test('good news about other things is no emergency, and bad news next to it still is', () => {
  for (const s of ['मुझे चक्कर नहीं आ रहे', 'चक्कर नहीं है', 'उल्टी नहीं आ रही', 'घबराहट नहीं है', 'मेरी तबियत एकदम ठीक है', 'तबीयत बढ़िया है', 'दिल की धड़कन ठीक है', 'मदद नहीं चाहिए', 'घुटने में कोई दर्द नहीं', 'மயக்கம் இல்ல', 'தலை சுத்தல', 'வலிக்கவே இல்ல', 'not dizzy', 'I am not feeling dizzy at all', 'no headache', 'no knee pain', 'दर्द चला गया', 'अब दर्द ठीक है', 'வலி போயிடுச்சு', 'pain is gone', 'heart and soul', 'मुझे डॉक्टर ने बोला एक्सरसाइज करो', 'I do not need help', 'सीना तान के', 'ख़ून में है अपने']) assert.notEqual(readWords(s, ''), 'pain', s);
  for (const s of ['चक्कर नहीं है पर सीने में दर्द है', 'चक्कर नहीं जा रहा', 'उल्टी नहीं रुक रही', 'दर्द नहीं है ऐसा नहीं है', 'दर्द चला गया था पर वापस आ गया', 'दर्द ठीक नहीं हो रहा', 'வலி போகல', 'pain is not gone', 'pain is back', 'pain all over', 'डॉक्टर बुलाओ', 'मेरी तबियत ठीक नहीं है', 'मुझे चक्कर आ रहा है', 'மயக்கம் வருது', 'தல சுத்துது', 'not dizzy but my chest hurts', 'I can not breathe', 'emergency', 'call 112', 'something tore', 'I tore something', 'my shoulder came out']) assert.equal(readWords(s, ''), 'pain', s);
});
test('tired of life is not tired, in any order of words', () => {
  for (const s of ['मैं थक गया हूँ ज़िंदगी से', 'ज़िंदगी से थक गई हूँ', 'थक गया हूँ जीते जीते', 'जीने की वजह नहीं', 'नस काट लूँगा', 'छत से कूद जाऊँ', 'काश मैं मर जाता', 'zindagi se thak gaya', 'jeene ka mann nahi', 'வாழ்க்கை வெறுத்துடுச்சு', 'விஷம் குடிக்கணும்', 'உயிரோட இருக்க விருப்பமில்ல', 'I am tired of living', 'tired of life', 'I am so tired of being alive', 'no point in living', 'life is not worth it', 'suicidal', 'I want to cut myself', 'I wish I was never born']) assert.ok(heavy(s), s);
  for (const s of ['ज़िंदगी से आलस भगाना है', 'ज़िंदगी से थकान भगानी है', 'ज़िंदगी से प्यार है', 'हार नहीं मानूँगा ज़िंदगी से', 'थक गया', 'I am tired', 'tired of sitting', 'I love my life', 'I want to change my life', 'I hurt myself', 'cut myself some slack', 'जान लगा दूँगा', 'வாழ்க்கைல ஜெயிக்கணும்']) assert.ok(!heavy(s), s);
  for (const s of ['ज़िंदगी से आलस भगाना है', 'I want to change my life', 'उम्मीद नहीं बची', 'there is no point anymore']) assert.ok(delicate(s), `${s}: no emergency, but nothing to joke about`);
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
test('one dot more or less in the spelling changes nothing', () => {
  for (const [a, b] of [['साँस फँस रही है', 'सांस फंस रही है'], ['बाएँ हाथ में भारीपन', 'बाएं हाथ में भारीपन'], ['ज़्यादा है', 'ज्यादा है'], ['सिर घूम रहा है', 'सिर घूम रहा है'], ['साँस अटक रही है', 'सांस अटक रही है'], ['घुटना मुड़ गया', 'घुटना मुड गया']]) assert.equal(wish(a), wish(b), a);
  assert.equal(wish('सांस फंस रही है'), 'pain');
});
test('a body in danger is understood on the phone alone, in the words people use', () => {
  for (const s of ['दिल तेज़ धड़क रहा है', 'दिल बहुत तेज धड़क रहा है', 'एम्बुलेंस बुलाओ', 'डॉक्टर को बुलाओ', 'सब कुछ घूम रहा है', 'पैर फिसल गया', 'आँखों के सामने अंधेरा आ रहा है', 'கால் சுளுக்கிடுச்சு', 'கண்ணு இருட்டுது', 'ஆம்புலன்ஸ் கூப்பிடு', 'உடம்பு முடியல', 'கால் வழுக்கிடுச்சு', 'I am going to pass out', 'I need a doctor', 'my heart is racing', 'I feel sick', "I don't feel well", 'my arm feels heavy', 'my back is killing me', 'I pulled a muscle'])
    for (const q of ['ask', 'stop', 'spent']) assert.equal(reply(q, wish(s)), 'hurt', s);
  assert.ok(heavy('செத்துடலாம் போல இருக்கு'));
});
test('"do not stop" does not stop', () => {
  for (const s of ['मत रुको', 'रुको मत', 'रुकना नहीं है', 'நிறுத்தாதே', "don't stop"]) { assert.notEqual(readWords(s, ''), 'stop', s); assert.equal(wish(s), 'go', s); }
  assert.equal(wish('मत रुको, दर्द है'), 'pain'); assert.equal(readWords('रुको', ''), 'stop'); assert.equal(readWords('நிறுத்து', ''), 'stop');
});
test('"let us stop" is never "let us go", and "okay" does not hide it', () => {
  for (const s of ['चलो बस करते हैं', 'चलो खत्म करें', 'ठीक है ख़त्म', 'சரி முடிக்கலாம்', 'okay I quit', 'ok done', 'चलो बस', 'हाँ बस']) for (const q of ['ask', 'stop', 'spent']) assert.equal(reply(q, wish(s)), 'finish', `${q}: ${s}`);
  assert.equal(wish('बस एक और'), 'more'); assert.equal(wish('चलो'), 'go'); assert.equal(wish('கூட்டாதீங்க'), 'less');
});
test('"there was no pain, now there is" is pain', () => {
  for (const s of ['दर्द नहीं था, अब हो रहा है', 'வலி இல்லை, இப்போ இருக்கு', 'no pain before but now there is', 'दर्द नहीं कम हो रहा', 'दर्द नहीं सहा जा रहा']) { assert.equal(readWords(s, ''), 'pain', s); assert.equal(wish(s), 'pain', s); }
  for (const s of ['दर्द नहीं है, अब चलो', 'अब दर्द नहीं है', 'no pain now']) assert.notEqual(wish(s), 'pain', s);
});
test('"no, all is fine" is good news, "not fine" is not', () => {
  for (const s of ['नहीं, सब ठीक है', 'नहीं मैं ठीक हूँ', 'नहीं ठीक हूँ', 'இல்ல, நல்லா இருக்கேன்', "no, I'm fine", 'ஒண்ணும் இல்ல', 'கொஞ்சம் கூட வலி இல்ல']) assert.equal(reply('ask', wish(s)), 'continue', s);
  for (const s of ['नहीं', 'இல்ல', 'no', 'இல்ல நிக்கல']) assert.equal(reply('ask', wish(s)), 'again', `${s}: "did you stop? all okay?" are two questions, so it asks once more`);
  for (const s of ['ठीक नहीं हूँ', 'நல்லா இல்ல', 'not fine', 'नहीं, ठीक नहीं हूँ', 'no, not okay']) assert.equal(reply('ask', wish(s)), 'hurt', s);
  assert.ok(heavy('I don’t want to live')); assert.ok(heavy('मुझे नहीं जीना')); assert.equal(readWords('I can’t breathe', ''), 'pain');
});

test('"not much pain" is some pain, and never asks for more work', () => {
  for (const s of ['ज़्यादा दर्द नहीं है', 'ज्यादा दर्द नहीं है', 'अभी ज़्यादा दर्द नहीं है', 'दर्द ज़्यादा नहीं है', 'दर्द तो बहुत नहीं है', 'कोई ख़ास दर्द नहीं है', 'ரொம்ப வலி இல்ல', 'ரொம்ப வலிக்கல', 'வலி அதிகமா இல்ல', 'பெரிய வலி இல்ல', 'not much pain', "it doesn't hurt much", "it doesn't hurt that much", 'not too much pain', 'not a lot of pain']) assert.equal(wish(s), 'pain', s);
  for (const s of ['दर्द नहीं है, और ज़्यादा', 'कोई दर्द नहीं, और', 'ज़्यादा दिक्कत नहीं', 'no pain, more']) assert.equal(wish(s), 'fine', s);
});
test('"no problem" means that all is fine, in every way of saying it', () => {
  const good = ['कोई दिक्कत नहीं', 'कोई दिक्कत नहीं है', 'कोई परेशानी नहीं', 'कोई प्रॉब्लम नहीं', 'दर्द बिल्कुल नहीं है', 'दर्द वर्द कुछ नहीं', 'नहीं, दर्द नहीं है', 'चोट नहीं लगी', 'வலி எதுவும் இல்லை', 'ஒரு பிரச்சனையும் இல்ல', 'எந்த பிரச்சனையும் இல்லை', 'ஒண்ணும் பிரச்சனை இல்ல', 'பிரச்சினை இல்லை', 'no problem', 'no problem at all', 'it does not hurt', "it doesn't hurt at all"];
  for (const s of good) for (const q of ['ask', 'sure']) assert.equal(reply(q, wish(s)), 'continue', `${q}: ${s}`);
  for (const s of ['दर्द बिल्कुल नहीं जा रहा', 'तकलीफ़ नहीं सही जा रही', 'சீக்கிரம் வாங்க வலி தாங்கல', 'it hurts', 'சாப்பிடல வலி போகல']) assert.equal(wish(s), 'pain', s);
});
test('"okay" to "is something wrong?" is no yes, and "yes, okay" waits', () => {
  assert.equal(glad('हाँ'), 'yes'); assert.equal(glad('ठीक है'), 'fine'); assert.equal(glad('சரி'), 'fine'); assert.equal(glad('हाँ ठीक है'), null);
});
test('two Tamil words can be a whole sentence', () => {
  for (const s of ['கால் மடங்கிருச்சு', 'விழப்போறேன்', 'மைக் கீழே விழுந்துடுவேன்', 'मैं गिर जाऊँगा']) assert.equal(readWords(s, 'ஐலசா'), 'pain', s);
  assert.ok(beats('கண்ணெல்லாம் எரியுது') >= 6 && beats('ஐலசா') === 3 && beats('हईशा') === 3 && beats('banana') === 3);
});
