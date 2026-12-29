// The first questions: one at a time, all optional, and you can leave at any step. Tara asks them with you, the
// ring fills and your day draws itself as you answer. Nothing leaves the phone, and only what you actually
// answered is saved.
import { go, keep, me } from '../app.js';
import { $, LANGS, esc, screen } from '../ui.js';
import { setUi, ui } from '../text.js';
import { book } from '../daybook.js';
import { toMin } from '../planner.js';
import { play, spring, still } from '../fx.js';
import { icons } from '../shell.js';
import { words } from '../words.js';
import { EXERCISES } from '../data/exercises.js';
import { READINESS, fitsGear, profilePatch, readiness } from '../training.js';
import { gearTag, paintStills } from './train.js';

const w = words({
  en: {
    progress: 'Question {a} of {b}', leave: 'Leave setup', back: 'Back', next: 'Next', skip: 'Skip', finish: 'See my day', optional: 'All optional. Your answers stay on this phone.',
    h_name: 'What should we call you?', hello: 'Hello, {name}', name: 'Your name', lang: 'App language',
    h_goal: 'What would you like to change?', goal: 'In your own words', goals: ['Move more', 'Get stronger', 'Build a habit', 'Feel less stiff', 'Sleep better', 'Eat more regularly'],
    h_exp: 'How used are you to exercise?', beginner: 'New to it', beginnerS: 'Gentle moves first.', intermediate: 'Some practice', intermediateS: 'A few times a week before.', advanced: 'Regular', advancedS: 'You train most weeks.', unsure: 'Not sure', unsureS: 'We start gently.',
    h_days: 'Which days, and how long?', days: 'Training days', minutes: 'Minutes each time', min: '{n} min', week: '{d} days a week, {m} minutes each', weekOne: '1 day a week, {m} minutes', weekNone: 'No training days picked. That is fine.',
    h_place: 'Where, and with what?', place: 'Where', home: 'Home', gym: 'Gym', outdoors: 'Outdoors', kit: 'What you have', fits: '{n} of {t} moves fit what you have',
    h_food: 'What do you eat?', diet: 'Food preference', veg: 'Vegetarian', egg: 'Eggs too', vegan: 'Vegan', nonveg: 'Meat and fish too', allergies: 'Allergies', dislikes: 'Foods you do not eat', dislikesS: 'Separate with commas.', foodNote: 'Suggestions follow these, but always check what is in your food.',
    a_dairy: 'Dairy', a_gluten: 'Gluten', a_peanut: 'Peanut', a_nut: 'Tree nuts', a_soy: 'Soy', a_egg: 'Egg', a_fish: 'Fish',
    h_day: 'When does your day happen?', wake: 'Wake up', bed: 'Sleep', breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', train: 'Training',
    h_ready: 'A quick health check', readyS: 'This is not a diagnosis. Answer what you know.', yes: 'Yes', no: 'No',
    q_urgent: 'Chest pain, fainting or unusual trouble breathing?', q_heart: 'Heart disease, stroke or high blood pressure?', q_injury: 'An injury, or a doctor said not to exercise?', q_pregnant: 'Pregnant, or gave birth recently?', q_age: 'Under 18, or over 69 and new to exercise?',
    careful: 'Please talk to a doctor before you start. WEFIT will set you as new to exercise.', now112: 'If you have chest pain, fainting or trouble breathing right now, call 112.', voiceAsks: 'The call-and-answer workout still asks its own safety questions.',
    h_tara: 'Tara, your coach', taraS: 'She can stay beside you, sit small in a corner, or stay away.', full: 'Beside me', mini: 'Small', off: 'Off', voice: 'Let her speak aloud', voiceS: 'Off unless you turn it on.',
    h_done: 'That is your day, {name}', doneS: 'You can change any of this later.', coach: 'Tara says',
    t_name: 'Hi, I am Tara, your coach.', t_goal: 'Pick one, or put it your way.', t_exp: 'There is no wrong answer.', t_days: 'Pick only what you can keep.', t_place: 'Tell me what is around you.', t_food: 'So I never suggest the wrong thing.', t_day: 'Rough times are enough.', t_ready: 'Answer only what you know.', t_tara: 'How close should I stay?', t_done: 'All set. Shall we see your day?',
    a_name: 'Nice to meet you, {name}.', a_goal: 'Good. We will work towards that.', a_gentle: 'We will start gently.', a_level: 'Good. I will match that.', a_days: 'I will plan around those days.', a_nodays: 'No fixed days is fine.', a_place: 'I will pick moves that fit.', a_food: 'Noted. Meals will follow that.', a_leave: 'I will leave those out.', a_day: 'Your day is taking shape.', a_ready: 'Thank you for telling me.', a_careful: 'Please check with a doctor first.', a_full: 'I will be right here.', a_mini: 'I will keep to a corner.', a_off: 'I will stay out of your way.', a_voice: 'I will speak up.', a_quiet: 'Quiet it is.',
    s_goal: 'Goal', s_week: 'Training', s_kit: 'Kit', s_food: 'Food', s_day: 'Day', none: 'None', dial: 'Your day on a 24 hour circle', dayLine: 'Up at {w}, asleep at {b}',
  },
  hi: {
    progress: '{b} में से सवाल {a}', leave: 'सेटअप छोड़ें', back: 'पीछे', next: 'आगे', skip: 'छोड़ें', finish: 'मेरा दिन देखें', optional: 'सब वैकल्पिक है। आपके जवाब इसी फ़ोन पर रहते हैं।',
    h_name: 'आपको क्या कहकर बुलाएँ?', hello: 'नमस्ते, {name}', name: 'आपका नाम', lang: 'ऐप की भाषा',
    h_goal: 'आप क्या बदलना चाहेंगे?', goal: 'अपने शब्दों में', goals: ['ज़्यादा हिलना-डुलना', 'मज़बूत बनना', 'आदत बनाना', 'अकड़न कम करना', 'बेहतर नींद', 'समय पर खाना'],
    h_exp: 'कसरत की कितनी आदत है?', beginner: 'बिलकुल नई', beginnerS: 'पहले हल्के अभ्यास।', intermediate: 'थोड़ा अभ्यास', intermediateS: 'पहले हफ़्ते में कुछ बार।', advanced: 'नियमित', advancedS: 'ज़्यादातर हफ़्ते कसरत।', unsure: 'पता नहीं', unsureS: 'हल्के से शुरू करेंगे।',
    h_days: 'कौन से दिन, और कितनी देर?', days: 'कसरत के दिन', minutes: 'हर बार मिनट', min: '{n} मिनट', week: 'हफ़्ते में {d} दिन, हर बार {m} मिनट', weekOne: 'हफ़्ते में 1 दिन, {m} मिनट', weekNone: 'कोई दिन नहीं चुना। कोई बात नहीं।',
    h_place: 'कहाँ, और किस सामान से?', place: 'कहाँ', home: 'घर', gym: 'जिम', outdoors: 'बाहर', kit: 'आपके पास क्या है', fits: '{t} में से {n} अभ्यास आपके सामान से हो सकते हैं',
    h_food: 'आप क्या खाते हैं?', diet: 'खाने की पसंद', veg: 'शाकाहारी', egg: 'अंडा भी', vegan: 'वीगन', nonveg: 'मांस-मछली भी', allergies: 'एलर्जी', dislikes: 'जो आप नहीं खाते', dislikesS: 'कॉमा से अलग करें।', foodNote: 'सुझाव इन्हीं के हिसाब से होंगे, फिर भी खाने में क्या है यह ज़रूर देखें।',
    a_dairy: 'दूध से बनी चीज़ें', a_gluten: 'ग्लूटेन', a_peanut: 'मूंगफली', a_nut: 'मेवे', a_soy: 'सोया', a_egg: 'अंडा', a_fish: 'मछली',
    h_day: 'आपका दिन कब-कब चलता है?', wake: 'जागना', bed: 'सोना', breakfast: 'नाश्ता', lunch: 'दोपहर का खाना', dinner: 'रात का खाना', train: 'कसरत',
    h_ready: 'सेहत की छोटी जाँच', readyS: 'यह बीमारी की जाँच नहीं है। जो पता है वही बताएँ।', yes: 'हाँ', no: 'नहीं',
    q_urgent: 'सीने में दर्द, बेहोशी या साँस में अजीब तकलीफ़?', q_heart: 'दिल की बीमारी, स्ट्रोक या हाई ब्लड प्रेशर?', q_injury: 'कोई चोट, या डॉक्टर ने कसरत से मना किया?', q_pregnant: 'गर्भवती हैं, या हाल में बच्चा हुआ?', q_age: '18 से कम, या 69 से ऊपर और कसरत नई?',
    careful: 'शुरू करने से पहले डॉक्टर से बात करें। WEFIT आपको शुरुआती मानकर चलेगा।', now112: 'अभी सीने में दर्द, बेहोशी या साँस की तकलीफ़ हो तो 112 पर कॉल करें।', voiceAsks: 'बोलकर जवाब वाली कसरत अपने सुरक्षा सवाल फिर भी पूछती है।',
    h_tara: 'तारा, आपकी कोच', taraS: 'वह साथ रह सकती है, कोने में छोटी बन सकती है, या दूर रह सकती है।', full: 'साथ रहे', mini: 'छोटी', off: 'बंद', voice: 'उसे ज़ोर से बोलने दें', voiceS: 'आप चालू करें तभी।',
    h_done: 'यह आपका दिन है, {name}', doneS: 'इनमें से कुछ भी बाद में बदल सकते हैं।', coach: 'तारा कहती है',
    t_name: 'नमस्ते, मैं तारा हूँ, आपकी कोच।', t_goal: 'कोई एक चुनें, या अपने शब्दों में लिखें।', t_exp: 'कोई जवाब ग़लत नहीं है।', t_days: 'वही चुनें जो निभा सकें।', t_place: 'बताइए, आपके पास क्या-क्या है।', t_food: 'ताकि मैं कभी ग़लत चीज़ न सुझाऊँ।', t_day: 'मोटा-मोटा समय काफ़ी है।', t_ready: 'जो पता है वही बताएँ।', t_tara: 'मैं कितना पास रहूँ?', t_done: 'सब तैयार है। अपना दिन देखें?',
    a_name: '{name}, आपसे मिलकर अच्छा लगा।', a_goal: 'बढ़िया। इसी पर काम करेंगे।', a_gentle: 'हम हल्के से शुरू करेंगे।', a_level: 'बढ़िया। उसी हिसाब से रखूँगी।', a_days: 'उन्हीं दिनों के हिसाब से योजना बनेगी।', a_nodays: 'तय दिन न हों तो भी ठीक है।', a_place: 'वही व्यायाम चुनूँगी जो हो सकें।', a_food: 'समझ गई। खाना उसी हिसाब से होगा।', a_leave: 'इन्हें सुझावों से बाहर रखूँगी।', a_day: 'आपका दिन बनने लगा है।', a_ready: 'बताने के लिए धन्यवाद।', a_careful: 'पहले डॉक्टर से बात कर लें।', a_full: 'मैं यहीं साथ रहूँगी।', a_mini: 'मैं एक कोने में रहूँगी।', a_off: 'मैं बीच में नहीं आऊँगी।', a_voice: 'मैं बोलकर बताऊँगी।', a_quiet: 'ठीक है, चुपचाप।',
    s_goal: 'लक्ष्य', s_week: 'कसरत', s_kit: 'सामान', s_food: 'खाना', s_day: 'दिन', none: 'कुछ नहीं', dial: '24 घंटे के घेरे पर आपका दिन', dayLine: '{w} बजे जागना, {b} बजे सोना',
  },
  ta: {
    progress: '{b} இல் கேள்வி {a}', leave: 'அமைப்பை விடு', back: 'பின்', next: 'அடுத்து', skip: 'தவிர்', finish: 'என் நாளைக் காட்டு', optional: 'எல்லாம் விருப்பம். உங்கள் பதில்கள் இந்த போனிலேயே இருக்கும்.',
    h_name: 'உங்களை எப்படி அழைப்பது?', hello: 'வணக்கம், {name}', name: 'உங்கள் பெயர்', lang: 'ஆப் மொழி',
    h_goal: 'எதை மாற்ற விரும்புகிறீர்கள்?', goal: 'உங்கள் சொற்களில்', goals: ['அதிகம் அசைய', 'வலிமை பெற', 'பழக்கம் உருவாக்க', 'உடல் இறுக்கம் குறைய', 'நன்றாகத் தூங்க', 'நேரத்துக்குச் சாப்பிட'],
    h_exp: 'உடற்பயிற்சி எவ்வளவு பழக்கம்?', beginner: 'புதிது', beginnerS: 'முதலில் மென்மையான அசைவுகள்.', intermediate: 'கொஞ்சம் பழக்கம்', intermediateS: 'முன்பு வாரத்தில் சில முறை.', advanced: 'வழக்கமாக', advancedS: 'பெரும்பாலான வாரங்கள் செய்கிறீர்கள்.', unsure: 'தெரியவில்லை', unsureS: 'மென்மையாகத் தொடங்குவோம்.',
    h_days: 'எந்த நாட்கள், எவ்வளவு நேரம்?', days: 'பயிற்சி நாட்கள்', minutes: 'ஒவ்வொரு முறையும் நிமிடம்', min: '{n} நிமிடம்', week: 'வாரம் {d} நாள், ஒவ்வொன்றும் {m} நிமிடம்', weekOne: 'வாரம் 1 நாள், {m} நிமிடம்', weekNone: 'நாள் எதுவும் தேர்வில்லை. பரவாயில்லை.',
    h_place: 'எங்கே, என்ன கருவி?', place: 'எங்கே', home: 'வீடு', gym: 'ஜிம்', outdoors: 'வெளியே', kit: 'உங்களிடம் உள்ளவை', fits: '{t} இல் {n} அசைவுகள் உங்கள் கருவிகளுக்குப் பொருந்தும்',
    h_food: 'என்ன சாப்பிடுவீர்கள்?', diet: 'உணவு விருப்பம்', veg: 'சைவம்', egg: 'முட்டையும்', vegan: 'வீகன்', nonveg: 'அசைவமும்', allergies: 'ஒவ்வாமை', dislikes: 'சாப்பிடாதவை', dislikesS: 'காற்புள்ளியால் பிரியுங்கள்.', foodNote: 'பரிந்துரைகள் இவற்றைப் பின்பற்றும். ஆனாலும் உணவில் என்ன உள்ளது என்று பாருங்கள்.',
    a_dairy: 'பால் பொருட்கள்', a_gluten: 'குளூட்டன்', a_peanut: 'வேர்க்கடலை', a_nut: 'மரக் கொட்டைகள்', a_soy: 'சோயா', a_egg: 'முட்டை', a_fish: 'மீன்',
    h_day: 'உங்கள் நாள் எப்போது நடக்கிறது?', wake: 'எழுதல்', bed: 'தூக்கம்', breakfast: 'காலை உணவு', lunch: 'மதிய உணவு', dinner: 'இரவு உணவு', train: 'பயிற்சி',
    h_ready: 'சிறு உடல்நலச் சோதனை', readyS: 'இது நோய் கண்டறிதல் அல்ல. தெரிந்ததைச் சொல்லுங்கள்.', yes: 'ஆம்', no: 'இல்லை',
    q_urgent: 'நெஞ்சு வலி, மயக்கம் அல்லது வழக்கத்துக்கு மாறான மூச்சுத் திணறல்?', q_heart: 'இதய நோய், பக்கவாதம் அல்லது உயர் ரத்த அழுத்தம்?', q_injury: 'காயம், அல்லது மருத்துவர் பயிற்சி வேண்டாம் என்றாரா?', q_pregnant: 'கர்ப்பமா, அல்லது சமீபத்தில் குழந்தை பிறந்ததா?', q_age: '18 க்குக் கீழ், அல்லது 69 க்கு மேல் பயிற்சி புதிதா?',
    careful: 'தொடங்கும் முன் மருத்துவரிடம் பேசுங்கள். WEFIT உங்களைப் புதியவராக அமைக்கும்.', now112: 'இப்போது நெஞ்சு வலி, மயக்கம், மூச்சுத் திணறல் இருந்தால் 112 ஐ அழையுங்கள்.', voiceAsks: 'அழைத்து பதில் சொல்லும் பயிற்சி தன் பாதுகாப்புக் கேள்விகளை இன்னும் கேட்கும்.',
    h_tara: 'தாரா, உங்கள் பயிற்சியாளர்', taraS: 'அவள் அருகில் இருக்கலாம், ஓரத்தில் சிறிதாக இருக்கலாம், அல்லது விலகி இருக்கலாம்.', full: 'அருகில்', mini: 'சிறிதாக', off: 'வேண்டாம்', voice: 'அவள் சத்தமாகப் பேசட்டும்', voiceS: 'நீங்கள் இயக்கினால் மட்டுமே.',
    h_done: 'இது உங்கள் நாள், {name}', doneS: 'இவற்றில் எதையும் பிறகு மாற்றலாம்.', coach: 'தாரா சொல்கிறாள்',
    t_name: 'வணக்கம், நான் தாரா, உங்கள் பயிற்சியாளர்.', t_goal: 'ஒன்றைத் தொடுங்கள், அல்லது உங்கள் சொற்களில் எழுதுங்கள்.', t_exp: 'தவறான பதில் என்று எதுவும் இல்லை.', t_days: 'கடைப்பிடிக்க முடிந்ததை மட்டும் தேர்வு செய்யுங்கள்.', t_place: 'உங்களிடம் என்ன இருக்கிறது என்று சொல்லுங்கள்.', t_food: 'தவறானதை நான் பரிந்துரைக்காமல் இருக்க.', t_day: 'தோராயமான நேரம் போதும்.', t_ready: 'தெரிந்ததை மட்டும் சொல்லுங்கள்.', t_tara: 'நான் எவ்வளவு அருகில் இருக்கட்டும்?', t_done: 'எல்லாம் தயார். உங்கள் நாளைப் பார்க்கலாமா?',
    a_name: '{name}, உங்களைச் சந்தித்ததில் மகிழ்ச்சி.', a_goal: 'நல்லது. அதை நோக்கிச் செல்வோம்.', a_gentle: 'மென்மையாகத் தொடங்குவோம்.', a_level: 'நல்லது. அதற்கேற்ப அமைக்கிறேன்.', a_days: 'அந்த நாட்களை வைத்துத் திட்டமிடுகிறேன்.', a_nodays: 'குறிப்பிட்ட நாள் இல்லாவிட்டாலும் சரி.', a_place: 'பொருந்தும் பயிற்சிகளைத் தேர்வு செய்கிறேன்.', a_food: 'சரி. உணவும் அப்படியே இருக்கும்.', a_leave: 'அவற்றைத் தவிர்த்துவிடுகிறேன்.', a_day: 'உங்கள் நாள் உருவாகிறது.', a_ready: 'சொன்னதற்கு நன்றி.', a_careful: 'முதலில் மருத்துவரிடம் கேளுங்கள்.', a_full: 'நான் அருகிலேயே இருப்பேன்.', a_mini: 'ஓரத்தில் இருக்கிறேன்.', a_off: 'இடையில் வரமாட்டேன்.', a_voice: 'பேசிச் சொல்கிறேன்.', a_quiet: 'சரி, அமைதியாக.',
    s_goal: 'இலக்கு', s_week: 'பயிற்சி', s_kit: 'கருவி', s_food: 'உணவு', s_day: 'நாள்', none: 'எதுவுமில்லை', dial: '24 மணி வட்டத்தில் உங்கள் நாள்', dayLine: '{w} க்கு எழுதல், {b} க்கு தூக்கம்',
  },
});

