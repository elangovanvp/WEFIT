// Khamoshi Guard: the app always knows what should be said next, so silence or other words
// mean something. Plain code decides first. Prism is asked only when code is not sure.

const WORDS = {
  pain: ['दर्द', 'चक्कर', 'चोट', 'मोच', 'घबराहट', 'साँस नहीं', 'सांस नहीं', 'सीने', 'உயிர்', 'வலி', 'தலை சுத்த', 'மயக்க', 'நெஞ்சு', 'pain', 'hurt', 'dizzy', 'chest', 'faint', "can't breathe", 'पेन', 'डिज़ी',
    'बचाओ', 'मदद', 'गिर गय', 'बेहोश', 'help', 'உதவி', 'காப்பாத்', 'விழுந்து'],
  stop: ['रुको', 'रुक जा', 'रोको', 'बंद करो', 'बस करो', 'ठहरो', 'நிறுத்து', 'போதும்', 'நில்லு', 'stop', 'pause', 'wait', 'स्टॉप', 'ஸ்டாப்'],
};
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
  const said = h.replace(HARMLESS, ' '), line = `${e} ${tidy(call)}`.replace(HARMLESS, ' '); // the call itself may hold such a word
  for (const kind of ['pain', 'stop']) {
    if (WORDS[kind].some((w) => said.includes(tidy(w)) && !line.includes(tidy(w)))) return kind;
  }
  if (h.split(' ').every((w) => w === 'बस')) return 'stop'; // "enough", said on its own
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

// What someone may say while resting, or when asked "all okay?". Single words match from their start.
const WISH = {
  no: ['नहीं', 'नही', 'मत', 'இல்ல', 'வேண்டாம்', 'முடியா', 'no', 'not', 'नो'],
  why: ['क्यों', 'क्यूँ', 'क्यूं', 'ஏன்', 'why', 'kyun', 'kyon'],
  less: ['कम', 'आसान', 'थक', 'थका', 'धीरे', 'मुश्किल', 'भारी', 'और नहीं', 'ज़्यादा है', 'ज्यादा है', 'ज़्यादा हो', 'குறை', 'கஷ்ட', 'மெதுவா', 'சோர்', 'less', 'easier', 'tired', 'slower', 'too much'],
  more: ['और', 'ज़्यादा', 'ज्यादा', 'बढ़ा', 'இன்னும்', 'கூட்ட', 'அதிக', 'more', 'harder'],
  yes: ['हाँ', 'हां', 'ठीक', 'चलो', 'चलें', 'ओके', 'ஆமா', 'சரி', 'நல்லா', 'நலம்', 'போகலாம்', 'ஓகே', 'yes', 'okay', 'ok', 'fine'],
};
/** 'pain', 'stop', 'no', 'why', 'less', 'more', 'yes' or null. The safe meaning always wins. */
export function wish(text) {
  const said = tidy(text), words = said.split(' ');
  const read = readWords(text, '');
  if (read === 'pain' || read === 'stop') return read;
  const has = (list) => list.some((w) => (tidy(w).includes(' ') ? said.includes(tidy(w)) : words.some((x) => x.startsWith(tidy(w)))));
  if (has(WISH.less)) return 'less';
  return ['why', 'no', 'more', 'yes'].find((k) => has(WISH[k])) ?? null;
}
