// Train: the call-and-answer workout, today's session and why it looks like that, every move with its own picture,
// and one move up close: the 3D demo, the set logger, the rest ring, a Stop that is always there, and the guided session.
import { go, keep, me, nextOpening, strong } from '../app.js';
import { $, day, esc, screen, LANGS } from '../ui.js';
import { t, ui } from '../text.js';
import { MOVES, dayOf, week } from '../store.js';
import { book, dayKey } from '../daybook.js';
import { buildSession, patchFor } from '../planner.js';
import { celebrate, count, flip, play, reveal, spring, still, swap, tilt } from '../fx.js';
import { callRope, shoutCard } from '../call-card.js';
import { buddy, icons, toast } from '../shell.js';
import { said, words } from '../words.js';
import { EXERCISES, byId } from '../data/exercises.js';
import * as T from '../training.js';

const w = words({
  en: {
    title: 'Train', today: 'Today’s session', size: 'Today: {n} moves, about {m} minutes', size1: 'Today: {n} moves, about {m} minute', start: 'Start the session', resume: 'Carry on, {n} left', logged: 'Today’s session is logged', again: 'Look through it again',
    hurtToday: 'You noted pain today. Rest is the better plan. If it stays or gets worse, see a doctor or physiotherapist.',
    offday: 'Today is not one of your training days. Rest is fine. This is here if you want it.', why: 'Why it looks like this', adjust: 'What is different today?',
    w_gym: 'The gym is closed, so nothing needs gym kit.', w_nogear: 'No equipment today, so body weight only.', w_sleep: 'After a short night there is one set fewer and nothing with jumps.', w_sore: 'You are sore, so it is lighter and low impact.', w_time: 'You have {m} minutes today.',
    w_base: 'Built for {m} minutes, with {gear}, at a {level} level.', w_none: 'no equipment', lv_beginner: 'beginner', lv_unsure: 'gentle starting', lv_intermediate: 'middle', lv_advanced: 'advanced', empty: 'Nothing fits these choices yet. Change one of them above.',
    c_ten: '10 minutes only', c_nogear: 'No equipment', c_slept: 'Slept badly', c_sore: 'Sore', c_gym: 'Gym closed', changed: 'Session updated.', put: 'Put back.',
    sets: '{s} × {a}', secs: '{n} s', reps: '{n} reps', restfor: 'rest {n} s',
    pick: 'Choose the move', voice: 'Answer out loud', voiceP: 'WEFIT calls, you move and call back. Your breath sets the size of the next set.', voiceGo: 'Start the call-and-answer workout', splitNo: 'Split squats open once 15 squats feel easy, or if you already move a lot. They are not offered if you lose your balance.', move_l: 'Move', wecall: 'WEFIT calls', youcall: 'you answer',
    library: 'All moves', count: '{n} moves', countOne: '{n} move', all: 'All', anyGear: 'Any kit', noKit: 'No kit', mine: 'Fits my kit', filterP: 'Pattern', filterG: 'Equipment', nothing: 'No move matches both choices.', level: 'Level {n} of 3',
    back: 'Back to Train', stop: 'Stop', stopped: 'Stopped', stoppedP: 'Take your time. Nothing is lost.', carry: 'Carry on', hurts: 'Something hurts', leave: 'Leave for now',
    move_n: 'Move {a} of {b}', play: 'Play', pause: 'Pause', slow: 'Slow', scrub: 'Position in the movement', vFront: 'Front', vSide: 'Side', vAngle: 'Angle', view: 'Viewing angle',
    loading: 'Loading the 3D demo', noDemo: 'The 3D demo is not available on this device. The drawing shows the start and the far end of the move.', demoAlt: '3D demonstration of {name}',
    target: 'Today: {t}', setN: 'Set {n}', repsL: 'Reps', secsL: 'Seconds', kgL: 'Weight in kg, if any', less: 'Less', more: 'More', logSet: 'Log this set', hold: 'Start {n} s hold', holdDone: 'Done now', holding: 'Hold', removeSet: 'Remove set {n}',
    restL: 'Rest after a set', off: 'Off', rest: 'Rest', restDone: 'Rest done', plus15: '+15 s', skipRest: 'Skip rest', nextUp: 'Next: set {n}', allSets: 'All planned sets are in.',
    effort: 'How did it feel?', easy: 'Easy', right: 'About right', hard: 'Hard', pain: 'Something hurt', save: 'Save', saveNext: 'Save and go on', saveEnd: 'Save and finish', needSet: 'Log at least one set first.',
    saved: 'Saved on this phone.', removed: 'Removed.',
    painH: 'Stop this move and rest.', painP: 'Do not push through pain. If it stays, keeps coming back or is sharp, see a doctor or physiotherapist.', urgent: 'Chest pain, fainting or trouble breathing: call 112 now.', call: 'Call 112',
    yours: 'Your numbers', last: 'Last time', lastNone: 'No sets logged yet. Your first one becomes the starting point.', felt: 'Felt: {e}', best: 'Best set so far', history: 'Total per session', histAlt: 'Totals from your last sessions: {list}',
    nextStep: 'Next step', accept: 'Use it', decline: 'Keep as it is', answered: 'Answered. A new step can show after your next session.', accepted: 'Updated. It applies from today.', kept: 'Kept as it is.',
    s_amount: 'Try {to} {unit} in each set instead of {from}.', s_weight: 'Try {to} kg instead of {from} kg, at {a} {unit}.', s_sets: 'Try {to} sets instead of {from}.', s_harder: 'Try {name} next time.', s_ease: 'Go down to {to} {unit} a set for now.',
    r_easy: 'You reached every set and said it was easy.', r_steady: 'Two times in a row it was right, and you reached every set.', 'r_hard-twice': 'It felt hard two times in a row.',
    n_first: 'After your first logged set, a next step can show here.', n_pain: 'No change is suggested, because something hurt recently.', 'n_no-sets': 'No change is suggested without a logged set.', 'n_no-effort': 'No change is suggested without knowing how it felt.',
    n_hard: 'It felt hard, so stay at this level.', n_gentle: 'Today is a light day, so nothing is added.', 'n_not-yet': 'Reach every set of the target first, then add a little.', 'n_once-more': 'It felt right. Do it once more like this before adding anything.', n_top: 'You are at the top of what this move offers.',
    setup: 'How to set up', mistakes: 'Common mistakes', muscles: 'Works', phases: 'The movement', swaps: 'Swap this move', easier: 'Easier', harder: 'Harder', same: 'Same kind', needs: '{name} needs {gear}, so here is one you can do.', needsOnly: '{name} needs {gear}.',
    useIt: 'Do this one instead', skipMove: 'Skip this move',
    endH: 'Session done, {name}', endH0: 'Nothing logged today', end0: 'That is fine. It will be here when you want it.', stopH: 'Session stopped', e_moves: 'moves', e_sets: 'sets', e_reps: 'reps', e_secs: 'seconds held', e_kg: 'kg lifted in total', toToday: 'Back to Today', cheer: '{sets} sets across {moves} moves. All logged.', best_new: 'New best for {name}: {what}.',
  },
  hi: {
    title: 'कसरत', today: 'आज का अभ्यास', size: 'आज: {n} अभ्यास, लगभग {m} मिनट', size1: 'आज: {n} अभ्यास, लगभग {m} मिनट', start: 'अभ्यास शुरू करें', resume: 'जारी रखें, {n} बाकी', logged: 'आज का अभ्यास दर्ज है', again: 'दोबारा देखें',
    hurtToday: 'आज आपने दर्द बताया था। आराम बेहतर है। दर्द बना रहे या बढ़े तो डॉक्टर या फ़िज़ियोथेरेपिस्ट को दिखाएँ।',
    offday: 'आज आपका कसरत वाला दिन नहीं है। आराम ठीक है। मन हो तो यह यहाँ है।', why: 'ऐसा क्यों है', adjust: 'आज क्या अलग है?',
    w_gym: 'जिम बंद है, इसलिए जिम का कोई सामान नहीं चाहिए।', w_nogear: 'आज कोई सामान नहीं, सिर्फ़ शरीर के वज़न से।', w_sleep: 'नींद कम रही, इसलिए एक सेट कम और कूदना नहीं।', w_sore: 'बदन दुख रहा है, इसलिए हल्का और बिना झटके।', w_time: 'आज आपके पास {m} मिनट हैं।',
    w_base: '{m} मिनट के लिए, {gear} के साथ, {level} स्तर पर।', w_none: 'बिना सामान', lv_beginner: 'शुरुआती', lv_unsure: 'हल्के शुरुआती', lv_intermediate: 'बीच के', lv_advanced: 'ऊँचे', empty: 'इन पसंदों में अभी कुछ नहीं मिला। ऊपर कोई एक बदलें।',
    c_ten: 'सिर्फ़ 10 मिनट', c_nogear: 'कोई सामान नहीं', c_slept: 'नींद खराब रही', c_sore: 'बदन दुख रहा है', c_gym: 'जिम बंद है', changed: 'अभ्यास बदल गया।', put: 'पहले जैसा कर दिया।',
    sets: '{s} × {a}', secs: '{n} सेकंड', reps: '{n} बार', restfor: 'आराम {n} सेकंड',
    pick: 'अभ्यास चुनें', voice: 'बोलकर जवाब दें', voiceP: 'WEFIT पुकारता है, आप हिलते हैं और जवाब देते हैं। आपकी साँस से अगला सेट तय होता है।', voiceGo: 'बोलकर जवाब वाली कसरत शुरू करें', splitNo: 'स्प्लिट स्क्वाट तब खुलते हैं जब 15 स्क्वाट आसान लगें, या आप पहले से काफ़ी सक्रिय हों। संतुलन बिगड़ता हो तो नहीं मिलते।', move_l: 'अभ्यास', wecall: 'WEFIT पुकारता है', youcall: 'आप जवाब देते हैं',
    library: 'सारे अभ्यास', count: '{n} अभ्यास', countOne: '{n} अभ्यास', all: 'सब', anyGear: 'कोई भी सामान', noKit: 'बिना सामान', mine: 'मेरे सामान से', filterP: 'प्रकार', filterG: 'सामान', nothing: 'दोनों पसंद से कोई अभ्यास नहीं मिला।', level: 'स्तर 3 में से {n}',
    back: 'कसरत पर वापस', stop: 'रुकें', stopped: 'रुक गया', stoppedP: 'आराम से। कुछ नहीं खोया।', carry: 'जारी रखें', hurts: 'कुछ दुख रहा है', leave: 'अभी छोड़ें',
    move_n: '{b} में से अभ्यास {a}', play: 'चलाएँ', pause: 'रोकें', slow: 'धीरे', scrub: 'गति में जगह', vFront: 'सामने', vSide: 'बगल', vAngle: 'तिरछा', view: 'देखने का कोण',
    loading: '3D डेमो आ रहा है', noDemo: 'इस फ़ोन पर 3D डेमो उपलब्ध नहीं है। चित्र में शुरुआत और आख़िरी स्थिति दिखती है।', demoAlt: '{name} का 3D प्रदर्शन',
    target: 'आज: {t}', setN: 'सेट {n}', repsL: 'बार', secsL: 'सेकंड', kgL: 'वज़न kg में, अगर हो', less: 'कम', more: 'ज़्यादा', logSet: 'यह सेट दर्ज करें', hold: '{n} सेकंड रोकना शुरू करें', holdDone: 'अभी पूरा', holding: 'रोके रखें', removeSet: 'सेट {n} हटाएँ',
    restL: 'सेट के बाद आराम', off: 'बंद', rest: 'आराम', restDone: 'आराम पूरा', plus15: '+15 सेकंड', skipRest: 'आराम छोड़ें', nextUp: 'आगे: सेट {n}', allSets: 'तय किए सारे सेट हो गए।',
    effort: 'कैसा लगा?', easy: 'आसान', right: 'ठीक', hard: 'कठिन', pain: 'कुछ दुखा', save: 'सहेजें', saveNext: 'सहेजें और आगे बढ़ें', saveEnd: 'सहेजें और पूरा करें', needSet: 'पहले कम से कम एक सेट दर्ज करें।',
    saved: 'इस फ़ोन पर सहेज लिया।', removed: 'हटा दिया।',
    painH: 'यह अभ्यास रोकें और आराम करें।', painP: 'दर्द में ज़ोर न लगाएँ। दर्द बना रहे, बार-बार हो या तेज़ हो तो डॉक्टर या फ़िज़ियोथेरेपिस्ट को दिखाएँ।', urgent: 'सीने में दर्द, बेहोशी या साँस लेने में तकलीफ़ हो तो तुरंत 112 पर कॉल करें।', call: '112 पर कॉल करें',
    yours: 'आपके आँकड़े', last: 'पिछली बार', lastNone: 'अभी कोई सेट दर्ज नहीं। पहला सेट आपका शुरुआती निशान होगा।', felt: 'लगा: {e}', best: 'अब तक का सबसे अच्छा सेट', history: 'हर बार का कुल', histAlt: 'आपकी पिछली बारियों का कुल: {list}',
    nextStep: 'अगला कदम', accept: 'यही करें', decline: 'जैसा है रहने दें', answered: 'जवाब मिल गया। अगली बारी के बाद नया कदम दिख सकता है।', accepted: 'बदल दिया। आज से लागू।', kept: 'जैसा था वैसा रखा।',
    s_amount: 'हर सेट में {from} की जगह {to} {unit} करें।', s_weight: '{from} kg की जगह {to} kg लें, {a} {unit} के साथ।', s_sets: '{from} की जगह {to} सेट करें।', s_harder: 'अगली बार {name} करें।', s_ease: 'अभी हर सेट में {to} {unit} करें।',
    r_easy: 'आपने हर सेट पूरा किया और आसान बताया।', r_steady: 'लगातार दो बार ठीक लगा और हर सेट पूरा हुआ।', 'r_hard-twice': 'लगातार दो बार कठिन लगा।',
    n_first: 'पहला सेट दर्ज होने के बाद अगला कदम यहाँ दिख सकता है।', n_pain: 'हाल में कुछ दुखा था, इसलिए कोई बदलाव नहीं सुझाया।', 'n_no-sets': 'दर्ज सेट के बिना कोई बदलाव नहीं।', 'n_no-effort': 'कैसा लगा यह जाने बिना कोई बदलाव नहीं।',
    n_hard: 'कठिन लगा, इसलिए इसी स्तर पर रहें।', n_gentle: 'आज हल्का दिन है, इसलिए कुछ नहीं बढ़ाया।', 'n_not-yet': 'पहले तय किया हर सेट पूरा करें, फिर थोड़ा बढ़ाएँ।', 'n_once-more': 'ठीक लगा। बढ़ाने से पहले एक बार और ऐसे ही करें।', n_top: 'इस अभ्यास में आप सबसे ऊपर हैं।',
    setup: 'कैसे तैयार हों', mistakes: 'आम गलतियाँ', muscles: 'किन पर असर', phases: 'पूरी गति', swaps: 'यह अभ्यास बदलें', easier: 'आसान', harder: 'कठिन', same: 'इसी तरह के', needs: '{name} के लिए {gear} चाहिए, इसलिए यह विकल्प है।', needsOnly: '{name} के लिए {gear} चाहिए।',
    useIt: 'इसकी जगह यह करें', skipMove: 'यह अभ्यास छोड़ें',
    endH: 'अभ्यास पूरा, {name}', endH0: 'आज कुछ दर्ज नहीं हुआ', end0: 'कोई बात नहीं। जब मन हो, यह यहीं है।', stopH: 'अभ्यास रोक दिया', e_moves: 'अभ्यास', e_sets: 'सेट', e_reps: 'बार', e_secs: 'सेकंड रोका', e_kg: 'kg कुल उठाया', toToday: 'आज पर वापस', cheer: '{moves} अभ्यास में {sets} सेट। सब दर्ज।', best_new: '{name} में नया सबसे अच्छा: {what}।',
  },
  ta: {
    title: 'பயிற்சி', today: 'இன்றைய பயிற்சி', size: 'இன்று: {n} அசைவுகள், சுமார் {m} நிமிடம்', size1: 'இன்று: {n} அசைவு, சுமார் {m} நிமிடம்', start: 'பயிற்சியைத் தொடங்கு', resume: 'தொடருங்கள், {n} மீதம்', logged: 'இன்றைய பயிற்சி பதிவானது', again: 'மீண்டும் பார்',
    hurtToday: 'இன்று வலி என்று பதிந்தீர்கள். ஓய்வே நல்லது. வலி நீடித்தாலோ கூடினாலோ மருத்துவர் அல்லது பிசியோதெரபிஸ்டைப் பாருங்கள்.',
    offday: 'இன்று உங்கள் பயிற்சி நாள் அல்ல. ஓய்வு சரி. விரும்பினால் இது இங்கே உள்ளது.', why: 'ஏன் இப்படி உள்ளது', adjust: 'இன்று என்ன வேறு?',
    w_gym: 'ஜிம் மூடியுள்ளது, அதனால் ஜிம் கருவி எதுவும் தேவையில்லை.', w_nogear: 'இன்று கருவி இல்லை, உடல் எடை மட்டும்.', w_sleep: 'தூக்கம் குறைவு, அதனால் ஒரு செட் குறைவு, குதிப்பு இல்லை.', w_sore: 'உடல் வலிக்கிறது, அதனால் லேசாக, அதிர்வு இல்லாமல்.', w_time: 'இன்று {m} நிமிடம் உள்ளது.',
    w_base: '{m} நிமிடத்துக்கு, {gear} கொண்டு, {level} நிலையில்.', w_none: 'கருவி இல்லாமல்', lv_beginner: 'தொடக்க', lv_unsure: 'மென்மையான தொடக்க', lv_intermediate: 'நடுத்தர', lv_advanced: 'மேம்பட்ட', empty: 'இந்தத் தேர்வுகளுக்கு எதுவும் பொருந்தவில்லை. மேலே ஒன்றை மாற்றுங்கள்.',
    c_ten: '10 நிமிடம் மட்டும்', c_nogear: 'கருவி இல்லை', c_slept: 'சரியாகத் தூங்கவில்லை', c_sore: 'உடல் வலி', c_gym: 'ஜிம் மூடல்', changed: 'பயிற்சி மாறியது.', put: 'பழையபடி ஆக்கப்பட்டது.',
    sets: '{s} × {a}', secs: '{n} வினாடி', reps: '{n} முறை', restfor: 'ஓய்வு {n} வினாடி',
    pick: 'அசைவைத் தேர்ந்தெடுங்கள்', voice: 'குரலில் பதில் சொல்லுங்கள்', voiceP: 'WEFIT அழைக்கும், நீங்கள் அசைந்து பதில் சொல்லுங்கள். அடுத்த செட் அளவை உங்கள் மூச்சு தீர்மானிக்கும்.', voiceGo: 'அழைத்து பதில் சொல்லும் பயிற்சியைத் தொடங்கு', splitNo: '15 ஸ்குவாட் எளிதானதும், அல்லது நீங்கள் ஏற்கெனவே சுறுசுறுப்பாக இருந்தால் ஸ்பிளிட் ஸ்குவாட் திறக்கும். சமநிலை தவறுமானால் தரப்படாது.', move_l: 'அசைவு', wecall: 'WEFIT அழைக்கும்', youcall: 'நீங்கள் பதில் சொல்லுங்கள்',
    library: 'எல்லா அசைவுகளும்', count: '{n} அசைவுகள்', countOne: '{n} அசைவு', all: 'அனைத்தும்', anyGear: 'எந்தக் கருவியும்', noKit: 'கருவி இல்லாமல்', mine: 'என் கருவிகளில்', filterP: 'வகை', filterG: 'கருவி', nothing: 'இரண்டு தேர்வுகளுக்கும் பொருந்தும் அசைவு இல்லை.', level: '3 இல் நிலை {n}',
    back: 'பயிற்சிக்குத் திரும்பு', stop: 'நிறுத்து', stopped: 'நிறுத்தப்பட்டது', stoppedP: 'அவசரமில்லை. எதுவும் இழக்கவில்லை.', carry: 'தொடர்', hurts: 'ஏதோ வலிக்கிறது', leave: 'இப்போதைக்கு விடு',
    move_n: '{b} இல் அசைவு {a}', play: 'இயக்கு', pause: 'இடைநிறுத்து', slow: 'மெதுவாக', scrub: 'அசைவில் இடம்', vFront: 'முன்', vSide: 'பக்கம்', vAngle: 'சாய்வு', view: 'பார்க்கும் கோணம்',
    loading: '3D செய்முறை வருகிறது', noDemo: 'இந்தச் சாதனத்தில் 3D செய்முறை இல்லை. படம் தொடக்க நிலையையும் இறுதி நிலையையும் காட்டுகிறது.', demoAlt: '{name} 3D செய்முறை',
    target: 'இன்று: {t}', setN: 'செட் {n}', repsL: 'முறை', secsL: 'வினாடி', kgL: 'எடை kg இல், இருந்தால்', less: 'குறை', more: 'கூட்டு', logSet: 'இந்த செட்டைப் பதி', hold: '{n} வினாடி பிடிக்கத் தொடங்கு', holdDone: 'இப்போது முடி', holding: 'பிடித்திருங்கள்', removeSet: 'செட் {n} ஐ நீக்கு',
    restL: 'செட்டுக்குப் பின் ஓய்வு', off: 'வேண்டாம்', rest: 'ஓய்வு', restDone: 'ஓய்வு முடிந்தது', plus15: '+15 வினாடி', skipRest: 'ஓய்வைத் தவிர்', nextUp: 'அடுத்து: செட் {n}', allSets: 'திட்டமிட்ட செட்கள் அனைத்தும் முடிந்தன.',
    effort: 'எப்படி இருந்தது?', easy: 'எளிது', right: 'சரியாக', hard: 'கடினம்', pain: 'ஏதோ வலித்தது', save: 'சேமி', saveNext: 'சேமித்துத் தொடர்', saveEnd: 'சேமித்து முடி', needSet: 'முதலில் ஒரு செட்டாவது பதியுங்கள்.',
    saved: 'இந்த போனில் சேமித்தோம்.', removed: 'நீக்கப்பட்டது.',
    painH: 'இந்த அசைவை நிறுத்தி ஓய்வெடுங்கள்.', painP: 'வலியோடு தொடர வேண்டாம். வலி நீடித்தாலோ, திரும்பத் திரும்ப வந்தாலோ, கூர்மையாக இருந்தாலோ மருத்துவர் அல்லது பிசியோதெரபிஸ்டைப் பாருங்கள்.', urgent: 'நெஞ்சு வலி, மயக்கம், மூச்சுத் திணறல் இருந்தால் உடனே 112 ஐ அழையுங்கள்.', call: '112 ஐ அழை',
    yours: 'உங்கள் பதிவுகள்', last: 'கடந்த முறை', lastNone: 'இன்னும் செட் பதியவில்லை. உங்கள் முதல் செட்டே தொடக்கப் புள்ளி.', felt: 'உணர்வு: {e}', best: 'இதுவரை சிறந்த செட்', history: 'ஒவ்வொரு முறையின் மொத்தம்', histAlt: 'கடந்த முறைகளின் மொத்தம்: {list}',
    nextStep: 'அடுத்த படி', accept: 'இதையே செய்', decline: 'இப்படியே இருக்கட்டும்', answered: 'பதில் பெற்றோம். அடுத்த முறைக்குப் பிறகு புதிய படி வரலாம்.', accepted: 'மாற்றப்பட்டது. இன்றுமுதல் பொருந்தும்.', kept: 'அப்படியே வைத்தோம்.',
    s_amount: 'ஒவ்வொரு செட்டிலும் {from} க்குப் பதில் {to} {unit} செய்யுங்கள்.', s_weight: '{from} kg க்குப் பதில் {to} kg, {a} {unit} செய்யுங்கள்.', s_sets: '{from} க்குப் பதில் {to} செட் செய்யுங்கள்.', s_harder: 'அடுத்த முறை {name} செய்யுங்கள்.', s_ease: 'இப்போதைக்கு ஒரு செட்டில் {to} {unit} செய்யுங்கள்.',
    r_easy: 'எல்லா செட்டையும் முடித்து எளிது என்றீர்கள்.', r_steady: 'தொடர்ந்து இருமுறை சரியாக இருந்தது, எல்லா செட்டும் முடிந்தன.', 'r_hard-twice': 'தொடர்ந்து இருமுறை கடினமாக இருந்தது.',
    n_first: 'முதல் செட் பதிந்த பிறகு அடுத்த படி இங்கே வரலாம்.', n_pain: 'சமீபத்தில் ஏதோ வலித்தது, அதனால் மாற்றம் எதுவும் சொல்லவில்லை.', 'n_no-sets': 'செட் பதியாமல் மாற்றம் இல்லை.', 'n_no-effort': 'எப்படி இருந்தது என்று தெரியாமல் மாற்றம் இல்லை.',
    n_hard: 'கடினமாக இருந்தது, அதனால் இதே நிலையில் இருங்கள்.', n_gentle: 'இன்று லேசான நாள், அதனால் எதுவும் கூட்டவில்லை.', 'n_not-yet': 'முதலில் இலக்கின் எல்லா செட்டையும் முடியுங்கள், பிறகு கொஞ்சம் கூட்டலாம்.', 'n_once-more': 'சரியாக இருந்தது. கூட்டும் முன் இன்னொருமுறை இப்படியே செய்யுங்கள்.', n_top: 'இந்த அசைவில் உச்சத்தில் உள்ளீர்கள்.',
    setup: 'எப்படித் தயாராவது', mistakes: 'பொதுவான தவறுகள்', muscles: 'வேலை செய்பவை', phases: 'முழு அசைவு', swaps: 'இந்த அசைவை மாற்று', easier: 'எளிதானது', harder: 'கடினமானது', same: 'இதே வகை', needs: '{name} செய்ய {gear} வேண்டும், அதனால் இதோ ஒரு மாற்று.', needsOnly: '{name} செய்ய {gear} வேண்டும்.',
    useIt: 'இதற்குப் பதில் இதைச் செய்', skipMove: 'இந்த அசைவைத் தவிர்',
    endH: 'பயிற்சி முடிந்தது, {name}', endH0: 'இன்று எதுவும் பதியவில்லை', end0: 'பரவாயில்லை. விரும்பும்போது இங்கே இருக்கும்.', stopH: 'பயிற்சி நிறுத்தப்பட்டது', e_moves: 'அசைவுகள்', e_sets: 'செட்கள்', e_reps: 'முறை', e_secs: 'வினாடி பிடித்தது', e_kg: 'kg மொத்தம் தூக்கியது', toToday: 'இன்றுக்குத் திரும்பு', cheer: '{moves} அசைவுகளில் {sets} செட். அனைத்தும் பதிவானது.', best_new: '{name} இல் புதிய சிறந்த பதிவு: {what}.',
  },
});

