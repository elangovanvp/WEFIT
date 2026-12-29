// What did they mean? Plain rules for English, Hindi and Tamil, in their own script or in Latin letters, mixed
// as people really speak. Pure and offline: the same words always give the same actions. Anything unsure gives
// nothing, and then (only if the person agrees) Sarvam 105B is asked. Urgent words always win.

/** Things to tap or say, in each language. Every one is understood by parse() without a network (tests hold this). */
export const EXAMPLES = {
  en: ['I only have 15 minutes', 'The gym is closed', 'I slept badly', 'No paneer today', 'I drank 2 glasses of water', 'Move dinner to 9', 'Why this plan?'],
  hi: ['मेरे पास सिर्फ़ 15 मिनट हैं', 'जिम बंद है', 'नींद ठीक से नहीं आई', 'आज पनीर नहीं है', 'मैंने 2 गिलास पानी पिया', 'डिनर 9 बजे कर दो', 'यह प्लान क्यों?'],
  ta: ['எனக்கு 15 நிமிடம் தான் இருக்கு', 'ஜிம் மூடியிருக்கு', 'சரியா தூங்கல', 'இன்னைக்கு பனீர் இல்ல', 'ரெண்டு கிளாஸ் தண்ணி குடிச்சேன்', 'டின்னர் 9 மணிக்கு மாத்து', 'ஏன் இந்த திட்டம்?'],
};

