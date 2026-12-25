// Khamoshi Guard: the app always knows what should be said next, so silence or other words
// mean something. Plain code decides first. Prism is asked only when code is not sure.

const WORDS = {
  pain: [
    // hurt, chest, heart
    'दर्द', 'चोट', 'मोच', 'पेन', 'सीने', 'सीना', 'छाती', 'दिल में', 'दिल की', 'धड़कन', 'जकड़', 'अकड़', 'सुन्न', 'வலி', 'நெஞ்சு', 'நெஞ்ச', 'மார்பு', 'மார்பில்', 'இதய', 'மரத்து', 'சுளுக்கு', 'pain', 'hurt', 'chest', 'heart', 'numb',
    // dizzy, sick
    'चक्कर', 'सिर घूम', 'सर घूम', 'डिज़ी', 'उल्टी', 'उलटी', 'मितली', 'जी मचल', 'बेहोश', 'घबराहट', 'घबरा रह', 'बेचैन', 'तबीयत', 'तबियत', 'ठीक नहीं लग', 'अच्छा नहीं लग', 'தலை சுத்த', 'தலை சுற்ற', 'தலைசுற்ற', 'கிறுகிறு', 'மயக்க', 'வாந்தி', 'குமட்ட', 'படபட', 'சரியில்ல', 'சரி இல்ல',
    'dizzy', 'faint', 'nausea', 'vomit', 'throw up', 'unwell', 'not well', 'light headed', 'lightheaded',
    // cannot breathe. "Not back yet" is something else, see NOT_YET
    'साँस नहीं आ रही', 'सांस नहीं आ रही', 'साँस नहीं ले', 'सांस नहीं ले', 'साँस लेने में', 'सांस लेने में', 'साँस फँस', 'साँस अटक', 'दम घुट', 'மூச்சு விட முடிய', 'மூச்சு முட்ட', 'மூச்சு திணற', 'மூச்சுத் திணற', 'மூச்சு வரல', 'மூச்சு வரவில்ல', 'மூச்சே வர', "can't breathe", 'cannot breathe',
    // help
    'बचाओ', 'मदद', 'गिर गय', 'गिर पड़', 'help', 'உதவி', 'காப்பாத்', 'விழுந்து', 'உயிர்',
  ],
  stop: ['रुको', 'रुक जा', 'रोको', 'बंद करो', 'बस करो', 'ठहरो', 'நிறுத்து', 'போதும்', 'நில்லு', 'stop', 'pause', 'wait', 'स्टॉप', 'ஸ்டாப்'],
};
/** "My breath is not back yet" asks for more rest. Said in the middle of a set it is a reason to stop and ask. */
const NOT_YET = ['साँस नहीं आई', 'सांस नहीं आई', 'साँस नहीं लौट', 'सांस नहीं लौट', 'இன்னும் மூச்சு வர', 'மூச்சு இன்னும் வர', 'not back yet'];
// Lines that contain a stop word on purpose must not stop the workout.
const HARMLESS = /\u092A\u0938\u0940\u0928|\u0BB5\u0BB2\u0BBF\u0BAE\u0BC8|waiting/g; // sweat, strength, waiting
const tidy = (s) => (s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();

/** Share of the expected words that were heard, from 0 to 1. */
export function overlap(heard, expected) {
  const h = tidy(heard).split(' ').filter(Boolean), e = tidy(expected).split(' ').filter(Boolean);
  if (!e.length || !h.length) return 0;
  const pool = [...h];
  let n = 0;
  for (const w of e) {
    const i = pool.findIndex((x) => close(x, w));
    if (i >= 0) { n++; pool.splice(i, 1); }
  }
  return n / e.length;
}
/** Allows a small spelling difference, since a tired voice is rarely written perfectly. */
function close(a, b) {
  if (a === b) return true;
  const max = Math.max(a.length, b.length), d = distance(a, b);
  return d <= Math.max(1, Math.floor(max * 0.34));
}
function distance(a, b) {
  const x = [...a], y = [...b];
  let row = y.map((_, i) => i + 1);
  row.unshift(0);
  for (let i = 1; i <= x.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= y.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (x[i - 1] === y[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[y.length];
}

// Hindi and Tamil letters sit in the same order in Unicode, so one table gives the sound of both.
const SOUND = {};
const put = (from, to, c) => { for (let i = from; i <= to; i++) SOUND[i] = c; };
[[0x01, 0x02, 'n'], [0x05, 0x06, 'a'], [0x07, 0x08, 'i'], [0x09, 0x0a, 'u'], [0x0d, 0x10, 'e'], [0x11, 0x14, 'o'], [0x15, 0x16, 'k'], [0x17, 0x18, 'g'], [0x19, 0x19, 'n'],
  [0x1a, 0x1b, 'c'], [0x1c, 0x1d, 'j'], [0x1e, 0x1e, 'n'], [0x1f, 0x20, 'T'], [0x21, 0x22, 'D'], [0x23, 0x23, 'n'], [0x24, 0x25, 't'], [0x26, 0x27, 'd'], [0x28, 0x29, 'n'],
  [0x2a, 0x2b, 'p'], [0x2c, 0x2d, 'b'], [0x2e, 0x2e, 'm'], [0x2f, 0x2f, 'y'], [0x30, 0x31, 'r'], [0x32, 0x34, 'l'], [0x35, 0x35, 'v'], [0x36, 0x38, 's'], [0x39, 0x39, 'h'],
  [0x3e, 0x3e, 'a'], [0x3f, 0x40, 'i'], [0x41, 0x42, 'u'], [0x45, 0x48, 'e'], [0x49, 0x4c, 'o'], [0x58, 0x59, 'k'], [0x5a, 0x5a, 'g'], [0x5b, 0x5b, 'j'], [0x5c, 0x5d, 'D'], [0x5e, 0x5e, 'p'], [0x5f, 0x5f, 'y']].forEach((x) => put(...x));
/** The bare sounds of a text, without spaces: "हे शाह!" and "हईशा" come out nearly the same. */
export function soundOf(text) {
  let out = '';
  for (const ch of (text || '').normalize('NFC')) {
    const cp = ch.codePointAt(0), base = cp >= 0x900 && cp < 0x980 ? 0x900 : cp >= 0xb80 && cp < 0xc00 ? 0xb80 : null;
    if (base != null) out += SOUND[cp - base] ?? '';
  }
  return out;
}
const VOWELS = 'aeiou';
function soundGap(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : VOWELS.includes(a[i - 1]) && VOWELS.includes(b[j - 1]) ? 0.5 : 1;
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + same);
    }
    row = next;
  }
  return row[b.length] / Math.max(a.length, b.length, 1);
}
/** Did they say the expected line, or the first part of it? Saaras may split or spell a shout its own way. */
export function isChant(heard, expected) {
  if (overlap(heard, expected) >= 0.5) return true;
  const h = soundOf(heard), e = soundOf(expected);
  if (h.length < 2) return false;
  if (soundGap(h, e) <= 0.45) return true;
  if (h.length >= 4 && h.length < e.length) return soundGap(h, e.slice(0, h.length)) <= 0.35; // broke off early
  return h.length > e.length * 1.5 && soundGap(h.slice(0, e.length), e) <= 0.35; // said it again and again
}

/** 'pain' | 'stop' | 'chant' | 'unsure' | 'empty' */
export function readWords(heard, expected, call = '') {
  const h = tidy(heard);
  if (!h) return 'empty';
  const e = tidy(expected);
  let said = h.replace(HARMLESS, ' ');
  const line = `${e} ${tidy(call)}`.replace(HARMLESS, ' '); // the call itself may hold such a word
  const notYet = NOT_YET.map(tidy).filter((w) => said.includes(w));
  for (const w of notYet) said = said.replace(w, ' ');
  for (const kind of ['pain', 'stop']) {
    if (WORDS[kind].some((w) => said.includes(tidy(w)) && !line.includes(tidy(w)))) return kind;
  }
  if (notYet.length || h.split(' ').every((w) => w === 'बस')) return 'stop'; // "enough", said on its own
  return isChant(h, e) ? 'chant' : 'unsure';
}

/** Counts silence. One missed answer is normal, two is a question, more is a stop. */
export class SilenceGuard {
  constructor() { this.missed = 0; }
  answer({ heard, moved }) {
    if (heard) { this.missed = 0; return 'ok'; }
    if (moved) { this.missed = 0; return 'nudge'; } // still exercising, just quiet
    this.missed++;
    return this.missed >= 2 ? 'ask' : 'ok';
  }
}

// What someone may say while resting, or when asked "all okay?". A word must match as a whole, because
// "हाँफ" (panting) is not "हाँ" (yes) and "कमर" (lower back) is not "कम" (less). A star allows any ending.
const WISH = {
  rest: ['आराम', 'साँस*', 'सांस*', 'हाँफ*', 'हांफ*', 'अभी नहीं', 'रुक*', 'समय', 'टाइम', 'मिनट', 'ஓய்வு*', 'மூச்சு*', 'நேரம்', 'நிமிட*', 'rest', 'breath*', 'not yet', 'minute*', 'panting', 'more time'],
  less: ['कम', 'आसान', 'थक*', 'धीरे', 'मुश्किल', 'और नहीं', 'ज़्यादा है', 'ज्यादा है', 'ज़्यादा हो*', 'ज़्यादा था', 'குறை*', 'கஷ்ட*', 'மெதுவா*', 'சோர்*', 'அதிகம்', 'அதிகமா*', 'less', 'easier', 'tired', 'slower', 'too much', 'too hard'],
  why: ['क्यों', 'क्यूँ', 'क्यूं', 'ஏன்', 'why', 'kyun', 'kyon'],
  no: ['नहीं', 'नही', 'मत', 'ना', 'இல்ல*', 'வேண்டா*', 'முடியா*', 'முடியல*', 'no', 'not', 'नो'],
  more: ['और', 'ज़्यादा', 'ज्यादा', 'बढ़ा*', 'இன்னும்', 'கூட்ட*', 'கூடுதல்*', 'more', 'harder'],
  yes: ['हाँ', 'हां', 'ठीक', 'चलो', 'चलें', 'चलते', 'ओके', 'बढ़िया', 'ஆமா', 'ஆமாம்', 'சரி', 'சரிங்க', 'நல்லா', 'நலம்', 'போகலாம்', 'தொடரலாம்', 'ஓகே', 'yes', 'okay', 'ok', 'fine', 'good'],
};
// Small words that change nothing. Anything else in a sentence is a word we did not understand.
const SMALL = 'मैं मुझे मेरा मेरी मेरे हम है हैं हूँ हूं हो था थी जी अब अभी सब थोड़ा थोड़ी थोड़े सा सी एक दो करो करें कर करते दे दो दीजिए चाहिए रहा रही गया गई बहुत यह ये वो तो भी यार भाई बिलकुल बिल्कुल फिर से आगे अच्छा नाम ऐसा नंबर set सेट என் எனக்கு நான் இது அது கொஞ்சம் ரொம்ப வேணும் வேண்டும் கொடு கொடுங்க ஒரு இப்போ இப்போது இருக்கேன் இருக்கிறேன் இருக்கு எல்லாம் தான் வாங்க பண்ணு செய் i am im i\'m it is a an the me my let us let\'s go give please bit little now so that was this all'.split(' ').map(tidy);
const hits = (list, said, words) => list.filter((x) => { const w = tidy(x); return x.endsWith('*') ? words.some((y) => y.startsWith(w)) : w.includes(' ') ? ` ${said} `.includes(` ${w} `) : words.includes(w); });

/**
 * 'pain', 'stop', 'rest', 'less', 'why', 'no', 'more', 'yes' or null. The careful meaning always wins.
 * "More" and "yes" lead to more work, so they count only when we understood the whole sentence.
 */
export function wish(text) {
  const said = tidy(text), words = said.split(' ').filter(Boolean), read = readWords(text, '');
  if (NOT_YET.some((w) => said.includes(tidy(w)))) return read === 'pain' ? 'pain' : 'rest';
  if (read === 'pain' || read === 'stop') return read;
  const kind = Object.keys(WISH).find((k) => hits(WISH[k], said, words).length);
  if (!kind) return null;
  return (kind === 'more' || kind === 'yes') && strange(text) ? null : kind;
}
// Somebody who says this needs a person, not a workout. "I am dying!" as a joke in the last rep is not on the list.
const HEAVY = ['आत्महत्या', 'ख़ुदकुशी', 'सुसाइड', 'मरना चाह', 'मर जाना चाह', 'जीना नहीं', 'जीने का मन नहीं', 'जीने की इच्छा नहीं', 'जान देना', 'जान दे दूँ', 'ज़िंदगी से', 'ज़िन्दगी से', 'ज़िंदगी ख़त्म', 'ज़िन्दगी ख़त्म', 'ख़ुद को ख़त्म', 'ख़ुद को मार',
  'தற்கொலை', 'சூசைட்', 'சாகணும்', 'சாக வேண்டும்', 'சாக விரும்ப', 'வாழ பிடிக்க', 'வாழப் பிடிக்க', 'வாழ விருப்ப', 'வாழ்க்கையே வேண்டா', 'உயிரை விட', 'உயிரை மாய்', 'suicide', 'kill myself', 'want to die', 'end my life'];
const bare = (s) => tidy(s.normalize('NFD').replace(/\u093c/g, '')); // the dot under a letter is often left out
export function heavy(text) { const said = bare(text ?? ''); return HEAVY.some((w) => said.includes(bare(w))); }

/** How many words of a sentence we do not know. Then someone else should read it too. */
export function strange(text) {
  const said = tidy(text), all = Object.values(WISH).flat();
  return said.split(' ').filter((w) => w && !SMALL.includes(w) && !hits(all, w, [w]).length && !hits(all.filter((x) => x.includes(' ')), said, [w]).some((x) => tidy(x).split(' ').includes(w))).length;
}