// Names for the short codes the exercise file uses. A code without a name here is shown as it is.
const PATTERN = { squat: ['Squat', 'स्क्वाट', 'ஸ்குவாட்'], push: ['Push', 'धक्का', 'தள்ளுதல்'], hinge: ['Hinge', 'कूल्हे से झुकना', 'இடுப்பு மடிப்பு'], pull: ['Pull', 'खींचना', 'இழுத்தல்'], core: ['Core', 'पेट और कमर', 'நடு உடல்'], single: ['One leg', 'एक पैर', 'ஒரு கால்'], mobility: ['Mobility', 'लचीलापन', 'நெகிழ்வு'], cardio: ['Cardio', 'कार्डियो', 'கார்டியோ'] };
const GEAR = { chair: ['a chair', 'कुर्सी', 'நாற்காலி'], dumbbells: ['dumbbells', 'डम्बल', 'டம்பெல்'], band: ['a band', 'बैंड', 'பேண்ட்'], 'resistance-band': ['a band', 'बैंड', 'பேண்ட்'], bottles: ['two bottles', 'दो बोतलें', 'இரண்டு பாட்டில்கள்'], wall: ['a wall', 'दीवार', 'சுவர்'], mat: ['a mat', 'चटाई', 'பாய்'], step: ['a step', 'सीढ़ी', 'படி'], backpack: ['a backpack', 'बस्ता', 'பை'], table: ['a table', 'मेज़', 'மேசை'], towel: ['a towel', 'तौलिया', 'துண்டு'] };
const MUSCLE = {
  quads: ['Front thighs', 'जांघ का आगे का हिस्सा', 'முன் தொடை'], quadriceps: ['Front thighs', 'जांघ का आगे का हिस्सा', 'முன் தொடை'], glutes: ['Buttocks', 'कूल्हे', 'பிட்டம்'], hamstrings: ['Back thighs', 'जांघ का पीछे का हिस्सा', 'பின் தொடை'], calves: ['Calves', 'पिंडली', 'கெண்டைக்கால்'],
  chest: ['Chest', 'सीना', 'மார்பு'], shoulders: ['Shoulders', 'कंधे', 'தோள்'], triceps: ['Back of arms', 'बाँह का पीछे का हिस्सा', 'கைப் பின்புறம்'], biceps: ['Front of arms', 'बाँह का आगे का हिस्सा', 'கை முன்புறம்'], arms: ['Arms', 'बाँहें', 'கைகள்'], forearms: ['Forearms', 'कलाई के पास की बाँह', 'முன்கை'],
  back: ['Back', 'पीठ', 'முதுகு'], 'upper-back': ['Upper back', 'ऊपरी पीठ', 'மேல் முதுகு'], 'lower-back': ['Lower back', 'कमर', 'கீழ் முதுகு'], lats: ['Side back', 'पीठ के किनारे', 'பக்க முதுகு'], core: ['Core', 'पेट और कमर', 'நடு உடல்'], abs: ['Stomach', 'पेट', 'வயிறு'], obliques: ['Side stomach', 'पेट के किनारे', 'பக்க வயிறு'],
  hips: ['Hips', 'कूल्हे', 'இடுப்பு'], 'hip-flexors': ['Front of hips', 'कूल्हे का आगे का हिस्सा', 'முன் இடுப்பு'], adductors: ['Inner thighs', 'जांघ का भीतरी हिस्सा', 'உள் தொடை'], legs: ['Legs', 'पैर', 'கால்கள்'], spine: ['Spine', 'रीढ़', 'முதுகெலும்பு'], heart: ['Heart and lungs', 'दिल और फेफड़े', 'இதயம், நுரையீரல்'], balance: ['Balance', 'संतुलन', 'சமநிலை'],
};
const LANG = { en: 0, hi: 1, ta: 2 };
const named = (table, key) => (key && typeof key === 'object' ? said(key) : table[key]?.[LANG[ui()] ?? 0] ?? String(key ?? '').replace(/[-_]/g, ' '));
const gearList = (list) => list.map((g) => named(GEAR, g)).join(', ');
/** "a chair" reads well in a sentence; a chip just says "Chair". */
export const gearTag = (g) => { const s = named(GEAR, g).replace(/^an? /, ''); return s.charAt(0).toLocaleUpperCase() + s.slice(1); };
const name = (e) => said(e?.name) ?? e?.id ?? '';
/** Setup and mistakes may be {en,hi,ta} of text or lists, or a list of {en,hi,ta}. */
const lines = (v) => (!v ? [] : Array.isArray(v) ? v.flatMap(lines) : typeof v === 'string' ? [v] : 'en' in v ? lines(said(v)) : Object.values(v).flatMap(lines));
const svgIcon = (icon, size) => icon.replace('<svg', `<svg width="${size}" height="${size}"`);