/** Hindi is spelled in more than one way: the dot under a letter and the half moon over it are often left out. */
const plain = (s) => s.normalize('NFD').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902').normalize('NFC');
const tidy = (text) => plain(String(text ?? '').slice(0, 600).toLowerCase())
  .replace(/[\u0966-\u096f]/g, (c) => c.charCodeAt(0) - 0x0966).replace(/[\u0be6-\u0bef]/g, (c) => c.charCodeAt(0) - 0x0be6)
  .replace(/[\u2018\u2019'`]/g, '').replace(/[\u200b-\u200d]/g, '')
  .replace(/(\d)\s*([ap])\.\s?m\.?/g, '$1 $2m').replace(/(\d)(?=[a-z\u0900-\u0dff])/g, '$1 ')
  .replace(/[^\p{L}\p{M}\p{N}:.,;!?\u0964 ]+/gu, ' ').replace(/(?<!\d)[.:]|[.:](?!\d)/g, ' , ').replace(/[!?;\u0964,]+/g, ' , ')
  .replace(/\s+/g, ' ').trim();

// A pattern matches from the start of a word. `$` after a word means it must also end there; without it,
// endings may follow, which Tamil and Hindi need ("ஜிம்ல", "டின்னர").
const START = '(?<![\\p{L}\\p{M}\\p{N}])', END = '(?![\\p{L}\\p{M}\\p{N}])';
const re = (source, flags = 'u') => new RegExp(`${START}(?:${plain(source).replace(/~/g, END)})`, flags);
const any = (...sources) => re(sources.join('|'));

/** Splits at commas, full stops and "but". With `and`, also at "and", for things that must not reach across it. */
const BUT = re('(?:but|lekin|magar|लेकिन|मगर|ஆனா|ஆனால்|aana|aanaa|however)~', 'gu');
const AND = re('(?:and|also|then|plus|so|because|aur|और|तो|அப்புறம்|மற்றும்|appuram)~', 'gu');
const clauses = (said, and = true) => said.replace(BUT, ',').replace(and ? AND : /$^/, ',').split(',').map((s) => s.trim()).filter(Boolean);

// ---------- urgent ----------
const URGENT = any(
  'chest (?:pain|hurt|ache|tight|pressure|discomfort)', 'pain in (?:my |the )?chest', 'chest is (?:hurting|paining|tight|heavy)',
  '(?:cant|cannot|can not|unable to|not able to|hard to|trouble|difficulty|struggling to) breath', 'short(?:ness)? of breath', 'breathless',
  'faint(?:ed|ing|s)?~', 'passed out', 'passing out', 'black(?:ed|ing)? out', 'collaps', 'unconscious', 'heart attack', 'stroke~',
  'dizz', 'light ?headed', 'vomit', 'throwing up', 'bleeding', 'fracture', 'broke my', 'emergency', 'ambulance',
  'pain(?:s|ful|ing)?~', 'hurt(?:s|ing)?~', 'injur', 'sprain', '(?:twisted|rolled) my (?:ankle|knee|back|wrist)', 'pulled a muscle', 'headache', 'numb(?:ness)?~',
  'दर्द(?!नाक)', 'दुख रह', 'दुखत', 'चोट(?!ी)', 'मोच', 'सीने में (?:भारी|जकड|दबाव)', 'छाती में (?:भारी|जकड|दबाव)',
  'सांस (?:ही )?(?:नहीं (?:आ|ले)|फंस|अटक|रुक रह)', 'सांस लेने में (?:दिक्कत|तकलीफ|परेशानी|मुश्किल)', 'दम घुट',
  'बेहोश', 'चक्कर', 'उल्टी', 'उलटी~', 'खून~', 'धडकन (?:बहुत )?तेज', 'गिर (?:गया|गई|पडा|पडी)', 'फ्रैक्चर',
  'வலி(?!மை)', 'மூச்சு (?:விட (?:முடிய|கஷ்ட)|திணற|முட்ட|அடைக்|வரல|வரவில்ல)', 'மூச்சுத் ?திணற', 'மயக்க', 'மயங்கி', 'தலை ?சுத்', 'தலை ?சுற்', 'வாந்தி', 'ரத்த', 'இரத்த', 'காயம்', 'அடிபட்ட', 'அடி பட்ட', 'சுளுக்', 'கீழ(?:ே)? விழுந்த',
  'dard~', 'dukh rah', 'dukhta~', 'dukhti~', 'chot~', 'chakkar', 'behosh', 'ulti~', 'saans (?:nahi|nahin) (?:aa|le)', 'saans lene (?:me|mein) (?:dikkat|takleef|problem)', 'dam ghut',
  'vali~', 'valikk?[iu]', 'valikuthu', 'mayakk?am', 'thala ?(?:suth|sutt|suth)', 'vaa?nthi', 'moo?chu vid(?:a)? mudiy', 'moo?chu (?:varala|thinar)',
);
// "No pain", "I'm not dizzy", "दर्द नहीं है", "வலி இல்ல". "The pain is not going away" stays urgent.
const NOT_BEFORE = re('(?:no|not|never|without|nothing|isnt|arent|dont|doesnt|didnt|havent|hasnt|zero|bina|बिना)~(?: (?:any|a|an|in|have|having|got|feel|feeling|really|very|so|much|at all|more|the|my|of|chest|knee|back|leg|shoulder|neck|muscle|कोई|कुछ|koi|kuch)~){0,2} *$');
const NOT_AFTER = new RegExp(`^[^ ]*(?: (?:तो|भी|बिल्कुल|बिलकुल|अब|कोई|कुछ|अभी|to|bhi|bilkul|ab|எதுவும்|ஏதும்|இப்ப|இப்போ)){0,2} (?:${plain('नहीं')}(?! (?:${plain('जा|कम|सह|रुक|हट|गया|गई|ठीक|मिट|छूट')}))|nahin? (?!ja|kam|ruk)|nahin?$|இல்ல|கிடையாது|illai?${END}|ila${END})|^[ -]?free${END}|^(?: (?:is|has|have))?(?: all)? (?:gone|went away|went)${END}|^(?:க்கல|க்கவில்ல|kkala|kkavilla)`, 'u');
const urgentIn = (said) => clauses(said).some((c) => {
  for (const m of c.matchAll(new RegExp(URGENT.source, 'gu'))) {
    const before = c.slice(0, m.index), after = c.slice(m.index + m[0].length);
    if (/(?:^| )(?:no|not) (?:pain|problem) (?:no|at) /.test(before)) continue;
    if (!NOT_BEFORE.test(before) && !NOT_AFTER.test(after) && !/(?:வலிக்கல|valikkala|valikkavilla)/.test(m[0] + after.slice(0, 6))) return true;
  }
  return false;
});

// ---------- stop, undo, why ----------
const STOP = /^(?:(?:please|ok|okay|coach|tara) )*(?:stop|pause|halt)(?: (?:now|please|it|everything|the (?:workout|session|training|exercise)|my (?:workout|session|training)))*(?: please)?$/u;
const STOP_HI_TA = new RegExp(`^(?:${plain('रुको|रुकिए|रुकिये|रुक जाओ|रोको|रोक दो|बस करो|बस|बंद करो|कसरत रोको|कसरत बंद करो|ruko|rukiye|ruk jao|bas karo|bas|band karo|நிறுத்து|நிறுத்துங்க|நிறுத்துங்கள்|போதும்|நில்லு|niruthu|niruthunga|podhum|pothum|nillu|stop karo|stop pannu|ஸ்டாப்|स्टॉप')})(?: (?:${plain('அப்பா|ப்ளீஸ்|प्लीज|please|अभी|now')}))?$`, 'u');
const UNDO = any(
  'undo~', 'cancel that~', 'revert(?: that| it)?~', 'put (?:it|that) back', 'go back to (?:how it was|before)', 'take that back',
  'वापस (?:लो|ले लो|करो|कर दो)', 'पहले जैसा', 'अनडू', 'wapas (?:lo|karo|kar do)', 'pehle jaisa',
  'திரும்பப் ?பெறு', 'பழைய ?(?:படி|மாதிரி)', 'அன்டூ', 'அன்டு~', 'ரத்து செய்',
);
const WHY = any('why~', 'how come~', 'क्यों', 'क्यूं', 'kyun?~', 'kyon~', 'kyu~', 'ஏன்~', 'எதுக்கு~', 'yen~', 'ethukku~', 'edhukku~');

// ---------- the parts of a day ----------
const ITEM = {
  breakfast: any('breakfast', 'नाश्ता', 'नाश्ते', 'nashta', 'nashte', 'காலை (?:டிபன்|உணவு|சாப்பாடு)', 'டிபன்', 'kaalai (?:tiffin|saapa?adu)', 'tiffin'),
  lunch: any('lunch', 'लंच', 'दोपहर (?:का |के )?(?:खाना|खाने|भोजन)', 'do?pahar (?:ka |ke )?khaa?n[ae]', 'லஞ்ச்', 'மதிய ?(?:உணவு|சாப்பாட)', 'madhiya saapa?ad'),
  dinner: any('dinner', 'supper', 'डिनर', 'रात (?:का |के )?(?:खाना|खाने|भोजन)', 'raat (?:ka |ke )?khaa?n[ae]', 'டின்னர', 'இரவு ?(?:உணவு|சாப்பாட)', 'ராத்திரி சாப்பாட', 'iravu saapa?ad', 'raa?thiri saapa?ad'),
  winddown: any('wind ?down', 'winding down', 'विंड ?डाउन', 'ஓய்வு நேரம்'),
  sleep: any('sleep~', 'bed ?time', 'सोने का (?:समय|टाइम)', 'sone ka (?:time|samay)', 'தூங்(?:கும்|கற|குற) (?:நேரம்|நேரத்)', 'thoongura neram'),
  train: any('training', 'train~', 'work ?out', 'session', 'exercise', 'कसरत', 'वर्क ?आउट', 'व्यायाम', 'kasrat', 'பயிற்சி', 'உடற்பயிற்சி', 'வொர்க் ?அவுட', 'ஒர்க் ?அவுட', 'payirchi'),
};
const GYM = any('gym~', 'जिम', 'ஜிம்');
const itemIn = (c) => Object.keys(ITEM).find((k) => ITEM[k].test(c)) ?? null;
/** Food words too, so "dinner" and "खाना" alone can be told apart by the hour. */
const MEAL_WORD = any('खाना', 'खाने', 'khaa?n[ae]~', 'சாப்பாட', 'saapa?ad', 'meal~', 'food~');

// ---------- numbers ----------
const NUMBERS = {
  1: 'a|an|one|एक|ek|ஒரு|ஒன்று|ஒண்ணு|oru|onnu', 2: 'two|दो|do|ரெண்டு|இரண்டு|rendu|irandu', 3: 'three|तीन|teen|மூணு|மூன்று|moonu', 4: 'four|चार|char|chaar|நாலு|நான்கு|naalu',
  5: 'five|पांच|paanch|panch|அஞ்சு|ஐந்து|anju', 6: 'six|छह|छ|chhe|cheh|ஆறு|aaru', 7: 'seven|सात|saat|ஏழு|ezhu', 8: 'eight|आठ|aath|எட்டு|ettu', 9: 'nine|नौ|nau|ஒன்பது|ombadhu', 10: 'ten|दस|das|பத்து|pathu',
  11: 'eleven|ग्यारह|gyarah|பதினொரு|பதினொன்று', 12: 'twelve|बारह|barah|பன்னிரண்டு', 15: 'fifteen|पंद्रह|pandrah|பதினைந்து|பதினஞ்சு|pathinanju', 20: 'twenty|बीस|bees|இருபது|irupathu',
  25: 'twenty five|पच्चीस|pachees|pachis|இருபத்தைந்து|இருபத்தஞ்சு', 30: 'thirty|तीस|tees|முப்பது|muppathu', 40: 'forty|चालीस|chalis|நாற்பது|naapathu', 45: 'forty five|पैंतालीस|paintalis|நாற்பத்தைந்து', 60: 'sixty|साठ|saath|அறுபது', 90: 'ninety',
};
/** Words that a number may stand in front of. Only there is "do" two and "a" one. */
const UNIT = 'min|मिनट|मिनिट|நிமி|nimi|hour|hr|घंट|ghant|मणि|மணி|mani|बजे|baje|oclock|o clock|[ap]m(?![a-z])|glass|गिलास|ग्लास|gilas|கிளாஸ்|டம்ளர|tumbler|cup|कप|கப்|bottle|बोतल|பாட்டில|litre|liter|लीटर|லிட்டர|ml|roti|chapati|chappathi|phulka|रोटी|चपाती|சப்பாத்தி|ரொட்டி|idli|इडली|இட்லி|dosa|डोसा|தோசை|egg|अंड|முட்டை|bowl|katori|कटोरी|कटोरा|கிண்ண|plate|प्लेट|பிளேட்|piece|slice|banana|kela|केल|வாழைப்|apple|सेब|paratha|पराठ|serving';
const digits = (said) => {
  let s = said
    .replace(re('(?:an? )?hour and a half~|one and a half hours?~|डेढ घंट[^ ]*|dedh ghant[^ ]*|ஒன்றரை மணி(?: நேர[^ ]*)?', 'gu'), '90 minutes')
    .replace(re('half (?:an |a )?hour~|आधा घंट[^ ]*|आधे घंट[^ ]*|aadh[ae] ghant[^ ]*|அரை மணி(?: ?நேர[^ ]*)?|ara(?:i)? mani(?: neram)?', 'gu'), '30 minutes')
    .replace(re('साढे |sadhe |saade ', 'gu'), 'half past ').replace(re('सवा |sawa ', 'gu'), 'quarter past ').replace(re('पौने |paune ', 'gu'), 'quarter to ');
  for (const [n, list] of Object.entries(NUMBERS).sort((a, b) => b[0] - a[0])) {
    s = s.replace(re(`(?:${list})(?= (?:${UNIT}))`, 'gu'), n);
    if (n > 1) s = s.replace(re(`(?<=(?:to|at|past|quarter to|till) )(?:${list})~`, 'gu'), n);
  }
  s = s.replace(re('(?<=(?:half past|quarter past|quarter to) )(?:one|एक|ek)~', 'gu'), '1');
  return s.replace(/(\d+(?:\.\d+)?) ?(?:hours?|hrs?|घंटा|घंटे|घंटो|ghanta|ghante)(?![\p{L}\p{M}])|(\d+(?:\.\d+)?) ?(?:மணி ?நேர[^ ]*|mani ?neram)/gu, (_, a, b) => `${Math.round((a ?? b) * 60)} minutes`);
};

// ---------- times ----------
const PM = any('pm~', 'evening', 'night', 'tonight', 'afternoon', 'शाम', 'रात', 'दोपहर', 'shaa?m~', 'raat~', 'மாலை', 'சாயங்கால', 'ராத்திரி', 'இரவு', 'maalai', 'raa?thiri', 'iravu', 'sayang?kaalam');
const AM = any('am~', 'morning', 'सुबह', 'सवेरे', 'subah', 'savere', 'காலை', 'காலையில', 'kaalai');
const AT = '(half past |quarter past |quarter to )?(\\d{1,2})(?:[:.](\\d\\d))?(?![\\d\\p{L}])(?: ?(am|pm|बजे|baje|oclock|o clock|மணிக்கு|மணிக்கி|மணி|manikk?[iu]|mani))?';
export const DEFAULT_AT = { breakfast: '08:00', lunch: '13:00', dinner: '20:00', train: '18:00', winddown: '22:00', sleep: '22:30' };
const mins = (hm) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));
const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Minutes after midnight for one match of AT, or null. `half` is 'am', 'pm' or null; `near` picks when neither is said. */
function clock(m, half, near) {
  let h = Number(m[2]), min = Number(m[3] ?? 0);
  const side = m[4] === 'am' || m[4] === 'pm' ? m[4] : half;
  if (h > 23 || min > 59) return null;
  if (m[1] === 'half past ') min = 30;
  if (m[1] === 'quarter past ') min = 15;
  if (m[1] === 'quarter to ') { min = 45; h = (h + 23) % 24; }
  if (h > 12 || h === 0) return h * 60 + min;
  const early = (h % 12) * 60 + min, late = early + 720;
  if (side === 'am') return early;
  if (side === 'pm') return late === 720 + min && h === 12 && near && (mins(near) >= 1200 || mins(near) < 240) ? min : late; // "12 at night"
  const far = (t) => { const d = Math.abs(t - mins(near)); return Math.min(d, 1440 - d); };
  return far(late) <= far(early) ? late : early;
}
const halfOf = (c) => (AM.test(c) ? 'am' : PM.test(c) ? 'pm' : null);

