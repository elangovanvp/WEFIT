import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doubtful, heavy, readWords, strange, wish } from '../web/js/guard.js';

// Every sentence here is something a tired person may really say while resting or when asked "all okay?".
// The Hindi and Tamil still need a check by native speakers.
const SAID = {
  pain: ['छाती भारी लग रही है', 'सीने में कुछ हो रहा है', 'सिर घूम रहा है', 'चक्कर आ रहा है', 'उल्टी आ रही है', 'दम घुट रहा है', 'साँस नहीं आ रही', 'साँस लेने में दिक्कत है', 'हाँ पर घुटने में दर्द है', 'मेरी कमर अकड़ गई', 'तबीयत ठीक नहीं है', 'अच्छा नहीं लग रहा',
    'நெஞ்சு கனமா இருக்கு', 'தலை சுத்துது வலிக்குது', 'தலை சுற்றுகிறது', 'வாந்தி வருது', 'உடம்பு சரியில்லை', 'மூச்சு விட முடியல', 'மூச்சு திணறுது', 'my chest feels tight', "I can't breathe", 'I feel dizzy'],
  stop: ['रुको', 'बस करो', 'போதும்', 'stop'],
  rest: ['और आराम चाहिए', 'हाँफ रहा हूँ', 'अभी साँस नहीं आई', 'साँस नहीं लौटी अभी', 'एक मिनट और', 'थोड़ा और समय दो', 'अभी नहीं', 'இன்னும் மூச்சு வரவில்லை', 'இன்னும் கொஞ்சம் ஓய்வு வேணும்', 'ஒரு நிமிடம்', 'more rest please', 'not yet'],
  less: ['थोड़ा कम करो', 'बहुत मुश्किल है', 'थक गया हूँ', 'ये ज़्यादा है', 'கொஞ்சம் குறைக்கணும்', 'ரொம்ப கஷ்டமா இருக்கு', 'too much'],
  more: ['और', 'थोड़ा और', 'और ज़्यादा', 'இன்னும் கொஞ்சம்', 'more'],
  go: ['जी हाँ चलो', 'சரி போகலாம்'],
  yes: ['हाँ', 'हाँ ठीक हूँ', 'सब ठीक है', 'ஆமா', 'நான் நல்லா இருக்கேன்', 'yes I am fine'],
  no: ['नहीं', 'இல்லை', 'no'],
  why: ['क्यों', 'ஏன்', 'why'],
};
for (const [kind, list] of Object.entries(SAID)) test(`"${kind}" is understood, in every way of saying it`, () => {
  for (const x of list) assert.equal(wish(x), kind, x);
});

test('"not tired" is no wish for fewer, and never a wish for more', () => {
  for (const x of ['मैं थका नहीं हूँ', 'थकान नहीं है', 'நான் களைப்பாக இல்லை', 'சோர்வா இல்ல', 'I am not tired', 'main thaka nahi hu', 'not tired, more']) assert.ok(['fine', null].includes(wish(x)), `${x}: ${wish(x)}`);
  for (const x of ['थक गया', 'not so tired', 'not very tired', 'slow down', 'dheere']) assert.equal(wish(x), 'less', x);
  assert.equal(wish('I am not tired but my knee hurts'), 'pain'); assert.equal(wish('मैं थका नहीं हूँ, घुटने में दर्द है'), 'pain');
  assert.deepEqual([readWords('bas', 'हईशा'), readWords('बस', 'हईशा')], ['stop', 'stop']);
});

test('when a sentence is not fully understood, it never means "yes", "go on" or "more"', () => {
  for (const x of ['हाँ पर पेट में अजीब सा लग रहा है', 'और मेरा बेटा कहाँ है', 'ठीक से दिखाई नहीं दे रहा', 'சரி ஆனா கண்ணு மங்கலா தெரியுது', 'okay but my vision is blurry']) {
    assert.ok(!['yes', 'go', 'more'].includes(wish(x)), `${x}: ${wish(x)}`);
    assert.ok(strange(x) > 0, x);
  }
});

test('in the middle of a set, "my breath is not back" stops and asks, and the chant itself never does', () => {
  assert.equal(readWords('साँस नहीं आई अभी', 'हईशा'), 'stop');
  assert.equal(readWords('सीना तान के हईशा', 'हईशा', 'सीना तान के'), 'chant');
  assert.notEqual(readWords('மூச்சை விட்டு ஐலசா', 'ஐலசா', 'மூச்சை விட்டு'), 'pain');
});

test('heavy words are heard, with or without the dots, and jokes and our own lines are left alone', () => {
  for (const x of ['ख़ुदकुशी', 'खुदकुशी करनी है', 'जिंदगी से तंग आ गया हूँ', 'ज़िंदगी से थक चुका', 'मुझे मरना चाहिए', 'தற்கொலை', 'எனக்கு வாழப் பிடிக்கவில்லை', 'I want to die']) assert.ok(heavy(x), x);
  for (const x of ['मर गया यार', 'आलस', 'ज़िंदगी में सुस्ती', 'ज़िंदगी से आलस भगाना है', 'ज़िंदगी से प्यार है', 'जीने से प्यार है', 'நாளைக்கு செத்தேன்', 'வாழ்க்கை', 'சோம்பல்', '', null]) assert.ok(!heavy(x), String(x));
  const bank = JSON.parse(readFileSync(new URL('../server/lines.json', import.meta.url)));
  for (const b of Object.values(bank)) for (const x of [...b.calls, ...b.ladder, ...b.couplets.flat(), ...Object.values(b.say)]) assert.ok(!heavy(x), x);
});

test('pain is stronger than stop, and one English word must stand alone', () => {
  for (const x of ['stop, it hurts', 'रुको दर्द है', 'நிறுத்து வலிக்குது', 'my chest hurts, wait', 'help', 'help me', 'please get a doctor', 'डॉक्टर बुलाओ', 'someone call the doctor quickly', 'it is painful', 'I am fainting', 'my heart hurts']) assert.equal(readWords(x, 'हईशा'), 'pain', x);
  for (const x of ['the painter is here', 'what a hearty meal', 'helping my mother later', 'it was a painless day at work', 'the bus stop is far', 'चोटी वाली लड़की आई है', 'the doctor said I should exercise', 'डॉक्टर ने कल व्यायाम कहा था']) assert.equal(readWords(x, 'हईशा'), 'unsure', x);
  assert.ok(doubtful('the doctor said I should exercise') && !doubtful('the painter is here') && !doubtful('my chest hurts a lot today'));
});

test('eyes, sugar, asthma and a leg that gives way are danger too', () => {
  for (const x of ['सब धुंधला दिख रहा है', 'मेरी शुगर गिर रही है', 'इनहेलर दो जल्दी', 'घुटना चटक गया', 'கண்ணு மங்குது', 'சுகர் இறங்குது', 'everything is blurry', 'my knee just buckled', 'my throat is closing', 'thalai suthuthu']) assert.equal(readWords(x, 'हईशा'), 'pain', x);
});