// ---------- what today looks like ----------
const PLAN = 'wefit.train.plan', DRAFT = 'wefit.train.draft';
const readJson = (key) => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } };
const writeJson = (key, v) => { try { if (v == null) sessionStorage.removeItem(key); else sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } };
/** Swaps and skips belong to today's session only. */
const sessionPlan = () => { const p = readJson(PLAN); return p?.day === dayKey() ? p : { day: dayKey(), swap: {}, skip: [] }; };
const entries = () => book.list('exercise');
const gentleToday = () => !!(book.today.constraints.sleptBadly || book.today.constraints.sore);
const hurtToday = () => entries().some((e) => e.day === dayKey() && e.data.pain);
function gearNow() {
  const c = book.today.constraints;
  return c.noGear ? [] : book.profile.equipment.filter((g) => !(c.gymClosed && ['dumbbells', 'step'].includes(g)));
}
function todaySession() {
  const today = book.today, dayNumber = Math.floor(Date.parse(today.day) / 864e5) || 0;
  return buildSession(EXERCISES, { profile: book.profile, constraints: today.constraints, dayNumber });
}
const sessionNow = (session = todaySession()) => T.sessionState(session.items, entries(), dayKey(), sessionPlan());
const goalFor = (exercise, item = null) => T.targetFor(exercise, { item, targets: book.profile.targets, gentle: gentleToday() });
const amountText = (unit, n) => w(unit === 'secs' ? 'secs' : 'reps', { n });
const goalText = (g) => `${w('sets', { s: g.sets, a: amountText(g.unit, g.amount) })}${g.kg ? `, ${g.kg} kg` : ''}`;
const shortDate = (d) => day(`${d}T12:00`, { day: 'numeric', month: 'short' });