// ---------- moving, skipping, bringing back ----------
const PAST = any('had~', 'ate~', 'eaten~', 'did~', 'was~', 'were~', 'slept~', 'woke~', 'finished~', 'walked~', 'ran~', 'खाया', 'खाई', 'खाए', 'खा लिया', 'किया', 'सोया', 'सोई', 'उठा', 'khaa?ya', 'khaa?yi', 'kiya~', 'soya (?:tha|thi)', 'சாப்பிட்ட', 'சாப்டேன்', 'சாப்ட்', 'பண்ண(?:ினேன்|ிட்டேன்)', 'தூங்கினேன்', 'saapt', 'sapten');
const MOVE = any('move~', 'shift', 'push~', 'change~', 'reschedul', 'delay', 'postpone', 'make (?:it|my|the)', 'set~', 'खिसक', 'बदल', 'कर दो', 'कर दें', 'करो~', 'करना~', 'करूंग', 'रखो', 'रख दो', 'रखना', 'kar do~', 'karo~', 'karna~', 'rakh', 'badal', 'shift kar', 'மாத்த', 'மாத்து', 'மாற்ற', 'மாற்று', 'வைங்க', 'வை~', 'வச்சு', 'தள்ளி', 'பண்ணு', 'maath', 'mathu~', 'vai~', 'pannu', 'thall');
const moves = (said) => {
  const out = [];
  for (const c of clauses(said)) {
    if (PAST.test(c) || WHY.test(c)) continue;
    const moving = MOVE.test(c);
    let item = itemIn(c) ?? (moving && GYM.test(c) ? 'train' : null);
    const found = [...c.matchAll(new RegExp(`(?:(to|at|till|for|by) )?${AT}`, 'gu'))].filter((m) => !/^ ?(?:min|मिनट|मिनिट|நிமி|nimi|glass|गिलास|கிளாஸ்)/.test(c.slice(m.index + m[0].length)));
    const m = found.find((x) => x[1] === 'to') ?? found.find((x) => x[5] || x[4] !== undefined || x[2] || x[1]) ?? null;
    if (!m || m[1] === 'by') continue;
    const timed = m[1] || m[2] || m[4] || m[5];
    if (!item && moving && MEAL_WORD.test(c)) { const h = Number(m[3]); item = halfOf(c) === 'am' ? 'breakfast' : h >= 6 && h <= 11 || h >= 18 ? 'dinner' : 'lunch'; }
    if (!item || !timed || (!moving && !m[5] && !m[1])) continue;
    const at = clock([m[0], m[2], m[3], m[4], m[5]], halfOf(c), DEFAULT_AT[item]);
    if (at != null) out.push({ type: 'move', item, to: hm(at), _from: c });
  }
  return out;
};
const NEG_AFTER_SKIP = any('dont~', 'do not~', 'never~', 'not (?:to )?skip', 'मत~', 'नहीं (?:छोड|skip)', 'छोडना (?:नहीं|मत)', 'छोडनी नहीं', 'mat (?:chhod|chod|skip)', 'nahi (?:chhod|chod)', 'விடாத', 'விடக் ?கூடாது');
const SKIP_BEFORE = '(?:skip|skipping|cancel|drop|no|not doing|not going to (?:do )?|wont (?:do )?|cant (?:do )?|leave out)';
const SKIP_AFTER = '(?:skip|cancel|छोड|रहने दो|नहीं (?:करनी|करना|करूंग|कर (?:पा|सक)|होगी)|नहीं$|nahi (?:karn|karung|kar (?:pa|sak))|nahi$|nahin$|chhod|chod|rehne do|வேண்டா|வேணா|ஸ்கிப்|இல்ல|பண்ண (?:மாட்ட|முடியா)|venda|vena|vendam|pannala|panna maatt)';
const WORD = {
  breakfast: 'breakfast|नाश्ता|नाश्ते|nashta|டிபன்|காலை (?:உணவு|சாப்பாடு)|tiffin', lunch: 'lunch|लंच|लஞ்ச்|லஞ்ச்|दोपहर का खाना|மதிய (?:உணவு|சாப்பாடு)',
  dinner: 'dinner|डिनर|रात का खाना|raat ka khana|டின்னர்|இரவு (?:உணவு|சாப்பாடு)', train: 'training|work ?out|session|exercise|कसरत|वर्क ?आउट|व्यायाम|kasrat|பயிற்சி|உடற்பயிற்சி|வொர்க் ?அவுட்|ஒர்க் ?அவுட்|payirchi',
  winddown: 'wind ?down', sleep: 'bed ?time',
};
const skips = (said) => {
  const out = [];
  for (const c of clauses(said)) {
    if (NEG_AFTER_SKIP.test(c) || WHY.test(c) || PAST.test(c)) continue;
    for (const [item, names] of Object.entries(WORD)) {
      const gym = item === 'train' ? `|${START}(?:skip|skipping) (?:the |my )?gym${END}` : '';
      const skip = new RegExp(`${START}(?:${plain(SKIP_BEFORE)} (?:(?:the|my|todays|todays) )?(?:${plain(names)})${END}(?! (?:equipment|gear|clothes))|(?:${plain(names)})[^ ]* (?:(?:आज|aaj|today|இன்னைக்கு|இன்று|innaikk?[iu]) )?${plain(SKIP_AFTER)})${gym}`, 'u');
      const restore = new RegExp(`${START}(?:(?:restore|bring back|add back|put back) (?:(?:the|my|todays) )?(?:${plain(names)})|(?:add|put|bring) (?:(?:the|my) )?(?:${plain(names)}) back|(?:${plain(names)})[^ ]* (?:${plain('वापस (?:जोड|लाओ|रख|करो)|फिर से जोड|wapas (?:jod|lao|rakh|karo)|திரும்ப(?:வும்)? (?:சேர்|வை)|மறுபடி(?:யும்)? (?:சேர்|வை)')}))`, 'u');
      if (restore.test(c)) out.push({ type: 'restore', item });
      else if (skip.test(c)) out.push({ type: 'skip', item });
    }
  }
  return out;
};