const STEPS = ['name', 'goal', 'exp', 'days', 'place', 'food', 'day', 'ready', 'tara', 'done'];
const ASKED = STEPS.length - 1;
/** Which answers each step can give: a step with none of them says "Skip", one with any says "Next". */
const FIELDS = { name: ['name'], goal: ['goal'], exp: ['experience'], days: ['days', 'minutes'], place: ['place', 'equipment'], food: ['diet', 'allergies', 'dislikes'], day: ['wake', 'bed', 'breakfast', 'lunch', 'dinner', 'train'], ready: ['health'], tara: ['companion', 'voice'], done: [] };
const TIMES = ['wake', 'breakfast', 'lunch', 'train', 'dinner', 'bed'];
const ALLERGIES = ['dairy', 'gluten', 'peanut', 'nut', 'soy', 'egg', 'fish'];
const KIT = [...new Set(EXERCISES.flatMap((e) => e.equipment))];
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const locale = () => ({ en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN' }[ui()]);
const weekday = (d, style = 'short') => new Date(2024, 0, 7 + d).toLocaleDateString(locale(), { weekday: style }); // 7 January 2024 was a Sunday
const clockText = (hm) => new Date(`2026-01-01T${hm}`).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });

/** Kept while the screen is rebuilt for a language change; forgotten once saved or left. */
let answers = {}, at = 0;
/** A language change rebuilds the screen; she is carried across it instead of being made twice. */
let switching = false, carried = null;
const has = (k) => answers[k] !== undefined;
const val = (k) => (has(k) ? answers[k] : book.profile[k]);