// ---------- drawings ----------
let rig = null; // the demo's own pose maths, loaded once the screen is up
const drawn = new Map(), VIEW = { 'side-plank': { phi: 196, elev: 10 }, 'step-jack': { phi: 78 }, 'bottle-press': { phi: 58 }, seated: { phi: 48 }, march: { phi: 38 } };
export const loadStills = () => (rig ??= import('../three/demo-moves.js').catch(() => { rig = null; return null; }));
function picture(m, id) {
  if (drawn.has(id)) return drawn.get(id);
  if (!m) return ''; // not remembered: the next screen may manage to load it
  let out = '';
  try {
    const move = m?.MOVES[id];
    if (move) {
      const [a, , c] = m.stills(id), floor = move.props?.some((p) => p.type === 'mat');
      out = T.figureSVG([m.poseAt(id, a).body, m.poseAt(id, c).body], { phi: floor ? 8 : 30, elev: floor ? 14 : 6, ...VIEW[id], props: move.props });
    }
  } catch (e) { console.warn('still', id, e?.message); }
  drawn.set(id, out);
  return out;
}
// Each move has stills rendered from the same 3D figure (tools/render_moves.mjs): a tight one for lists and a
// poster framed exactly like the demo's first frame. The line drawing above is what shows if a picture fails.
const stillUrl = (id, poster) => `img/moves/${encodeURIComponent(id)}${poster ? '-poster' : ''}.webp`;
const still3d = (id, poster) => `<img src="${stillUrl(id, poster)}" alt="" decoding="async" draggable="false" data-still>`;
/** Puts the drawing where a picture was. */
async function drawInstead(el) {
  const m = await loadStills();
  if (el.isConnected) el.innerHTML = picture(m, el.dataset.pic);
}
// Picture errors do not bubble, so one listener on the way down catches every screen's (onboarding's too).
globalThis.document?.addEventListener('error', (e) => { if (e.target.matches?.('img[data-still]')) drawInstead(e.target.parentElement); }, true);
/** Fills every empty [data-pic] under `root` with the move's picture. */
export function paintStills(root) {
  for (const el of root.querySelectorAll('[data-pic]')) if (!el.firstChild) el.innerHTML = still3d(el.dataset.pic);
}
const pic = (id, more = '', poster = false) => `<span class="tr-pic ${more}" data-pic="${esc(id)}" aria-hidden="true">${still3d(id, poster)}</span>`;
/** What the stage shows while the 3D loads. With less motion the demo rests at the far end, so show that. */
const posterOf = (id) => pic(id, 'big', !still());

/** Starts a 3D demo, or says honestly that there is none. `made` gets the player only if the screen is still there. */
function startDemo(canvas, options, alive, made, failed) {
  const painted = () => new Promise((ok) => setTimeout(ok, 220));
  const poster = canvas.parentElement.querySelector('img');
  Promise.resolve(poster?.decode()).catch(() => {}).then(painted).then(() => import('../three/demo.js')).then((m) => (alive() ? m.createDemo(canvas, options) : null)).then((demo) => {
    if (!alive()) return demo?.dispose();
    if (demo) made(demo); else failed();
  }).catch((e) => { console.warn('demo', e?.message); if (alive()) failed(); });
}
/** Keeps the picture up until the 3D has had two frames, so the stage is never blank. */
const drawnThenShow = (canvas, box) => requestAnimationFrame(() => requestAnimationFrame(() => { if (canvas.isConnected) box.classList.add('live'); }));
const read = (demo, key) => { const v = demo?.[key]; return typeof v === 'function' ? v.call(demo) : v; };

// ====================================================================== the Train home
const filters = { pattern: 'all', gear: 'all' };
/** One rep, as the voice figures move: the call as you go down, your answer as you come up. */
const BEAT = 3200;

function whyLines(session) {
  const p = book.profile, minutes = book.today.constraints.minutes ?? p.minutes;
  const out = session.why.map((r) => w(`w_${r}`, { m: minutes }));
  const gear = gearNow();
  if (!session.why.includes('nogear')) out.push(w('w_base', { m: minutes, gear: gear.length ? gearList(gear) : w('w_none'), level: w(`lv_${p.experience}`) }));
  return out;
}

function heroHTML(session) {
  const state = sessionNow(session), n = session.items.length;
  if (!n) return `<div class="tr-hero-copy"><h2 class="h2">${w('today')}</h2><p class="muted">${w('empty')}</p></div>`;
  const lead = byId(state.list[Math.max(0, state.index)].id) ?? byId(session.items[0].id);
  const finished = state.finished || state.over;
  const main = hurtToday() ? `<p class="tr-warn" role="note">${w('hurtToday')}</p>`
    : finished ? `<p class="tr-done">${svgIcon(icons.check, 22)}<b>${w('logged')}</b></p><button class="btn wide" data-go="exercise/session">${w('again')}</button>`
      : `<button class="btn go" data-go="exercise/session">${svgIcon(icons.play, 20)}${state.done ? w('resume', { n: state.left }) : w('start')}</button>`;
  return `<div class="tr-stage-mini"><div class="tr-hero-still">${posterOf(lead.id)}</div><canvas class="tr-hero-canvas" aria-hidden="true"></canvas>
      <button class="tr-hero-name" data-go="exercise/${lead.id}">${esc(name(lead))}</button></div>
    <div class="tr-hero-copy"><h2 class="display">${esc(w(n === 1 ? 'size1' : 'size', { n, m: session.mins }))}</h2>
      ${book.profile.days.includes(new Date().getDay()) ? '' : `<p class="muted tiny">${w('offday')}</p>`}
      <div class="tr-why"><h3 class="tiny"><b>${w('why')}</b></h3><ul>${whyLines(session).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>${main}</div>`;
}

function planHTML(session) {
  const state = sessionNow(session);
  return state.list.map((x) => {
    const e = byId(x.id);
    if (!e) return '';
    const g = goalFor(e, x.was === x.id ? x : null);
    return `<li data-key="plan-${x.was}" class="${x.state}"><button class="tr-step" data-go="exercise/${e.id}">${pic(e.id)}<span class="tr-step-copy"><b>${esc(name(e))}</b><span class="muted tiny nums">${esc(goalText(g))} · ${esc(w('restfor', { n: g.rest }))}</span></span>${x.state === 'done' ? `<span class="tr-tick">${svgIcon(icons.check, 18)}</span>` : ''}</button></li>`;
  }).join('');
}