// ---------- the body, the gym, the gear ----------
const GYM_SHUT = any(
  'gym(?:s)? (?:is |was |stays |will be )?(?:closed|shut|locked|unavailable)', 'gym (?:isnt|is not|not) (?:open|available)', '(?:closed|shut) gym', 'no gym(?! (?:equipment|gear|clothes|shoes|bag))', '(?:cant|cannot|can not|unable to) (?:go to|get to|make it to|reach|use) (?:the )?gym',
  'जिम (?:आज |अभी )?(?:बंद|नहीं (?:खुला|जा|है))', 'आज जिम नहीं', 'gym (?:aaj )?(?:band|bandh)', 'gym (?:nahi|nahin) (?:ja|khula)', 'gym (?:closed|close|band) hai',
  'ஜிம்[^ ]* (?:(?:இன்னைக்கு|இன்று) )?(?:மூடி|பூட்டி|லீவ|க்ளோஸ்|கிளோஸ்|இல்ல|கிடையாது|சாத்தி|போக முடிய)', 'gym (?:innaikk?[iu] )?(?:leave|moodi|poo?tt?i|illa|close)',
);
const NO_GEAR = any(
  '(?:no|without|dont have|do not have|havent got|got no) (?:any |the |my )?(?:gym )?(?:equipment|gear|weights~|dumbbells?|kit~)', '(?:body ?weight) only', 'no (?:equipment|gear|dumbbells?)',
  '(?:equipment|gear|dumbbells?|सामान|उपकरण|डंबल|डम्बल|इक्विपमेंट)[^ ]* (?:(?:भी|तो|आज|कोई) )?नहीं', 'बिना (?:किसी )?(?:सामान|उपकरण|डंबल|डम्बल|इक्विपमेंट)', 'कोई (?:सामान|उपकरण) नहीं',
  '(?:saman|saaman|samaan|equipment|dumbbells?) (?:(?:aaj|bhi) )?(?:nahi|nahin)~', 'bina (?:saman|saaman|samaan|equipment|dumbbell)',
  '(?:கருவி|உபகரண|டம்பல்|எக்யூப்மென்ட்|எக்விப்மென்ட்|சாமான்)[^ ]* (?:[^ ]+ )?(?:இல்ல|கிடையாது)', '(?:equipment|dumbbells?|karuvi) (?:ethuvum |edhuvum )?(?:illa|illai|kidaiyathu)',
);
const BADLY = any(
  '(?:slept|sleeping|sleep) (?:very |so |really |quite )?(?:badly|poorly|terribly|bad~)', '(?:did ?nt|did not|could ?nt|could not|couldnt|cant|cannot) (?:get (?:much |enough |any )?sleep|sleep(?! badly| poorly))', 'not (?:get|got) (?:much |enough |any )?sleep', 'not slept',
  '(?:bad|poor|terrible|broken|little|no|less|hardly any|barely any) sleep(?! (?:pill|medicine))', '(?:hardly|barely) slept', 'up all night', 'insomnia', 'slept (?:only |just )?(?:for )?(?:only |just )?[1-5] ?(?:hours?|hrs?)', 'only slept',
  'नींद (?:(?:ठीक से|अच्छी|अच्छे से|पूरी|बिल्कुल) )?(?:नहीं (?:आई|आयी|आ|हुई|मिली)|खराब|कम)', '(?:ठीक से|अच्छे से|रात भर) (?:नहीं (?:सोया|सोई|सो पा)|सोया नहीं|सोई नहीं|सो नहीं)', 'सो नहीं (?:पाया|पाई|सका|सकी)', 'कम (?:सोया|सोई)', 'रात भर जाग',
  '(?:neend|nind) (?:(?:theek se|achhi|poori) )?(?:nahi|nahin|kharab|kam)', 'theek se (?:nahi soya|soya nahi|so nahi)', 'raat bhar (?:jaag|jaga|nahi soya)', 'kam soya',
  '(?:(?:சரியா|சரியாக|நல்லா) )?தூங்க(?:ல~|வில்ல|லை|வே இல்ல|முடியல|வே முடியல)', 'தூக்கம் (?:(?:சரியா|சரியாக|நல்லா) )?(?:வரல|வரவில்ல|இல்ல|கெட்ட)',
  '(?:(?:sariya|nalla) )?thoongala', 'thoongave illa', 'thookkam (?:(?:sariya|nalla) )?(?:varala|illa)',
);
const SORE = any(
  'sore~(?! throat| eyes?)', 'soreness', 'doms~', '(?:legs?|body|muscles?|arms?|back|thighs?) (?:is |are |feels? |feeling )?(?:very |so |really )?(?:stiff|aching|achy)', 'stiff (?:legs?|body|muscles?)', 'aching (?:legs?|body|muscles?|arms?)', 'muscle ache',
  'अकड', 'बदन टूट', 'शरीर टूट', 'मांसपेशियां (?:थकी|अकडी)', 'सोर (?:है|हूं)', 'body (?:akad|toot)', 'akad (?:gaya|gayi|raha)',
  '(?:உடம்பு|கால்|தசை|கை)[^ ]* (?:ரொம்ப )?(?:இறுக்க|அசதி)', 'அசதியா', 'உடம்பு வலி', 'asathi(?:ya)?',
);
const NOT_SORE = re('(?:not|no|never|isnt|arent|dont|didnt|did not|without)~(?: (?:any|feeling|really|very|so|too|at all|that)~){0,2} *$');
const NOT_SORE_AFTER = new RegExp(`^[^ ]*(?: (?:${plain('तो|भी|बिल्कुल')}))? (?:${plain('नहीं')}|nahin?${END}|இல்ல|illai?${END})`, 'u');
const asserted = (said, pattern) => clauses(said).some((c) => {
  const m = c.match(pattern);
  return !!m && !NOT_SORE.test(c.slice(0, m.index)) && !NOT_SORE_AFTER.test(c.slice(m.index + m[0].length));
});

