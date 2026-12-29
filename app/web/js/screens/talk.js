// Talk to Tara. What you say is understood on the phone first; a change to the day is always shown before it
// is saved, and nothing is logged without a tap. Sarvam is asked only for what the phone did not understand,
// and only after you said it may. Urgent words never wait for anything.
import { keep, me } from '../app.js';
import { Ear } from '../ear.js';
import { book, dayKey } from '../daybook.js';
import { celebrate, flip, play, spring, still } from '../fx.js';
import { heavy } from '../guard.js';
import { EXAMPLES, parse } from '../intent.js';
import { diffPlan, patchFor, planDay } from '../planner.js';
import { icons, openSheet } from '../shell.js';
import { hush, speak } from '../speak.js';
import { dayOf } from '../store.js';
import { t, ui } from '../text.js';
import { $, esc, screen } from '../ui.js';
import { said, words } from '../words.js';

const w = words({
  en: {
    name: 'Tara', ready: 'Ready', ph: 'Type to Tara', answering: 'Replying', proposing: 'Showing the change', waiting: 'Waiting for your OK', updated: 'Plan updated', saved: 'Saved', care: 'Here with you', halted: 'Stopped', connecting: 'Connecting', listening: 'Listening. Tap to stop', thinking: 'Thinking', speaking: 'Speaking', log: 'Conversation with Tara',
    hello: 'Tell me what changed today. You see the new plan before anything is saved.', noted: 'Already counted for today: {list}.',
    input: 'Type to Tara', send: 'Send', mic: 'Talk to Tara', micStop: 'Stop listening', options: 'Coach options', ideas: 'Things you can say',
    voiceOk: 'Your voice goes to Sarvam only while the mic is on.', voiceOff: 'Voice is unavailable right now. Type instead; plan changes work on this phone.',
    micNo: 'The microphone is not allowed. You can type instead.', heardNothing: 'I did not hear any words. Try again, or type it.',
    optVoice: 'Tara speaks her replies', optCloud: 'Ask Sarvam AI when this phone does not understand', optNote: 'Only your sentence and today’s plan times are sent. Never your name or history.',
    unsure: 'I did not catch that. Try one of the lines below.', cloudDown: 'Sarvam AI cannot be reached right now. Try one of the lines below.',
    ask: 'I did not understand that on this phone. May I send the sentence and today’s plan to Sarvam AI?', askYes: 'Yes, ask Sarvam', askNo: 'No', askedNo: 'Not sent.', askedYes: 'Sent to Sarvam AI.', bySarvam: 'Understood by Sarvam AI',
    would: 'Here is what would change', unsaved: 'Nothing is saved yet.', accept: 'Accept', change: 'Change', cancel: 'Cancel', done: 'Today’s plan is updated.', left: 'Left as it was.', replaced: 'Replaced by the newer change below.', undone: 'Taken back.', undo: 'Undo',
    noRows: 'No time or item in today’s plan moves, but I will keep this in mind for today.', already: 'That is already counted in today’s plan.', applied: 'Saved. Your plan for today has the change.', reverted: 'Your plan is back as it was.', nothingUndo: 'There is nothing to take back.',
    editH: 'What I understood', drop: 'Remove {x}', fewer: '5 minutes fewer', morem: '5 minutes more', newTime: 'New time for {x}', retype: 'Type it again',
    was: 'was {x}', skippedToday: 'Skipped today', logged: 'Already logged', mealOwn: 'Your own choice', mins: '{n} min', moves: '{n} moves', session: 'Session from your settings', beforeBed: '{n} min before bed', upAt: 'Up at {t}', easy: 'Easy day',
    wake: 'Wake up', breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner', train: 'Training', recover: 'Recovery', water: 'Water', winddown: 'Wind down', sleep: 'Sleep',
    a_short: '{n} minutes only', a_gym: 'Gym closed', a_gear: 'No equipment', a_slept: 'Slept badly', a_sore: 'Sore', a_food: 'No {x} today', a_move: '{x} at {t}', a_skip: 'Skip {x}', a_restore: 'Bring back {x}',
    stopH: 'Stop now', stopped: 'Stopped. I am not listening any more. If anything hurts, say so or call 112.', restTrain: 'Take training off today', talkNow: 'Please talk to someone',
    qWater: 'Log {n} ml of water?', qSleep: 'Log sleep from {a} to {b}?', qFood: 'Log {food} as {slot}?', amount: '{n} {unit}, {g} g.', kcal: 'About {n} kcal, an estimate.', doLog: 'Log it', notNow: 'Not now', notLogged: 'Not logged.',
    okWater: 'Logged {n} ml of water. {total} ml today.', okSleep: 'Logged sleep from {a} to {b}.', okFood: 'Logged {food}.', removed: 'Removed from your log.', goal: 'That reaches your water goal for today.',
    noFood: 'I do not have “{x}” in the food list. You can add it in Food.', openFood: 'Open Food',
    whyTrain: '{name} is at {t}: {n} moves in about {m} minutes.', whyTrainPlain: '{name} is at {t}.', whyMeal: '{name} is at {t}.', whyOwn: 'That is your usual time.', whyMoved: 'You moved it to this time.', whySkipped: 'You took it off today.',
    r_time: 'You said you have {n} minutes.', r_usual: 'It fits your usual {n} minutes.', r_gym: 'The gym is closed, so no dumbbells or step.', r_nogear: 'No equipment today, so body weight only.', r_sleep: 'You slept badly: one set fewer and nothing high impact.', r_sore: 'You are sore: one set fewer and nothing high impact.', r_level: 'Moves stay at your level.',
    r_rest: 'Today is not one of your training days, so it is a short easy block.', r_diet: 'Chosen to fit your food choices ({x}).', r_allergy: 'It leaves out: {x}.', r_gone: 'Not used today: {x}.', r_logged: 'You have logged this meal.', r_wind: '{n} minutes before bed.', r_windLong: 'Longer tonight because you slept badly.', r_sleepTime: 'Your usual bed time is {a} and wake time {b}.',
    r_water: 'The next glass is suggested half an hour ahead, kept between two hours after waking and two hours before bed. {n} ml logged so far.', r_noplan: 'That is not in today’s plan.',
    d_veg: 'vegetarian', d_egg: 'vegetarian with egg', d_vegan: 'vegan', d_nonveg: 'everything',
  },
  hi: {
    name: 'तारा', ready: 'तैयार', ph: 'तारा को लिखें', answering: 'जवाब दे रही हूँ', proposing: 'बदलाव दिखा रही हूँ', waiting: 'आपकी हाँ का इंतज़ार', updated: 'योजना बदल गई', saved: 'दर्ज हो गया', care: 'आपके साथ हूँ', halted: 'रुक गए', connecting: 'जुड़ रहा है', listening: 'सुन रही हूँ। रोकने के लिए दबाएँ', thinking: 'सोच रही हूँ', speaking: 'बोल रही हूँ', log: 'तारा से बातचीत',
    hello: 'बताइए, आज क्या बदला? कुछ भी सेव होने से पहले नई योजना आप देखेंगे।', noted: 'आज के लिए पहले से गिना गया: {list}।',
    input: 'तारा को लिखें', send: 'भेजें', mic: 'तारा से बोलें', micStop: 'सुनना बंद करें', options: 'कोच के विकल्प', ideas: 'आप यह कह सकते हैं',
    voiceOk: 'आपकी आवाज़ सिर्फ़ माइक चालू रहने पर Sarvam को जाती है।', voiceOff: 'अभी आवाज़ उपलब्ध नहीं है। लिखकर बताएँ; योजना के बदलाव इसी फ़ोन पर होते हैं।',
    micNo: 'माइक की अनुमति नहीं मिली। आप लिख सकते हैं।', heardNothing: 'कोई शब्द सुनाई नहीं दिया। फिर बोलें, या लिखें।',
    optVoice: 'तारा जवाब बोलकर दे', optCloud: 'फ़ोन न समझे तो Sarvam AI से पूछें', optNote: 'सिर्फ़ आपका वाक्य और आज की योजना के समय भेजे जाते हैं। नाम या इतिहास कभी नहीं।',
    unsure: 'यह समझ नहीं आया। नीचे की कोई लाइन आज़माएँ।', cloudDown: 'अभी Sarvam AI तक नहीं पहुँच पा रहे। नीचे की कोई लाइन आज़माएँ।',
    ask: 'इस फ़ोन पर यह समझ नहीं आया। क्या यह वाक्य और आज की योजना Sarvam AI को भेजूँ?', askYes: 'हाँ, Sarvam से पूछें', askNo: 'नहीं', askedNo: 'नहीं भेजा।', askedYes: 'Sarvam AI को भेजा।', bySarvam: 'Sarvam AI ने समझा',
    would: 'यह बदलेगा', unsaved: 'अभी कुछ सेव नहीं हुआ।', accept: 'मंज़ूर', change: 'बदलें', cancel: 'रहने दें', done: 'आज की योजना बदल गई।', left: 'जैसा था, वैसा ही रहा।', replaced: 'नीचे का नया बदलाव इसकी जगह है।', undone: 'वापस ले लिया।', undo: 'वापस लें',
    noRows: 'आज की योजना में कोई समय या काम नहीं बदलता, पर आज के लिए यह याद रखूँगी।', already: 'यह आज की योजना में पहले से गिना हुआ है।', applied: 'सेव हो गया। आज की योजना में बदलाव आ गया।', reverted: 'योजना पहले जैसी हो गई।', nothingUndo: 'वापस लेने के लिए कुछ नहीं है।',
    editH: 'मैंने यह समझा', drop: '{x} हटाएँ', fewer: '5 मिनट कम', morem: '5 मिनट ज़्यादा', newTime: '{x} का नया समय', retype: 'फिर से लिखें',
    was: 'पहले {x}', skippedToday: 'आज छोड़ा', logged: 'दर्ज हो चुका', mealOwn: 'आपकी पसंद', mins: '{n} मिनट', moves: '{n} व्यायाम', session: 'आपकी सेटिंग से कसरत', beforeBed: 'सोने से {n} मिनट पहले', upAt: '{t} बजे उठना', easy: 'हल्का दिन',
    wake: 'जागना', breakfast: 'नाश्ता', lunch: 'दोपहर का खाना', snack: 'हल्का नाश्ता', dinner: 'रात का खाना', train: 'कसरत', recover: 'आराम वाली हलचल', water: 'पानी', winddown: 'सोने की तैयारी', sleep: 'नींद',
    a_short: 'सिर्फ़ {n} मिनट', a_gym: 'जिम बंद', a_gear: 'सामान नहीं', a_slept: 'नींद खराब', a_sore: 'बदन अकड़ा', a_food: 'आज {x} नहीं', a_move: '{x} {t} बजे', a_skip: '{x} छोड़ें', a_restore: '{x} वापस',
    stopH: 'अभी रुकें', stopped: 'रुक गए। अब मैं सुन नहीं रही। कहीं दर्द हो तो बताएँ या 112 पर कॉल करें।', restTrain: 'आज की कसरत हटाएँ', talkNow: 'किसी से बात करें',
    qWater: '{n} ml पानी दर्ज करूँ?', qSleep: '{a} से {b} तक की नींद दर्ज करूँ?', qFood: '{slot} में {food} दर्ज करूँ?', amount: '{n} {unit}, {g} g।', kcal: 'करीब {n} kcal, अंदाज़ा है।', doLog: 'दर्ज करें', notNow: 'अभी नहीं', notLogged: 'दर्ज नहीं किया।',
    okWater: '{n} ml पानी दर्ज हुआ। आज {total} ml।', okSleep: '{a} से {b} तक की नींद दर्ज हुई।', okFood: '{food} दर्ज हुआ।', removed: 'आपके रिकॉर्ड से हटा दिया।', goal: 'आज का पानी का लक्ष्य पूरा हुआ।',
    noFood: 'खाने की सूची में “{x}” नहीं है। आप Food में जोड़ सकते हैं।', openFood: 'खाना खोलें',
    whyTrain: '{name} {t} बजे है: करीब {m} मिनट में {n} व्यायाम।', whyTrainPlain: '{name} {t} बजे है।', whyMeal: '{name} {t} बजे है।', whyOwn: 'यह आपका रोज़ का समय है।', whyMoved: 'आपने इसे इस समय पर रखा है।', whySkipped: 'आपने इसे आज के लिए हटाया है।',
    r_time: 'आपने कहा कि आपके पास {n} मिनट हैं।', r_usual: 'यह आपके रोज़ के {n} मिनट में आता है।', r_gym: 'जिम बंद है, इसलिए डंबल या स्टेप नहीं।', r_nogear: 'आज सामान नहीं, इसलिए सिर्फ़ शरीर के वज़न से।', r_sleep: 'नींद खराब रही: एक सेट कम और कोई झटके वाला व्यायाम नहीं।', r_sore: 'बदन अकड़ा है: एक सेट कम और कोई झटके वाला व्यायाम नहीं।', r_level: 'व्यायाम आपके स्तर के हैं।',
    r_rest: 'आज आपका कसरत का दिन नहीं है, इसलिए थोड़ी हल्की हलचल है।', r_diet: 'आपकी खाने की पसंद ({x}) के हिसाब से चुना।', r_allergy: 'इसमें यह नहीं लिया: {x}।', r_gone: 'आज इस्तेमाल नहीं: {x}।', r_logged: 'यह खाना आप दर्ज कर चुके हैं।', r_wind: 'सोने से {n} मिनट पहले।', r_windLong: 'नींद खराब थी, इसलिए आज थोड़ा पहले।', r_sleepTime: 'आपका सोने का समय {a} और उठने का {b} है।',
    r_water: 'अगला गिलास आधे घंटे बाद सुझाया जाता है, उठने के दो घंटे बाद और सोने से दो घंटे पहले के बीच। अब तक {n} ml दर्ज।', r_noplan: 'वह आज की योजना में नहीं है।',
    d_veg: 'शाकाहारी', d_egg: 'शाकाहारी और अंडा', d_vegan: 'वीगन', d_nonveg: 'सब कुछ',
  },
  ta: {
    name: 'தாரா', ready: 'தயார்', ph: 'எழுதுங்கள்', answering: 'பதில் சொல்கிறேன்', proposing: 'மாற்றம் இதோ', waiting: 'உங்கள் சரி தேவை', updated: 'திட்டம் மாறியது', saved: 'பதிவானது', care: 'உடன் இருக்கிறேன்', halted: 'நிறுத்தியாச்சு', connecting: 'இணைகிறது', listening: 'கேட்கிறேன். நிறுத்த அழுத்துங்கள்', thinking: 'யோசிக்கிறேன்', speaking: 'பேசுகிறேன்', log: 'தாராவுடன் உரையாடல்',
    hello: 'இன்று என்ன மாறியது என்று சொல்லுங்கள். எதையும் சேமிக்கும் முன் புதிய திட்டத்தைப் பார்ப்பீர்கள்.', noted: 'இன்றைக்கு ஏற்கனவே கணக்கில் உள்ளது: {list}.',
    input: 'தாராவுக்கு எழுதுங்கள்', send: 'அனுப்பு', mic: 'தாராவிடம் பேசுங்கள்', micStop: 'கேட்பதை நிறுத்து', options: 'பயிற்சியாளர் விருப்பங்கள்', ideas: 'நீங்கள் இப்படிச் சொல்லலாம்',
    voiceOk: 'மைக் இயங்கும்போது மட்டும் உங்கள் குரல் Sarvam-க்குச் செல்லும்.', voiceOff: 'இப்போது குரல் வசதி இல்லை. எழுதுங்கள்; திட்ட மாற்றங்கள் இந்த ஃபோனிலேயே நடக்கும்.',
    micNo: 'மைக் அனுமதி இல்லை. எழுதலாம்.', heardNothing: 'எந்தச் சொல்லும் கேட்கவில்லை. மீண்டும் பேசுங்கள், அல்லது எழுதுங்கள்.',
    optVoice: 'தாரா பதிலைப் பேசட்டும்', optCloud: 'ஃபோனுக்குப் புரியாதபோது Sarvam AI-ஐக் கேள்', optNote: 'உங்கள் வாக்கியமும் இன்றைய திட்ட நேரங்களும் மட்டும் அனுப்பப்படும். பெயரோ வரலாறோ இல்லை.',
    unsure: 'புரியவில்லை. கீழே உள்ள ஒரு வரியை முயலுங்கள்.', cloudDown: 'இப்போது Sarvam AI கிடைக்கவில்லை. கீழே உள்ள ஒரு வரியை முயலுங்கள்.',
    ask: 'இந்த ஃபோனில் அது புரியவில்லை. அந்த வாக்கியத்தையும் இன்றைய திட்டத்தையும் Sarvam AI-க்கு அனுப்பலாமா?', askYes: 'ஆம், Sarvam-ஐக் கேள்', askNo: 'வேண்டாம்', askedNo: 'அனுப்பவில்லை.', askedYes: 'Sarvam AI-க்கு அனுப்பியது.', bySarvam: 'Sarvam AI புரிந்துகொண்டது',
    would: 'இப்படி மாறும்', unsaved: 'இன்னும் எதுவும் சேமிக்கவில்லை.', accept: 'ஏற்கிறேன்', change: 'மாற்று', cancel: 'வேண்டாம்', done: 'இன்றைய திட்டம் மாறியது.', left: 'முன்பு போலவே உள்ளது.', replaced: 'கீழே உள்ள புதிய மாற்றம் இதற்குப் பதில்.', undone: 'மீட்டெடுத்தது.', undo: 'மீட்டெடு',
    noRows: 'இன்றைய திட்டத்தில் நேரமோ வேலையோ மாறவில்லை, ஆனால் இதை இன்று நினைவில் வைப்பேன்.', already: 'இது ஏற்கனவே இன்றைய திட்டத்தில் உள்ளது.', applied: 'சேமித்தது. இன்றைய திட்டத்தில் மாற்றம் வந்துவிட்டது.', reverted: 'திட்டம் முன்பு போல ஆனது.', nothingUndo: 'மீட்டெடுக்க எதுவும் இல்லை.',
    editH: 'நான் புரிந்துகொண்டது', drop: '{x} நீக்கு', fewer: '5 நிமிடம் குறை', morem: '5 நிமிடம் கூட்டு', newTime: '{x} புதிய நேரம்', retype: 'மீண்டும் எழுது',
    was: 'முன்பு {x}', skippedToday: 'இன்று தவிர்த்தது', logged: 'பதிவாகிவிட்டது', mealOwn: 'உங்கள் தேர்வு', mins: '{n} நிமிடம்', moves: '{n} பயிற்சிகள்', session: 'உங்கள் அமைப்புப்படி பயிற்சி', beforeBed: 'தூங்கும் முன் {n} நிமிடம்', upAt: '{t} எழுதல்', easy: 'லேசான நாள்',
    wake: 'எழுதல்', breakfast: 'காலை உணவு', lunch: 'மதிய உணவு', snack: 'சிற்றுண்டி', dinner: 'இரவு உணவு', train: 'பயிற்சி', recover: 'ஓய்வு அசைவு', water: 'தண்ணீர்', winddown: 'தூங்கத் தயார்', sleep: 'தூக்கம்',
    a_short: '{n} நிமிடம் மட்டும்', a_gym: 'ஜிம் மூடியுள்ளது', a_gear: 'கருவி இல்லை', a_slept: 'தூக்கம் சரியில்லை', a_sore: 'உடல் அசதி', a_food: 'இன்று {x} இல்லை', a_move: '{x} {t}', a_skip: '{x} தவிர்', a_restore: '{x} மீண்டும்',
    stopH: 'இப்போதே நிறுத்துங்கள்', stopped: 'நிறுத்தியாச்சு. இனி நான் கேட்கவில்லை. எங்காவது வலித்தால் சொல்லுங்கள் அல்லது 112-ஐ அழையுங்கள்.', restTrain: 'இன்றைய பயிற்சியை நீக்கு', talkNow: 'ஒருவரிடம் பேசுங்கள்',
    qWater: '{n} ml தண்ணீரைப் பதியவா?', qSleep: '{a} முதல் {b} வரை தூக்கத்தைப் பதியவா?', qFood: '{slot}: {food} பதியவா?', amount: '{n} {unit}, {g} g.', kcal: 'சுமார் {n} kcal, ஒரு மதிப்பீடு.', doLog: 'பதிவு செய்', notNow: 'இப்போது வேண்டாம்', notLogged: 'பதியவில்லை.',
    okWater: '{n} ml தண்ணீர் பதிவானது. இன்று {total} ml.', okSleep: '{a} முதல் {b} வரை தூக்கம் பதிவானது.', okFood: '{food} பதிவானது.', removed: 'பதிவிலிருந்து நீக்கியது.', goal: 'இன்றைய தண்ணீர் இலக்கு எட்டப்பட்டது.',
    noFood: 'உணவுப் பட்டியலில் “{x}” இல்லை. Food பகுதியில் சேர்க்கலாம்.', openFood: 'உணவைத் திற',
    whyTrain: '{name} {t} மணிக்கு: சுமார் {m} நிமிடத்தில் {n} பயிற்சிகள்.', whyTrainPlain: '{name} {t} மணிக்கு.', whyMeal: '{name} {t} மணிக்கு.', whyOwn: 'இது உங்கள் வழக்கமான நேரம்.', whyMoved: 'நீங்கள் இந்த நேரத்துக்கு மாற்றினீர்கள்.', whySkipped: 'இதை இன்றைக்கு நீக்கினீர்கள்.',
    r_time: 'உங்களிடம் {n} நிமிடம் உள்ளது என்றீர்கள்.', r_usual: 'உங்கள் வழக்கமான {n} நிமிடத்தில் அடங்கும்.', r_gym: 'ஜிம் மூடியிருப்பதால் டம்பல், ஸ்டெப் இல்லை.', r_nogear: 'இன்று கருவி இல்லை, உடல் எடை மட்டும்.', r_sleep: 'தூக்கம் சரியில்லை: ஒரு செட் குறைவு, குதிப்புப் பயிற்சி இல்லை.', r_sore: 'உடல் அசதி: ஒரு செட் குறைவு, குதிப்புப் பயிற்சி இல்லை.', r_level: 'பயிற்சிகள் உங்கள் நிலைக்கு ஏற்றவை.',
    r_rest: 'இன்று உங்கள் பயிற்சி நாள் அல்ல, அதனால் லேசான அசைவு மட்டும்.', r_diet: 'உங்கள் உணவு விருப்பப்படி ({x}) தேர்ந்தது.', r_allergy: 'இதில் சேர்க்கவில்லை: {x}.', r_gone: 'இன்று பயன்படுத்தவில்லை: {x}.', r_logged: 'இந்த உணவைப் பதிந்துவிட்டீர்கள்.', r_wind: 'தூங்கும் முன் {n} நிமிடம்.', r_windLong: 'தூக்கம் சரியில்லாததால் இன்று சற்று முன்னதாக.', r_sleepTime: 'உங்கள் தூங்கும் நேரம் {a}, எழும் நேரம் {b}.',
    r_water: 'அடுத்த டம்ளர் அரை மணி நேரத்தில் பரிந்துரைக்கப்படும்: எழுந்து இரண்டு மணி நேரத்துக்குப் பிறகும் தூங்க இரண்டு மணி நேரத்துக்கு முன்பும். இதுவரை {n} ml.', r_noplan: 'அது இன்றைய திட்டத்தில் இல்லை.',
    d_veg: 'சைவம்', d_egg: 'சைவம், முட்டையுடன்', d_vegan: 'வீகன்', d_nonveg: 'எல்லாம்',
  },
});

