// Sleep and recovery. One night dial to plan tonight and to log last night, the last seven nights as they
// were logged (missing ones stay unknown), and reminders that say exactly what they can and cannot do.
import { $, day, esc, screen } from '../ui.js';
import { book, dayKey } from '../daybook.js';
import { icons, toast } from '../shell.js';
import { play, reveal, spring, still, M } from '../fx.js';
import { words } from '../words.js';
import { patchFor, toHm, toMin } from '../planner.js';
import { asDate, consistency, isTime, minutesAt, moveEnd, nights, recoveryNote, sleepTimes, span, windDownAt } from '../insights.js';
import { anyOn, calendarFile, chime, choose, resume, settings } from '../reminders.js';

const w = words({
  en: {
    h_plan: 'Tonight', h_log: 'Last night', s_plan: 'Drag the moon and the sun to set your night.', s_log: 'Set what really happened. Rough times are fine.', s_log_fresh: 'These start from your planned times. Move them to what really happened.',
    modes: 'Which night', m_plan: 'Plan tonight', m_log: 'Log last night',
    bed: 'Bedtime', wake: 'Wake-up', h: 'h', min: 'min', inbed: 'in bed', asleep: '{t} asleep', noawake: 'awake time not noted',
    bed_v: 'Bedtime {t}, {d} in bed', wake_v: 'Wake-up {t}, {d} in bed',
    opp: 'Room for up to {d} of sleep.', wd: 'Wind-down starts at {t}', wd_early: 'Earlier today, because you slept badly.',
    awake: 'Awake during the night', unnoted: 'Not noted', less: 'Five minutes less', more: 'Five minutes more', quality: 'How did you sleep?', q1: 'Very badly', q2: 'Badly', q3: 'Okay', q4: 'Well', q5: 'Very well',
    save: 'Save last night', update: 'Save the change', saved: 'Saved', saved_t: 'Last night is saved', planned: 'Plan set: {a} to {b}',
    n_unlogged_h: 'Last night is not logged', n_unlogged: 'Log it and this note will use it. Nothing is guessed.',
    n_short_h: 'A short night', n_short: 'You logged under six hours. A lighter day is a fair choice if you feel it.',
    n_rough_h: 'A rough night', n_rough: 'You marked it as bad sleep. Take today as gently as you need.',
    n_uneven_h: 'Bedtimes moved around', n_uneven: 'Your logged bedtimes differ by more than an hour. A steadier one may help you settle.',
    n_fine_h: 'Logged', n_fine: 'Nothing in last night’s log calls for a change today.',
    tired: 'I slept badly, lighten today', tired_on: 'Today is lighter: fewer sets, nothing jumpy, and wind-down starts earlier.', tired_off: 'Put today’s plan back', tired_t: 'Today’s plan is lighter', logit: 'Log last night',
    week: 'Seven nights', bars: 'Each bar runs from bedtime to wake-up.', dashed: 'A dashed column was not logged. It is not zero sleep.', none: 'No nights logged yet. Your first one starts this chart.', each: 'Each night in words', unknown: 'not logged', plan_band: 'Shaded: your planned night',
    night: '{a} to {b}, {d} in bed', qual: 'slept: {q}',
    cons: 'Consistency', cons_need: 'Log {n} more nights to see how steady your times are.', cons_need1: 'Log 1 more night to see how steady your times are.', cons_bed: 'Bedtime: usually near {t}, give or take {m} min.', cons_wake: 'Wake-up: usually near {t}, give or take {m} min.', cons_from: 'From {n} logged nights.',
    wind: 'Wind-down', w1: 'Lights low', w2: 'Phone face down', w3: 'Slow breathing', breathe: 'Breathe slowly for a minute', stop: 'Stop', in: 'Breathe in', out: 'Breathe out', br_done: 'Done. Rest well.', br_note: 'In for four, out for six. Stop if you feel dizzy.',
    rem: 'Reminders', r_wd: 'Wind-down alert at {t}', r_bed: 'Bedtime alert at {t}', r_sound: 'Sound with alerts', test: 'Test the sound', heard: 'A test sound just played. If you heard nothing, check the volume and the silent switch.', nosound: 'This browser did not let the sound play.',
    r_on: 'Alerts are on, and ring only while WEFIT is open on screen. If you close it or lock the phone, they may not ring.', r_off: 'No alert is on. Nothing is set.',
    cal: 'Add both to my calendar', cal_note: 'Downloads a calendar file that repeats daily at your local time. Open it to add it. Your calendar app decides how to notify you.', cal_done: 'Calendar file made. It is added only when you open it.',
    clock: 'To be woken, open your phone’s Clock app and set {t} there. WEFIT cannot set an alarm.',
    ev_wd: 'WEFIT: wind down', ev_bed: 'WEFIT: bedtime', general: 'General wellness, not medical advice.',
  },
  hi: {
    h_plan: 'आज रात', h_log: 'पिछली रात', s_plan: 'अपनी रात तय करने के लिए चाँद और सूरज को घुमाएँ।', s_log: 'जो सच में हुआ वही भरें। अंदाज़े का समय भी चलेगा।', s_log_fresh: 'ये आपके तय समय से शुरू हैं। जो सच में हुआ, उस पर ले जाएँ।',
    modes: 'कौन सी रात', m_plan: 'आज की योजना', m_log: 'पिछली रात लिखें',
    bed: 'सोने का समय', wake: 'उठने का समय', h: 'घं', min: 'मि', inbed: 'बिस्तर में', asleep: '{t} नींद', noawake: 'जागने का समय नहीं लिखा',
    bed_v: 'सोने का समय {t}, बिस्तर में {d}', wake_v: 'उठने का समय {t}, बिस्तर में {d}',
    opp: 'ज़्यादा से ज़्यादा {d} नींद की जगह।', wd: 'सोने की तैयारी {t} बजे से', wd_early: 'आज जल्दी, क्योंकि नींद खराब रही।',
    awake: 'रात में जागे रहे', unnoted: 'नहीं लिखा', less: 'पाँच मिनट कम', more: 'पाँच मिनट ज़्यादा', quality: 'नींद कैसी रही?', q1: 'बहुत खराब', q2: 'खराब', q3: 'ठीक', q4: 'अच्छी', q5: 'बहुत अच्छी',
    save: 'पिछली रात सहेजें', update: 'बदलाव सहेजें', saved: 'सहेज लिया', saved_t: 'पिछली रात सहेज ली', planned: 'योजना तय: {a} से {b}',
    n_unlogged_h: 'पिछली रात नहीं लिखी', n_unlogged: 'लिखेंगे तो यह बात उसी पर होगी। कुछ भी अंदाज़े से नहीं।',
    n_short_h: 'छोटी रात', n_short: 'आपने छह घंटे से कम लिखा है। थकान लगे तो हल्का दिन ठीक रहेगा।',
    n_rough_h: 'मुश्किल रात', n_rough: 'आपने नींद खराब बताई है। आज जितना आराम से चाहें, उतना करें।',
    n_uneven_h: 'सोने का समय बदलता रहा', n_uneven: 'लिखे गए सोने के समय में एक घंटे से ज़्यादा का फ़र्क है। एक तय समय से सोना आसान हो सकता है।',
    n_fine_h: 'लिख लिया', n_fine: 'पिछली रात के हिसाब से आज कुछ बदलने की ज़रूरत नहीं।',
    tired: 'नींद खराब रही, आज हल्का करें', tired_on: 'आज हल्का है: कम सेट, कोई उछल-कूद नहीं, और सोने की तैयारी जल्दी।', tired_off: 'आज की योजना वापस लाएँ', tired_t: 'आज की योजना हल्की कर दी', logit: 'पिछली रात लिखें',
    week: 'सात रातें', bars: 'हर पट्टी सोने से उठने तक है।', dashed: 'टूटी रेखा वाला खाना लिखा नहीं गया। इसका मतलब शून्य नींद नहीं।', none: 'अभी कोई रात नहीं लिखी। पहली रात से यह चार्ट शुरू होगा।', each: 'हर रात शब्दों में', unknown: 'नहीं लिखी', plan_band: 'रंगा हिस्सा: आपकी तय रात',
    night: '{a} से {b}, बिस्तर में {d}', qual: 'नींद: {q}',
    cons: 'नियमितता', cons_need: 'समय कितना पक्का है, देखने के लिए {n} रातें और लिखें।', cons_need1: 'समय कितना पक्का है, देखने के लिए 1 रात और लिखें।', cons_bed: 'सोना: आम तौर पर {t} के आसपास, {m} मि आगे-पीछे।', cons_wake: 'उठना: आम तौर पर {t} के आसपास, {m} मि आगे-पीछे।', cons_from: '{n} लिखी गई रातों से।',
    wind: 'सोने की तैयारी', w1: 'रोशनी धीमी', w2: 'फ़ोन उलटा रख दें', w3: 'धीमी साँस', breathe: 'एक मिनट धीमी साँस लें', stop: 'रोकें', in: 'साँस लें', out: 'साँस छोड़ें', br_done: 'हो गया। अच्छी नींद।', br_note: 'चार गिनती तक लें, छह तक छोड़ें। चक्कर आए तो रुक जाएँ।',
    rem: 'याद दिलाना', r_wd: '{t} बजे तैयारी की सूचना', r_bed: '{t} बजे सोने की सूचना', r_sound: 'सूचना के साथ आवाज़', test: 'आवाज़ जाँचें', heard: 'अभी एक जाँच वाली आवाज़ बजी। कुछ न सुनाई दिया हो तो वॉल्यूम और साइलेंट बटन देखें।', nosound: 'इस ब्राउज़र ने आवाज़ नहीं बजने दी।',
    r_on: 'सूचना चालू है, पर तभी बजेगी जब WEFIT स्क्रीन पर खुला हो। बंद करने या फ़ोन लॉक करने पर शायद न बजे।', r_off: 'कोई सूचना चालू नहीं। कुछ भी तय नहीं है।',
    cal: 'दोनों कैलेंडर में जोड़ें', cal_note: 'एक कैलेंडर फ़ाइल डाउनलोड होगी जो रोज़ आपके स्थानीय समय पर दोहराती है। जोड़ने के लिए उसे खोलें। सूचना कैसे मिलेगी, यह आपका कैलेंडर ऐप तय करता है।', cal_done: 'कैलेंडर फ़ाइल बन गई। खोलने पर ही जुड़ेगी।',
    clock: 'उठने के लिए अपने फ़ोन की घड़ी (Clock) ऐप में {t} का अलार्म लगाएँ। WEFIT अलार्म नहीं लगा सकता।',
    ev_wd: 'WEFIT: सोने की तैयारी', ev_bed: 'WEFIT: सोने का समय', general: 'सामान्य सेहत की जानकारी, डॉक्टरी सलाह नहीं।',
  },
  ta: {
    h_plan: 'இன்றிரவு', h_log: 'நேற்றிரவு', s_plan: 'உங்கள் இரவை அமைக்க நிலவையும் சூரியனையும் இழுங்கள்.', s_log: 'உண்மையில் நடந்ததை அமைக்கவும். தோராயமான நேரம் போதும்.', s_log_fresh: 'இவை நீங்கள் திட்டமிட்ட நேரங்கள். உண்மையில் நடந்த நேரத்துக்கு நகர்த்துங்கள்.',
    modes: 'எந்த இரவு', m_plan: 'இன்றைய திட்டம்', m_log: 'நேற்றைப் பதிவிடு',
    bed: 'தூங்கும் நேரம்', wake: 'எழும் நேரம்', h: 'ம', min: 'நி', inbed: 'படுக்கையில்', asleep: '{t} தூக்கம்', noawake: 'விழித்த நேரம் குறிக்கவில்லை',
    bed_v: 'தூங்கும் நேரம் {t}, படுக்கையில் {d}', wake_v: 'எழும் நேரம் {t}, படுக்கையில் {d}',
    opp: 'அதிகபட்சம் {d} தூக்கத்துக்கு இடம்.', wd: 'ஓய்வுத் தயாரிப்பு {t} மணிக்கு', wd_early: 'சரியாகத் தூங்காததால் இன்று முன்னதாக.',
    awake: 'இரவில் விழித்திருந்தது', unnoted: 'குறிக்கவில்லை', less: 'ஐந்து நிமிடம் குறை', more: 'ஐந்து நிமிடம் கூட்டு', quality: 'தூக்கம் எப்படி இருந்தது?', q1: 'மிக மோசம்', q2: 'மோசம்', q3: 'பரவாயில்லை', q4: 'நன்று', q5: 'மிக நன்று',
    save: 'நேற்றிரவைச் சேமி', update: 'மாற்றத்தைச் சேமி', saved: 'சேமித்தது', saved_t: 'நேற்றிரவு சேமிக்கப்பட்டது', planned: 'திட்டம்: {a} முதல் {b}',
    n_unlogged_h: 'நேற்றிரவு பதிவாகவில்லை', n_unlogged: 'பதிவிட்டால் இந்தக் குறிப்பு அதை வைத்தே சொல்லும். எதுவும் ஊகம் இல்லை.',
    n_short_h: 'குறைந்த தூக்கம்', n_short: 'ஆறு மணி நேரத்துக்கும் குறைவாகப் பதிவிட்டீர்கள். சோர்வு இருந்தால் இலகுவான நாள் நல்லது.',
    n_rough_h: 'சிரமமான இரவு', n_rough: 'தூக்கம் மோசம் என்று குறித்தீர்கள். இன்று தேவையான அளவு மெதுவாக இருங்கள்.',
    n_uneven_h: 'தூங்கும் நேரம் மாறுகிறது', n_uneven: 'பதிவான தூங்கும் நேரங்களில் ஒரு மணி நேரத்துக்கு மேல் வேறுபாடு. ஒரே நேரம் உதவலாம்.',
    n_fine_h: 'பதிவானது', n_fine: 'நேற்றிரவுப் பதிவின்படி இன்று எதையும் மாற்றத் தேவையில்லை.',
    tired: 'சரியாகத் தூங்கவில்லை, இன்று இலகுவாக்கு', tired_on: 'இன்று இலகு: குறைவான செட், குதிப்பு இல்லை, ஓய்வுத் தயாரிப்பு முன்னதாக.', tired_off: 'இன்றைய திட்டத்தைத் திருப்பு', tired_t: 'இன்றைய திட்டம் இலகுவானது', logit: 'நேற்றைப் பதிவிடு',
    week: 'ஏழு இரவுகள்', bars: 'ஒவ்வொரு பட்டையும் தூங்கியது முதல் எழுந்தது வரை.', dashed: 'புள்ளிக்கோட்டுக் கட்டம் பதிவாகவில்லை. அது பூஜ்யத் தூக்கம் அல்ல.', none: 'இன்னும் எந்த இரவும் பதிவாகவில்லை. முதல் பதிவில் இந்த வரைபடம் தொடங்கும்.', each: 'ஒவ்வொரு இரவும் சொற்களில்', unknown: 'பதிவில்லை', plan_band: 'நிழல் பகுதி: நீங்கள் திட்டமிட்ட இரவு',
    night: '{a} முதல் {b}, படுக்கையில் {d}', qual: 'தூக்கம்: {q}',
    cons: 'ஒழுங்கு', cons_need: 'நேரங்கள் எவ்வளவு சீரானவை என்று காண இன்னும் {n} இரவுகளைப் பதிவிடுங்கள்.', cons_need1: 'நேரங்கள் எவ்வளவு சீரானவை என்று காண இன்னும் 1 இரவைப் பதிவிடுங்கள்.', cons_bed: 'தூங்குவது: பெரும்பாலும் {t} அருகில், {m} நி முன்பின்.', cons_wake: 'எழுவது: பெரும்பாலும் {t} அருகில், {m} நி முன்பின்.', cons_from: 'பதிவான {n} இரவுகளிலிருந்து.',
    wind: 'ஓய்வுத் தயாரிப்பு', w1: 'விளக்கைக் குறைக்கவும்', w2: 'போனைக் கவிழ்த்து வைக்கவும்', w3: 'மெதுவான மூச்சு', breathe: 'ஒரு நிமிடம் மெதுவாக மூச்சு விடுங்கள்', stop: 'நிறுத்து', in: 'மூச்சை இழு', out: 'மூச்சை விடு', br_done: 'முடிந்தது. நன்றாக ஓய்வெடுங்கள்.', br_note: 'நான்கு எண்ணும் வரை இழுத்து, ஆறு வரை விடுங்கள். தலைசுற்றினால் நிறுத்துங்கள்.',
    rem: 'நினைவூட்டல்கள்', r_wd: '{t} மணிக்குத் தயாரிப்பு அறிவிப்பு', r_bed: '{t} மணிக்குத் தூக்க அறிவிப்பு', r_sound: 'அறிவிப்புடன் ஒலி', test: 'ஒலியைச் சோதி', heard: 'சோதனை ஒலி இப்போது ஒலித்தது. கேட்கவில்லை என்றால் ஒலியளவையும் சைலன்ட் பொத்தானையும் பாருங்கள்.', nosound: 'இந்த உலாவி ஒலியை அனுமதிக்கவில்லை.',
    r_on: 'அறிவிப்பு இயக்கத்தில் உள்ளது. WEFIT திரையில் திறந்திருக்கும்போது மட்டுமே ஒலிக்கும். மூடினாலோ போனைப் பூட்டினாலோ ஒலிக்காமல் போகலாம்.', r_off: 'எந்த அறிவிப்பும் இயக்கத்தில் இல்லை. எதுவும் அமைக்கப்படவில்லை.',
    cal: 'இரண்டையும் நாட்காட்டியில் சேர்', cal_note: 'உங்கள் உள்ளூர் நேரத்தில் தினமும் திரும்பும் நாட்காட்டிக் கோப்பு பதிவிறங்கும். சேர்க்க அதைத் திறக்கவும். எப்படி அறிவிப்பது என்பதை உங்கள் நாட்காட்டிச் செயலி தீர்மானிக்கும்.', cal_done: 'நாட்காட்டிக் கோப்பு தயார். திறந்தால் மட்டுமே சேரும்.',
    clock: 'எழுப்ப வேண்டுமென்றால், போனின் கடிகார (Clock) செயலியில் {t} மணிக்கு அலாரம் வையுங்கள். WEFIT அலாரம் வைக்க முடியாது.',
    ev_wd: 'WEFIT: ஓய்வுத் தயாரிப்பு', ev_bed: 'WEFIT: தூங்கும் நேரம்', general: 'பொது நலத் தகவல், மருத்துவ ஆலோசனை அல்ல.',
  },
});