// ---------- food ----------
/** The words for a food, and the English name the planner knows it by. */
const FOODS = [
  ['paneer', 'paneer|panner|पनीर|பனீர்|பன்னீர்'], ['curd', 'curds?~|dahi~|yog(?:h)?urt|दही~|தயிர்|thayir'], ['milk', 'milk~|doodh~|dudh~|दूध~|பால்~|paal~'],
  ['egg', 'eggs?~|anda~|ande~|अंडा|अंडे|अंडों|முட்டை|muttai'], ['chicken', 'chicken|murga|चिकन|मुर्ग|சிக்கன்|கோழி|kozhi'], ['fish', 'fish~|mach[hl]?li|मछली|மீன்~|meen~'],
  ['dal', 'dh?a+l~|दाल~|பருப்பு|paruppu'], ['rice', 'rice~|chawal|चावल|சோறு|சாதம்|அரிசி|saa?dham|saa?dam|soru~'], ['roti', 'rotis?~|chapp?att?h?is?~|phulkas?~|रोटी|रोटियां|चपाती|சப்பாத்தி|ரொட்டி'],
  ['idli', 'idl[iy]s?~|इडली|இட்லி'], ['dosa', 'dosas?~|dosai|डोसा|डोसे|தோசை'], ['sambar', 'sambh?ar|सांभर|சாம்பார'], ['poha', 'poha|पोहा|போஹா|அவல்~|aval~'], ['upma', 'upma|उपमा|உப்மா'],
  ['paratha', 'parath?as?~|पराठ|பரோட்டா'], ['banana', 'bananas?~|kel[ae]~|केला|केले|வாழைப்பழ'], ['apple', 'apples?~|सेब~|ஆப்பிள்'], ['fruit', 'fruits?~|फल~|பழம்~|pazham~'],
  ['soy', 'soy~|soya (?:chunk|milk)|सोयाबीन|सोया (?:चंक|दूध)|சோயா'], ['tofu', 'tofu|टोफू'], ['sprouts', 'sprouts?~|अंकुरित|முளைகட்டிய'], ['chana', 'chana~|chick ?peas?~|chhole|chole~|चना|चने|छोले|கொண்டைக்கடலை|சுண்டல்|sundal'],
  ['rajma', 'rajma|राजमा|ராஜ்மா'], ['oats', 'oats?~|ओट्स|ஓட்ஸ்'], ['bread', 'bread~|ब्रेड|பிரெட்'], ['peanut', 'peanuts?~|मूंगफली|வேர்க்கடலை|நிலக்கடலை'],
  ['vegetables', 'vegetables?~|veggies~|sabz?ji?~|सब्जी|காய்கறி|பொரியல்|poriyal'], ['salad', 'salad|सलाद|சாலட்'], ['whey', 'whey|protein powder'], ['khichdi', 'khich[a]?di|खिचडी|கிச்சடி'],
  ['biryani', 'biriyani|biryani|बिरयानी|பிரியாணி'], ['buttermilk', 'butter ?milk|chaa?s~|chha+s~|छाछ|மோர்~|mor~'], ['juice', 'juice|जूस|ஜூஸ்'], ['tea', 'tea~|chai~|चाय|டீ~'], ['coffee', 'coffee|कॉफी|काफी पी|காபி'],
];
const FOOD = plain(FOODS.map(([, w]) => `(?:${w})`).join('|')).replace(/~/g, END);
const foodName = (word) => FOODS.find(([, w]) => new RegExp(`^(?:${plain(w).replace(/~/g, END)})`, 'u').test(word))?.[0];
const foodsIn = (text) => [...text.matchAll(new RegExp(`${START}(?:${FOOD})`, 'gu'))].map((m) => ({ name: foodName(m[0]), at: m.index, end: m.index + m[0].length })).filter((f) => f.name);
const LIST = `(?:[^ ]*(?: (?:or|and|nor|या|और|और न|ya|aur))?(?: (?:any|the|no))? (?:${FOOD})[^ ]*)*`;
const GONE_BEFORE = new RegExp(`${START}(?:no|out of|ran out of|run out of|dont have|do not have|doesnt have|does not have|hasnt got|havent got|there is no|theres no|finished (?:the|all the))(?: (?:any|the|more|much))? (?:${FOOD})${LIST}`, 'gu');
const GONE_AFTER = new RegExp(`${START}(?:${FOOD})${LIST}[^ ]* (?:(?:today|aaj|आज|இன்னைக்கு|इधर|mess (?:me|mein)|innaikk?[iu]) )?(?:(?:is |are |was |has )?(?:not (?:available|there|in|served)|finished|over|unavailable|sold out|gone|off the menu)|(?:(?:isnt|arent) (?:available|there))|(?:${plain('नहीं(?! (?:खा|पी|पसंद))|खत्म|nahin?(?! (?:kha|pi))(?![a-z])|khatam|khatm|இல்ல|கிடையாது|தீர்ந்|காலி|illai?(?![a-z])|theernd|kaali')}))`, 'gu');
const unavailable = (said) => {
  const out = [];
  for (const c of clauses(said, false)) {
    const hit = [...c.matchAll(GONE_BEFORE), ...c.matchAll(GONE_AFTER)];
    for (const m of hit) for (const f of foodsIn(m[0])) if (!out.includes(f.name)) out.push(f.name);
  }
  return out;
};