const CHANGES = [
  ['ten', 'c_ten', (c) => c.minutes === 10, { type: 'short_session', minutes: 10 }, { minutes: null }],
  ['slept', 'c_slept', (c) => c.sleptBadly, { type: 'slept_badly' }, { sleptBadly: false }],
  ['sore', 'c_sore', (c) => c.sore, { type: 'sore' }, { sore: false }],
  ['nogear', 'c_nogear', (c) => c.noGear, { type: 'no_equipment' }, { noGear: false }],
  ['gym', 'c_gym', (c) => c.gymClosed, { type: 'gym_closed' }, { gymClosed: false }],
];

function libraryList() {
  const mine = gearNow();
  return EXERCISES.filter((e) => (filters.pattern === 'all' || e.pattern === filters.pattern)
    && (filters.gear === 'all' || (filters.gear === 'none' ? !e.equipment.length : filters.gear === 'mine' ? T.fitsGear(e, mine) : e.equipment.includes(filters.gear))));
}
const levelDots = (n) => `<span class="tr-level" role="img" aria-label="${w('level', { n })}">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
function libraryHTML(list) {
  return list.map((e) => `<li data-key="${e.id}"><button class="tr-row" data-go="exercise/${e.id}">${pic(e.id)}<span class="tr-row-copy"><b>${esc(name(e))}</b><span class="muted tiny">${esc([named(PATTERN, e.pattern), e.equipment.length ? e.equipment.map(gearTag).join(', ') : w('noKit')].join(' · '))}</span>${levelDots(e.level)}</span></button></li>`).join('');
}

function home() {
  if (me.move === 'split' && !strong()) me.move = 'squat';
  let session = todaySession(), gone = false, demo = null;
  const patterns = [...new Set(EXERCISES.map((e) => e.pattern))], kit = [...new Set(EXERCISES.flatMap((e) => e.equipment))];
  const chip = (group, value, label) => `<button class="chip" data-${group}="${value}" aria-pressed="${filters[group] === value}">${esc(label)}</button>`;
  const opening = nextOpening().open;

  const wk = week(book.onboarded ? { ...me, goal: book.profile.days.length } : me);

  screen(`<div class="screen wide tr-home">
    <header class="full"><h1 class="display">${w('title')}</h1></header>
    ${shoutCard({ lang: me.lang, name: LANGS[me.lang], small: true, extra: 'full tr-voice',
      low: `${opening.stay ? '' : '<button class="btn call-go" data-voice></button>'}<p class="call-why" id="tr-open-why" aria-live="polite"></p>
        <details class="tr-pick"><summary>${w('pick')}</summary>
          <div class="tr-moves" role="radiogroup" aria-label="${w('move_l')}">${MOVES.map((m) => { const locked = m === 'split' && !strong(); return `<label class="${locked ? 'locked' : ''}"><input type="radio" name="tr-move" value="${m}" ${m === me.move ? 'checked' : ''} ${locked ? 'disabled' : ''}><span class="tr-fig" data-fig="${m}" data-pic="${m}">${still3d(m)}</span><span>${t(m)}</span></label>`; }).join('')}</div>
          <p class="tiny">${w('voiceP')}</p>${strong() ? '' : `<p class="tiny">${w('splitNo')}</p>`}</details>` })}
    <section class="full tr-hero panel flush" id="tr-hero">${heroHTML(session)}</section>

    <section class="full section tr-today" data-reveal><h2 class="h3">${w('adjust')}</h2>
      <div class="chips">${CHANGES.map(([k, label, on]) => `<button class="chip" data-change="${k}" aria-pressed="${!!on(book.today.constraints)}">${w(label)}</button>`).join('')}</div>
      <ol class="tr-plan" id="tr-plan">${planHTML(session)}</ol></section>

    <section class="full section tr-lib" aria-labelledby="tr-lib-h">
      <div class="line apart"><h2 class="h2" id="tr-lib-h">${w('library')}</h2><span class="muted tiny nums" id="tr-count" aria-live="polite"></span></div>
      <div class="chips scroll" role="group" aria-label="${w('filterP')}">${chip('pattern', 'all', w('all'))}${patterns.map((p) => chip('pattern', p, named(PATTERN, p))).join('')}</div>
      <div class="chips scroll" role="group" aria-label="${w('filterG')}">${chip('gear', 'all', w('anyGear'))}${chip('gear', 'mine', w('mine'))}${chip('gear', 'none', w('noKit'))}${kit.map((g) => chip('gear', g, gearTag(g))).join('')}</div>
      <ul class="tr-list" id="tr-list"></ul>
    </section></div>`);

  const root = $('.tr-home');
  const paintLibrary = () => {
    const list = libraryList(), el = $('#tr-list', root);
    el.innerHTML = list.length ? libraryHTML(list) : `<li class="tr-empty muted">${w('nothing')}</li>`;
    $('#tr-count', root).textContent = w(list.length === 1 ? 'countOne' : 'count', { n: list.length });
    paintStills(el);
  };
  const paintOpening = () => {
    const o = nextOpening().open, go = $('[data-voice]', root);
    if (go) go.textContent = `${t('start', { sets: o.sets, n: o.reps })} ${t(`start_l.${me.move}`)}`;
    $('#tr-open-why', root).textContent = t(`open.${o.why}`);
  };
  /** A live, slowly moving figure in the hero. The drawing stays where the 3D cannot run. */
  const liveHero = () => {
    demo?.dispose(); demo = null;
    const canvas = $('.tr-hero-canvas', root), state = sessionNow(session);
    if (!canvas) return;
    const id = state.list[Math.max(0, state.index)]?.id;
    startDemo(canvas, { move: id, reduced: still() }, () => !gone && canvas.isConnected, (made) => {
      demo = made; drawnThenShow(canvas, canvas.closest('.tr-stage-mini'));
      made.view('three-quarter');
      if (still()) { made.pause(); made.seek(read(made, 'stills')?.[2] ?? 0.45); } else { made.seek(0); made.play(); }
    }, () => { canvas.remove(); const el = $('.tr-hero-still [data-pic]', root); if (el) drawInstead(el); });
  };
  /** The chosen move dips and rises while the call and the answer take turns. */
  let beats = [];
  const chant = () => {
    for (const a of beats) a.cancel();
    beats = [];
    if (still()) return;
    const loop = (el, frames) => {
      if (!el) return;
      const a = el.animate(frames.map(([offset, frame]) => ({ offset, ...frame })), { duration: BEAT, iterations: Infinity, easing: 'ease-in-out' });
      beats.push(a);
    };
    const up = { transform: 'translateY(0)' }, down = { transform: 'translateY(5px) scale(.97)' };
    loop(root.querySelector(`[data-fig="${me.move}"]`), [[0, up], [0.12, up], [0.45, down], [0.55, down], [0.82, up], [1, up]]);
  };
  paintLibrary(); paintOpening(); liveHero(); chant();
  const offReveal = reveal(root), offTilt = tilt(root), offCall = callRope(root, wk.done);
  if (!still()) play($('.tr-hero-copy', root), [{ opacity: 0, translate: '0 22px' }, { opacity: 1, translate: '0 0' }], { duration: 640, delay: 80 });

  /** Today's inputs changed: the hero is rewritten and the rows slide to their new places. */
  const replan = () => {
    session = todaySession();
    flip($('#tr-plan', root), () => { $('#tr-plan', root).innerHTML = planHTML(session); }, { selector: 'li[data-key]' });
    $('#tr-hero', root).innerHTML = heroHTML(session);
    for (const b of root.querySelectorAll('[data-change]')) b.setAttribute('aria-pressed', !!CHANGES.find((c) => c[0] === b.dataset.change)[2](book.today.constraints));
    paintStills(root); liveHero();
    play($('.tr-hero-copy', root), [{ opacity: 0.2, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], spring('soft'));
    if (filters.gear === 'mine') paintLibrary();
  };

  root.addEventListener('click', (e) => {
    const change = e.target.closest('[data-change]')?.dataset.change;
    if (change) {
      const [, , on, action, off] = CHANGES.find((c) => c[0] === change);
      const patch = on(book.today.constraints) ? { constraints: off } : patchFor([action], book.today).patch;
      const token = book.setToday(patch, 'train');
      replan();
      toast(w('changed'), { run: () => { book.undoToday(token); if (gone) return; replan(); toast(w('put'), { ms: 2500 }); } });
      return;
    }
    for (const group of ['pattern', 'gear']) {
      const b = e.target.closest(`[data-${group}]`);
      if (!b) continue;
      filters[group] = b.dataset[group];
      for (const x of root.querySelectorAll(`[data-${group}]`)) x.setAttribute('aria-pressed', x === b);
      flip($('#tr-list', root), paintLibrary, { selector: 'li[data-key]' });
      return;
    }
    if (e.target.closest('[data-voice]')) { keep(); return go('start'); } // start() runs begin({}), and the phone's Back button works
    // the drawing you tapped travels to the next screen
    const pressed = e.target.closest('[data-go^="exercise/"]')?.querySelector('.tr-pic');
    if (pressed) pressed.style.viewTransitionName = 'tr-shared';
  });
  root.addEventListener('change', (e) => {
    if (e.target.name !== 'tr-move') return;
    me.move = e.target.value; keep(); paintOpening(); chant();
  });

  return () => { gone = true; offReveal(); offTilt(); offCall(); demo?.dispose(); for (const a of beats) a.cancel(); };
}

// ====================================================================== one move up close
function historyHTML(e) {
  const past = entries(), prev = T.previous(past, e.id), best = T.personalBest(past, e.id), bars = T.trend(past, e.id);
  if (!prev) return `<p class="muted">${w('lastNone')}</p>`;
  const unit = T.unitOf(e), kg = Math.max(0, ...prev.data.sets.map((s) => s.kg ?? 0));
  const top = Math.max(...bars.map((b) => b.total), 1);
  return `<div class="tr-past"><div><p class="tiny muted">${w('last')} · ${esc(shortDate(prev.day))}</p><p class="tr-big nums">${prev.data.sets.map((s) => s.secs ?? s.reps).join(' · ')}</p><p class="tiny muted">${esc([w(unit === 'secs' ? 'secsL' : 'repsL'), kg ? `${kg} kg` : '', prev.data.effort ? w('felt', { e: w(prev.data.effort) }) : ''].filter(Boolean).join(' · '))}</p></div>
    ${best ? `<div><p class="tiny muted">${w('best')} · ${esc(shortDate(best.day))}</p><p class="tr-big nums">${best.amount}</p><p class="tiny muted">${esc([w(best.unit === 'secs' ? 'secsL' : 'repsL'), best.kg ? `${best.kg} kg` : ''].filter(Boolean).join(' · '))}</p></div>` : ''}</div>
    ${bars.length > 1 ? `<figure class="tr-chart"><figcaption class="tiny muted">${w('history')}</figcaption><svg viewBox="0 0 ${bars.length * 40} 74" role="img" aria-label="${esc(w('histAlt', { list: bars.map((b) => `${shortDate(b.day)} ${b.total}`).join(', ') }))}">${bars.map((b, i) => { const h = Math.max(4, (b.total / top) * 52); return `<rect x="${i * 40 + 10}" y="${62 - h}" width="20" height="${h.toFixed(1)}" rx="5" class="${b.pain ? 'pain' : i === bars.length - 1 ? 'now' : ''}"/><text x="${i * 40 + 20}" y="73" text-anchor="middle">${b.total}</text>`; }).join('')}</svg></figure>` : ''}`;
}

function suggestionFor(e, item) {
  return T.suggest(e, entries(), { current: goalFor(e, item), gentle: gentleToday(), library: EXERCISES, equipment: gearNow() });
}
function suggestHTML(e, item) {
  const s = suggestionFor(e, item);
  if (s.kind === 'none') return `<p class="tiny muted">${w(`n_${s.reason}`)}</p>`;
  if (book.profile.answered?.[e.id] === s.based) return `<p class="tiny muted">${w('answered')}</p>`;
  const unit = w(T.unitOf(e) === 'secs' ? 'secsL' : 'repsL').toLocaleLowerCase();
  const text = w(`s_${s.kind}`, { from: s.from, to: s.to, unit, a: s.target.amount, name: name(byId(s.to)) });
  return `<p class="tr-suggest">${esc(text)}</p><p class="tiny muted">${w(`r_${s.reason}`)}</p><div class="line"><button class="btn fill small" data-suggest="yes">${w('accept')}</button><button class="btn small ghost" data-suggest="no">${w('decline')}</button></div>`;
}

function swapsHTML(e, inSession) {
  const found = T.swaps(e, EXERCISES, gearNow());
  const row = (label, x, instead) => {
    if (!x && !instead) return '';
    if (!x) return `<li class="tr-swap none"><span class="tag">${label}</span><p class="tiny muted">${esc(w('needsOnly', { name: name(instead), gear: gearList(instead.equipment) }))}</p></li>`;
    return `<li class="tr-swap"><button class="tr-row" data-swap="${x.id}">${pic(x.id)}<span class="tr-row-copy"><span class="tag ${label === w('harder') ? 'jade' : ''}">${label}</span><b>${esc(name(x))}</b>${instead ? `<span class="tiny muted">${esc(w('needs', { name: name(instead), gear: gearList(instead.equipment) }))}</span>` : ''}${inSession ? `<span class="tiny jade">${w('useIt')}</span>` : ''}</span></button></li>`;
  };
  const rows = [row(w('easier'), found.easier?.exercise, found.easier?.instead), row(w('harder'), found.harder?.exercise, found.harder?.instead), ...found.others.map((x) => row(w('same'), x))].join('');
  return rows ? `<section class="section" data-reveal><h2 class="h3">${w('swaps')}</h2><ul class="tr-list swaps">${rows}</ul></section>` : '';
}

const ring = (ticks = 60) => `<svg class="tr-ring" viewBox="-100 -100 200 200" aria-hidden="true">${Array.from({ length: ticks }, (_, i) => `<line class="on" x1="0" y1="-92" x2="0" y2="-76" transform="rotate(${(360 / ticks) * i})"/>`).join('')}</svg>`;

/** `session` is null for a move opened on its own, or { item, at, of, last } inside the guided session. */
function moveScreen(e, session, after) {
  const draftKey = `${dayKey()}:${e.id}`, saved = readJson(DRAFT);
  // Today's line belongs to the move it was written for, not to one swapped in.
  const own = session?.item && session.item.was === session.item.id ? session.item : null;
  const goal = goalFor(e, own);
  const state = saved?.key === draftKey ? saved : { key: draftKey, sets: [], effort: null, pain: false };
  const hurtHere = entries().some((x) => x.day === dayKey() && x.data.exercise === e.id && x.data.pain);
  const lastKg = T.previous(entries(), e.id)?.data.sets.at(-1)?.kg ?? null;
  let amount = goal.amount, kg = goal.kg ?? lastKg ?? '';
  let demo = null, gone = false, frame = 0, ticking = 0, layer = null, phaseAt = -1;
  const phases = e.phases ?? [], first = !T.previous(entries(), e.id), unit = goal.unit;
  const restNow = () => book.profile.restSecs?.[e.id] ?? goal.rest;
  const rests = [...new Set([0, 30, 60, 90, goal.rest, restNow()])].sort((a, b) => a - b);

  screen(`<div class="screen wide tr-ex">
    <header class="full tr-bar">
      <button class="icon-btn" data-go="train" aria-label="${w('back')}">${icons.back}</button>
      <div class="tr-bar-copy"><h1 class="h2">${esc(name(e))}</h1><p class="tiny muted">${esc(session ? w('move_n', { a: session.at, b: session.of }) : [named(PATTERN, e.pattern), e.equipment.length ? e.equipment.map(gearTag).join(', ') : w('noKit')].join(' · '))}</p></div>
      <button class="tr-stop" data-stop ${session || state.sets.length ? '' : 'hidden'}>${w('stop')}</button>
      ${session ? `<div class="tr-segments" aria-hidden="true">${session.list.map((x) => `<i class="${x.state}${x.id === e.id && x.state === 'todo' ? ' now' : ''}"></i>`).join('')}</div>` : ''}
    </header>

    <div class="cols tr-left">
      <section class="panel flush tr-stage">
        <div class="tr-canvas">
          <div class="tr-still">${posterOf(e.id)}</div>
          <canvas role="img" aria-label="${esc(w('demoAlt', { name: name(e) }))}"></canvas>
          <p class="tr-loading tiny muted" role="status">${w('loading')}</p>
          <div class="tr-phase"><b id="tr-phase"></b><span id="tr-cue"></span></div>
        </div>
        <div class="tr-controls">
          <div class="tr-transport"><button class="icon-btn" data-play aria-label="${w('play')}" disabled>${icons.play}</button>
            <input type="range" id="tr-scrub" min="0" max="1000" value="0" aria-label="${w('scrub')}" disabled>
            <button class="chip" data-slow aria-pressed="false" aria-label="${w('slow')} 0.5×" title="${w('slow')}" disabled>0.5×</button></div>
          <div class="seg" role="group" aria-label="${w('view')}">${[['front', 'vFront'], ['side', 'vSide'], ['three-quarter', 'vAngle']].map(([v, l]) => `<button data-view="${v}" aria-pressed="${v === 'three-quarter'}" disabled>${w(l)}</button>`).join('')}</div>
        </div>
      </section>
    </div>

    <div class="cols tr-right">
      <section class="panel raised tr-log" aria-labelledby="tr-log-h">
        <div class="line apart"><h2 class="h3" id="tr-log-h">${esc(w('target', { t: goalText(goal) }))}</h2></div>
        <ol class="tr-sets" id="tr-sets"></ol>
        <p class="h2" id="tr-setn"></p>
        <div class="tr-setbar">
          <div class="tr-stepper"><button class="icon-btn" data-step="-1" aria-label="${w('less')}">−</button>
            <label><input type="number" inputmode="numeric" id="tr-amount" min="1" max="${unit === 'secs' ? 3600 : 200}" value="${amount}"><span class="tiny muted">${w(unit === 'secs' ? 'secsL' : 'repsL')}</span></label>
            <button class="icon-btn" data-step="1" aria-label="${w('more')}">+</button></div>
          <button class="btn go" ${unit === 'secs' ? 'data-hold' : 'data-log'}><span>${esc(unit === 'secs' ? w('hold', { n: amount }) : w('logSet'))}</span><small class="nums" id="tr-setmini"></small></button>
        </div>
        <label class="stacked">${w('kgL')}<input class="field" type="number" inputmode="decimal" id="tr-kg" min="0" max="500" step="0.5" value="${esc(kg)}"></label>
        ${unit === 'secs' ? `<button class="btn wide" data-log>${w('logSet')}</button>` : ''}
        <div class="tr-rest"><span class="tiny muted">${w('restL')}</span><div class="seg">${rests.map((s) => `<button data-rest="${s}" aria-pressed="${s === restNow()}">${s ? `${s} s` : w('off')}</button>`).join('')}</div></div>
        <hr class="rule">
        <p class="tiny"><b>${w('effort')}</b></p>
        <div class="seg">${T.EFFORTS.map((k) => `<button data-effort="${k}" aria-pressed="${state.effort === k}">${w(k)}</button>`).join('')}</div>
        <label class="switch"><span><b>${w('pain')}</b></span><input type="checkbox" id="tr-pain" ${state.pain ? 'checked' : ''}></label>
        <div class="tr-pain" id="tr-painbox" role="alert" ${state.pain || hurtHere ? '' : 'hidden'}><p><b>${w('painH')}</b></p><p class="tiny">${w('painP')}</p><p class="tiny"><b>${w('urgent')}</b></p><a class="btn danger small" href="tel:112">${w('call')}</a></div>
        <p class="tiny coral" id="tr-need" role="status"></p>
        <button class="btn wide tr-save" data-save>${w(session ? (session.last ? 'saveEnd' : 'saveNext') : 'save')}</button>
        ${session ? `<button class="btn quiet wide" data-skip>${w('skipMove')}</button>` : ''}
      </section>

      <details class="tr-fold" ${first ? 'open' : ''}><summary class="h3">${w('setup')}</summary><ol>${lines(e.setup).map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details>
      <details class="tr-fold" ${first ? 'open' : ''}><summary class="h3">${w('mistakes')}</summary><ul>${lines(e.mistakes).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
      <section class="section"><h2 class="h3">${w('muscles')}</h2><p class="line tr-tags">${e.muscles.map((m) => `<span class="tag">${esc(named(MUSCLE, m))}</span>`).join('')}</p></section>

      <section class="section" data-reveal><h2 class="h3">${w('yours')}</h2><div id="tr-history" class="section">${historyHTML(e)}</div></section>
      <section class="section" data-reveal><h2 class="h3">${w('nextStep')}</h2><div id="tr-next" class="section">${suggestHTML(e, own)}</div></section>
      ${swapsHTML(e, !!session)}
    </div></div>`);

  const root = $('.tr-ex'), canvas = $('.tr-canvas canvas', root), scrub = $('#tr-scrub', root), playButton = $('[data-play]', root);
  const persist = () => writeJson(DRAFT, state.sets.length || state.effort || state.pain ? state : null);
  const alive = () => !gone && root.isConnected;

  // ----- the demo -----
  const showPhase = (i) => {
    const p = typeof i === 'number' ? phases[i] : i;
    const title = said(p?.name ?? p?.label ?? (p && 'en' in p ? p : '')) ?? '', cue = said(p?.cue ?? '') ?? '';
    const key = `${title}|${cue}`;
    if (key === phaseAt) return;
    phaseAt = key;
    $('#tr-phase', root).textContent = title; $('#tr-cue', root).textContent = cue;
    play($('.tr-phase', root), [{ opacity: 0.25, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 220 });
  };
  const onPhase = (a, b) => showPhase(typeof a === 'number' ? a : typeof a?.index === 'number' ? a.index : typeof a?.phase === 'number' ? a.phase : typeof b === 'number' ? b : a);
  const paintPlaying = () => {
    const on = !!read(demo, 'playing');
    playButton.innerHTML = on ? icons.pause : icons.play;
    playButton.setAttribute('aria-label', w(on ? 'pause' : 'play'));
  };
  const follow = () => {
    frame = requestAnimationFrame(follow);
    if (read(demo, 'playing')) scrub.value = Math.round((read(demo, 'progress') ?? 0) * 1000);
  };
  if (phases.length) showPhase(0);
  const stopButton = $('.tr-bar [data-stop]', root);
  /** In a guided session Stop is always there; on a move opened on its own, only while something is under way. */
  const paintStop = () => { stopButton.hidden = !(session || layer || state.sets.length); };
  startDemo(canvas, { move: e.id, reduced: still(), onPhase }, alive, (made) => {
    demo = made;
    drawnThenShow(canvas, $('.tr-canvas', root)); $('.tr-loading', root).remove();
    for (const x of root.querySelectorAll('.tr-controls :is(button, input)')) x.disabled = false;
    made.view('three-quarter');
    if (still()) { const at = read(made, 'stills')?.[2] ?? 0.45; made.pause(); made.seek(at); scrub.value = Math.round(at * 1000); } else { made.seek(0); made.play(); }
    paintPlaying(); frame = requestAnimationFrame(follow);
  }, () => {
    canvas.remove(); $('.tr-controls', root).remove();
    drawInstead($('.tr-still [data-pic]', root)); // the drawing shows the start and the far end
    const note = $('.tr-loading', root);
    note.textContent = w('noDemo');
  });

  // ----- sets -----
  const paintSets = () => {
    $('#tr-sets', root).innerHTML = state.sets.map((s, i) => `<li data-key="set-${i}"><span class="tiny muted">${w('setN', { n: i + 1 })}</span><b class="nums">${esc(amountText(unit, s[unit]))}${s.kg ? ` · ${s.kg} kg` : ''}</b><button class="icon-btn" data-drop="${i}" aria-label="${w('removeSet', { n: i + 1 })}">×</button></li>`).join('');
    const all = state.sets.length >= goal.sets, next = `${w('setN', { n: state.sets.length + 1 })} / ${goal.sets}`;
    $('#tr-setn', root).textContent = all ? w('allSets') : next;
    $('#tr-setmini', root).textContent = all ? `✓ ${state.sets.length} / ${goal.sets}` : next;
    paintStop();
  };
  paintSets();
  const setAmount = (n) => {
    amount = Math.min(unit === 'secs' ? 3600 : 200, Math.max(1, Math.round(n) || 1));
    $('#tr-amount', root).value = amount;
    paintHold();
  };
  const paintHold = () => { const b = $('[data-hold] span', root); if (b) b.textContent = w('hold', { n: amount }); };

  // ----- rest, hold and stop: one layer over the screen -----
  const closeLayer = ({ refocus = true } = {}) => {
    clearInterval(ticking); ticking = 0;
    if (!layer) return;
    const { el, from } = layer; layer = null;
    el.remove(); paintStop();
    if (refocus && from?.isConnected) from.focus({ preventScroll: true });
  };
  const openLayer = (label, html) => {
    const from = layer?.from ?? document.activeElement;
    closeLayer({ refocus: false });
    const el = document.createElement('div');
    el.className = 'tr-layer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label); el.tabIndex = -1;
    el.innerHTML = `<div class="tr-layer-body">${html}</div>`;
    root.append(el);
    layer = { el, from };
    paintStop();
    play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    play(el.firstElementChild, [{ translate: '0 40px', scale: 0.96 }, { translate: '0 0', scale: 1 }], spring('snappy'));
    el.focus({ preventScroll: true });
    return el;
  };
  /** A ring of ticks that goes out one by one. `total` may grow while it runs. */
  const countdown = (el, secs, done) => {
    let total = secs, end = Date.now() + secs * 1000;
    const ticks = el.querySelectorAll('.tr-ring line'), out = el.querySelector('.tr-time');
    const paint = () => {
      const left = Math.max(0, (end - Date.now()) / 1000), lit = Math.ceil((left / total) * ticks.length);
      out.textContent = T.clock(left);
      ticks.forEach((tick, i) => tick.classList.toggle('on', i >= ticks.length - lit));
      if (left <= 0) { clearInterval(ticking); ticking = 0; done(); }
    };
    paint();
    ticking = setInterval(paint, 200);
    return { add: (n) => { total += n; end += n * 1000; paint(); }, gone: () => Math.round(total - Math.max(0, (end - Date.now()) / 1000)) };
  };
  let timer = null;
  const rest = (secs) => {
    const next = state.sets.length < goal.sets ? w('nextUp', { n: state.sets.length + 1 }) : w('allSets');
    const el = openLayer(w('rest'), `<h2 class="h2">${w('rest')}</h2><div class="tr-dial">${ring()}<p class="tr-time nums" role="timer"></p></div><p class="muted">${esc(next)}</p>
      <div class="line tr-layer-acts"><button class="btn" data-plus>${w('plus15')}</button><button class="btn fill" data-skiprest>${w('skipRest')}</button></div><button class="tr-stop wide" data-stop>${w('stop')}</button>`);
    timer = countdown(el, secs, () => {
      el.classList.add('done'); el.querySelector('h2').textContent = w('restDone'); el.querySelector('h2').setAttribute('role', 'status');
      navigator.vibrate?.(160);
      ticking = setTimeout(() => closeLayer(), 1100);
    });
  };
  const addSet = (value) => {
    const set = T.cleanSet({ [unit]: value, kg: $('#tr-kg', root).value }, unit);
    if (!set) return;
    state.sets.push(set); persist(); paintSets();
    $('#tr-need', root).textContent = '';
    play($(`#tr-sets li:last-child`, root), [{ opacity: 0, transform: 'translateX(-24px) scale(.96)' }, { opacity: 1, transform: 'none' }], spring('bouncy'));
    if (restNow() && !state.pain) rest(restNow());
  };
  const hold = () => {
    const goalSecs = amount;
    const el = openLayer(w('holding'), `<h2 class="h2">${w('holding')}</h2><div class="tr-dial">${ring()}<p class="tr-time nums" role="timer"></p></div><p class="muted">${esc(name(e))}</p>
      <button class="btn fill wide" data-holddone>${w('holdDone')}</button><button class="tr-stop wide" data-stop>${w('stop')}</button>`);
    if (demo && !still()) { demo.play(); paintPlaying(); }
    timer = countdown(el, goalSecs, () => { navigator.vibrate?.(160); closeLayer(); addSet(goalSecs); });
  };

  /** Everything that moves or counts comes to rest at once. */
  const stopAll = () => {
    closeLayer({ refocus: false });
    demo?.pause(); if (demo) paintPlaying();
  };
  const stop = () => {
    stopAll();
    openLayer(w('stopped'), `<h2 class="display">${w('stopped')}</h2><p class="muted">${w('stoppedP')}</p>
      <button class="btn go" data-carry>${w('carry')}</button><button class="btn danger wide" data-hurts>${w('hurts')}</button><button class="btn quiet wide" data-go="train">${w('leave')}</button>`);
  };
  const setPain = (on) => {
    state.pain = on; persist();
    $('#tr-pain', root).checked = on;
    $('#tr-painbox', root).hidden = !on;
    if (on) { stopAll(); play($('#tr-painbox', root), [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], spring('snappy')); $('#tr-painbox', root).scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }); }
  };

  // ----- saving -----
  const save = () => {
    if (!state.sets.length && !state.pain) { $('#tr-need', root).textContent = w('needSet'); return; }
    const past = entries(), bestBefore = T.personalBest(past, e.id);
    const data = { exercise: e.id, sets: state.sets, effort: state.effort, pain: state.pain, ...(session?.last && !state.pain ? { sessionDone: true } : {}) };
    const entry = book.add('exercise', data);
    if (state.pain) { me.hurt = dayOf(); keep(); } // something hurt: the voice workout rests today too
    const record = state.pain ? null : T.beatsBest(bestBefore, state.sets);
    state.sets = []; state.effort = null; state.pain = false; writeJson(DRAFT, null);
    closeLayer({ refocus: false });
    toast(w('saved'), { run: () => { book.remove(entry.id); if (data.pain && me.hurt === dayOf() && !hurtToday()) { me.hurt = null; keep(); } after('undo'); toast(w('removed'), { ms: 2500 }); } });
    after(data.pain ? 'pain' : 'saved');
    if (!record) return;
    celebrate();
    const line = w('best_new', { name: name(e), what: `${amountText(record.unit, record.amount)}${record.kg ? `, ${record.kg} kg` : ''}` });
    setTimeout(() => buddy.celebrate(line), 700); // after the page has settled, or her own scroll rule would put the bubble away
  };

  root.addEventListener('click', (ev) => {
    const on = (sel) => ev.target.closest(sel);
    let b;
    if (on('[data-stop]')) return stop();
    if (on('[data-carry]')) return closeLayer();
    if (on('[data-hurts]')) return setPain(true);
    if (on('[data-plus]')) return timer?.add(15);
    if (on('[data-skiprest]')) return closeLayer();
    if (on('[data-holddone]')) { const done = Math.max(1, timer.gone()); closeLayer(); return addSet(done); }
    if (on('[data-play]') && demo) { if (read(demo, 'playing')) demo.pause(); else demo.play(); return paintPlaying(); }
    if ((b = on('[data-slow]')) && demo) { const slow = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', slow); return demo.speed(slow ? 0.5 : 1); }
    if ((b = on('[data-view]')) && demo) { for (const x of root.querySelectorAll('[data-view]')) x.setAttribute('aria-pressed', x === b); return demo.view(b.dataset.view); }
    if ((b = on('[data-step]'))) return setAmount(amount + Number(b.dataset.step) * (unit === 'secs' ? 5 : 1));
    if (on('[data-log]')) return addSet(amount);
    if (on('[data-hold]')) return hold();
    if ((b = on('[data-drop]'))) return flip($('#tr-sets', root), () => { state.sets.splice(Number(b.dataset.drop), 1); persist(); paintSets(); }, { selector: 'li[data-key]' });
    if ((b = on('[data-rest]'))) { book.setProfile({ restSecs: { ...book.profile.restSecs, [e.id]: Number(b.dataset.rest) } }); for (const x of root.querySelectorAll('[data-rest]')) x.setAttribute('aria-pressed', x === b); return undefined; }
    if ((b = on('[data-effort]'))) { state.effort = state.effort === b.dataset.effort ? null : b.dataset.effort; persist(); for (const x of root.querySelectorAll('[data-effort]')) x.setAttribute('aria-pressed', x.dataset.effort === state.effort); return undefined; }
    if (on('[data-save]')) return save();
    if (on('[data-skip]')) { const plan = sessionPlan(); plan.skip = [...plan.skip, session.item.was]; writeJson(PLAN, plan); writeJson(DRAFT, null); return after('skip'); }
    if ((b = on('[data-suggest]'))) {
      const s = suggestionFor(e, own), yes = b.dataset.suggest === 'yes';
      const answered = { ...book.profile.answered, [e.id]: s.based };
      book.setProfile(yes && s.kind !== 'harder' ? { answered, targets: { ...book.profile.targets, [e.id]: s.target } } : { answered });
      if (yes && s.kind === 'harder') return go(`exercise/${s.to}`);
      toast(w(yes ? 'accepted' : 'kept'), { ms: 3000 });
      return yes ? after('retarget') : ($('#tr-next', root).innerHTML = `<p class="tiny muted">${w('answered')}</p>`);
    }
    if ((b = on('[data-swap]'))) {
      if (!session) {
        const p = b.querySelector('.tr-pic');
        if (p) { $('.tr-stage', root).style.viewTransitionName = 'none'; p.style.viewTransitionName = 'tr-shared'; } // one element per name, or the browser drops the movement
        return go(`exercise/${b.dataset.swap}`);
      }
      const plan = sessionPlan(); plan.swap = { ...plan.swap, [session.item.was]: b.dataset.swap }; writeJson(PLAN, plan); writeJson(DRAFT, null);
      return after('swap');
    }
    return undefined;
  });
  root.addEventListener('input', (ev) => {
    if (ev.target === scrub && demo) { demo.pause(); demo.seek(scrub.value / 1000); paintPlaying(); }
    if (ev.target.id === 'tr-amount') { amount = Math.max(1, Math.round(Number(ev.target.value)) || amount); paintHold(); }
  });
  root.addEventListener('change', (ev) => { if (ev.target.id === 'tr-pain') setPain(ev.target.checked); });
  const keys = (ev) => {
    if (!layer) return;
    if (ev.key === 'Escape') { ev.preventDefault(); return closeLayer(); }
    if (ev.key !== 'Tab') return;
    const all = [...layer.el.querySelectorAll('button')], i = all.indexOf(document.activeElement);
    if (ev.shiftKey ? i <= 0 : i === all.length - 1 || i < 0) { ev.preventDefault(); all.at(ev.shiftKey ? -1 : 0)?.focus(); }
  };
  document.addEventListener('keydown', keys);
  root.addEventListener('focusin', (ev) => {
    const bar = $('.tr-setbar', root), el = ev.target;
    if (layer || bar.contains(el) || !el.matches(':focus-visible') || getComputedStyle(bar).position !== 'fixed') return;
    requestAnimationFrame(() => { const under = el.getBoundingClientRect().bottom + 12 - bar.getBoundingClientRect().top; if (under > 0) scrollBy(0, under); });
  });
  const offReveal = reveal(root);

  return () => { gone = true; cancelAnimationFrame(frame); clearInterval(ticking); layer?.el.remove(); layer = null; document.removeEventListener('keydown', keys); offReveal(); demo?.dispose(); };
}