const answered = (step) => FIELDS[step].some((k) => has(k) && !(Array.isArray(answers[k]) && !answers[k].length && k !== 'days') && answers[k] !== '');

// ---------- the day dial ----------
const point = (min, r) => { const a = (min / 1440) * Math.PI * 2 - Math.PI / 2; return [+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]; };
function arcPath(from, to, r) {
  const span = ((to - from) % 1440 + 1440) % 1440 || 1, [x0, y0] = point(from, r), [x1, y1] = point(from + span, r);
  return `M${x0} ${y0}A${r} ${r} 0 ${span > 720 ? 1 : 0} 1 ${x1} ${y1}`;
}
function dialHTML() {
  // The rim is the progress: each question owns an arc of ticks, lit once it has an answer.
  const ticks = Array.from({ length: 96 }, (_, i) => { const [x0, y0] = point(i * 15, i % 4 ? 85 : 82), [x1, y1] = point(i * 15, 93), q = Math.floor((i * ASKED) / 96); return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" data-q="${q}" style="transition-delay:${(i % 11) * 28}ms" class="${i % 4 ? '' : 'hour'}"/>`; }).join('');
  return `<svg class="ob-dial" viewBox="-110 -110 220 236" role="img">
    <g class="ob-ticks">${ticks}</g>
    <circle class="ob-track" r="74"/>
    <path class="ob-arc ob-sleep" d=""/>
    <path class="ob-arc ob-train" d=""/>
    <g class="ob-week">${WEEK.map((d, i) => `<circle cx="${(i - 3) * 16}" cy="112" r="5" data-d="${d}"/>`).join('')}</g>
    ${['breakfast', 'lunch', 'dinner'].map((k) => `<circle class="ob-meal" data-k="${k}" r="5.5"/>`).join('')}
    <circle class="ob-wake" r="7"/>
    <text class="ob-mid" y="-2" text-anchor="middle"></text>
    <text class="ob-sub" y="16" text-anchor="middle"></text>
  </svg>`;
}
/** Only what has been answered appears, so the drawing is the progress. */
function paintDial(root) {
  const svg = $('.ob-dial', root);
  if (!svg) return;
  const name = (val('name') || 'Chief').trim() || 'Chief', step = at, done = STEPS[step] === 'done';
  const show = (sel, on) => { for (const el of svg.querySelectorAll(sel)) el.classList.toggle('on', on); };
  const dayIn = done || step >= STEPS.indexOf('day') || has('wake') || has('bed'), weekIn = done || step >= STEPS.indexOf('days') || has('days') || has('minutes');
  const mid = $('.ob-mid', svg);
  mid.textContent = name.length > 11 ? `${name.slice(0, 10)}…` : name;
  $('.ob-sub', svg).textContent = weekIn && val('days').length ? w('min', { n: val('minutes') }) : '';
  $('.ob-sleep', svg).setAttribute('d', arcPath(toMin(val('bed')), toMin(val('wake')), 74));
  $('.ob-train', svg).setAttribute('d', arcPath(toMin(val('train')), toMin(val('train')) + Math.max(20, val('minutes')), 74));
  for (const tick of svg.querySelectorAll('.ob-ticks line')) tick.classList.toggle('lit', answered(STEPS[tick.dataset.q]));
  show('.ob-sleep, .ob-wake', dayIn); show('.ob-train', dayIn && val('days').length > 0); show('.ob-week', weekIn);
  const [wx, wy] = point(toMin(val('wake')), 74);
  Object.entries({ cx: wx, cy: wy }).forEach(([k, v]) => $('.ob-wake', svg).setAttribute(k, v));
  for (const el of svg.querySelectorAll('.ob-meal')) { const [x, y] = point(toMin(val(el.dataset.k)), 74); el.setAttribute('cx', x); el.setAttribute('cy', y); el.classList.toggle('on', dayIn); }
  for (const el of svg.querySelectorAll('.ob-week circle')) el.classList.toggle('pick', val('days').includes(Number(el.dataset.d)));
  svg.setAttribute('aria-label', `${w('dial')}: ${name}${dayIn ? `. ${w('dayLine', { w: clockText(val('wake')), b: clockText(val('bed')) })}` : ''}`);
}

// ---------- the questions ----------
const pressed = (on) => `aria-pressed="${!!on}"`;
const opts = (field, list, label) => list.map((v) => `<button type="button" class="chip" data-one="${field}" data-v="${v}" ${pressed(val(field) === v)}>${esc(label(v))}</button>`).join('');
const time = (k) => `<label class="ob-time"><span>${w(k)}</span><input class="field" type="time" data-text="${k}" value="${esc(val(k))}"></label>`;

const BODY = {
  name: () => `<label class="stacked">${w('name')}<input class="field ob-big" data-text="name" maxlength="40" autocomplete="given-name" placeholder="Chief" value="${has('name') || book.profile.name !== 'Chief' ? esc(val('name')) : ''}"></label>
    <div class="ob-group"><p class="ob-label" id="ob-lang">${w('lang')}</p><div class="seg" role="group" aria-labelledby="ob-lang">${[['en', 'English'], ...Object.entries(LANGS)].map(([k, v]) => `<button type="button" lang="${k}" data-lang="${k}" ${pressed(ui() === k)}>${v}</button>`).join('')}</div></div>
    <p class="tiny muted">${w('optional')}</p>`,
  goal: () => `<div class="chips">${w('goals').map((g) => `<button type="button" class="chip" data-goal="${esc(g)}" ${pressed(val('goal') === g)}>${esc(g)}</button>`).join('')}</div>
    <label class="stacked">${w('goal')}<input class="field" data-text="goal" maxlength="140" value="${esc(val('goal'))}"></label>`,
  exp: () => `<div class="ob-list" role="group">${['beginner', 'intermediate', 'advanced', 'unsure'].map((v, i) => `<button type="button" class="ob-choice" data-one="experience" data-v="${v}" ${pressed(has('experience') && val('experience') === v)}><span class="ob-bars" aria-hidden="true">${[0, 1, 2].map((n) => `<i class="${n <= i && i < 3 ? 'on' : ''}"></i>`).join('')}</span><span><b>${w(v)}</b><span class="tiny muted">${w(`${v}S`)}</span></span></button>`).join('')}</div>`,
  days: () => `<div class="ob-group"><p class="ob-label" id="ob-days">${w('days')}</p><div class="ob-days" role="group" aria-labelledby="ob-days">${WEEK.map((d) => `<button type="button" data-day="${d}" aria-label="${weekday(d, 'long')}" ${pressed(val('days').includes(d))}>${weekday(d, ui() === 'ta' ? 'narrow' : 'short')}</button>`).join('')}</div></div>
    <div class="ob-group"><p class="ob-label" id="ob-mins">${w('minutes')}</p><div class="seg" role="group" aria-labelledby="ob-mins">${[10, 20, 30, 45].map((m) => `<button type="button" data-min="${m}" aria-label="${w('min', { n: m })}" ${pressed(val('minutes') === m)}>${m}</button>`).join('')}</div></div>
    <p class="ob-echo" id="ob-echo" aria-live="polite"></p>`,
  place: () => `<div class="ob-group"><p class="ob-label" id="ob-place">${w('place')}</p><div class="seg" role="group" aria-labelledby="ob-place">${['home', 'gym', 'outdoors'].map((v) => `<button type="button" data-one="place" data-v="${v}" ${pressed(val('place') === v)}>${w(v)}</button>`).join('')}</div></div>
    <div class="ob-group"><p class="ob-label" id="ob-kit">${w('kit')}</p><div class="chips" role="group" aria-labelledby="ob-kit">${KIT.map((g) => `<button type="button" class="chip" data-many="equipment" data-v="${g}" ${pressed(val('equipment').includes(g))}>${esc(gearTag(g))}</button>`).join('')}</div></div>
    <p class="ob-echo" id="ob-echo" aria-live="polite"></p>`,
  food: () => `<div class="ob-group"><p class="ob-label" id="ob-diet">${w('diet')}</p><div class="chips" role="group" aria-labelledby="ob-diet">${opts('diet', ['veg', 'egg', 'vegan', 'nonveg'], w)}</div></div>
    <div class="ob-group"><p class="ob-label" id="ob-all">${w('allergies')}</p><div class="chips" role="group" aria-labelledby="ob-all">${ALLERGIES.map((a) => `<button type="button" class="chip" data-many="allergies" data-v="${a}" ${pressed(val('allergies').includes(a))}>${w(`a_${a}`)}</button>`).join('')}</div></div>
    <label class="stacked">${w('dislikes')}<input class="field" data-text="dislikes" maxlength="300" value="${esc(has('dislikes') ? answers.dislikes : book.profile.dislikes.join(', '))}"><span class="tiny muted">${w('dislikesS')}</span></label>
    <p class="tiny muted">${w('foodNote')}</p>`,
  day: () => `<div class="ob-times">${TIMES.map(time).join('')}</div>`,
  ready: () => `<p class="muted tiny">${w('readyS')}</p>${READINESS.map((k) => `<div class="ob-q"><p id="ob-q-${k}">${w(`q_${k}`)}</p><div class="seg" role="group" aria-labelledby="ob-q-${k}">${[true, false].map((v) => `<button type="button" data-health="${k}" data-v="${v}" ${pressed(answers.health?.[k] === v)}>${w(v ? 'yes' : 'no')}</button>`).join('')}</div></div>`).join('')}
    <div class="ob-advice" id="ob-advice" role="alert" hidden></div>`,
  tara: () => `<p class="muted">${w('taraS')}</p><div class="seg" role="group">${['full', 'mini', 'off'].map((v) => `<button type="button" data-tara="${v}" ${pressed(book.prefs.companion === v)}>${w(v)}</button>`).join('')}</div>
    <label class="switch"><span><b>${w('voice')}</b><br><span class="tiny muted">${w('voiceS')}</span></span><input type="checkbox" id="ob-voice" ${book.prefs.voice ? 'checked' : ''}></label>`,
  done: () => {
    const p = profilePatch(answers), get = (k) => p[k] ?? book.profile[k], n = get('days').length;
    const rows = [
      ['s_goal', get('goal')],
      ['s_week', n ? w(n === 1 ? 'weekOne' : 'week', { d: n, m: get('minutes') }) : w('weekNone')],
      ['s_kit', get('equipment').length ? get('equipment').map(gearTag).join(', ') : w('none')],
      ['s_food', [w(get('diet')), ...get('allergies').map((a) => w(`a_${a}`))].join(', ')],
      ['s_day', w('dayLine', { w: clockText(get('wake')), b: clockText(get('bed')) })],
    ].filter(([, v]) => v);
    return `<p class="muted">${w('doneS')}</p><dl class="ob-summary">${rows.map(([k, v]) => `<div><dt>${w(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${answers.health && readiness(answers.health).careful ? `<p class="ob-advice">${w('careful')}</p>` : ''}`;
  },
};
const heading = (id) => w(`h_${id}`, { name: (val('name') || 'Chief').trim() || 'Chief' });

export function mount() {
  const root0 = () => $('.ob');
  let gone = false;

  screen(`<div class="screen wide ob">
    <header class="full ob-top">
      <div class="ob-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${ASKED}"><i></i></div>
      <div class="line apart"><span class="tiny muted nums" id="ob-count"></span><button type="button" class="link" data-leave>${w('leave')}</button></div>
    </header>
    <div class="cols ob-art">
      <div class="ob-show" id="ob-show">
        <div class="ob-pane" data-pane="dial">${dialHTML()}</div>
        <div class="ob-pane" data-pane="moves" hidden><ul class="ob-moves" aria-hidden="true">${EXERCISES.map((e) => `<li data-id="${e.id}"><span class="ob-pic" data-pic="${e.id}"></span></li>`).join('')}</ul></div>
        <div class="ob-seat ring"><div class="ob-tara" aria-hidden="true"></div></div>
      </div>
      <div class="ob-voice"><div class="ob-seat side"></div><p class="ob-say" role="status" aria-label="${w('coach')}"></p></div>
    </div>
    <form class="cols ob-form" novalidate>
      <div class="ob-question" id="ob-question"></div>
      <div class="ob-nav"><button type="button" class="icon-btn" data-back aria-label="${w('back')}">${icons.back}</button><button type="submit" class="btn go" id="ob-next"></button></div>
    </form></div>`);

  const root = root0(), tara = $('.ob-tara', root), sayEl = $('.ob-say', root), wide = matchMedia('(min-width: 1100px)');
  /** Skip stays quiet; the jade button appears once there is something to continue with. */
  const paintNav = () => {
    const id = STEPS[at], next = $('#ob-next', root), go_ = id === 'done' || answered(id);
    next.textContent = id === 'done' ? w('finish') : go_ ? w('next') : w('skip');
    const was = next.classList.contains('go');
    next.className = go_ ? 'btn go' : 'btn quiet ob-skip';
    if (go_ && !was) play(next, [{ opacity: 0.4, scale: 0.94 }, { opacity: 1, scale: 1 }], { channel: 'ready', ...spring('bouncy') });
  };

  // ---------- Tara, who asks with you ----------
  let friend = null, meeting = false, feeling = ['talk', 0], typing = 0;
  const feel = (mood, ms = 2200) => { feeling = [mood, ms]; friend?.mood(mood, { ms }); };
  const say = (line, mood, ms) => {
    if (mood) feel(mood, ms);
    if (sayEl.textContent === line) return;
    sayEl.textContent = line;
    play(sayEl, [{ opacity: 0, transform: 'translateY(8px) scale(.96)' }, { opacity: 1, transform: 'none' }], spring('snappy'));
  };
  /** Her line for an answer, or her opening line for a question not yet answered. */
  const react = (id = STEPS[at]) => {
    if (id === 'done') return say(w('t_done'), 'celebrate', 3000);
    if (!answered(id)) return say(w(`t_${id}`), id === 'ready' ? 'listen' : 'talk', 1800);
    if (id === 'name') return say(w('a_name', { name: answers.name.trim() || 'Chief' }), 'wave', 2200);
    if (id === 'goal') return say(w('a_goal'), 'celebrate', 1600);
    if (id === 'exp') return say(w(['beginner', 'unsure'].includes(answers.experience) ? 'a_gentle' : 'a_level'), 'talk');
    if (id === 'days') return say(w(val('days').length ? 'a_days' : 'a_nodays'), 'talk');
    if (id === 'place') return say(w('a_place'), 'talk');
    if (id === 'food') return say(w(val('allergies').length || has('dislikes') && answers.dislikes ? 'a_leave' : 'a_food'), 'talk');
    if (id === 'day') return say(w('a_day'), 'listen', 1800);
    if (id === 'ready') return readiness(answers.health).careful ? say(w('a_careful'), 'concern', 6000) : say(w('a_ready'), 'talk');
    if (id === 'tara') return say(w(has('companion') ? `a_${answers.companion}` : answers.voice ? 'a_voice' : 'a_quiet'), answers.companion === 'off' ? 'wave' : 'talk');
  };
  async function meet() {
    if (friend || meeting || book.prefs.companion === 'off') return;
    meeting = true;
    try {
      const m = await import('../three/companion.js');
      if (gone) return;
      if (!tara.firstChild) tara.innerHTML = m.portraitSVG?.() ?? '';
      const canvas = document.createElement('canvas');
      const made = await m.createCompanion(canvas, { reduced: still() });
      if (!made) return;
      if (gone) return made.dispose();
      tara.replaceChildren(canvas);
      friend = made; made.resume?.(); made.mood(feeling[0], { ms: feeling[1] });
    } catch (e) { console.warn('companion', e?.message); } finally { meeting = false; }
  }
  /** She stands inside the ring; on the fuller questions of a small screen she moves beside her words. */
  function place(id) {
    const beside = id === 'place' || (!wide.matches && (id === 'food' || id === 'ready'));
    root.classList.toggle('beside', beside);
    root.classList.toggle('alone', book.prefs.companion === 'off' && id !== 'tara');
    const seat = $(beside ? '.ob-seat.side' : '.ob-seat.ring', root);
    if (tara.parentElement === seat) return;
    seat.append(tara);
    play(tara, [{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }], { channel: 'move', ...spring('bouncy') });
  }
  /** Everything that answers back at once: the dial, the fitting moves, the plain sentence, the advice. */
  const echo = () => {
    paintDial(root);
    const id = STEPS[at], out = $('#ob-echo', root);
    if (id === 'days') { const n = val('days').length; out.textContent = n ? w(n === 1 ? 'weekOne' : 'week', { d: n, m: val('minutes') }) : w('weekNone'); }
    if (id === 'place') {
      const fit = EXERCISES.filter((e) => fitsGear(e, val('equipment')));
      out.textContent = w('fits', { n: fit.length, t: EXERCISES.length });
      const ok = new Set(fit.map((e) => e.id));
      for (const li of root.querySelectorAll('.ob-moves li')) {
        const on = ok.has(li.dataset.id), was = li.classList.contains('on');
        li.classList.toggle('on', on);
        if (on && !was) play(li, [{ transform: 'scale(.7)' }, { transform: 'none' }], spring('bouncy'));
      }
    }
    if (id === 'ready') {
      const r = readiness(answers.health), box = $('#ob-advice', root), was = box.hidden;
      box.hidden = !r.careful;
      box.innerHTML = r.careful ? `<p><b>${w('careful')}</b></p>${answers.health.urgent ? `<p>${w('now112')}</p><a class="btn danger small" href="tel:112">112</a>` : ''}<p class="tiny">${w('voiceAsks')}</p>` : '';
      if (was && r.careful) { play(box, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], spring('snappy')); box.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); }
    }
    paintNav();
  };

  const draw = (from = 0) => {
    const id = STEPS[at], q = $('#ob-question', root);
    root.dataset.step = id;
    $('#ob-count', root).textContent = id === 'done' ? '' : w('progress', { a: at + 1, b: ASKED });
    const bar = $('.ob-progress', root);
    bar.setAttribute('aria-valuenow', Math.min(ASKED, at + 1));
    bar.setAttribute('aria-label', w('progress', { a: Math.min(ASKED, at + 1), b: ASKED }));
    bar.firstElementChild.style.transform = `scaleX(${Math.min(1, (at + 1) / ASKED)})`;
    q.innerHTML = `<h1 class="display" tabindex="-1">${esc(heading(id))}</h1>${BODY[id]()}`;
    $('[data-back]', root).style.visibility = at ? 'visible' : 'hidden';
    const pane = id === 'place' ? 'moves' : 'dial';
    place(id);
    for (const el of root.querySelectorAll('.ob-pane')) {
      const was = !el.hidden;
      el.hidden = el.dataset.pane !== pane;
      if (!el.hidden && !was) play(el, [{ opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1 }], spring('soft'));
    }
    if (pane === 'moves') paintStills($('.ob-moves', root));
    echo();
    react(id);
    if (!from) return;
    play(q, [{ opacity: 0, translate: `${from * 40}px 0` }, { opacity: 1, translate: '0 0' }], spring('snappy'));
    scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' });
    $('h1', q).focus({ preventScroll: true });
  };
  const move = (by) => { at = Math.max(0, Math.min(STEPS.length - 1, at + by)); draw(by); };
  /** Saves what was answered, and nothing else. */
  const finish = () => {
    clearTimeout(typing);
    const patch = profilePatch(answers);
    answers = {}; at = 0;
    book.finishOnboarding(patch);
    go('home');
  };

  if (carried) { friend = carried.friend; tara.replaceChildren(carried.canvas); carried = null; }

  const toggle = (b, group, on) => { for (const x of b.closest(group)?.querySelectorAll('[aria-pressed]') ?? []) x.setAttribute('aria-pressed', x === b && on); };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('leave' in d) return finish();
    if ('back' in d) return move(-1);
    if (d.lang) {
      me.ui = d.lang; setUi(d.lang); if (d.lang !== 'en') me.lang = d.lang; keep();
      switching = true;
      go('onboard', { back: true });
      return;
    }
    if (d.one) { answers[d.one] = d.v; toggle(b, '[role=group]', true); }
    else if (d.many) {
      const list = new Set(val(d.many));
      if (list.has(d.v)) list.delete(d.v); else list.add(d.v);
      answers[d.many] = [...list]; b.setAttribute('aria-pressed', list.has(d.v));
    } else if (d.goal) {
      const on = val('goal') !== d.goal;
      answers.goal = on ? d.goal : ''; toggle(b, '.chips', on); $('[data-text=goal]', root).value = answers.goal;
    } else if (d.day) {
      const n = Number(d.day), list = new Set(val('days'));
      if (list.has(n)) list.delete(n); else list.add(n);
      answers.days = [...list]; b.setAttribute('aria-pressed', list.has(n));
    } else if (d.min) { answers.minutes = Number(d.min); toggle(b, '[role=group]', true); }
    else if (d.health) { answers.health = { ...answers.health, [d.health]: d.v === 'true' }; toggle(b, '[role=group]', true); }
    else if (d.tara) { answers.companion = d.tara; book.setPrefs({ companion: d.tara }); toggle(b, '[role=group]', true); tara.dataset.size = d.tara; place(STEPS[at]); meet(); }
    else return;
    if (!still()) play(b, [{ scale: 0.93 }, { scale: 1 }], { channel: 'press', ...spring('bouncy') });
    echo();
    react();
  });
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.text;
    if (!k) return;
    if (TIMES.includes(k) && !e.target.value) return;
    answers[k] = e.target.value;
    if (k === 'goal') for (const x of root.querySelectorAll('[data-goal]')) x.setAttribute('aria-pressed', x.dataset.goal === e.target.value);
    echo();
    clearTimeout(typing);
    const step = STEPS[at];
    typing = setTimeout(() => { if (!gone && STEPS[at] === step) react(step); }, 600); // once you pause, not at every letter
  });
  // she watches the field you are writing in
  root.addEventListener('focusin', (e) => { if (e.target.matches('input')) friend?.look(0, -0.8); });
  root.addEventListener('focusout', () => friend?.look(0, 0));
  root.addEventListener('change', (e) => { if (e.target.id === 'ob-voice') { answers.voice = e.target.checked; book.setPrefs({ voice: e.target.checked }); echo(); say(w(e.target.checked ? 'a_voice' : 'a_quiet'), 'talk'); } });
  const hidden = () => (document.hidden ? friend?.pause() : friend?.resume());
  const turned = () => place(STEPS[at]);
  document.addEventListener('visibilitychange', hidden); wide.addEventListener('change', turned);
  $('.ob-form', root).addEventListener('submit', (e) => { e.preventDefault(); if (STEPS[at] === 'done') finish(); else move(1); });
  tara.dataset.size = book.prefs.companion;
  draw();
  meet();

  return () => {
    gone = true;
    clearTimeout(typing);
    document.removeEventListener('visibilitychange', hidden); wide.removeEventListener('change', turned);
    if (switching && friend) carried = { friend, canvas: tara.firstElementChild };
    else friend?.dispose();
    friend = null; switching = false;
  };
}