// ---------- logging what already happened ----------
const WISHING = any('remind', 'should~', 'how (?:much|many)', 'need to~', 'want to~', 'will~', 'going to~', 'can i~', 'चाहिए', 'कितन', 'पीना है', 'पिऊंग', 'खाऊंग', 'chahiye', 'kitn', 'peena hai', 'குடிக்கணு', 'சாப்பிடணு', 'எவ்வளவு', 'எத்தனை', 'பண்ணணு', 'kudikkanu', 'evlo', 'yaad dila', 'याद दिला', 'ஞாபகப்');
const DENIED = any('didnt~', 'did not~', 'havent~', 'have not~', 'not (?:drink|drank|had|eat|ate)', 'no water', 'नहीं (?:पिया|पी|खाया|खाई)', 'nahin? (?:piya|pi|khaya)', '(?:குடிக்க|சாப்பிட)(?:ல|வில்ல|லை)', '(?:kudikk?a|saapida)(?:la|villa)');
const DRANK = any('drank', 'drunk~', 'had~', 'have had', 'finished', 'log~', 'add~', 'downed', 'पिया', 'पी लिया', 'पी ली', 'पी~', 'पिए', 'पीया', 'piya', 'pee? li', 'peeya', 'குடிச்', 'குடித்', 'kudich', 'kudith');
const WATER = any('water~', 'पानी', 'paani', 'pani~', 'தண்ணி', 'தண்ணீர', 'than+[ie]e?r?~', 'thanni');
const ATE = any('ate~', 'eaten~', 'had~', 'have had', 'having~', 'log~', 'खाया', 'खाई', 'खाए', 'खायी', 'खा (?:लिया|ली|लिए|चुक)', 'khaa?ya', 'khaa?yi', 'khaa?ye', 'kha (?:liya|li|chuk)', 'சாப்பிட்ட', 'சாப்ட', 'சாப்டேன்', 'saapt', 'sapt', 'saapitt');
const SIZE = [
  ['ml', 1], ['litre', 1000], ['liter', 1000], ['लीटर', 1000], ['லிட்டர', 1000], ['ltr', 1000], ['l', 1000],
  ['bottle', 500], ['बोतल', 500], ['பாட்டில', 500],
  ['glass', 0], ['गिलास', 0], ['ग्लास', 0], ['gilas', 0], ['கிளாஸ்', 0], ['டம்ளர', 0], ['tumbler', 0], ['cup', 0], ['कप', 0], ['கப்', 0],
];
const AMOUNT = new RegExp(`(\\d+(?:\\.\\d+)?) ?(${plain(SIZE.map(([w]) => (w.length <= 2 ? `${w}${END}` : w)).join('|'))})`, 'gu');
const OTHER_DRINK = any('milk', 'juice', 'tea~', 'coffee', 'lassi', 'butter ?milk', 'soda', 'cola', 'beer', 'दूध', 'चाय', 'जूस', 'लस्सी', 'छाछ', 'कॉफी', 'பால்~', 'டீ~', 'காபி', 'ஜூஸ்', 'மோர்~', 'doodh', 'chai~', 'paal~');
const water = (said, cup) => {
  let ml = 0;
  for (const c of clauses(said)) {
    if (WISHING.test(c) || DENIED.test(c) || OTHER_DRINK.test(c)) continue;
    const named = WATER.test(c), found = [...c.matchAll(AMOUNT)];
    const eating = foodsIn(c).length > 0 && !named;
    if (eating || !(DRANK.test(c) || named)) continue;
    const bare = named && /^(?:(?:log|add) )?(?:\d|[^ ]*(?: (?:of )?)?\d)/.test(c); // "500 ml water", "water 500 ml"
    if (found.length) {
      if (!DRANK.test(c) && !bare) continue;
      for (const m of found) ml += Number(m[1]) * (SIZE.find(([w]) => plain(w) === m[2])[1] || cup);
    } else if (named && DRANK.test(c) && !unavailable(c).length) ml += cup; // "I drank water": one glass, and the card says so before anything is logged
  }
  return ml > 0 ? Math.round(Math.min(3000, Math.max(50, ml))) : 0;
};
const eaten = (said) => {
  const out = [];
  for (const c of clauses(said, false)) {
    if (WISHING.test(c) || DENIED.test(c) || WHY.test(c)) continue;
    const drink = DRANK.test(c) && OTHER_DRINK.test(c);
    if (!ATE.test(c) && !drink) continue;
    const gone = [...c.matchAll(GONE_BEFORE), ...c.matchAll(GONE_AFTER)];
    for (const f of foodsIn(c)) {
      if (gone.some((g) => f.at >= g.index && f.at < g.index + g[0].length) || /(?:^| )(?:without|no|bina|बिना) $/.test(c.slice(0, f.at)) || /^[^ ]* (?:के बिना|ke bina|இல்லாம|illaama?)/.test(c.slice(f.at))) continue;
      const before = c.slice(Math.max(0, f.at - 24), f.at).match(/(\d+(?:\.\d+)?|half|आधा|आधी|अரை|அரை)(?: [^ \d]+){0,2} ?$/);
      const n = before ? Number(before[1]) || 0.5 : 1;
      if (!out.some((o) => o.food === f.name)) out.push({ type: 'log_food', food: f.name, servings: Math.min(10, Math.max(0.25, n)) });
    }
  }
  return out.slice(0, 4);
};
const slept = (said) => {
  const t = '(half past |quarter past |quarter to )?(\\d{1,2})(?:[:.](\\d\\d))?(?: ?(am|pm))?(?: ?(?:बजे|baje|oclock|o clock|மணிக்கு|manikk?[iu]))?';
  const night = `(?:${plain('रात|शाम|night|raat|ராத்திரி|இரவு')})?(?: (?:को|में|ko))? ?`, morn = `(?:${plain('सुबह|morning|subah|காலை|kaalai')})?(?:யில)?(?: (?:को|ko))? ?`;
  const forms = [
    `(?:slept|went to (?:bed|sleep)|in bed|sleep) (?:from |at |around |by )?${t}(?: at night| last night)?(?: (?:to|till|until)| (?:and )?(?:i )?(?:woke(?: up)?|got up)(?: at| by)?| ,? ?woke(?: up)?(?: at)?) ${t}`,
    `${night}${t} ${plain('(?:सोया|सोई|सोये|सोने गया|soya|soyi|so gaya)')}[^\\d]{0,20}?${morn}${t} ${plain('(?:उठा|उठी|उठ गया|जागा|जागी|utha|uthi|jaaga)')}`,
    `${night}${t} ?(?:${plain('தூங்க|தூங்கி|படுத்|படுத்து|thoong|padu')})[^\\d]{0,24}?${morn}${t} ?(?:${plain('எழு|எழுந்|எந்திரி|ezhu|endhiri|enthiri')})`,
  ];
  for (const f of forms) {
    const m = said.match(new RegExp(f, 'u'));
    if (!m) continue;
    const bed = clock([m[0], m[1], m[2], m[3], m[4]], null, '22:30'), wake = clock([m[0], m[5], m[6], m[7], m[8]], null, '06:30');
    if (bed != null && wake != null && bed !== wake) return { type: 'log_sleep', bed: hm(bed), wake: hm(wake) };
  }
  return null;
};

