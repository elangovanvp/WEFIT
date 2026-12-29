// Progress, told only from what happened: finished voice workouts, logged sets and logged nights.
// The app's own picture is a rope that ties a knot for what you did, so each week here is a length of it.
import { $, day, esc, screen } from '../ui.js';
import { book, dayKey } from '../daybook.js';
import { me } from '../app.js';
import { celebrate, count, flip, play, reveal, spring, still, M } from '../fx.js';
import { said, words } from '../words.js';
import { GROUPS, achievements, activity, addDays, asDate, balance, records, repSeries, thisWeek, weeklyReview, weeks } from '../insights.js';

const w = words({
  en: {
    h: 'Progress', sub: 'Only what you did and wrote down.',
    of_goal: 'of {goal} days this week', met: 'Your week’s goal is done.', left: '{n} more to your goal, whenever it suits you.', rest_pass: 'Your rest pass counts as one day.', reps_week: '{n} reps this week',
    first_h: 'No workouts yet', first: 'Each week here is a length of rope. The first day you train ties the first knot on it.', start: 'Start a workout', see_rope: 'See the rope',
    thread: 'Your thread', thread_p: 'One knot for each day you trained. Tap a week to open it.', this_week: 'This week', week_of: 'Week of {d}', row: '{when}: {n} of {goal} days, {reps} reps', nothing_week: 'Nothing logged in this week.',
    squat: 'Squats', split: 'Split squats', chair: 'Chair stands', seated: 'Seated arm push', reps: '{n} reps', reps1: '1 rep', sets: '{n} sets', sets1: '1 set', mins: '{n} min', cardio: 'Cardio', walk: 'Walk', run: 'Run', cycle: 'Cycling',
    chart: 'Reps on training days', chart_one: 'One training day so far. The line starts with the second.', chart_read: '{d}: {n} reps', chart_hint: 'Drag along the line, or use the arrow keys.',
    records: 'Your bests', best_workout: 'most reps in one workout', best_set: 'most reps in one set', best_kg: 'heaviest set', best_kg_reps: 'heaviest set, {n} reps', best_secs: 'longest hold', kg: 'kg', s: 's', rep_u: 'reps',
    bal: 'Muscles worked', bal_p: 'Sets in the last 28 days, by main muscles. Bracing your core during other moves is not counted.', legs: 'Legs and hips', push: 'Chest, shoulders, arms (push)', pull: 'Back and arms (pull)', core: 'Core', other_n: '{n} sets are not matched to a group.', other_n1: '1 set is not matched to a group.', cardio_n: '{n} cardio entries logged.', cardio_n1: '1 cardio entry logged.', bal_none: 'No sets in the last 28 days.',
    later: 'Your reps chart, bests and muscle balance appear after your first workout.',
    ach: 'Earned', ach_p: 'Each one is tied to the day it happened.', not_yet: 'Still ahead',
    a_knot: 'First knot', a_knot_d: '{n} reps counted.', a_knot_l: 'Finish a voice workout with a counted rep.',
    a_written: 'First set written down', a_written_d: 'You logged an exercise.', a_written_l: 'Log a set of any exercise.',
    a_week: 'A full week', a_week_d: 'You reached {n} training days in one week.', a_week_l: 'Train on {n} days in one week.',
    a_beat: 'Past your best', a_beat_d: '{n} reps of {what}, up from {was}.', a_beat_l: 'Do more reps of something than you have before.',
    a_together: 'Voice and body as one', a_together_d: 'Every counted rep had both, in a workout of {n}.', a_together_l: 'Five or more counted reps, each with voice and movement.',
    a_reps100: 'A hundred knots', a_reps100_d: 'Your total passed 100 reps.', a_reps100_l: '100 reps in total.',
    a_weeks3: 'Three weeks of thread', a_weeks3_d: 'You trained in three weeks running.', a_weeks3_l: 'Train at least once in three weeks running.',
    a_night1: 'Rest counts', a_night1_d: 'You logged your first night.', a_night1_l: 'Log one night of sleep.',
    a_night7: 'Seven nights known', a_night7_d: 'You have logged seven nights.', a_night7_l: 'Log seven nights, in any order.',
    a_reps500: 'Five hundred knots', a_reps500_d: 'Your total passed 500 reps.', a_reps500_l: '500 reps in total.',
    review: 'This week in three lines', r_good: 'Went well', r_sofar: 'So far', r_unknown: 'Not known yet', r_change: 'Try next',
    win_met: 'You trained on {n} days and reached your goal.', win_days: 'You trained on {n} days.', win_days1: 'You trained on 1 day. It counts.', win_nights: 'You logged {n} nights. Knowing your rest helps.', win_nights1: 'You logged a night. Knowing your rest helps.', win_none: 'Nothing is logged this week yet. A fresh length of rope.',
    u_sleep: '{n} of the last 7 nights are not logged, so WEFIT cannot say how you rested.', u_food: 'No meals are logged, so food is left out of this review.', u_trend: 'One week is too short to call anything a trend.',
    c_hurt: 'Something hurt this week. Keep that movement light or leave it out, and see a professional if it stays.', c_start: 'One short session, when it suits you.', c_upper: 'Add one upper body movement. So far it has been legs.', c_log: 'Log tonight’s sleep in the morning.', c_bed: 'Aim to be in bed near {time} on two more nights.', c_keep: 'Keep this week’s shape.',
    go_train: 'Open Train', go_sleep: 'Open Sleep', more: 'Look closer', rope: 'Your rope, knot by knot', breath: 'Your breath twin', general: 'General wellness, not medical advice.',
  },
  hi: {
    h: 'प्रगति', sub: 'सिर्फ़ वही जो आपने किया और लिखा।',
    of_goal: '{goal} दिन के लक्ष्य में से, इस हफ़्ते', met: 'इस हफ़्ते का लक्ष्य पूरा हुआ।', left: 'लक्ष्य तक {n} और, जब आपको ठीक लगे।', rest_pass: 'आपका आराम पास एक दिन गिना गया है।', reps_week: 'इस हफ़्ते {n} रेप',
    first_h: 'अभी कोई कसरत नहीं', first: 'यहाँ हर हफ़्ता रस्सी का एक टुकड़ा है। कसरत का पहला दिन उस पर पहली गाँठ बाँधेगा।', start: 'कसरत शुरू करें', see_rope: 'रस्सी देखें',
    thread: 'आपका धागा', thread_p: 'हर कसरत वाले दिन की एक गाँठ। हफ़्ता खोलने के लिए दबाएँ।', this_week: 'यह हफ़्ता', week_of: '{d} वाला हफ़्ता', row: '{when}: {goal} में से {n} दिन, {reps} रेप', nothing_week: 'इस हफ़्ते कुछ नहीं लिखा।',
    squat: 'स्क्वाट', split: 'स्प्लिट स्क्वाट', chair: 'कुर्सी से उठना', seated: 'बैठकर हाथ ऊपर', reps: '{n} रेप', reps1: '1 रेप', sets: '{n} सेट', sets1: '1 सेट', mins: '{n} मिनट', cardio: 'कार्डियो', walk: 'पैदल', run: 'दौड़', cycle: 'साइकिल',
    chart: 'कसरत वाले दिनों के रेप', chart_one: 'अभी कसरत का एक ही दिन है। रेखा दूसरे दिन से बनेगी।', chart_read: '{d}: {n} रेप', chart_hint: 'रेखा पर उँगली फिराएँ, या तीर वाली कुंजियाँ दबाएँ।',
    records: 'आपके सबसे अच्छे', best_workout: 'एक कसरत में सबसे ज़्यादा रेप', best_set: 'एक सेट में सबसे ज़्यादा रेप', best_kg: 'सबसे भारी सेट', best_kg_reps: 'सबसे भारी सेट, {n} रेप', best_secs: 'सबसे लंबा रुकना', kg: 'किलो', s: 'से', rep_u: 'रेप',
    bal: 'किन मांसपेशियों ने काम किया', bal_p: 'पिछले 28 दिनों के सेट, मुख्य मांसपेशियों के हिसाब से। दूसरी कसरत में पेट का कसाव नहीं गिना गया।', legs: 'पैर और कूल्हे', push: 'छाती, कंधे, बाँह (धकेलना)', pull: 'पीठ और बाँह (खींचना)', core: 'पेट और कमर', other_n: '{n} सेट किसी समूह से नहीं जुड़े।', other_n1: '1 सेट किसी समूह से नहीं जुड़ा।', cardio_n: '{n} कार्डियो लिखे गए।', cardio_n1: '1 कार्डियो लिखा गया।', bal_none: 'पिछले 28 दिनों में कोई सेट नहीं।',
    later: 'पहली कसरत के बाद रेप का चार्ट, आपके सबसे अच्छे आँकड़े और मांसपेशियों का संतुलन यहाँ दिखेगा।',
    ach: 'आपने पाया', ach_p: 'हर एक उस दिन से जुड़ा है जब वह हुआ।', not_yet: 'आगे बाकी',
    a_knot: 'पहली गाँठ', a_knot_d: '{n} रेप गिने गए।', a_knot_l: 'आवाज़ वाली कसरत में एक रेप गिनवाएँ।',
    a_written: 'पहला सेट लिखा', a_written_d: 'आपने एक कसरत लिखी।', a_written_l: 'किसी भी कसरत का एक सेट लिखें।',
    a_week: 'पूरा हफ़्ता', a_week_d: 'एक हफ़्ते में {n} दिन कसरत हुई।', a_week_l: 'एक हफ़्ते में {n} दिन कसरत करें।',
    a_beat: 'अपने से आगे', a_beat_d: '{what} के {n} रेप, पहले {was} थे।', a_beat_l: 'किसी कसरत में पहले से ज़्यादा रेप करें।',
    a_together: 'आवाज़ और शरीर साथ', a_together_d: '{n} रेप की कसरत, हर गिने रेप में दोनों।', a_together_l: 'पाँच या ज़्यादा रेप, हर एक में आवाज़ और हरकत।',
    a_reps100: 'सौ गाँठें', a_reps100_d: 'कुल रेप 100 पार हुए।', a_reps100_l: 'कुल 100 रेप।',
    a_weeks3: 'तीन हफ़्तों का धागा', a_weeks3_d: 'लगातार तीन हफ़्तों में कसरत हुई।', a_weeks3_l: 'लगातार तीन हफ़्तों में कम से कम एक बार।',
    a_night1: 'आराम भी गिनती में', a_night1_d: 'आपने पहली रात लिखी।', a_night1_l: 'एक रात की नींद लिखें।',
    a_night7: 'सात रातें पता हैं', a_night7_d: 'आपने सात रातें लिखीं।', a_night7_l: 'कोई भी सात रातें लिखें।',
    a_reps500: 'पाँच सौ गाँठें', a_reps500_d: 'कुल रेप 500 पार हुए।', a_reps500_l: 'कुल 500 रेप।',
    review: 'यह हफ़्ता तीन बातों में', r_good: 'अच्छा रहा', r_sofar: 'अब तक', r_unknown: 'अभी पता नहीं', r_change: 'आगे यह करें',
    win_met: 'आपने {n} दिन कसरत की और लक्ष्य पूरा किया।', win_days: 'आपने {n} दिन कसरत की।', win_days1: 'आपने 1 दिन कसरत की। वह भी गिना जाता है।', win_nights: 'आपने {n} रातें लिखीं। आराम का पता होना मदद करता है।', win_nights1: 'आपने एक रात लिखी। आराम का पता होना मदद करता है।', win_none: 'इस हफ़्ते अभी कुछ नहीं लिखा। रस्सी का नया टुकड़ा तैयार है।',
    u_sleep: 'पिछली 7 में से {n} रातें नहीं लिखीं, इसलिए WEFIT आपके आराम के बारे में नहीं कह सकता।', u_food: 'कोई खाना नहीं लिखा, इसलिए इस समीक्षा में खाना शामिल नहीं।', u_trend: 'एक हफ़्ता किसी रुझान के लिए बहुत कम है।',
    c_hurt: 'इस हफ़्ते कुछ दुखा था। वह हरकत हल्की रखें या छोड़ें, और दर्द बना रहे तो जानकार को दिखाएँ।', c_start: 'एक छोटा सत्र, जब आपको ठीक लगे।', c_upper: 'ऊपरी शरीर की एक कसरत जोड़ें। अब तक सिर्फ़ पैर हुए हैं।', c_log: 'आज रात की नींद सुबह लिखें।', c_bed: 'दो और रातें {time} के आसपास बिस्तर पर जाएँ।', c_keep: 'इस हफ़्ते जैसा ही चलते रहें।',
    go_train: 'कसरत खोलें', go_sleep: 'नींद खोलें', more: 'और पास से', rope: 'आपकी रस्सी, गाँठ दर गाँठ', breath: 'आपकी साँस का जुड़वाँ', general: 'सामान्य सेहत की जानकारी, डॉक्टरी सलाह नहीं।',
  },
  ta: {
    h: 'முன்னேற்றம்', sub: 'நீங்கள் செய்ததும் பதிவிட்டதும் மட்டுமே.',
    of_goal: '{goal} நாள் இலக்கில், இந்த வாரம்', met: 'இந்த வார இலக்கு முடிந்தது.', left: 'இலக்குக்கு இன்னும் {n}, உங்களுக்கு வசதியானபோது.', rest_pass: 'உங்கள் ஓய்வுச் சீட்டு ஒரு நாளாகக் கணக்கு.', reps_week: 'இந்த வாரம் {n} ரெப்',
    first_h: 'இன்னும் பயிற்சி இல்லை', first: 'இங்கே ஒவ்வொரு வாரமும் ஒரு கயிற்றுத் துண்டு. நீங்கள் பயிற்சி செய்யும் முதல் நாள் அதில் முதல் முடிச்சைப் போடும்.', start: 'பயிற்சியைத் தொடங்கு', see_rope: 'கயிற்றைப் பார்',
    thread: 'உங்கள் நூல்', thread_p: 'பயிற்சி செய்த ஒவ்வொரு நாளுக்கும் ஒரு முடிச்சு. வாரத்தைத் திறக்கத் தட்டுங்கள்.', this_week: 'இந்த வாரம்', week_of: '{d} வாரம்', row: '{when}: {goal} நாட்களில் {n}, {reps} ரெப்', nothing_week: 'இந்த வாரத்தில் எதுவும் பதிவில்லை.',
    squat: 'ஸ்குவாட்', split: 'ஸ்பிளிட் ஸ்குவாட்', chair: 'நாற்காலியில் இருந்து எழுதல்', seated: 'அமர்ந்து கை உயர்த்தல்', reps: '{n} ரெப்', reps1: '1 ரெப்', sets: '{n} செட்', sets1: '1 செட்', mins: '{n} நிமி', cardio: 'கார்டியோ', walk: 'நடை', run: 'ஓட்டம்', cycle: 'சைக்கிள்',
    chart: 'பயிற்சி நாட்களின் ரெப்', chart_one: 'இதுவரை ஒரே ஒரு பயிற்சி நாள். இரண்டாவது நாளில் கோடு தொடங்கும்.', chart_read: '{d}: {n} ரெப்', chart_hint: 'கோட்டில் விரலை நகர்த்துங்கள், அல்லது அம்புக்குறி விசைகளை அழுத்துங்கள்.',
    records: 'உங்கள் சிறந்தவை', best_workout: 'ஒரு பயிற்சியில் அதிக ரெப்', best_set: 'ஒரு செட்டில் அதிக ரெப்', best_kg: 'அதிக எடை செட்', best_kg_reps: 'அதிக எடை செட், {n} ரெப்', best_secs: 'நீண்ட நிலை', kg: 'கிலோ', s: 'வி', rep_u: 'ரெப்',
    bal: 'வேலை செய்த தசைகள்', bal_p: 'கடந்த 28 நாட்களின் செட், முக்கியத் தசைகளின்படி. பிற அசைவுகளில் வயிற்றை இறுக்குவது கணக்கில் இல்லை.', legs: 'கால்கள், இடுப்பு', push: 'மார்பு, தோள், கை (தள்ளுதல்)', pull: 'முதுகு, கை (இழுத்தல்)', core: 'வயிறு, இடை', other_n: '{n} செட் எந்தக் குழுவிலும் சேரவில்லை.', other_n1: '1 செட் எந்தக் குழுவிலும் சேரவில்லை.', cardio_n: '{n} கார்டியோ பதிவுகள்.', cardio_n1: '1 கார்டியோ பதிவு.', bal_none: 'கடந்த 28 நாட்களில் செட் இல்லை.',
    later: 'முதல் பயிற்சிக்குப் பிறகு ரெப் வரைபடம், சிறந்தவை, தசைச் சமநிலை இங்கே தெரியும்.',
    ach: 'பெற்றவை', ach_p: 'ஒவ்வொன்றும் அது நடந்த நாளுடன்.', not_yet: 'இன்னும் வரவிருப்பவை',
    a_knot: 'முதல் முடிச்சு', a_knot_d: '{n} ரெப் எண்ணப்பட்டன.', a_knot_l: 'குரல் பயிற்சியில் ஒரு ரெப் எண்ணப்பட வேண்டும்.',
    a_written: 'முதல் செட் பதிவு', a_written_d: 'ஒரு பயிற்சியைப் பதிவிட்டீர்கள்.', a_written_l: 'ஏதேனும் ஒரு பயிற்சியின் செட்டைப் பதிவிடுங்கள்.',
    a_week: 'முழு வாரம்', a_week_d: 'ஒரு வாரத்தில் {n} பயிற்சி நாட்கள்.', a_week_l: 'ஒரு வாரத்தில் {n} நாட்கள் பயிற்சி செய்யுங்கள்.',
    a_beat: 'உங்களையே மிஞ்சியது', a_beat_d: '{what}: {n} ரெப், முன்பு {was}.', a_beat_l: 'ஏதேனும் ஒன்றில் முன்பைவிட அதிக ரெப் செய்யுங்கள்.',
    a_together: 'குரலும் உடலும் ஒன்றாக', a_together_d: '{n} ரெப் பயிற்சியில் ஒவ்வொன்றிலும் இரண்டும்.', a_together_l: 'ஐந்து அல்லது அதிக ரெப், ஒவ்வொன்றிலும் குரலும் அசைவும்.',
    a_reps100: 'நூறு முடிச்சுகள்', a_reps100_d: 'மொத்தம் 100 ரெப் தாண்டியது.', a_reps100_l: 'மொத்தம் 100 ரெப்.',
    a_weeks3: 'மூன்று வார நூல்', a_weeks3_d: 'தொடர்ந்து மூன்று வாரங்களில் பயிற்சி.', a_weeks3_l: 'தொடர்ந்து மூன்று வாரங்களில் ஒருமுறையாவது.',
    a_night1: 'ஓய்வும் கணக்கு', a_night1_d: 'முதல் இரவைப் பதிவிட்டீர்கள்.', a_night1_l: 'ஒரு இரவுத் தூக்கத்தைப் பதிவிடுங்கள்.',
    a_night7: 'ஏழு இரவுகள் தெரியும்', a_night7_d: 'ஏழு இரவுகளைப் பதிவிட்டீர்கள்.', a_night7_l: 'ஏதேனும் ஏழு இரவுகளைப் பதிவிடுங்கள்.',
    a_reps500: 'ஐநூறு முடிச்சுகள்', a_reps500_d: 'மொத்தம் 500 ரெப் தாண்டியது.', a_reps500_l: 'மொத்தம் 500 ரெப்.',
    review: 'இந்த வாரம் மூன்று வரிகளில்', r_good: 'நன்றாக நடந்தது', r_sofar: 'இதுவரை', r_unknown: 'இன்னும் தெரியாதது', r_change: 'அடுத்து செய்ய',
    win_met: '{n} நாட்கள் பயிற்சி செய்து இலக்கை அடைந்தீர்கள்.', win_days: '{n} நாட்கள் பயிற்சி செய்தீர்கள்.', win_days1: '1 நாள் பயிற்சி செய்தீர்கள். அதுவும் கணக்கு.', win_nights: '{n} இரவுகளைப் பதிவிட்டீர்கள். ஓய்வை அறிவது உதவும்.', win_nights1: 'ஒரு இரவைப் பதிவிட்டீர்கள். ஓய்வை அறிவது உதவும்.', win_none: 'இந்த வாரம் இன்னும் எதுவும் பதிவில்லை. புதிய கயிற்றுத் துண்டு காத்திருக்கிறது.',
    u_sleep: 'கடந்த 7 இரவுகளில் {n} பதிவில்லை, எனவே உங்கள் ஓய்வைப் பற்றி WEFIT சொல்ல முடியாது.', u_food: 'உணவு எதுவும் பதிவில்லை, எனவே இந்த மதிப்பாய்வில் உணவு இல்லை.', u_trend: 'ஒரு போக்கைச் சொல்ல ஒரு வாரம் போதாது.',
    c_hurt: 'இந்த வாரம் ஏதோ வலித்தது. அந்த அசைவை இலகுவாக்குங்கள் அல்லது தவிருங்கள்; வலி நீடித்தால் நிபுணரைப் பாருங்கள்.', c_start: 'ஒரு குறுகிய அமர்வு, உங்களுக்கு வசதியானபோது.', c_upper: 'மேல் உடலுக்கு ஒரு பயிற்சி சேருங்கள். இதுவரை கால்கள் மட்டுமே.', c_log: 'இன்றிரவுத் தூக்கத்தைக் காலையில் பதிவிடுங்கள்.', c_bed: 'இன்னும் இரண்டு இரவுகள் {time} அளவில் படுக்கைக்குச் செல்லுங்கள்.', c_keep: 'இந்த வாரத்தைப் போலவே தொடருங்கள்.',
    go_train: 'பயிற்சியைத் திற', go_sleep: 'தூக்கத்தைத் திற', more: 'உற்றுப் பார்க்க', rope: 'உங்கள் கயிறு, முடிச்சு முடிச்சாக', breath: 'உங்கள் மூச்சு இரட்டையர்', general: 'பொது நலத் தகவல், மருத்துவ ஆலோசனை அல்ல.',
  },
});