const PLAN = ['short_session', 'no_equipment', 'gym_closed', 'slept_badly', 'sore', 'food_unavailable', 'move', 'skip', 'restore'];
const SHOWN = ['breakfast', 'lunch', 'dinner', 'train', 'recover', 'winddown', 'sleep'];
const done = []; // what was saved from here, newest last, so "undo" means what you think it means
/** A plain word that would otherwise land on the wrong dish. */
const USUAL = { egg: 'boiled-egg', chicken: 'chicken-curry', fish: 'fish-curry', chana: 'chole', soy: 'soya-curry', tea: 'chai', biryani: 'veg-biryani' };

export function mount({ param, error } = {}) {
  screen(`<div class="screen talk">
    <header class="tk-stage">
      <div class="tk-figure" aria-hidden="true"></div>
      <button type="button" class="icon-btn tk-options" data-act="options" aria-label="${esc(w('options'))}">${icons.gear}</button>
      <div class="tk-who"><h1 class="display">${esc(w('name'))}</h1><p class="tk-state" role="status"><i aria-hidden="true"></i><span></span></p></div>
    </header>
    <section class="tk-side">
      <div class="tk-log" role="log" aria-live="polite" aria-label="${esc(w('log'))}" tabindex="0"></div>
      <div class="chips scroll tk-ideas" role="group" aria-label="${esc(w('ideas'))}">${EXAMPLES[ui()].map((x) => `<button type="button" class="chip" data-say="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <form class="tk-form" autocomplete="off">
        <button type="button" class="tk-mic" data-act="mic" aria-pressed="false" aria-label="${esc(w('mic'))}">${icons.mic}<b aria-hidden="true"></b></button>
        <input class="field" name="say" maxlength="300" enterkeyhint="send" aria-label="${esc(w('input'))}" placeholder="${esc(w('ph'))}">
        <button type="submit" class="icon-btn tk-send" aria-label="${esc(w('send'))}">${icons.send}</button>
      </form>
      <p class="tk-note tiny muted"></p>
    </section>
  </div>`);

  const root = $('.talk'), log = $('.tk-log', root), input = $('input[name=say]', root), micBtn = $('.tk-mic', root), holder = $('.tk-figure', root), stateEl = $('.tk-state', root), note = $('.tk-note', root);
  const cards = new Map(), saved = new Map(), timers = new Set(), beats = new Map(); // saved: undo token -> its card; beats: thoughts not yet answered
  let gone = false, live = null, friend = null, feeling = 'idle', mic = null, ear = null, earIdle = 0, turns = 0, seq = 0, open = null;
  let library = [], foods = [];
  const data = Promise.all([
    import('../data/exercises.js').then((m) => { library = m.EXERCISES ?? []; }).catch(() => {}),
    import('../data/foods.js').then((m) => { foods = m.FOODS ?? []; }).catch(() => {}),
  ]);
  const later = (fn, ms) => { const x = setTimeout(() => { timers.delete(x); fn(); }, ms); timers.add(x); return x; };

  // ---------- Tara herself ----------
  function mood(name, opts) { feeling = name; friend?.mood(name, opts); }
  /** Her status in words. With `ms` it lasts that long, then says what she is waiting for. */
  let back = 0;
  function state(name = log.querySelector('[data-act=accept], [data-act=log], [data-act=yes]') ? 'waiting' : 'ready', ms = 0) {
    clearTimeout(back); timers.delete(back);
    stateEl.dataset.state = name;
    stateEl.lastElementChild.textContent = w(name);
    if (ms) back = later(() => state(), ms);
  }
  /** A short, visible moment of working something out. Never used for urgent words. */
  function think(then) {
    if (still()) return then();
    state('thinking'); mood('think');
    const dots = add('tara typing', `<i></i><i></i><i></i><span class="sr">${esc(w('thinking'))}</span>`);
    const beat = later(() => { beats.delete(beat); dots.remove(); then(); }, 750);
    beats.set(beat, dots);
  }
  function unthink() {
    for (const [x, dots] of beats) { clearTimeout(x); timers.delete(x); dots.remove(); }
    beats.clear();
  }
  if (book.prefs.companion === 'off') root.classList.add('alone');
  else import('../three/companion.js').then(async (m) => {
    if (gone) return;
    holder.innerHTML = m.portraitSVG?.() ?? '';
    const canvas = document.createElement('canvas');
    const made = await m.createCompanion(canvas, { reduced: still() });
    if (!made) return;
    if (gone) return made.dispose();
    holder.replaceChildren(canvas);
    friend = made; made.resume?.();
    if (feeling !== 'idle') made.mood(feeling);
  }).catch((e) => { console.warn('companion', e?.message); if (!gone && !holder.firstChild) root.classList.add('alone'); });

  // ---------- the conversation ----------
  let newest = null;
  function scrollTo(el) {
    newest = el;
    const top = el.offsetHeight > log.clientHeight - 16 ? el.offsetTop - 8 : log.scrollHeight;
    log.scrollTo({ top, behavior: still() ? 'auto' : 'smooth' });
  }
  function add(cls, html) {
    const el = document.createElement('div');
    el.className = `tk-msg ${cls}`;
    el.innerHTML = html;
    log.append(el);
    scrollTo(el);
    const { easing, duration } = spring('snappy');
    play(el, [{ opacity: 0, transform: 'translateY(16px) scale(.96)' }, { opacity: 1, transform: 'none' }], { easing, duration });
    return el;
  }
  const room = globalThis.ResizeObserver ? new ResizeObserver(() => { if (newest?.isConnected) log.scrollTo({ top: newest.offsetHeight > log.clientHeight - 16 ? newest.offsetTop - 8 : log.scrollHeight }); }) : null;
  room?.observe(log);
  /** A line from Tara. Spoken only if the person turned voice on. `aloud` may differ from what is written. */
  function tara(text, { tag = '', face = 'talk', aloud = text } = {}) {
    add('tara', `<p>${esc(text)}</p>${tag ? `<span class="tag lilac">${esc(tag)}</span>` : ''}`);
    voice(aloud, face);
  }
  const SAYS = { talk: 'answering', celebrate: 'updated', concern: 'care', calm: 'halted' };
  /** Her face and her status word move together; the voice only if the person turned it on. */
  function voice(text, face = 'talk', word = SAYS[face] ?? 'answering') {
    const ms = face === 'celebrate' ? 3200 : Math.max(2000, Math.min(6000, 1200 + String(text).length * 55));
    mood(face, { ms });
    state(word, ms);
    if (!book.prefs.voice || !text) return;
    state('speaking');
    speak(text, { onLevel: (v) => friend?.mouth(v) }).finally(() => { if (!gone && !mic && stateEl.dataset.state === 'speaking') state(); });
  }
  function card(cls, html, handlers = {}) {
    root.classList.add('chatting');
    const id = `c${++seq}`, el = add(`tk-card ${cls}`, html);
    el.dataset.card = id;
    cards.set(id, handlers);
    return { id, el };
  }
  const acts = (...list) => `<div class="tk-acts">${list.map(([act, label, cls = '']) => `<button type="button" class="btn small ${cls}" data-act="${act}">${esc(label)}</button>`).join('')}</div>`;

  // ---------- understanding ----------
  const nameOf = (id) => w(id);
  const foodBy = (x) => {
    const plain = String(x).toLowerCase(), n = USUAL[plain] ?? plain, parts = (f) => f.name.en.toLowerCase().split(/[^a-z]+/).filter(Boolean);
    return foods.find((f) => f.id === n || f.name.en.toLowerCase() === n || f.name.hi === x || f.name.ta === x)
      ?? foods.find((f) => (f.aliases ?? []).some((a) => a.toLowerCase() === n))
      ?? foods.find((f) => parts(f).at(-1) === n) ?? foods.find((f) => parts(f).includes(n)) ?? null;
  };
  const foodName = (x) => said(foodBy(x)?.name) ?? x;

  function handle(text, via = 'typed') {
    text = String(text).trim().slice(0, 300);
    if (!text || gone) return;
    hush();
    root.classList.add('chatting'); // she steps back, the conversation needs the room
    add('me', `<p>${esc(text)}</p>`);
    if (heavy(text)) return helpNow('heavy');
    const actions = parse(text, { cup: book.profile.cup });
    if (actions.some((a) => a.type === 'pain' || a.type === 'stop')) return act(actions, { via, text });
    if (actions.length) return think(() => act(actions, { via, text }));
    if (!live) return think(() => tara(w('unsure')));
    if (book.prefs.cloudCoach) return askCloud(text, via);
    const c = card('tara-ask', `<p class="h3">${esc(w('ask'))}</p><p class="tiny muted">${esc(w('optNote'))}</p>${acts(['yes', w('askYes'), 'fill'], ['no', w('askNo'), 'quiet'])}`, {
      yes() { c.el.innerHTML = `<p class="tiny muted">${esc(w('askedYes'))}</p>`; book.setPrefs({ cloudCoach: true }); askCloud(text, via); },
      no() { c.el.innerHTML = `<p class="tiny muted">${esc(w('askedNo'))}</p>`; state(); },
    });
    voice('', 'talk');
  }

  function act(actions, { via = 'typed', text = '', cloud = false, reply = '' } = {}) {
    state();
    if (actions.some((a) => a.type === 'pain')) return helpNow('pain');
    if (actions.some((a) => a.type === 'stop')) return helpNow('stop');
    if (actions.some((a) => a.type === 'undo')) return undo();
    const why = actions.find((a) => a.type === 'why');
    if (why) return data.then(() => !gone && explain(why.item));
    const plan = actions.filter((a) => PLAN.includes(a.type)), logs = actions.filter((a) => a.type.startsWith('log_'));
    if (!plan.length && !logs.length) return tara(reply || w('unsure'), { tag: cloud ? 'Sarvam AI' : '' });
    data.then(() => {
      if (gone) return;
      if (plan.length) propose(plan, { text, cloud });
      for (const a of logs) offerLog(a, { via, cloud });
    });
  }

  // ---------- urgent: immediate, and no model is asked ----------
  function helpNow(kind) {
    hush(); unthink(); stopMic(true);
    if (kind === 'stop') { mood('calm'); state('halted', 6000); add('tara', `<p>${esc(w('stopped'))}</p>`); return; }
    const heavyOne = kind === 'heavy';
    if (!heavyOne) { me.hurt = dayOf(); me.okOn = null; keep(); } // the same rule as after a painful workout: no more today, and the health questions come again
    const body = heavyOne ? t('heavy_p') : t('pain_p');
    const c = card('urgent', `<div role="alert"><p class="h2">${esc(w(heavyOne ? 'talkNow' : 'stopH'))}</p><p>${esc(body)}</p></div>
      <div class="tk-acts">${heavyOne ? `<a class="btn sos" href="tel:14416">${esc(t('call_14416'))}</a><a class="btn danger" href="tel:112">${esc(t('call_112'))}</a>` : `<a class="btn sos" href="tel:112">${esc(t('call_112'))}</a><button type="button" class="btn" data-act="rest">${esc(w('restTrain'))}</button>`}</div>`, {
      rest() { $('[data-act=rest]', c.el)?.remove(); data.then(() => !gone && propose([{ type: 'skip', item: 'train' }])); },
    });
    mood('concern', { ms: 12000 });
    state('care', 12000);
    if (book.prefs.voice) voice(body, 'concern');
  }

  // ---------- the plan: shown before it is saved ----------
  const workouts = () => me.sessions.filter((s) => s.day === dayOf());
  const planFor = (today, now) => planDay({ profile: book.profile, today, events: book.list(null, dayKey()), workouts: workouts(), library, foods, now });
  const merge = (today, patch) => ({ ...today, constraints: { ...today.constraints, ...patch.constraints }, moved: { ...today.moved, ...patch.moved }, skipped: patch.skipped ?? today.skipped });
  function preview(actions) {
    const today = book.today, { patch } = patchFor(actions, today), next = merge(today, patch), now = new Date();
    const before = planFor(today, now), after = planFor(next, now);
    return { patch, before, after, diff: diffPlan(before, after), same: JSON.stringify(next) === JSON.stringify(today) };
  }
  function detail(item) {
    if (!item) return '';
    if (item.status === 'skipped') return w('skippedToday');
    if (item.kind === 'meal') return item.logged ? w('logged') : (item.foods ?? []).map((id) => said(foods.find((f) => f.id === id)?.name) ?? id).join(', ') || w('mealOwn');
    if (item.kind === 'train') return item.session.items.length ? `${w('mins', { n: item.mins })} · ${item.session.items.slice(0, 3).map((x) => said(library.find((e) => e.id === x.id)?.name) ?? x.id).join(', ')}${item.session.items.length > 3 ? ` +${item.session.items.length - 3}` : ''}` : w('session');
    if (item.kind === 'recover') return w('mins', { n: item.mins });
    if (item.kind === 'winddown') return w('beforeBed', { n: item.mins });
    if (item.kind === 'sleep') return w('upAt', { t: item.wake });
    return '';
  }
  /** The rows of one plan. With `old`, rows that differ are marked and say what they were. */
  function rowsHtml(plan, old = null, diff = []) {
    const changed = new Set(diff.map((d) => d.id));
    if (changed.has('train') || changed.has('recover')) changed.add('train').add('recover');
    return plan.items.filter((i) => SHOWN.includes(i.id) || (i.id === 'water' && changed.has('water'))).map((i) => {
      const is = changed.has(i.id), was = old?.items.find((x) => x.id === i.id) ?? (is ? old?.items.find((x) => ['train', 'recover'].includes(x.id) && ['train', 'recover'].includes(i.id)) : null);
      let before = '';
      if (old && is && was) {
        if (was.id !== i.id) before = `${nameOf(was.id)}, ${detail(was)}`;
        else before = [was.at !== i.at ? was.at : '', detail(was) !== detail(i) ? detail(was) : ''].filter(Boolean).join(' · ');
      }
      return `<li class="tk-row${old ? (is ? ' changed' : ' keep') : ''}${i.status === 'skipped' ? ' skipped' : ''}" data-key="${i.id === 'recover' ? 'train' : i.id}">
        <time class="nums">${esc(i.at)}</time><span><b>${esc(nameOf(i.id))}</b><small>${esc(detail(i))}</small>${before ? `<small class="tk-was">${esc(w('was', { x: before }))}</small>` : ''}</span></li>`;
    }).join('');
  }
  const label = (a) => ({
    short_session: () => w('a_short', { n: a.minutes }), no_equipment: () => w('a_gear'), gym_closed: () => w('a_gym'), slept_badly: () => w('a_slept'), sore: () => w('a_sore'),
    food_unavailable: () => w('a_food', { x: ui() === 'en' ? foodName(a.food).toLowerCase() : foodName(a.food) }), move: () => w('a_move', { x: nameOf(a.item), t: a.to }), skip: () => w('a_skip', { x: nameOf(a.item) }), restore: () => w('a_restore', { x: nameOf(a.item) }),
  }[a.type]?.() ?? a.type);

  function propose(actions, { text = '', cloud = false } = {}) {
    let list = actions.map((a) => ({ ...a })), view = preview(list), token = null;
    if (view.same) return tara(w('already'));
    open?.close(w('replaced'));
    const c = card('proposal', `<div class="tk-head"><p class="h3">${esc(w('would'))}</p><p class="tiny muted">${esc(w('unsaved'))}${cloud ? ` <span class="tag lilac">${esc(w('bySarvam'))}</span>` : ''}</p></div>
      <p class="tk-tags"></p><p class="tk-none tiny muted" hidden>${esc(w('noRows'))}</p><ol class="tk-rows"></ol><div class="tk-edit" hidden></div>
      ${acts(['accept', w('accept'), 'fill'], ['change', w('change')], ['cancel', w('cancel'), 'quiet'])}`);
    const rows = $('.tk-rows', c.el), tags = $('.tk-tags', c.el), edit = $('.tk-edit', c.el);
    const paint = (from, move = true) => {
      tags.innerHTML = list.map((a) => `<span class="tag">${esc(label(a))}</span>`).join('');
      $('.tk-none', c.el).hidden = !list.length || view.diff.length > 0;
      const put = () => { rows.innerHTML = list.length ? rowsHtml(view.after, from, view.diff) : rowsHtml(view.before); };
      if (move) flip(rows, put); else put();
      const accept = $('[data-act=accept]', c.el);
      if (accept) accept.disabled = !list.length || view.same;
    };
    // First the day as it is, then the rows travel to where they would be.
    if (still()) paint(view.before, false);
    else {
      tags.innerHTML = list.map((a) => `<span class="tag">${esc(label(a))}</span>`).join('');
      rows.innerHTML = rowsHtml(view.before);
      later(() => { if (c.el.isConnected && open === me_) paint(view.before); }, 550);
    }
    scrollTo(c.el);
    const redo = () => { view = preview(list); paint(view.before); };
    const editor = () => {
      edit.innerHTML = `<p class="tiny muted">${esc(w('editH'))}</p>${list.map((a, i) => `<div class="tk-fix"><span>${esc(label(a))}</span>
        ${a.type === 'short_session' ? `<button type="button" class="icon-btn" data-act="less" data-i="${i}" aria-label="${esc(w('fewer'))}">&minus;</button><button type="button" class="icon-btn" data-act="plus" data-i="${i}" aria-label="${esc(w('morem'))}">+</button>` : ''}
        ${a.type === 'move' ? `<input type="time" class="field" data-i="${i}" value="${esc(a.to)}" aria-label="${esc(w('newTime', { x: nameOf(a.item) }))}">` : ''}
        <button type="button" class="icon-btn" data-act="drop" data-i="${i}" aria-label="${esc(w('drop', { x: label(a) }))}">&times;</button></div>`).join('')}
        ${text ? `<button type="button" class="link" data-act="retype">${esc(w('retype'))}</button>` : ''}`;
    };
    const finish = (line) => {
      edit.remove(); $('.tk-acts', c.el).remove();
      const head = $('.tk-head', c.el);
      head.innerHTML = `<p class="h3">${esc(line)}</p>`;
      if (open === me_) open = null;
      root.classList.toggle('proposing', !!open);
      state();
    };
    const step = (el, by) => { const a = list[el.dataset.i]; a.minutes = Math.min(120, Math.max(5, a.minutes + by)); redo(); editor(); $(`[data-act=${el.dataset.act}][data-i="${el.dataset.i}"]`, edit)?.focus(); };
    const me_ = {
      close(line) { finish(line); c.el.classList.add('spent'); },
      accept() {
        view = preview(list); // the day may have moved on since this was shown
        if (view.same) return me_.close(w('already'));
        token = book.setToday(view.patch, list.map((a) => a.type).join(' '));
        flip(rows, () => { rows.innerHTML = rowsHtml(view.after, view.before, view.diff); });
        finish(w('done'));
        c.el.classList.add('saved');
        done.push({ kind: 'plan', token });
        for (const b of log.querySelectorAll('[data-act=undo]')) b.remove(); // only the newest change can be taken back from its card
        c.el.insertAdjacentHTML('beforeend', acts(['undo', w('undo')]));
        saved.set(token, c); c.token = token; c.before = view.before;
        scrollTo(c.el);
        voice(w('applied'), 'celebrate');
      },
      change() {
        edit.hidden = !edit.hidden;
        $('[data-act=change]', c.el).setAttribute('aria-expanded', String(!edit.hidden));
        if (!edit.hidden) { editor(); scrollTo(edit); edit.querySelector('button, input')?.focus({ preventScroll: true }); }
      },
      cancel() { me_.close(w('left')); },
      drop(el) { list.splice(Number(el.dataset.i), 1); redo(); editor(); (edit.querySelector('button, input') ?? $('[data-act=cancel]', c.el))?.focus({ preventScroll: true }); },
      less(el) { step(el, -5); },
      plus(el) { step(el, 5); },
      time(el) { if (/^\d\d:\d\d$/.test(el.value)) { list[el.dataset.i].to = el.value; redo(); tags.querySelectorAll('.tag')[el.dataset.i].textContent = label(list[el.dataset.i]); } },
      retype() { me_.close(w('left')); input.value = text; input.focus(); },
      undo() { if (book.undoToday(token)) undonePlan(c); else tara(w('nothingUndo')); },
    };
    cards.set(c.id, me_);
    open = me_;
    root.classList.add('proposing');
    voice(w('would'), 'talk', 'proposing');
  }
  const forget = (match) => { const i = done.findIndex(match); if (i >= 0) done.splice(i, 1); };
  function undonePlan(c) {
    forget((d) => d.token === c.token);
    const rows = $('.tk-rows', c.el);
    flip(rows, () => { rows.innerHTML = rowsHtml(c.before); });
    $('.tk-head', c.el).innerHTML = `<p class="h3">${esc(w('undone'))}</p>`;
    $('.tk-acts', c.el)?.remove();
    c.el.classList.remove('saved'); c.el.classList.add('spent');
    tara(w('reverted'));
  }

  function undo() {
    const last = done.at(-1);
    if (last?.kind === 'log') {
      done.pop();
      if (book.remove(last.id)) { const el = last.el; if (el?.isConnected) el.innerHTML = `<p class="tiny muted">${esc(w('removed'))}</p>`; return tara(w('removed')); }
    }
    const token = book.today && book.export().undo.at(-1)?.token;
    if (!token) return tara(w('nothingUndo'));
    if (!book.undoToday(token)) return tara(w('nothingUndo'));
    const c = saved.get(token);
    if (c?.el.isConnected) return undonePlan(c);
    forget((d) => d.token === token);
    tara(w('reverted'));
  }

  // ---------- logging, always with a tap ----------
  function offerLog(a, { via, cloud }) {
    let question, extra = '', save, ok;
    if (a.type === 'log_water') {
      question = w('qWater', { n: a.ml });
      save = () => ['water', { ml: a.ml }];
      ok = () => w('okWater', { n: a.ml, total: book.list('water', dayKey()).reduce((n, e) => n + (e.data.ml || 0), 0) });
    } else if (a.type === 'log_sleep') {
      question = w('qSleep', { a: a.bed, b: a.wake });
      save = () => ['sleep', { bed: a.bed, wake: a.wake, awakeMin: null, quality: null }];
      ok = () => w('okSleep', { a: a.bed, b: a.wake });
    } else {
      const food = foodBy(a.food);
      if (!food) { card('log', `<p>${esc(w('noFood', { x: a.food }))}</p><div class="tk-acts"><button type="button" class="btn small" data-go="food">${esc(w('openFood'))}</button></div>`); return; }
      const hour = new Date().getHours(), slot = hour < 11 ? 'breakfast' : hour < 16 ? 'lunch' : hour < 19 ? 'snack' : 'dinner';
      const grams = Math.round(food.serving.g * a.servings), of = (k) => Math.round((food.per100[k] ?? 0) * grams) / 100;
      const meal = { slot, items: [{ food: food.id, grams }], kcal: Math.round(of('kcal')), protein: of('protein'), carbs: of('carbs'), fat: of('fat'), fibre: of('fibre'), via: via === 'voice' ? 'voice' : 'search' };
      question = w('qFood', { food: said(food.name), slot: nameOf(slot) });
      extra = [w('amount', { n: a.servings, unit: said(food.serving.unit ?? food.serving.label), g: grams }), !book.profile.hideCalories && meal.kcal ? w('kcal', { n: meal.kcal }) : ''].filter(Boolean).join(' ');
      save = () => ['meal', meal];
      ok = () => w('okFood', { food: said(food.name) });
    }
    const id = `talk-${a.type}-${Date.now().toString(36)}-${seq}`;
    const c = card('log', `<p class="h3">${esc(question)}</p>${extra ? `<p class="tiny muted">${esc(extra)}</p>` : ''}${cloud ? `<span class="tag lilac">${esc(w('bySarvam'))}</span>` : ''}${acts(['log', w('doLog'), 'fill'], ['no', w('notNow'), 'quiet'])}`, {
      log() {
        const goal = book.profile.waterGoal, total = () => book.list('water', dayKey()).reduce((n, e) => n + (e.data.ml || 0), 0), had = total();
        book.add(...save(), { id });
        const line = ok(), reached = a.type === 'log_water' && goal && had < goal && total() >= goal;
        c.el.innerHTML = `<p class="h3">${esc(line)}</p>${acts(['undo', w('undo')])}`;
        done.push({ kind: 'log', id, el: c.el });
        if (reached) { celebrate(); tara(w('goal'), { face: 'celebrate' }); } else voice(line, 'celebrate', 'saved');
      },
      no() { c.el.innerHTML = `<p class="tiny muted">${esc(w('notLogged'))}</p>`; state(); },
      undo() {
        if (!book.remove(id)) return;
        forget((d) => d.id === id);
        c.el.innerHTML = `<p class="tiny muted">${esc(w('removed'))}</p>`;
      },
    });
    mood('talk', { ms: 2000 });
    state('answering', 2000);
  }

  // ---------- why, from the planner's own reasons ----------
  function explain(item) {
    const plan = planFor(book.today, new Date()), c = book.today.constraints, p = book.profile;
    const find = (id) => plan.items.find((i) => i.id === id);
    const it = item === 'train' || !item ? find('train') ?? find('recover') : find(item);
    if (!it) return tara(w('r_noplan'));
    const why = [];
    let head = w('whyMeal', { name: nameOf(it.id), t: it.at });
    if (it.status === 'skipped') why.push(w('whySkipped'));
    else if (it.kind === 'train') {
      head = it.session.items.length ? w('whyTrain', { name: nameOf('train'), t: it.at, n: it.session.items.length, m: it.mins }) : w('whyTrainPlain', { name: nameOf('train'), t: it.at });
      why.push(c.minutes ? w('r_time', { n: c.minutes }) : w('r_usual', { n: p.minutes }));
      for (const [code, key] of [['gym', 'r_gym'], ['nogear', 'r_nogear'], ['sleep', 'r_sleep'], ['sore', 'r_sore']]) if (it.why.includes(code)) why.push(w(key));
      if (p.experience === 'beginner' || p.experience === 'unsure') why.push(w('r_level'));
    } else if (it.kind === 'recover') why.push(w('r_rest'));
    else if (it.kind === 'meal') {
      if (it.logged) why.push(w('r_logged'));
      else {
        why.push(w('r_diet', { x: w(`d_${p.diet}`) }));
        if (p.allergies.length) why.push(w('r_allergy', { x: p.allergies.join(', ') }));
        const out = [...p.dislikes, ...c.unavailable].filter(Boolean);
        if (out.length) why.push(w('r_gone', { x: out.map(foodName).join(', ') }));
      }
    } else if (it.kind === 'winddown') { why.push(w('r_wind', { n: it.mins })); if (c.sleptBadly) why.push(w('r_windLong')); }
    else if (it.kind === 'sleep' || it.kind === 'wake') why.push(w('r_sleepTime', { a: p.bed, b: p.wake }));
    else if (it.kind === 'water') why.push(w('r_water', { n: it.ml }));
    if (it.kind === 'train' || it.kind === 'meal') why.push(w(book.today.moved[it.id] ? 'whyMoved' : 'whyOwn'));
    add('tara', `<p><b>${esc(head)}</b></p><ul>${why.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`);
    voice(`${head} ${why[0] ?? ''}`);
  }

  // ---------- what the phone did not understand ----------
  function context() {
    const plan = planFor(book.today, new Date()), now = new Date();
    return {
      now: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      items: plan.items.map((i) => ({ id: i.id, at: i.at, status: i.status, mins: i.mins, ...(i.foods?.length ? { foods: i.foods.slice(0, 4) } : {}) })),
      constraints: { ...book.today.constraints, unavailable: book.today.constraints.unavailable.slice(-12) },
    };
  }
  async function askCloud(text, via) {
    await data;
    if (gone) return;
    state('thinking'); mood('think');
    const dots = add('tara typing', `<i></i><i></i><i></i><span class="sr">${esc(w('thinking'))}</span>`);
    try {
      const r = await fetch('api/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang: ui(), context: context() }), signal: AbortSignal.timeout(16000) });
      if (!r.ok) throw new Error(`coach ${r.status}`);
      const answer = await r.json();
      dots.remove();
      if (gone) return;
      mood('idle');
      const actions = Array.isArray(answer.actions) ? answer.actions.filter((a) => a && typeof a.type === 'string') : [];
      // With a change to show, the card speaks for itself: a model's sentence must never sound as if it was done.
      if (actions.length) act(actions, { via, cloud: true, reply: answer.reply });
      else if (answer.reply) tara(answer.reply, { tag: 'Sarvam AI' });
      else tara(w('unsure'));
    } catch {
      dots.remove();
      if (!gone) { mood('idle'); tara(w('cloudDown')); }
    }
  }

  // ---------- the microphone ----------
  function paintMic() {
    micBtn.setAttribute('aria-pressed', String(!!mic));
    micBtn.setAttribute('aria-label', w(mic ? 'micStop' : 'mic'));
    micBtn.style.setProperty('--level', '0');
  }
  function release(m) {
    clearTimeout(m.limit);
    if (m.node) { m.node.port.onmessage = null; m.node.disconnect(); }
    m.stream?.getTracks().forEach((x) => x.stop());
    if (m.ctx && m.ctx.state !== 'closed') m.ctx.close().catch(() => {});
  }
  function dropEar() { clearTimeout(earIdle); ear?.close(); ear = null; }
  /** Resolves true once Saaras listens. The line is kept for a short while, so the next question starts at once. */
  function openEar() {
    clearTimeout(earIdle);
    if (ear?.status === 'ready') return Promise.resolve(true);
    ear?.close();
    return new Promise((ok) => {
      const give = later(() => ok(false), 9000);
      ear = new Ear(ui(), { onStatus: (s) => { if (s === 'ready' || s === 'offline') { clearTimeout(give); ok(s === 'ready'); } } });
    });
  }
  async function startMic() {
    hush();
    if (!live) return tara(w('voiceOff'));
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) return tara(w('micNo'));
    const m = mic = {};
    state('connecting'); paintMic();
    try {
      m.ctx = new AudioContext();
      m.ctx.resume();
      m.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (mic !== m) return release(m); // stopped, or left, while the browser was still asking
      await m.ctx.audioWorklet.addModule(new URL('../mic-worklet.js', import.meta.url));
      const ready = await openEar();
      if (mic !== m) {
        release(m);
        if (!mic) earIdle = setTimeout(dropEar, 30000);
        return;
      }
      if (!ready) throw new Error('offline');
      m.node = new AudioWorkletNode(m.ctx, 'frames', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
      const mute = m.ctx.createGain();
      mute.gain.value = 0;
      m.ctx.createMediaStreamSource(m.stream).connect(m.node);
      m.node.connect(mute).connect(m.ctx.destination);
      m.words = ear.start(++turns);
      m.words.then(() => { if (mic === m) stopMic(); }); // the line dropped: do not pretend to listen
      state('listening'); mood('listen');
      let floor = 0.02, spoke = 0, frames = 0;
      m.node.port.onmessage = ({ data: { f } }) => {
        ear?.audio(f);
        let sum = 0;
        for (const x of f) sum += x * x;
        const level = Math.sqrt(sum / f.length);
        floor = Math.min(floor * 1.002, Math.max(0.002, level));
        frames++;
        if (level > Math.max(0.015, floor * 3)) spoke = frames;
        if (frames % 4 === 0) micBtn.style.setProperty('--level', Math.min(1, level * 7).toFixed(2));
        if (spoke ? frames - spoke > 80 : frames > 400) stopMic(); // 20 ms each: a second and a half of quiet, or eight of nothing
      };
      m.limit = setTimeout(() => stopMic(), 20000);
    } catch (e) {
      release(m);
      if (mic !== m || gone) return;
      mic = null; paintMic(); dropEar(); state(); mood('idle');
      tara(w(e?.name === 'NotAllowedError' || e?.name === 'NotFoundError' ? 'micNo' : 'voiceOff'));
    }
  }
  async function stopMic(discard = false) {
    const m = mic;
    if (!m) return;
    mic = null; paintMic();
    const asked = !discard && m.words;
    if (m.words) ear?.stop();
    release(m);
    mood('idle');
    if (!asked) { state(); if (discard) dropEar(); return; }
    state('thinking'); mood('think');
    const got = await m.words;
    if (gone) return;
    mood('idle'); state();
    clearTimeout(earIdle);
    if (!mic) earIdle = setTimeout(dropEar, 30000);
    if (got?.text?.trim()) handle(got.text, 'voice'); else tara(w('heardNothing'));
  }

  // ---------- options ----------
  function options() {
    const sheet = openSheet(`<h2 class="h2">${esc(w('options'))}</h2>
      <label class="switch"><span>${esc(w('optVoice'))}</span><input type="checkbox" name="voice" ${book.prefs.voice ? 'checked' : ''}></label>
      <label class="switch"><span>${esc(w('optCloud'))}</span><input type="checkbox" name="cloudCoach" ${book.prefs.cloudCoach ? 'checked' : ''}></label>
      <p class="tiny muted">${esc(w('optNote'))}</p>`, { label: w('options') });
    sheet.el.addEventListener('change', (e) => { if (e.target.name) { book.setPrefs({ [e.target.name]: e.target.checked }); if (e.target.name === 'voice' && !e.target.checked) hush(); } });
  }

  // ---------- wiring ----------
  root.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-say]');
    if (chip) return handle(chip.dataset.say);
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const name = el.dataset.act;
    if (name === 'mic') return mic ? stopMic() : startMic();
    if (name === 'options') return options();
    cards.get(el.closest('[data-card]')?.dataset.card)?.[name]?.(el);
  });
  root.addEventListener('change', (e) => { if (e.target.type === 'time') cards.get(e.target.closest('[data-card]')?.dataset.card)?.time?.(e.target); });
  $('.tk-form', root).addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = '';
    handle(text);
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mic) stopMic(true); });
  const hidden = () => { if (document.hidden) { stopMic(true); hush(); friend?.pause(); } else friend?.resume(); };
  document.addEventListener('visibilitychange', hidden);

  state();
  fetch('api/health', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((h) => {
    if (gone) return;
    live = !!h?.live;
    note.textContent = w(live ? 'voiceOk' : 'voiceOff');
    micBtn.toggleAttribute('data-off', !live);
  });

  // ---------- the first words ----------
  if (error) add('tara', `<p role="alert">${esc(error)}</p>`);
  add('tara', `<p>${esc(w('hello'))}</p>`);
  const c = book.today.constraints;
  data.then(() => {
    if (gone) return;
    const known = [c.minutes && w('a_short', { n: c.minutes }), c.gymClosed && w('a_gym'), c.noGear && w('a_gear'), c.sleptBadly && w('a_slept'), c.sore && w('a_sore'), ...c.unavailable.map((x) => w('a_food', { x: foodName(x) }))].filter(Boolean);
    if (known.length) add('tara', `<p>${esc(w('noted', { list: known.join(', ') }))}</p>`);
    if (param === 'why') explain(null);
  });
  later(() => mood('wave', { ms: 1800 }), 250);

  return () => {
    gone = true;
    timers.forEach(clearTimeout);
    room?.disconnect();
    stopMic(true); dropEar(); hush();
    document.removeEventListener('visibilitychange', hidden);
    friend?.dispose(); friend = null;
  };
}