// ---------- only this long ----------
const LIMIT = any('only~', 'just~', 'have~', 'ive got', 'got~', 'class', 'meeting', 'exam', 'lecture', 'leave~', 'leaving~', 'short', 'quick', 'time~', 'free~', 'work ?out', 'session', 'train', 'exercise', 'office', 'college', 'bus~',
  'पास', 'सिर्फ', 'केवल', 'बस~', 'क्लास', 'मीटिंग', 'टाइम', 'समय', 'वक्त', 'कसरत', 'वर्क ?आउट', 'ऑफिस', 'कॉलेज', 'निकलना', 'sirf', 'bas~', 'paas~', 'kasrat',
  'தான்', 'மட்டும்', 'கிளாஸ்', 'வகுப்பு', 'நேரம்', 'பயிற்சி', 'வொர்க்', 'ஒர்க்', 'ஆபீஸ்', 'காலேஜ்', 'இருக்கு', 'thaan~', 'than~', 'mattum', 'neram', 'payirchi', 'irukk');
const NOT_A_LIMIT = any('walked', 'ran~', 'jogged', 'slept', 'sleep', 'spent', 'did~', 'done~', 'ago~', 'remind', 'move~', 'push~', 'add~', 'more~', 'extra~', 'longer~', 'delay', 'postpone', 'for dinner', 'cook', 'late~', 'किया', 'की~', 'दौडा', 'चला~', 'सोया', 'पहले', 'देर', 'नींद', 'kiya', 'pehle', 'neend', 'der~', 'நடந்த', 'ஓடின', 'பண்ணினேன்', 'தூங்', 'முன்னாடி', 'தூக்க', 'லேட்');
const short = (said) => {
  for (const c of clauses(said, false)) {
    const m = c.match(/(?<![\d.:])(\d{1,3}) ?(?:-?minutes?|-?mins?|मिनट|मिनिट|நிமிஷ|நிமிட|நிமி|nimish|nimid|nimit)/u);
    if (!m || NOT_A_LIMIT.test(c)) continue;
    const bare = c.replace(m[0], '').split(' ').filter(Boolean).length <= 2;
    const n = Number(m[1]);
    if ((LIMIT.test(c) || bare) && n >= 5 && n <= 120) return n;
  }
  return 0;
};