const SEEN = 'wefit.progress.seen.v1';
const short = (key) => day(asDate(key), { day: 'numeric', month: 'short' });
const seen = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN) || '[]')); } catch { return new Set(); } };
const remember = (keys) => { try { localStorage.setItem(SEEN, JSON.stringify([...new Set([...seen(), ...keys])].slice(-60))); } catch { /* private mode */ } };
const plural = (key, n) => w(n === 1 ? `${key}1` : key, { n });

// ---------- drawings ----------
/** A knot: the cord comes in, loops over itself and leaves. The wider line under it cuts the rope it sits on. */
const TIE = ['M-12 0C-6 0 -3 -9 3 -8C10 -7 9 7 1 7C-6 7 -7 -3 0 -4', 'M0 -4C5 -5 7 0 12 0'];
const knot = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="pg-knot">${TIE.map((d) => `<path class="halo" d="${d}"/><path class="cord" d="${d}"/>`).join('')}</g></g>`;
/** One strand of a twisted rope from 0 to `to`; the other strand is half a turn behind it. */
function strand(to, mid, phase) {
  let d = '';
  for (let x = 0; x < to + 3; x += 3) { const at = Math.min(x, to); d += `${x ? 'L' : 'M'}${at.toFixed(1)} ${(mid + Math.sin((at / 34) * Math.PI * 2 + phase) * 2.4).toFixed(2)}`; }
  return d;
}
function threadSvg(week, W) {
  const H = 46, mid = 23, slot = W / 7, x = (i) => +((i + 0.5) * slot).toFixed(1);
  const todayAt = week.cells.findIndex((c) => c.today), end = todayAt < 0 ? W : x(todayAt) + Math.min(14, slot / 3);
  const id = `pg-c-${week.start}`;
  const knots = week.cells.map((c, i) => (c.items.length ? knot(x(i), mid, Math.min(1.25, 0.95 + c.reps / 200) * Math.min(1, slot / 30)) : c.today ? `<circle class="pg-today" cx="${x(i)}" cy="${mid}" r="8"/>` : '')).join('');
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><clipPath id="${id}"><rect class="pg-draw" width="${W}" height="${H}"/></clipPath>
    <g clip-path="url(#${id})" class="${week.count ? '' : 'bare'}"><path class="pg-a" d="${strand(end, mid, 0)}"/><path class="pg-b" d="${strand(end, mid, Math.PI)}"/></g>
    ${end < W ? `<path class="pg-ahead" d="M${end + 6} ${mid}H${W}"/>` : ''}${knots}</svg>`;
}