// ====================================================================== the guided session
function summary(stopped) {
  const today = entries().filter((x) => x.day === dayKey()), n = T.totals(today), who = book.profile.name || 'Chief';
  const figures = [['moves', n.moves], ['sets', n.sets], ['reps', n.reps], ['secs', n.secs], ['kg', n.kg]].filter(([, v]) => v > 0);
  screen(`<div class="screen tr-end">
    <h1 class="display">${esc(stopped ? w('stopH') : n.sets ? w('endH', { name: who }) : w('endH0'))}</h1>
    ${stopped ? `<div class="tr-pain" role="alert"><p><b>${w('painH')}</b></p><p class="tiny">${w('painP')}</p><p class="tiny"><b>${w('urgent')}</b></p><a class="btn danger small" href="tel:112">${w('call')}</a></div>` : n.sets ? '' : `<p class="muted">${w('end0')}</p>`}
    ${figures.length ? `<dl class="tr-totals">${figures.map(([k, v]) => `<div data-reveal><dd class="nums" data-n="${v}">${v}</dd><dt class="muted">${w(`e_${k}`)}</dt></div>`).join('')}</dl>` : ''}
    <ul class="tr-list">${[...new Set(today.filter((x) => x.data.sets?.length).map((x) => x.data.exercise))].map((id) => byId(id)).filter(Boolean).map((e) => `<li data-reveal><button class="tr-row" data-go="exercise/${e.id}">${pic(e.id)}<span class="tr-row-copy"><b>${esc(name(e))}</b><span class="muted tiny nums">${esc(today.filter((x) => x.data.exercise === e.id).flatMap((x) => x.data.sets).map((s) => s.secs ?? s.reps).join(' · '))}</span></span></button></li>`).join('')}</ul>
    <button class="btn go" data-go="home">${w('toToday')}</button>
    <button class="btn wide ghost" data-go="train">${w('back')}</button></div>`);
  const root = $('.tr-end');
  paintStills(root);
  const off = reveal(root);
  for (const el of root.querySelectorAll('[data-n]')) count(el, Number(el.dataset.n));
  const key = `wefit.train.cheered.${dayKey()}`;
  if (!stopped && n.sets && !readJson(key)) { writeJson(key, 1); celebrate(); buddy.celebrate(w('cheer', { sets: n.sets, moves: n.moves })); }
  return off;
}