/**
 * The actions in a sentence, in the planner's words plus log_water, log_food, log_sleep, why and undo.
 * `cup` is the size of this person's glass in ml. An urgent sentence returns only the urgent action.
 */
export function parse(text, { cup = 250 } = {}) {
  const raw = tidy(text);
  if (!raw) return [];
  if (urgentIn(raw) && !asSore(raw)) return [{ type: 'pain' }];
  const bare = raw.replace(/ ?, ?/g, ' ').trim();
  if (STOP.test(bare) || STOP_HI_TA.test(bare) || /(?:^| )stop (?:the |my )?(?:workout|session|training|exercise)(?: |$)/.test(bare)) return [{ type: 'stop' }];
  if (UNDO.test(raw)) return [{ type: 'undo' }];
  const said = digits(raw);
  if (WHY.test(said)) return [{ type: 'why', item: itemIn(said) }];
  const out = [];
  const sleep = slept(said.replace(/ , /g, ' '));
  const minutes = sleep ? 0 : short(said);
  if (minutes) out.push({ type: 'short_session', minutes });
  if (asserted(said, GYM_SHUT)) out.push({ type: 'gym_closed' });
  if (clauses(said).some((c) => NO_GEAR.test(c))) out.push({ type: 'no_equipment' });
  if (asserted(said, BADLY)) out.push({ type: 'slept_badly' });
  if (asserted(said, SORE) || asSore(raw)) out.push({ type: 'sore' });
  for (const food of unavailable(said)) out.push({ type: 'food_unavailable', food });
  for (const { _from, ...m } of moves(said)) out.push(m);
  out.push(...skips(said));
  if (sleep) out.push(sleep);
  const ml = water(said, cup);
  if (ml) out.push({ type: 'log_water', ml });
  out.push(...eaten(said));
  return out.filter((a, i) => out.findIndex((b) => JSON.stringify(a) === JSON.stringify(b)) === i);
}

/** "उडம்பு வலி" after yesterday's squats is how Tamil says sore. Only this exact phrase, with nothing sharper beside it. */
function asSore(said) {
  const phrase = new RegExp(`${START}(?:${plain('உடம்பு வலி')}|udambu vali)`, 'u');
  return phrase.test(said) && !urgentIn(said.replace(new RegExp(`${phrase.source}[^ ]*`, 'gu'), ' ')) && !NOT_SORE_AFTER.test(said.split(phrase)[1] ?? '');
}