const dur = (min) => { const h = Math.floor(min / 60), m = min % 60; return [h ? `${h} ${w('h')}` : '', m || !h ? `${m} ${w('min')}` : ''].filter(Boolean).join(' '); };
const big = (min) => { const h = Math.floor(min / 60), m = min % 60; return `<b>${h}</b><small>${w('h')}</small>${m ? ` <b>${m}</b><small>${w('min')}</small>` : ''}`; };
const C = 160, R = 128;
const xy = (min, r) => { const a = (min / 1440) * 2 * Math.PI; return [C + r * Math.sin(a), C - r * Math.cos(a)].map((v) => +v.toFixed(2)); };
const arc = (from, long, r = R) => { const [x0, y0] = xy(from, r), [x1, y1] = xy(from + long, r); return `M${x0} ${y0}A${r} ${r} 0 ${long > 720 ? 1 : 0} 1 ${x1} ${y1}`; };
const ticks = () => Array.from({ length: 96 }, (_, i) => { const hour = i % 4 === 0, [x0, y0] = xy(i * 15, hour ? 96 : 100), [x1, y1] = xy(i * 15, 106); return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" class="${hour ? 'hr' : ''}"/>`; }).join('');
const knob = (which, icon) => `<button type="button" class="sl-knob" data-h="${which}" role="slider" aria-label="${w(which)}" aria-valuemin="0" aria-valuemax="1435">${icon}</button>`;

export function mount() {
  const today = dayKey();
  const saved = () => book.list('sleep', today).filter((e) => sleepTimes(e.data)).at(-1) ?? null;
  const fromBook = () => { const e = saved(); return e ? { bed: e.data.bed, wake: e.data.wake, awakeMin: e.data.awakeMin ?? null, quality: e.data.quality ?? null } : { bed: book.profile.bed, wake: book.profile.wake, awakeMin: null, quality: null }; };
  let mode = !saved() && new Date().getHours() < 16 ? 'log' : 'plan';
  let plan = { bed: book.profile.bed, wake: book.profile.wake }, log = fromBook(), dirty = false;
  let held = null, keyTimer = 0, breathTimer = 0, soundNote = '', calNote = '';

  screen(`<div class="screen wide sl">
    <header class="full sl-head"><h1 class="display" id="sl-h"></h1><p class="muted" id="sl-sub"></p></header>
    <div class="sl-main">
      <div class="seg sl-seg" role="group" aria-label="${w('modes')}"><button type="button" data-mode="plan">${w('m_plan')}</button><button type="button" data-mode="log">${w('m_log')}</button></div>
      <div class="sl-dial">
        <svg viewBox="0 0 320 320" aria-hidden="true">
          <circle class="sl-track" cx="${C}" cy="${C}" r="${R}"/>
          <g class="sl-arcs"><path class="sl-arc"/></g>
          <g class="sl-ticks">${ticks()}</g>
          <g class="sl-hours">${[0, 6, 12, 18].map((h) => { const [x, y] = xy(h * 60, 83); return `<text x="${x}" y="${y}">${String(h).padStart(2, '0')}</text>`; }).join('')}</g>
        </svg>
        <div class="sl-mid"></div>
        ${knob('bed', icons.sleep)}${knob('wake', icons.home)}
      </div>
      <div class="sl-times">
        <label class="stacked">${w('bed')}<input class="field nums" type="time" step="300" data-t="bed"></label>
        <label class="stacked">${w('wake')}<input class="field nums" type="time" step="300" data-t="wake"></label>
      </div>
      <div class="sl-mode"></div>
    </div>
    <div class="cols sl-side">
      <section class="panel raised sl-note" data-reveal></section>
      <section class="section sl-week" data-reveal></section>
      <section class="section sl-wind" data-reveal></section>
      <section class="panel sl-rem" data-reveal></section>
    </div>
  </div>`, { color: book.prefs.theme === 'light' ? '#f3eee3' : '#0d0e10' });

  const root = $('.sl'), q = (s) => root.querySelector(s), dial = q('.sl-dial');
  const now = () => (mode === 'plan' ? plan : log);

  // ---------- the dial ----------
  function paintDial() {
    const v = now(), bed = toMin(v.bed), long = span(v.bed, v.wake), t = sleepTimes(mode === 'log' ? log : plan);
    const early = book.today.constraints.sleptBadly, lead = mode === 'plan' ? (early ? 60 : 30) : 0;
    q('.sl-arc').setAttribute('d', arc(bed, long));
    // The hour marks light up through the night; the ones just before it are the wind-down.
    for (const [i, line] of [...q('.sl-ticks').children].entries()) {
      const since = (((i * 15 - bed) % 1440) + 1440) % 1440;
      line.classList.toggle('on', since <= long); line.classList.toggle('wd', lead > 0 && since >= 1440 - lead);
    }
    for (const k of root.querySelectorAll('.sl-knob')) {
      const which = k.dataset.h, [x, y] = xy(toMin(v[which]), R);
      k.style.left = `${(x / 320) * 100}%`; k.style.top = `${(y / 320) * 100}%`;
      k.setAttribute('aria-valuenow', toMin(v[which]));
      k.setAttribute('aria-valuetext', w(`${which}_v`, { t: v[which], d: dur(long) }));
    }
    for (const input of root.querySelectorAll('[data-t]')) if (input !== document.activeElement) input.value = v[input.dataset.t];
    q('.sl-mid').innerHTML = `<p class="sl-long nums">${big(long)}</p><p class="muted">${w('inbed')}</p>
      ${mode === 'log' ? `<p class="tiny sl-asleep">${t?.asleep == null ? w('noawake') : w('asleep', { t: dur(t.asleep) })}</p>` : `<p class="tiny nums sl-asleep">${v.bed} – ${v.wake}</p>`}`;
  }

  function paintMode() {
    q('#sl-h').textContent = w(mode === 'plan' ? 'h_plan' : 'h_log');
    q('#sl-sub').textContent = w(mode === 'plan' ? 's_plan' : saved() ? 's_log' : 's_log_fresh');
    for (const b of root.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === mode);
    dial.dataset.mode = mode;
    const box = q('.sl-mode'), focus = box.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    if (mode === 'plan') {
      const early = book.today.constraints.sleptBadly;
      box.innerHTML = `<div class="sl-plan"><p class="h3">${w('wd', { t: windDownAt(plan.bed, early) })}</p><p class="muted">${early ? `${w('wd_early')} ` : ''}${w('opp', { d: dur(span(plan.bed, plan.wake)) })}</p></div>`;
    } else {
      const old = saved(), same = old && !dirty;
      box.innerHTML = `<div class="sl-awake"><span class="h3" id="sl-aw">${w('awake')}</span>
          <div class="sl-step" role="group" aria-labelledby="sl-aw"><button type="button" class="icon-btn" data-f="less" data-awake="-5" aria-label="${w('less')}">−</button><output class="nums">${log.awakeMin == null ? w('unnoted') : dur(log.awakeMin)}</output><button type="button" class="icon-btn" data-f="more" data-awake="5" aria-label="${w('more')}">+</button></div></div>
        <fieldset class="sl-qual"><legend class="h3">${w('quality')}</legend><div class="chips">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="chip" data-f="q${n}" data-q="${n}" aria-pressed="${log.quality === n}">${w(`q${n}`)}</button>`).join('')}</div></fieldset>
        <button type="button" class="btn go" data-f="save" data-save ${same ? 'disabled' : ''}>${same ? `${icons.check}${w('saved')}` : w(old ? 'update' : 'save')}</button>`;
    }
    if (focus) box.querySelector(`[data-f="${focus}"]`)?.focus({ preventScroll: true });
  }

  // ---------- what the log says ----------
  const lastNights = () => nights(book.list('sleep'), today, 7);
  function paintNote() {
    const list = lastNights(), note = recoveryNote(list), on = book.today.constraints.sleptBadly;
    q('.sl-note').innerHTML = `<h2 class="h2">${w(`n_${note.code}_h`)}</h2><p class="muted">${on ? w('tired_on') : w(`n_${note.code}`)}</p>
      <div class="line">${on ? `<button type="button" class="btn small" data-tired="off">${w('tired_off')}</button>` : `<button type="button" class="btn ${note.lighten ? 'fill' : ''}" data-tired="on">${w('tired')}</button>`}${note.code === 'unlogged' && mode !== 'log' ? `<button type="button" class="link" data-tolog>${w('logit')}</button>` : ''}</div>`;
  }

  function paintWeek(animate = false) {
    const list = lastNights(), known = list.filter((n) => n.known), c = consistency(list);
    // Clock times are laid on one line from noon to noon, so a night never breaks at midnight.
    const lay = (bed, long) => { const a = toMin(bed) < 720 ? toMin(bed) + 1440 : toMin(bed); return [a, a + long]; };
    const planned = lay(plan.bed, span(plan.bed, plan.wake)), all = [planned, ...known.map((n) => lay(n.bed, n.inBed))];
    const lo = Math.floor((Math.min(...all.map((a) => a[0])) - 30) / 60) * 60, hi = Math.ceil((Math.max(...all.map((a) => a[1])) + 30) / 60) * 60;
    const top = 26, H = 176, y = (m) => +(top + ((m - lo) / (hi - lo)) * H).toFixed(1), step = Math.max(60, Math.ceil((hi - lo) / 240) * 60);
    const grid = []; for (let m = lo; m <= hi; m += step) grid.push(`<line class="grid" x1="34" x2="336" y1="${y(m)}" y2="${y(m)}"/><text class="axis" x="0" y="${y(m) + 3.5}">${toHm(m).slice(0, 5)}</text>`);
    const col = 302 / 7;
    const bars = list.map((n, i) => {
      const x = 34 + i * col + col / 2, name = day(asDate(n.day), { weekday: 'short' });
      const label = `<text class="day${i === 6 ? ' now' : ''}" x="${x}" y="${top + H + 18}">${esc(name)}</text>`;
      if (!n.known) return `<g><rect class="gap" x="${x - 12}" y="${top}" width="24" height="${H}" rx="12"/><text class="q" x="${x}" y="${top + H / 2 + 5}">?</text>${label}</g>`;
      const [a, b] = lay(n.bed, n.inBed), h = y(b) - y(a);
      return `<g><rect class="bar" x="${x - 12}" y="${y(a)}" width="24" height="${h.toFixed(1)}" rx="${Math.min(12, h / 2)}"/><text class="val" x="${x}" y="${y(a) - 7}">${(n.inBed / 60).toFixed(n.inBed % 60 ? 1 : 0)}${w('h')}</text>${label}</g>`;
    }).join('');
    const words7 = list.map((n) => `<li><b>${esc(day(asDate(n.day), { weekday: 'long', day: 'numeric', month: 'short' }))}</b> <span class="muted nums">${n.known ? [w('night', { a: n.bed, b: n.wake, d: dur(n.inBed) }), n.asleep != null ? w('asleep', { t: dur(n.asleep) }) : w('noawake'), n.quality ? w('qual', { q: w(`q${n.quality}`) }) : ''].filter(Boolean).join(', ') : w('unknown')}</span></li>`).join('');
    const open = q('.sl-week details')?.open;
    q('.sl-week').innerHTML = `<h2 class="h2">${w('week')}</h2>
      <div class="panel sl-chart"><svg viewBox="0 0 336 ${top + H + 26}" role="img" aria-label="${esc(known.length ? `${w('week')}. ${w('dashed')}` : w('none'))}">
        <rect class="plan" x="34" width="302" y="${y(planned[0])}" height="${(y(planned[1]) - y(planned[0])).toFixed(1)}" rx="6"/>${grid.join('')}<g class="bars">${bars}</g></svg>
        <p class="tiny muted">${known.length ? `${w('bars')} ${w('dashed')}` : w('none')}</p><p class="tiny faint">${w('plan_band')}</p>
        <details ${open ? 'open' : ''}><summary>${w('each')}</summary><ul>${words7}</ul></details></div>
      <div class="sl-cons"><h3 class="h3">${w('cons')}</h3>${c.need ? `<p class="muted">${c.need === 1 ? w('cons_need1') : w('cons_need', { n: c.need })}</p>` : `<p>${w('cons_bed', { t: c.bed.usual, m: c.bed.spread })}</p><p>${w('cons_wake', { t: c.wake.usual, m: c.wake.spread })}</p><p class="tiny muted">${w('cons_from', { n: c.n })}</p>`}</div>`;
    if (animate) for (const [i, el] of [...root.querySelectorAll('.sl-chart .bar')].entries()) play(el, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1 }], { ...spring('soft'), delay: 180 + i * M.dur.stagger });
  }

  // ---------- wind-down ----------
  function paintWind() {
    q('.sl-wind').innerHTML = `<h2 class="h2">${w('wind')}</h2>
      <ol class="sl-steps"><li>${w('w1')}</li><li>${w('w2')}</li><li>${w('w3')}</li></ol>
      <div class="sl-breath" hidden><div class="ring" aria-hidden="true"><i></i></div><p class="h2" role="status"></p><p class="tiny muted">${w('br_note')}</p></div>
      <button type="button" class="btn" data-breathe>${w('breathe')}</button>`;
  }
  function stopBreath(text) {
    clearTimeout(breathTimer); breathTimer = 0;
    const box = q('.sl-breath'), btn = q('[data-breathe]');
    if (!box) return;
    btn.textContent = w('breathe');
    if (text) box.querySelector('[role=status]').textContent = text; else box.hidden = true;
  }
  function breathe() {
    if (breathTimer) return stopBreath();
    const box = q('.sl-breath'), ball = box.querySelector('i'), say = box.querySelector('[role=status]');
    box.hidden = false; q('[data-breathe]').textContent = w('stop');
    box.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
    let half = 0;
    const turn = () => {
      if (half === 12) return stopBreath(w('br_done'));
      const inhale = half % 2 === 0, ms = inhale ? 4000 : 6000;
      say.textContent = w(inhale ? 'in' : 'out');
      play(ball, [{ transform: `scale(${inhale ? 0.45 : 1})` }, { transform: `scale(${inhale ? 1 : 0.45})` }], { duration: ms, easing: M.ease.both, fill: 'forwards' });
      half++; breathTimer = setTimeout(turn, ms);
    };
    turn();
  }

  // ---------- reminders ----------
  const times = () => ({ winddown: windDownAt(book.profile.bed, book.today.constraints.sleptBadly), bed: book.profile.bed });
  function paintRem() {
    const s = settings(), t = times(), focus = q('.sl-rem').contains(document.activeElement) ? document.activeElement.dataset.f : null;
    const sw = (key, label) => `<label class="switch"><span>${label}</span><input type="checkbox" role="switch" data-f="${key}" data-rem="${key}" ${s[key] ? 'checked' : ''}></label>`;
    q('.sl-rem').innerHTML = `<h2 class="h2">${w('rem')}</h2>
      <div>${sw('winddown', w('r_wd', { t: t.winddown }))}${sw('bed', w('r_bed', { t: t.bed }))}${sw('sound', w('r_sound'))}</div>
      <p class="sl-state ${anyOn(s) ? 'on' : ''}" role="status">${w(anyOn(s) ? 'r_on' : 'r_off')}</p>
      <div class="line"><button type="button" class="btn small" data-f="test" data-test>${w('test')}</button></div>
      ${soundNote ? `<p class="tiny muted" role="status">${soundNote}</p>` : ''}
      <hr class="rule">
      <button type="button" class="btn wide" data-f="cal" data-cal>${w('cal')}</button>
      <p class="tiny muted">${w('cal_note')}</p>${calNote ? `<p class="tiny jade" role="status">${calNote}</p>` : ''}
      <p class="sl-clock">${w('clock', { t: book.profile.wake })}</p>
      <p class="tiny faint">${w('general')}</p>`;
    if (focus) q(`.sl-rem [data-f="${focus}"]`)?.focus({ preventScroll: true });
  }
  function download() {
    const t = times(), url = URL.createObjectURL(new Blob([calendarFile([{ id: 'winddown', at: t.winddown, title: w('ev_wd') }, { id: 'bed', at: t.bed, title: w('ev_bed') }])], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'wefit-sleep.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    calNote = w('cal_done'); paintRem();
  }

  const paintAll = () => { paintDial(); paintMode(); paintNote(); paintWeek(); paintRem(); };

  // ---------- changes ----------
  function set(next) {
    if (mode === 'plan') plan = next; else { log = { ...log, ...next }; dirty = true; }
    paintDial();
  }
  /** The plan is saved when the person lets go, not on every step of the way. */
  function commit() {
    if (mode !== 'plan') return paintMode();
    const before = { bed: book.profile.bed, wake: book.profile.wake }, next = { ...plan };
    if (before.bed === next.bed && before.wake === next.wake) return;
    book.setProfile(next);
    toast(w('planned', { a: next.bed, b: next.wake }), { run: () => book.setProfile(before) });
  }
  function save() {
    const data = { bed: log.bed, wake: log.wake, awakeMin: log.awakeMin, quality: log.quality }, old = saved();
    dirty = false;
    let undo;
    if (old) { const e = book.correct(old.id, data); undo = () => { book.remove(e.id); book.restoreEntry(old.id); }; }
    else { const e = book.add('sleep', data); undo = () => book.remove(e.id); }
    toast(w('saved_t'), { run: () => { dirty = false; undo(); } });
    play(q('.sl-arcs'), [{ opacity: 0.35 }, { opacity: 1 }], { channel: 'saved', duration: M.dur.slow });
  }
  function setMode(next) {
    if (next === mode) return;
    mode = next; paintDial(); paintMode(); paintNote();
    play(q('.sl-arcs'), [{ opacity: 0, transform: 'rotate(-24deg)' }, { opacity: 1, transform: 'none' }], spring('soft'));
    play(q('.sl-mid'), [{ opacity: 0, transform: 'translate(-50%, -50%) scale(.92)' }, { opacity: 1, transform: 'translate(-50%, -50%)' }], spring('snappy'));
    play(q('.sl-mode'), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }]);
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.mode) setMode(b.dataset.mode);
    else if (b.hasAttribute('data-tolog')) { setMode('log'); dial.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }); }
    else if (b.dataset.awake) {
      const next = log.awakeMin == null ? (b.dataset.awake > 0 ? 5 : 0) : log.awakeMin + +b.dataset.awake;
      log.awakeMin = next < 0 ? null : Math.min(next, span(log.bed, log.wake)); dirty = true; paintDial(); paintMode();
    } else if (b.dataset.q) { log.quality = log.quality === +b.dataset.q ? null : +b.dataset.q; dirty = true; paintMode(); }
    else if (b.hasAttribute('data-save')) save();
    else if (b.dataset.tired === 'on') { const token = book.setToday(patchFor([{ type: 'slept_badly' }], book.today).patch, 'slept_badly'); toast(w('tired_t'), { run: () => book.undoToday(token) }); }
    else if (b.dataset.tired === 'off') book.setToday({ constraints: { sleptBadly: false } }, 'slept_ok');
    else if (b.hasAttribute('data-breathe')) breathe();
    else if (b.hasAttribute('data-test')) chime().then((ok) => { soundNote = w(ok ? 'heard' : 'nosound'); paintRem(); });
    else if (b.hasAttribute('data-cal')) download();
  });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.t) {
      const next = { ...now(), [t.dataset.t]: t.value };
      if (!isTime(t.value) || !span(next.bed, next.wake)) return paintDial();
      set({ bed: next.bed, wake: next.wake }); commit();
    } else if (t.dataset.rem) {
      choose({ [t.dataset.rem]: t.checked });
      resume();
      if (t.dataset.rem === 'sound' && t.checked) chime().then((ok) => { soundNote = w(ok ? 'heard' : 'nosound'); paintRem(); });
      paintRem();
    }
  });

  // Drag a knob around the dial, or step it with the arrow keys.
  dial.addEventListener('pointerdown', (e) => {
    const k = e.target.closest('.sl-knob');
    if (!k) return;
    e.preventDefault(); k.focus({ preventScroll: true });
    k.setPointerCapture(e.pointerId); held = k.dataset.h; dial.classList.add('dragging');
  });
  dial.addEventListener('pointermove', (e) => {
    if (!held) return;
    const r = dial.getBoundingClientRect(), v = now(), next = moveEnd(v, held, minutesAt(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2));
    if (next.bed !== v.bed || next.wake !== v.wake) set({ bed: next.bed, wake: next.wake });
  });
  const drop = () => { if (!held) return; held = null; dial.classList.remove('dragging'); commit(); };
  dial.addEventListener('pointerup', drop); dial.addEventListener('pointercancel', drop); dial.addEventListener('lostpointercapture', drop);
  dial.addEventListener('keydown', (e) => {
    const k = e.target.closest('.sl-knob'), by = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 30, PageDown: -30 }[e.key];
    if (!k || !by) return;
    e.preventDefault();
    const v = now(), next = moveEnd(v, k.dataset.h, toMin(v[k.dataset.h]) + by);
    set({ bed: next.bed, wake: next.wake });
    clearTimeout(keyTimer); keyTimer = setTimeout(() => { keyTimer = 0; commit(); }, 700);
  });

  const off = book.on((what) => {
    if (held) return;
    if (what !== 'today') plan = { bed: book.profile.bed, wake: book.profile.wake };
    if (['sleep', 'correct', 'remove', 'restore', 'reload', 'wipe'].includes(what) && !dirty) log = fromBook();
    paintAll(); resume();
  });

  paintDial(); paintMode(); paintNote(); paintWeek(true); paintWind(); paintRem();
  resume();
  play(q('.sl-arcs'), [{ opacity: 0, transform: 'rotate(-70deg)' }, { opacity: 1, transform: 'none' }], { ...spring('soft'), delay: 60 });
  for (const [i, k] of [...root.querySelectorAll('.sl-knob')].entries()) play(k, [{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], { ...spring('bouncy'), delay: 260 + i * 90 });
  const unreveal = reveal(root);

  return () => {
    off(); unreveal(); clearTimeout(breathTimer);
    if (keyTimer) { clearTimeout(keyTimer); if (mode === 'plan') book.setProfile(plan); }
  };
}