export function mount() {
  const today = dayKey();
  let library = null, open = null, at = null, alive = true, width = 0;
  const goal = () => (book.onboarded && book.profile.days.length) || me.goal || 3;
  const reviewed = () => [...book.list('sleep'), ...book.list('meal'), ...book.list('exercise')];
  const read = () => {
    const items = activity(me.sessions, [...book.list('exercise'), ...book.list('cardio')]).filter((x) => x.day <= today);
    return { items, goal: goal(), week: thisWeek(items, today, goal()), series: repSeries(items), rows: weeks(items, today, goal()) };
  };
  let now = read();

  const exercise = (id) => library?.byId?.(id) ?? null;
  const nameOf = (key, kind) => (kind === 'voice' ? w(key) : kind === 'cardio' ? (['walk', 'run', 'cycle'].includes(key) ? w(key) : key || w('cardio')) : said(exercise(key)?.name) ?? String(key ?? '').replace(/[-_]/g, ' '));

  screen(`<div class="screen wide pg">
    <header class="full pg-head"><h1 class="display">${w('h')}</h1><p class="muted">${w('sub')}</p></header>
    <section class="full pg-hero"></section>
    <div class="cols"><section class="section pg-threads" data-reveal></section><section class="section pg-chart" data-reveal></section><section class="section pg-records" data-reveal></section></div>
    <div class="cols"><section class="panel raised pg-review" data-reveal></section><section class="section pg-bal" data-reveal></section><section class="section pg-ach" data-reveal></section>
      <section class="section" data-reveal><h2 class="h2">${w('more')}</h2><button type="button" class="btn pg-link" data-go="rope">${w('rope')}</button><button type="button" class="btn pg-link" data-go="breath">${w('breath')}</button><p class="tiny faint">${w('general')}</p></section></div>
  </div>`, { color: book.prefs.theme === 'light' ? '#f3eee3' : '#0d0e10' });

  const root = $('.pg'), q = (s) => root.querySelector(s);

  function paintHero(animate) {
    const { items, week } = now;
    if (!items.length) {
      q('.pg-hero').innerHTML = `<div class="pg-empty"><h2 class="h2">${w('first_h')}</h2><p class="muted">${w('first')}</p><div class="line"><button type="button" class="btn fill" data-go="train">${w('start')}</button><button type="button" class="btn ghost" data-go="rope">${w('see_rope')}</button></div></div>`;
      return;
    }
    const rest = me.restPass && me.restPass >= week.from && me.restPass <= today ? 1 : 0, done = week.days + rest, met = done >= week.goal;
    const loops = Array.from({ length: Math.max(week.goal, week.days) }, (_, i) => `<svg viewBox="-14 -13 28 26" class="${i < done ? 'on' : ''}" aria-hidden="true">${i < done ? knot(0, 0) : '<ellipse class="pg-loop" rx="8.5" ry="10"/>'}</svg>`).join('');
    q('.pg-hero').innerHTML = `<p class="pg-count"><b class="nums" data-n="${week.days}">${week.days}</b><span>${w('of_goal', { goal: week.goal })}</span></p>
      <div class="pg-tail"><div class="pg-loops">${loops}</div><p class="h3">${met ? w('met') : w('left', { n: week.goal - done })}</p><p class="muted">${w('reps_week', { n: week.reps })}${rest ? `. ${w('rest_pass')}` : ''}</p></div>`;
    if (!animate) return;
    count(q('.pg-count b'), week.days, { ms: 900 });
    for (const [i, el] of [...root.querySelectorAll('.pg-loops svg')].entries()) play(el, [{ opacity: 0, transform: 'scale(.3) rotate(-60deg)' }, { opacity: 1, transform: 'none' }], { ...spring('bouncy'), delay: 120 + i * 110 });
  }

  function paintThreads(animate) {
    const box = q('.pg-threads');
    const initials = Array.from({ length: 7 }, (_, i) => `<span>${esc(day(asDate(addDays(now.rows[0].start, i)), { weekday: 'narrow' }))}</span>`).join('');
    box.innerHTML = `<h2 class="h2">${w('thread')}</h2><p class="muted">${w('thread_p')}</p>
      <div class="panel pg-loom"><div class="pg-row pg-days" aria-hidden="true"><span></span><span class="pg-slots">${initials}</span><span></span></div><ol></ol></div>`;
    const list = box.querySelector('ol');
    width = box.querySelector('.pg-slots').clientWidth || 200;
    list.innerHTML = now.rows.map((r, i) => {
      const when = i === 0 ? w('this_week') : short(r.start), label = w('row', { when: i === 0 ? when : w('week_of', { d: when }), n: r.count, goal: now.goal, reps: r.reps });
      const entries = r.cells.flatMap((c) => c.items.map((x) => `<li><b>${esc(day(asDate(c.day), { weekday: 'short', day: 'numeric', month: 'short' }))}</b><span ${x.kind === 'sets' ? `data-ex="${esc(x.key)}"` : ''}>${esc(nameOf(x.key, x.kind))}</span><span class="muted nums">${[x.sets ? plural('sets', x.sets) : '', x.reps ? plural('reps', x.reps) : '', x.mins ? w('mins', { n: x.mins }) : ''].filter(Boolean).join(', ')}</span></li>`)).join('');
      return `<li data-key="${r.start}"><button type="button" class="pg-row pg-week" data-week="${r.start}" aria-expanded="${open === r.start}" aria-label="${esc(label)}"><span class="pg-when">${esc(when)}</span><span class="pg-slots">${threadSvg(r, width)}</span><span class="pg-n nums ${r.met ? 'met' : ''}">${r.count}/${now.goal}</span></button>
        <ul class="pg-detail" ${open === r.start ? '' : 'hidden'}>${entries || `<li class="muted">${w('nothing_week')}</li>`}</ul></li>`;
    }).join('');
    if (!animate) return;
    for (const [i, svg] of [...list.querySelectorAll('svg')].entries()) {
      const delay = 200 + i * 110;
      play(svg.querySelector('.pg-draw'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, delay, easing: M.ease.both });
      for (const k of svg.querySelectorAll('.pg-knot, .pg-today')) {
        const x = k.parentElement.transform?.baseVal[0]?.matrix.e ?? width;
        play(k, [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }], { ...spring('bouncy'), delay: delay + (x / width) * 800 });
      }
    }
  }

  // ---------- reps over time ----------
  const readout = () => { const p = now.series[at]; return p ? w('chart_read', { d: short(p.day), n: p.reps }) : ''; };
  function paintChart(animate) {
    const box = q('.pg-chart'), s = now.series;
    if (!s.length) { box.innerHTML = now.items.length ? '' : `<p class="muted">${w('later')}</p>`; return; }
    at = Math.min(at ?? s.length - 1, s.length - 1);
    box.innerHTML = `<h2 class="h2">${w('chart')}</h2><div class="panel pg-plot"><p class="pg-read h3 nums" aria-live="polite">${readout()}</p><div class="pg-graph"></div><p class="tiny faint">${w(s.length < 2 ? 'chart_one' : 'chart_hint')}</p></div>
      <ul class="sr">${s.map((p) => `<li>${w('chart_read', { d: short(p.day), n: p.reps })}</li>`).join('')}</ul>`;
    const graph = box.querySelector('.pg-graph'), W = graph.clientWidth || 280, H = 150, pad = 14, max = Math.max(...s.map((p) => p.reps), 1);
    const x = (i) => +(s.length === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (s.length - 1)).toFixed(1), y = (n) => +(H - 22 - (n / max) * (H - 48)).toFixed(1);
    const line = s.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.reps)}`).join('');
    graph.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" tabindex="0" aria-label="${esc(`${w('chart')}. ${w('chart_hint')}`)}">
      <clipPath id="pg-clip"><rect class="pg-draw" width="${W}" height="${H}"/></clipPath>
      <line class="base" x1="0" x2="${W}" y1="${H - 22}" y2="${H - 22}"/><text class="top" x="0" y="${y(max) - 12}">${max}</text><line class="base dash" x1="0" x2="${W}" y1="${y(max)}" y2="${y(max)}"/>
      <g clip-path="url(#pg-clip)">${s.length > 1 ? `<path class="trace" d="${line}"/>` : ''}${s.map((p, i) => `<circle class="dot" cx="${x(i)}" cy="${y(p.reps)}" r="4"/>`).join('')}</g>
      <g class="cursor"><line x1="0" x2="0" y1="10" y2="${H - 22}"/><circle r="7" cx="0" cy="0"/></g>
      <text class="when" x="0" y="${H - 5}">${esc(short(s[0].day))}</text>${s.length > 1 ? `<text class="when end" x="${W}" y="${H - 5}">${esc(short(s.at(-1).day))}</text>` : ''}</svg>`;
    const svg = graph.firstElementChild, cursor = svg.querySelector('.cursor');
    const move = () => {
      cursor.style.transform = `translateX(${x(at)}px)`;
      cursor.querySelector('circle').setAttribute('cy', y(s[at].reps));
      box.querySelector('.pg-read').textContent = readout();
    };
    move();
    const pick = (e) => {
      const px = e.clientX - svg.getBoundingClientRect().left;
      const i = s.length === 1 ? 0 : Math.max(0, Math.min(s.length - 1, Math.round(((px - pad) / (W - pad * 2)) * (s.length - 1))));
      if (i !== at) { at = i; move(); }
    };
    svg.addEventListener('pointerdown', pick); svg.addEventListener('pointermove', pick);
    svg.addEventListener('keydown', (e) => {
      const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: s.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); at = Math.max(0, Math.min(s.length - 1, to)); move();
    });
    if (animate) play(svg.querySelector('.pg-draw'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1200, delay: 450, easing: M.ease.both });
  }

  function paintRecords() {
    const list = records(now.items).slice(0, 8);
    q('.pg-records').innerHTML = list.length ? `<h2 class="h2">${w('records')}</h2><ul class="pg-bests">${list.map((r) => {
      const unit = { kg: w('kg'), secs: w('s') }[r.unit] ?? w('rep_u');
      const what = r.unit === 'kg' ? (r.reps ? w('best_kg_reps', { n: r.reps }) : w('best_kg')) : w({ workout: 'best_workout', reps: 'best_set', secs: 'best_secs' }[r.unit]);
      return `<li><div><p class="h3">${esc(nameOf(r.move ?? r.exercise, r.move ? 'voice' : 'sets'))}</p><p class="tiny muted">${what}, ${short(r.day)}</p></div><p class="pg-best nums"><b>${r.value}</b><small>${unit}</small></p></li>`;
    }).join('')}</ul>` : '';
  }

  function paintBalance() {
    const box = q('.pg-bal');
    if (!now.items.length) { box.innerHTML = ''; return; }
    const since = addDays(today, -27), b = balance(now.items, (id) => exercise(id)?.muscles ?? null, since), max = Math.max(1, ...GROUPS.map((g) => b[g]));
    const cardio = now.items.filter((x) => x.kind === 'cardio' && x.day >= since).length, any = GROUPS.some((g) => b[g]) || b.other || cardio;
    box.innerHTML = `<h2 class="h2">${w('bal')}</h2><p class="muted">${w(any ? 'bal_p' : 'bal_none')}</p>${any ? `<ul class="pg-groups">${GROUPS.map((g) => `<li class="${b[g] ? '' : 'zero'}"><span>${w(g)}</span><b class="nums">${plural('sets', b[g])}</b><span class="meter" aria-hidden="true"><i style="--v:${(b[g] / max).toFixed(3)}"></i></span></li>`).join('')}</ul>${b.other ? `<p class="tiny muted">${plural('other_n', b.other)}</p>` : ''}${cardio ? `<p class="tiny muted">${plural('cardio_n', cardio)}</p>` : ''}` : ''}`;
  }

  // ---------- earned ----------
  let eyes = null;
  function paintAchievements() {
    const all = achievements(now.items, book.list('sleep'), now.goal), done = all.filter((a) => a.done).sort((a, b) => b.day.localeCompare(a.day)), ahead = all.filter((a) => !a.done);
    const known = seen(), fresh = done.filter((a) => !known.has(`${a.id}@${a.day}`));
    const vars = (a) => ({ n: a.n, was: a.was, what: a.key ? nameOf(a.key, a.kind) : '' });
    const open = q('.pg-ach details')?.open;
    q('.pg-ach').innerHTML = `<h2 class="h2">${w('ach')}</h2><p class="muted">${w('ach_p')}</p>
      ${done.length ? `<ul class="pg-wins">${done.map((a) => `<li data-win="${a.id}" data-when="${a.day}"><svg viewBox="-20 -20 40 40" aria-hidden="true"><circle class="seal" r="18"/>${knot(0, 0, 1.15)}</svg><div><p class="h3">${w(`a_${a.id}`)}</p><p class="tiny muted">${w(`a_${a.id}_d`, vars(a))} ${short(a.day)}</p></div></li>`).join('')}</ul>` : ''}
      <details class="pg-ahead-list" ${open || !done.length ? 'open' : ''}><summary>${w('not_yet')}</summary><ul class="pg-wins locked">${ahead.map((a) => `<li><svg viewBox="-20 -20 40 40" aria-hidden="true"><circle class="seal" r="18"/></svg><div><p class="h3">${w(`a_${a.id}`)}</p><p class="tiny muted">${w(`a_${a.id}_l`, vars(a))}</p></div></li>`).join('')}</ul></details>`;
    eyes?.disconnect();
    if (!fresh.length || !globalThis.IntersectionObserver) return;
    // A new one is celebrated once, when it is actually on the screen, and only if it happened this week.
    const news = fresh.filter((a) => a.day >= addDays(today, -6)).map((a) => a.id);
    remember(fresh.filter((a) => !news.includes(a.id)).map((a) => `${a.id}@${a.day}`));
    let fired = false, i = 0;
    eyes = new IntersectionObserver((list) => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        eyes.unobserve(e.target);
        const seal = e.target.querySelector('svg'), delay = i++ * 140;
        play(seal, [{ opacity: 0, transform: 'scale(.2) rotate(-120deg)' }, { opacity: 1, transform: 'none' }], { ...spring('bouncy'), delay });
        remember([`${e.target.dataset.win}@${e.target.dataset.when}`]);
        if (!fired) { fired = true; const r = seal.getBoundingClientRect(); celebrate({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); }
      }
    }, { threshold: 1, rootMargin: '0px 0px -90px 0px' });
    for (const id of news) { const el = q(`[data-win="${id}"]`); if (el) eyes.observe(el); }
  }

  function paintReview() {
    const { win, unknown, change } = weeklyReview({ items: now.items, entries: reviewed(), today, goal: now.goal, musclesOf: (id) => exercise(id)?.muscles ?? null });
    const good = win.n === 1 && win.code !== 'met' ? w(`win_${win.code}1`) : w(`win_${win.code}`, { n: win.n });
    q('.pg-review').innerHTML = `<h2 class="h2">${w('review')}</h2>
      <dl><div><dt>${w(win.code === 'none' ? 'r_sofar' : 'r_good')}</dt><dd>${good}</dd></div><div><dt>${w('r_unknown')}</dt><dd>${w(`u_${unknown.code}`, { n: unknown.n })}</dd></div><div><dt>${w('r_change')}</dt><dd>${w(`c_${change.code}`, { time: change.time })}</dd></div></dl>
      <button type="button" class="btn fill" data-go="${change.go}">${w(`go_${change.go}`)}</button>`;
  }

  const paint = (animate = false) => { paintHero(animate); paintThreads(animate); paintChart(animate); paintRecords(); paintBalance(); paintAchievements(); paintReview(); };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-week]');
    if (!b) return;
    open = open === b.dataset.week ? null : b.dataset.week;
    flip(root, () => {
      for (const row of root.querySelectorAll('[data-week]')) {
        const on = row.dataset.week === open;
        row.setAttribute('aria-expanded', on);
        row.nextElementSibling.hidden = !on;
      }
    });
    if (open) play(b.nextElementSibling, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], spring('snappy'));
  });

  paint(true);
  const unreveal = reveal(root);
  const off = book.on(() => { now = read(); paint(); });
  // The drawings are made to the real width, so a turned phone draws them again.
  let seenWidth = root.clientWidth;
  const sizes = globalThis.ResizeObserver && new ResizeObserver(() => {
    if (Math.abs(root.clientWidth - seenWidth) < 2) return;
    seenWidth = root.clientWidth; paintThreads(false); paintChart(false);
  });
  sizes?.observe(root);
  // The exercise library names the logged movements and their muscles. Without it, ids and a small map serve.
  // It can arrive a moment later, so it only rewrites what it changes and never cuts off the drawing.
  import('../data/exercises.js').then((m) => {
    if (!alive) return;
    library = m;
    for (const el of root.querySelectorAll('[data-ex]')) el.textContent = nameOf(el.dataset.ex, 'sets');
    paintRecords(); paintBalance(); paintAchievements(); paintReview();
  }).catch(() => {});

  return () => { alive = false; off(); unreveal(); sizes?.disconnect(); eyes?.disconnect(); };
}