/** Walks today's session one move at a time. Where it stands comes from what is logged, so a reload loses nothing. */
function guided() {
  let end = null, gone = false, stopped = false;
  const draw = () => {
    end?.(); end = null;
    const session = todaySession(), state = sessionNow(session);
    if (stopped || !session.items.length) { end = summary(stopped); return; }
    if (state.over || state.finished) {
      // Skipped to the end: the last move that was really logged closes the session.
      const mine = entries().filter((x) => x.day === dayKey() && x.data.sets?.length);
      if (mine.length && !state.finished) book.correct(mine.at(-1).id, { ...mine.at(-1).data, sessionDone: true });
      end = summary(false); return;
    }
    const item = state.list[state.index], e = byId(item.id);
    if (!e) { const plan = sessionPlan(); plan.skip = [...plan.skip, item.was]; writeJson(PLAN, plan); return draw(); }
    end = moveScreen(e, { item, at: state.index + 1, of: state.list.length, last: state.last, list: state.list }, (what) => {
      if (gone) return;
      stopped = what === 'pain';
      swap(() => { if (!gone) draw(); });
    });
  };
  draw();
  return () => { gone = true; end?.(); };
}

function alone(e) {
  let end = null, gone = false;
  const draw = () => { end?.(); end = moveScreen(e, null, after); };
  // Redrawn with the new history, without losing your place. After pain the advice is brought into view.
  const after = (what) => {
    if (gone) return;
    const y = scrollY;
    draw();
    if (what === 'pain') $('#tr-painbox')?.scrollIntoView({ block: 'center' }); else scrollTo(0, y);
  };
  draw();
  return () => { gone = true; end?.(); };
}

export function mount({ param, name: route } = {}) {
  if (param === 'session') return guided();
  if (route === 'exercise' && param) {
    const e = byId(param);
    if (e) return alone(e);
  }
  return home();
}
