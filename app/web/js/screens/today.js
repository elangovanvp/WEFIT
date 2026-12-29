// Today, the first screen: what is next, why, and the rest of the day on one thread. A tap on "what changed"
// re-plans only what is still ahead, the rows slide to their new places, and one tap puts it back.
import { begin, getPack, go, keep, me, nextOpening, okRecently, strong, url } from '../app.js';
import { $, LANGS, app, calm, canFeel, day, esc, link, screen } from '../ui.js';
import { setUi, t, ui } from '../text.js';
import { MOVES, dayOf, daysSince, week } from '../store.js';
import { standing } from '../plan.js';
import { Figure } from '../figure.js';
import { book, dayKey } from '../daybook.js';
import { callRope, shoutCard } from '../call-card.js';
import { portraitSVG } from '../three/companion-portrait.js';
import { diffPlan, patchFor, planDay, toHm, toMin } from '../planner.js';
import { count, flip, play, reveal, spring, still, tilt } from '../fx.js';
import { buddy, icons, openSheet, toast } from '../shell.js';
import { said, words } from '../words.js';

const w = words({
  en: {
    morning: 'Good morning', noon: 'Good afternoon', evening: 'Good evening', night: 'Still up', hey: 'Hey, {name}! Ready for today?',
    next: 'Next', now: 'Now', allDone: 'Your day is set', allDoneP: 'Nothing is waiting. Rest well.',
    wake: 'Wake up', breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', train: 'Training', recover: 'Easy day', water: 'Water', winddown: 'Wind down', sleep: 'Sleep',
    min: '{n} min', ml: '{n} ml today', ofml: '{n} of {g} ml', recoverP: 'A short walk or a stretch is enough.', windP: 'Screens down, lights low.', wakeP: 'The day starts.', sleepP: 'Alarm for {t} is not set by WEFIT. Set it in your Clock app.',
    done: 'Done', skipped: 'Skipped', missed: 'Not logged', thread: 'Your day', changed: 'What changed today?', tell: 'Tell Tara what changed', nobody: 'No meal fits your food choices here. Add one yourself.',
    ten: 'I only have 10 minutes', nogear: 'No equipment', gym: 'Gym is closed', slept: 'I slept badly', sore: 'I am sore', food: 'Food is not available', later: 'Training later',
    planned: 'Plan updated. Your logged entries are unchanged.', same: 'Nothing ahead needed to change.', back: 'Put back.', updated: 'Updated', show: 'Show',
    r_gym: 'No gym today', r_nogear: 'No equipment', r_sleep: 'Lighter after a bad night', r_sore: 'Lighter while you are sore', r_time: 'Fits your time', r_base: 'Fits your time, gear and level',
    open: 'Open session', ate: 'Ate this', edit: 'Change food', add: 'Add {n} ml', toSleep: 'Sleep and alarm', skip: 'Skip today', unskip: 'Bring back', move: 'One hour later', log: 'Log food',
    which: 'What can you not get today?', whichP: 'Tara will pick something else for the meals still ahead.', none: 'No planned food to swap right now.',
    logged: '{meal} logged.', watered: '{n} ml added.',
    options: 'Workout options', chant: 'Calls in',
    meet: 'Meet your coach', meetP: 'Two minutes of questions, and your plan fits your time, food and body.', meetGo: 'Set up my plan', skipMeet: 'Later',
    week: 'This week', more: 'More', upWorkout: 'Your training is at {t}: {n} moves in {m} minutes.', upMeal: '{meal} at {t}. Tap when you have eaten.', upWater: 'You have logged {n} ml of water today.', upSleep: 'Wind down at {t}. A calm end to the day.', upDone: 'You trained today. Nice work.',
  },
  hi: {
    morning: 'सुप्रभात', noon: 'नमस्ते', evening: 'शुभ संध्या', night: 'अभी जाग रहे हैं', hey: 'अरे {name}! आज के लिए तैयार?',
    next: 'अगला', now: 'अभी', allDone: 'आज का दिन पूरा', allDoneP: 'कुछ बाकी नहीं। आराम से सोएँ।',
    wake: 'जागना', breakfast: 'नाश्ता', lunch: 'दोपहर का खाना', dinner: 'रात का खाना', train: 'कसरत', recover: 'हल्का दिन', water: 'पानी', winddown: 'सोने की तैयारी', sleep: 'नींद',
    min: '{n} मिनट', ml: 'आज {n} ml', ofml: '{g} में से {n} ml', recoverP: 'थोड़ा टहलना या स्ट्रेच काफ़ी है।', windP: 'स्क्रीन नीचे, रोशनी धीमी।', wakeP: 'दिन शुरू।', sleepP: '{t} का अलार्म WEFIT ने नहीं लगाया है। अपने घड़ी ऐप में लगाएँ।',
    done: 'हो गया', skipped: 'छोड़ा', missed: 'दर्ज नहीं', thread: 'आपका दिन', changed: 'आज क्या बदला?', tell: 'तारा को बताएँ क्या बदला', nobody: 'आपकी पसंद में यहाँ कोई खाना नहीं मिला। खुद जोड़ें।',
    ten: 'सिर्फ़ 10 मिनट हैं', nogear: 'कोई सामान नहीं', gym: 'जिम बंद है', slept: 'नींद खराब रही', sore: 'बदन दुख रहा है', food: 'खाना नहीं मिल रहा', later: 'कसरत बाद में',
    planned: 'योजना बदल गई। दर्ज की हुई बातें वैसी ही हैं।', same: 'आगे कुछ बदलने की ज़रूरत नहीं थी।', back: 'पहले जैसा कर दिया।', updated: 'बदला गया', show: 'दिखाएँ',
    r_gym: 'आज जिम नहीं', r_nogear: 'बिना सामान', r_sleep: 'खराब रात के बाद हल्का', r_sore: 'दर्द है, इसलिए हल्का', r_time: 'आपके समय में', r_base: 'आपके समय, सामान और स्तर के हिसाब से',
    open: 'कसरत खोलें', ate: 'यही खाया', edit: 'खाना बदलें', add: '{n} ml जोड़ें', toSleep: 'नींद और अलार्म', skip: 'आज छोड़ें', unskip: 'वापस लाएँ', move: 'एक घंटा बाद', log: 'खाना दर्ज करें',
    which: 'आज क्या नहीं मिल रहा?', whichP: 'तारा आगे के खाने के लिए कुछ और चुनेगी।', none: 'अभी बदलने के लिए कोई तय खाना नहीं है।',
    logged: '{meal} दर्ज हुआ।', watered: '{n} ml जुड़ा।',
    options: 'कसरत के विकल्प', chant: 'पुकार',
    meet: 'अपनी कोच से मिलें', meetP: 'दो मिनट के सवाल, और योजना आपके समय, खाने और शरीर के हिसाब से।', meetGo: 'मेरी योजना बनाएँ', skipMeet: 'बाद में',
    week: 'इस हफ़्ते', more: 'और', upWorkout: 'आपकी कसरत {t} पर है: {m} मिनट में {n} अभ्यास।', upMeal: '{t} पर {meal}। खा लें तो टैप करें।', upWater: 'आज आपने {n} ml पानी दर्ज किया है।', upSleep: '{t} पर सोने की तैयारी। दिन का शांत अंत।', upDone: 'आज कसरत हो गई। बढ़िया।',
  },
  ta: {
    morning: 'காலை வணக்கம்', noon: 'மதிய வணக்கம்', evening: 'மாலை வணக்கம்', night: 'இன்னும் விழித்திருக்கிறீர்களா', hey: 'ஹேய் {name}! இன்றைக்குத் தயாரா?',
    next: 'அடுத்து', now: 'இப்போது', allDone: 'இன்றைய நாள் முடிந்தது', allDoneP: 'எதுவும் பாக்கி இல்லை. நன்றாக ஓய்வெடுங்கள்.',
    wake: 'எழுதல்', breakfast: 'காலை உணவு', lunch: 'மதிய உணவு', dinner: 'இரவு உணவு', train: 'பயிற்சி', recover: 'லேசான நாள்', water: 'தண்ணீர்', winddown: 'தூக்கத்துக்குத் தயாராதல்', sleep: 'தூக்கம்',
    min: '{n} நிமிடம்', ml: 'இன்று {n} ml', ofml: '{g} இல் {n} ml', recoverP: 'சிறு நடை அல்லது நீட்சி போதும்.', windP: 'திரையை வைத்து, விளக்கைக் குறையுங்கள்.', wakeP: 'நாள் தொடங்குகிறது.', sleepP: '{t} அலாரத்தை WEFIT வைக்கவில்லை. உங்கள் கடிகார ஆப்பில் வையுங்கள்.',
    done: 'முடிந்தது', skipped: 'தவிர்த்தது', missed: 'பதியவில்லை', thread: 'உங்கள் நாள்', changed: 'இன்று என்ன மாறியது?', tell: 'என்ன மாறியது என்று தாராவிடம் சொல்லுங்கள்', nobody: 'உங்கள் விருப்பத்துக்கு ஏற்ற உணவு இங்கு இல்லை. நீங்களே சேருங்கள்.',
    ten: '10 நிமிடம்தான் உள்ளது', nogear: 'கருவிகள் இல்லை', gym: 'ஜிம் மூடியுள்ளது', slept: 'சரியாகத் தூங்கவில்லை', sore: 'உடல் வலிக்கிறது', food: 'உணவு கிடைக்கவில்லை', later: 'பயிற்சி பிறகு',
    planned: 'திட்டம் மாறியது. பதிந்தவை அப்படியே உள்ளன.', same: 'இனி எதையும் மாற்றத் தேவையில்லை.', back: 'பழையபடி ஆக்கப்பட்டது.', updated: 'மாற்றப்பட்டது', show: 'காட்டு',
    r_gym: 'இன்று ஜிம் இல்லை', r_nogear: 'கருவி இல்லாமல்', r_sleep: 'தூக்கம் குறைவு, அதனால் லேசாக', r_sore: 'வலி உள்ளதால் லேசாக', r_time: 'உங்கள் நேரத்துக்குள்', r_base: 'உங்கள் நேரம், கருவி, நிலைக்கு ஏற்ப',
    open: 'பயிற்சியைத் திற', ate: 'இதைச் சாப்பிட்டேன்', edit: 'உணவை மாற்று', add: '{n} ml சேர்', toSleep: 'தூக்கமும் அலாரமும்', skip: 'இன்று தவிர்', unskip: 'திரும்பச் சேர்', move: 'ஒரு மணி நேரம் பிறகு', log: 'உணவைப் பதி',
    which: 'இன்று எது கிடைக்கவில்லை?', whichP: 'மீதமுள்ள உணவுகளுக்கு தாரா வேறு தேர்வு செய்வாள்.', none: 'இப்போது மாற்ற திட்டமிட்ட உணவு இல்லை.',
    logged: '{meal} பதிவானது.', watered: '{n} ml சேர்ந்தது.',
    options: 'பயிற்சி விருப்பங்கள்', chant: 'அழைப்பு',
    meet: 'உங்கள் பயிற்சியாளரைச் சந்தியுங்கள்', meetP: 'இரண்டு நிமிடக் கேள்விகள். திட்டம் உங்கள் நேரம், உணவு, உடலுக்கு ஏற்ப அமையும்.', meetGo: 'என் திட்டத்தை அமை', skipMeet: 'பிறகு',
    week: 'இந்த வாரம்', more: 'மேலும்', upWorkout: '{t} மணிக்கு பயிற்சி: {m} நிமிடத்தில் {n} அசைவுகள்.', upMeal: '{t} மணிக்கு {meal}. சாப்பிட்டதும் தட்டுங்கள்.', upWater: 'இன்று {n} ml தண்ணீர் பதிந்துள்ளீர்கள்.', upSleep: '{t} மணிக்கு தூக்கத் தயாரிப்பு. அமைதியான முடிவு.', upDone: 'இன்று பயிற்சி செய்தீர்கள். அருமை.',
  },
});

const SEEN = 'wefit.seenPlan';
let exercises = [], foods = [];

/** Exercise and food names come from their own files. The day still works if one of them cannot load. */
const data = Promise.all([
  import('../data/exercises.js').then((m) => { exercises = m.EXERCISES; }).catch(() => {}),
  import('../data/foods.js').then((m) => { foods = m.FOODS; }).catch(() => {}),
]);

const workoutsToday = () => me.sessions.filter((s) => s.day === dayOf() && !s.demo);
/** Pain reported anywhere today rests the training, until you say nothing hurts. */
const inputs = () => (me.hurt === dayOf() ? { ...book.today, skipped: [...book.today.skipped, 'train'] } : book.today);
const plan = () => planDay({ profile: book.profile, today: inputs(), events: book.list(null, dayKey()), workouts: workoutsToday(), library: exercises, foods });
const foodName = (id) => said(foods.find((f) => f.id === id)?.name) ?? id;
const exName = (id) => said(exercises.find((e) => e.id === id)?.name) ?? id;
const clock = (hm) => new Date(`2026-01-01T${hm}`).toLocaleTimeString({ en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN' }[ui()], { hour: 'numeric', minute: '2-digit' });

function detail(it) {
  if (it.kind === 'meal') return it.foods.length ? it.foods.map(foodName).join(', ') : w('nobody');
  if (it.kind === 'train') return [w('min', { n: it.mins }), ...it.session.items.slice(0, 3).map((x) => exName(x.id))].join(' · ');
  if (it.kind === 'water') return it.goal ? w('ofml', { n: it.ml, g: it.goal }) : w('ml', { n: it.ml });
  if (it.kind === 'recover') return w('recoverP');
  if (it.kind === 'winddown') return w('windP');
  if (it.kind === 'sleep') return w('sleepP', { t: clock(it.wake) });
  return w('wakeP');
}
const reasonsOf = (it) => (it.why?.length ? it.why.map((r) => w(`r_${r}`)) : [w('r_base')]);

/** The thing to do now, or the first one still ahead. */
const upNext = (p) => p.items.find((i) => i.status === 'now' && i.kind !== 'wake') ?? p.items.find((i) => ['next', 'later'].includes(i.status) && i.kind !== 'wake' && i.kind !== 'water') ?? null;

/** The day as an arc from waking to sleeping, with everything on it and the sun where the clock is. */
function arc(p) {
  const a = toMin(book.profile.wake), b0 = toMin(book.profile.bed), b = b0 <= a ? b0 + 1440 : b0, now = new Date().getHours() * 60 + new Date().getMinutes();
  const at = (m) => Math.min(1, Math.max(0, ((m < a && m + 1440 <= b + 60 ? m + 1440 : m) - a) / (b - a)));
  const point = (k) => ({ x: 20 + 320 * k, y: 92 - Math.sin(Math.PI * k) * 66 });
  const path = Array.from({ length: 41 }, (_, i) => { const q = point(i / 40); return `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`; }).join('');
  const sun = point(at(now)), k = at(now);
  return `<svg class="arc" viewBox="0 0 360 108" role="img" aria-label="${esc(w('thread'))}: ${p.items.filter((i) => i.status === 'done').length} / ${p.items.length}">
    <path class="arc-track" d="${path}" pathLength="1"/>
    <path class="arc-past" d="${path}" pathLength="1" style="stroke-dasharray:${k.toFixed(3)} 1"/>
    ${p.items.filter((i) => !['wake', 'water'].includes(i.kind)).map((i) => { const q = point(at(toMin(i.at))); return `<circle class="dot ${i.status}" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${i.kind === 'train' ? 7 : 4.5}"/>`; }).join('')}
    <circle class="sun-halo" cx="${sun.x.toFixed(1)}" cy="${sun.y.toFixed(1)}" r="13"/><circle class="sun" cx="${sun.x.toFixed(1)}" cy="${sun.y.toFixed(1)}" r="7"/>
    <text x="20" y="106">${esc(clock(book.profile.wake))}</text><text x="340" y="106" text-anchor="end">${esc(clock(book.profile.bed))}</text></svg>`;
}

function acts(it, main = false) {
  const b = (act, label, kind = '') => `<button class="btn ${main ? '' : 'small'} ${kind}" data-act="${act}" data-item="${it.id}">${esc(label)}</button>`;
  const later = it.status !== 'done' && ['meal', 'train'].includes(it.kind) ? b('later', w('move'), 'quiet') : '';
  const skip = it.status === 'skipped' ? b('restore', w('unskip'), 'ghost') : it.status !== 'done' && ['meal', 'train', 'recover'].includes(it.kind) ? b('skip', w('skip'), 'quiet') : '';
  if (it.kind === 'meal') return `${it.logged || !it.foods.length ? '' : b('ate', w('ate'), 'fill')}<button class="btn ${main ? '' : 'small'}" data-go="food">${esc(it.foods.length && !it.logged ? w('edit') : w('log'))}</button>${later}${skip}`;
  if (it.kind === 'train') return `<button class="btn ${main ? '' : 'small'} ${it.done ? '' : 'fill'}" data-go="train">${esc(w('open'))}</button>${later}${skip}`;
  if (it.kind === 'water') return b('water', w('add', { n: book.profile.cup }), 'fill');
  if (it.kind === 'sleep' || it.kind === 'winddown') return `<button class="btn ${main ? '' : 'small'}" data-go="sleep">${esc(w('toSleep'))}</button>`;
  return skip;
}

function hero(p) {
  const it = upNext(p);
  return `<section class="panel raised hero" data-tilt data-key="hero">${arc(p)}${it ? `<div class="hero-text"><p class="when"><span class="tag ${it.status === 'now' ? 'jade' : ''}">${w(it.status === 'now' ? 'now' : 'next')}</span><b class="nums">${esc(clock(it.at))}</b></p>
      <h2 class="h2">${w(it.kind === 'meal' ? it.id : it.kind)}</h2><p class="muted">${esc(detail(it))}</p>
      ${it.kind === 'train' ? `<p class="tiny jade">${esc(reasonsOf(it).join(' · '))}</p>` : ''}</div><div class="line">${acts(it, true)}</div>`
    : `<div class="hero-text"><h2 class="h2">${w('allDone')}</h2><p class="muted">${w('allDoneP')}</p></div>`}</section>`;
}

function rows(p, open) {
  return p.items.map((it) => `<li class="knot ${it.status}" data-key="${it.id}">
    <button class="row-head" aria-expanded="${open === it.id}" data-open="${it.id}">
      <span class="when nums">${esc(clock(it.at))}</span><i class="tie" aria-hidden="true">${it.status === 'done' ? icons.check : ''}</i>
      <span class="what"><b>${w(it.kind === 'meal' ? it.id : it.kind)}</b><span class="muted tiny">${esc(detail(it))}</span></span>
      ${['done', 'skipped', 'missed'].includes(it.status) ? `<span class="tag ${it.status === 'done' ? 'jade' : ''}">${w(it.status)}</span>` : ''}
    </button>
    <div class="row-more" ${open === it.id ? '' : 'hidden'}>${it.kind === 'train' ? `<p class="tiny jade">${esc(reasonsOf(it).join(' · '))}</p>` : ''}<div class="line">${acts(it)}</div></div></li>`).join('');
}

export function mount({ error = '' } = {}) {
  if (me.move === 'split' && !strong()) me.move = 'squat';
  const hour = new Date().getHours(), greet = w(hour < 4 || hour >= 22 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'noon' : 'evening');
  const name = book.profile.name || 'Chief', wk = week(book.onboarded ? { ...me, goal: book.profile.days.length } : me), { open: opening } = nextOpening();
  let current = plan(), openRow = null, gone = false;
  const today = new Date();

  screen(`<div class="screen wide home today">
    <header class="full top"><div class="topline"><p class="date muted">${esc(day(today, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
      <div class="line tools"><button class="icon-btn" data-go="settings" aria-label="${t('settings')}">${icons.gear}</button></div></div>
      <h1 class="display"><span class="hello">${esc(greet)},</span> <span class="name">${esc(name)}</span></h1>
      ${book.prefs.nudges ? `<p class="say" id="say">${book.prefs.companion === 'off' ? '' : `<span class="say-face" aria-hidden="true">${portraitSVG()}</span>`}<span class="say-text" role="status"></span></p>` : ''}</header>

      ${error ? `<div class="full panel err-panel"><p class="err" role="alert">${esc(error)}</p>${error === t('mic_no') && canFeel() ? `<button class="btn wide" id="hushgo">${t('no_mic')}</button><p class="tiny muted">${t('no_mic_s')}</p>` : ''}</div>` : ''}
      ${book.onboarded || sessionStorage.getItem('wefit.later') ? '' : `<section class="full panel meet" data-reveal id="meet"><h2 class="h3">${w('meet')}</h2><p class="muted tiny">${w('meetP')}</p><div class="line"><button class="btn fill small" data-go="onboard">${w('meetGo')}</button><button class="btn quiet small" id="later">${w('skipMeet')}</button></div></section>`}

    <div class="full lead">
      <div id="hero">${hero(current)}</div>
      ${shoutCard({ lang: me.lang, name: LANGS[me.lang], top: `<div class="langs" role="radiogroup" aria-label="${w('chant')}">${Object.entries(LANGS).map(([k, v]) => `<label lang="${k}"><input type="radio" name="lang" value="${k}" ${k === me.lang ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>`,
        low: `${opening.stay ? '' : '<button class="btn call-go" data-go="start" id="start"></button>'}<button class="btn call-demo" data-go="demo">${icons.play.replace('<svg', '<svg width="18" height="18"')}${t('demo')}</button><p class="call-why" id="whyopen"></p>` })}
    </div>

    <div class="cols">

      <section class="section" data-reveal><h2 class="h3">${w('changed')}</h2>
        <div class="chips">${['ten', 'slept', 'nogear', 'gym', 'sore', 'food', 'later'].map((k) => `<button class="chip" data-change="${k}">${w(k)}</button>`).join('')}</div>
        <button class="tell" data-go="talk"><span class="lilac">${icons.mic}</span><span>${w('tell')}</span></button></section>

      <section class="section" data-reveal><div class="line apart"><h2 class="h3">${w('thread')}</h2><span class="weekdots" role="img" aria-label="${esc(t('week_n', { a: wk.done, b: wk.goal }))}">${Array.from({ length: wk.goal }, (_, i) => `<i class="${i < wk.done ? 'on' : ''}"></i>`).join('')}</span></div>
        <ol class="thread" id="thread">${rows(current, openRow)}</ol></section>
    </div>

    <div class="cols">
      <section class="panel voice" data-reveal data-tilt>
        <h2 class="h3">${w('options')}</h2>
        <fieldset><legend class="sr">${t('move_l')}</legend><div class="moves">${MOVES.filter((m) => m !== 'split' || strong()).map((m) => `<label><input type="radio" name="move" value="${m}" ${m === me.move ? 'checked' : ''}><span class="fig" data-fig="${m}"></span><span>${t(m)}</span></label>`).join('')}</div></fieldset>
        <div class="stack tight">${standing(me.plan) ? `<p id="plan"><b>${esc(t(`plan_${standing(me.plan)}`, { day: day(`${me.plan.day}T12:00`), cue: t(`moment.${me.plan.cue}`) }))}</b></p>` : ''}
          ${opening.why === 'hurt-today' ? `<button class="btn wide" id="nohurt">${t('no_hurt')}</button>` : me.sessions.length && daysSince(me.sessions.at(-1).day) < 5 && !['pain', 'again'].includes(opening.why) ? `<div class="legs" role="group" aria-labelledby="legsq"><span id="legsq">${t('legs_q')}</span>${['fresh', 'stiff', 'sore'].map((k) => `<button class="chip" data-legs="${k}" aria-pressed="${me.sessions.at(-1).legsOn === dayOf() && me.sessions.at(-1).legs === k}">${t(`legs.${k}`)}</button>`).join('')}</div>` : ''}
          ${okRecently() && !opening.stay ? `<p class="tiny muted">${t('today')}</p>` : ''}</div>
        <p class="tiny muted">${t('demo_s')}</p>
        <label class="switch"><span><b>${t('quiet')}</b><br><span class="tiny muted">${t('quiet_s')}</span></span><input type="checkbox" id="quiet" ${me.quiet ? 'checked' : ''}></label>
        ${me.sessions.length ? `<div class="line apart tiny"><b>${wk.done >= wk.goal ? t('goal_met') : t('week_n', { a: wk.done, b: wk.goal })}</b>${wk.rest ? `<span class="muted">${t('rest_used')}</span>` : wk.done < wk.goal ? `<button class="link" id="pass">${t('rest_pass')}</button>` : ''}</div>` : ''}
      </section>
      <section class="section" data-reveal><h2 class="h3">${w('more')}</h2>
        <nav class="chips">${['rope', 'breath', 'crew'].map((x) => `<button class="chip" data-go="${x}">${t(x)}</button>`).join('')}<button class="chip" data-go="settings">${t('settings')}</button></nav>
        <div class="phone" id="phone" hidden></div>
        <p class="tiny muted" id="sarvam"></p><p class="tiny faint">${t('note')}</p></section>
    </div></div>`);

  const root = $('.today');
  const paintStart = (o) => { if ($('#start')) $('#start').textContent = `${t('start', { sets: o.sets, n: o.reps })} ${t(`start_l.${me.move}`)}`; $('#whyopen').textContent = t(`open.${o.why}`); };
  paintStart(opening);
  const figs = Object.fromEntries([...root.querySelectorAll('[data-fig]')].map((el) => [el.dataset.fig, new Figure(el, el.dataset.fig)]));
  figs[me.move].play(calm());
  const offReveal = reveal(root), offTilt = tilt(root), offCall = callRope(root, wk.done);
  if (!still()) play(root.querySelector('.arc-past'), [{ strokeDasharray: '0 1' }, { strokeDasharray: root.querySelector('.arc-past').style.strokeDasharray }], { duration: 1100, delay: 200 });

  /** Draws the day again. Rows slide from where they were; the ones that changed glow once. */
  const redraw = (next, marked = []) => {
    current = next;
    flip(root, () => { $('#hero', root).innerHTML = hero(next); $('#thread', root).innerHTML = rows(next, openRow); }, { selector: '.thread > [data-key]' });
    for (const id of marked) play(root.querySelector(`.thread [data-key="${id}"] .row-head`), [{ backgroundColor: 'var(--jade-wash)', boxShadow: '0 0 0 1px var(--jade)' }, { backgroundColor: 'var(--jade-wash)', boxShadow: '0 0 0 1px var(--jade)', offset: 0.6 }, { backgroundColor: 'transparent', boxShadow: '0 0 0 1px transparent' }], { channel: 'mark', duration: 2200 });
    try { sessionStorage.setItem(SEEN, JSON.stringify(next)); } catch { /* private mode */ }
  };

  const change = (actions) => {
    const before = plan(), { patch } = patchFor(actions, book.today), token = book.setToday(patch, 'today'), after = plan(), diff = diffPlan(before, after);
    redraw(after, diff.map((d) => d.id));
    toast(w(diff.length ? 'planned' : 'same'), { run: () => { const was = plan(); book.undoToday(token); const back = plan(); redraw(back, diffPlan(was, back).map((d) => d.id)); toast(w('back'), { ms: 2500 }); }, ms: 8000 });
    buddy.mood('think', { ms: 1200 });
  };

  const pickMissing = () => {
    const ids = [...new Set(current.items.filter((i) => i.kind === 'meal' && !i.logged && i.status !== 'skipped').flatMap((i) => i.foods))];
    const sheet = openSheet(`<h2 class="h2">${w('which')}</h2><p class="muted tiny">${w(ids.length ? 'whichP' : 'none')}</p><div class="chips">${ids.map((id) => `<button class="chip" data-gone="${id}">${esc(foodName(id))}</button>`).join('')}</div>`, { label: w('which') });
    sheet.body.onclick = (e) => { const id = e.target.closest('[data-gone]')?.dataset.gone; if (!id) return; sheet.close(); change([{ type: 'food_unavailable', food: foods.find((f) => f.id === id)?.name.en ?? id }]); };
  };

  const act = (what, id) => {
    const it = current.items.find((i) => i.id === id);
    if (!it) return;
    if (what === 'later') return change([{ type: 'move', item: id, to: toHm(Math.max(toMin(it.at), new Date().getHours() * 60 + new Date().getMinutes()) + 60) }]);
    if (what === 'skip' || what === 'restore') return change([{ type: what, item: id }]);
    if (what === 'water') {
      const e = book.add('water', { ml: book.profile.cup });
      redraw(plan(), ['water']);
      return toast(w('watered', { n: book.profile.cup }), { run: () => { book.remove(e.id); redraw(plan(), ['water']); } });
    }
    if (what === 'ate') {
      const items = it.foods.map((food) => ({ food, grams: ((f) => (f ? f.serving.g * (f.usual ?? 1) : 100))(foods.find((f) => f.id === food)) }));
      const sum = (k) => { const v = items.map((x) => { const n = foods.find((f) => f.id === x.food)?.per100[k]; return n == null ? null : n * x.grams / 100; }); return v.includes(null) ? null : Math.round(v.reduce((s, n) => s + n, 0)); };
      const e = book.add('meal', { slot: id, items, kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat'), fibre: sum('fibre'), via: 'plan' });
      redraw(plan(), [id]);
      buddy.mood('celebrate', { ms: 1400 });
      return toast(w('logged', { meal: w(id) }), { run: () => { book.remove(e.id); redraw(plan(), [id]); } });
    }
  };

  root.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-change]')?.dataset.change;
    if (chip) {
      if (chip === 'food') return pickMissing();
      if (chip === 'later') { const it = current.items.find((i) => i.kind === 'train'); return it ? act('later', it.id) : toast(w('same')); }
      return change([{ ten: { type: 'short_session', minutes: 10 }, nogear: { type: 'no_equipment' }, gym: { type: 'gym_closed' }, slept: { type: 'slept_badly' }, sore: { type: 'sore' } }[chip]]);
    }
    const does = e.target.closest('[data-act]');
    if (does) return act(does.dataset.act, does.dataset.item);
    const head = e.target.closest('[data-open]');
    if (head) {
      openRow = openRow === head.dataset.open ? null : head.dataset.open;
      flip(root, () => { for (const row of root.querySelectorAll('.thread > li')) { const on = row.dataset.key === openRow; row.querySelector('.row-head').setAttribute('aria-expanded', on); row.querySelector('.row-more').hidden = !on; } }, { selector: '.thread > [data-key]' });
      if (openRow) play(head.nextElementSibling, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], spring('snappy'));
    }
    if (e.target.closest('#later')) { sessionStorage.setItem('wefit.later', '1'); flip(root, () => $('#meet', root).remove(), { selector: '.thread > [data-key]' }); }
  });

  app.onchange = ({ target }) => {
    if (target.name === 'lang') { me.lang = target.value; if (me.ui !== 'en') { me.ui = me.lang; setUi(me.ui); } keep(); Promise.resolve(go('home', { back: true })).then(() => $(`[name=lang][value=${me.lang}]`)?.focus()); }
    if (target.name === 'move') { figs[me.move].stop(); me.move = target.value; figs[me.move].play(calm()); keep(); paintStart(nextOpening().open); }
    if (target.id === 'quiet') { me.quiet = target.checked; keep(); }
  };
  for (const x of root.querySelectorAll('[data-legs]')) x.onclick = () => { // one tap, and it stays with the workout that caused it
    const last = me.sessions.at(-1), v = x.getAttribute('aria-pressed') === 'true' ? null : x.dataset.legs;
    Object.assign(last, { legs: v, legsOn: v && dayOf() }); me.sore = v === 'sore' ? dayOf() : null; keep(); paintStart(nextOpening().open);
    for (const y of root.querySelectorAll('[data-legs]')) y.setAttribute('aria-pressed', y.dataset.legs === v);
  };
  if ($('#nohurt')) $('#nohurt').onclick = () => { for (const s of me.sessions) if (s.ended === 'pain' && s.day === dayOf()) s.ended = 'stopped'; me.hurt = me.okOn = null; keep(); go('home', { back: true }); }; // the health questions come again
  if ($('#hushgo')) $('#hushgo').onclick = () => { me.quiet = true; keep(); begin({}); };
  if ($('#pass')) $('#pass').onclick = () => { me.restPass = dayOf(); keep(); go('home', { back: true }); };

  fetch('api/health').then((r) => r.json()).catch(() => null).then((h) => { const p = $('#sarvam'); if (p) p.textContent = t(h?.live ? 'sarvam_on' : 'sarvam_off'); }); // configuration only, not a live speech check
  if (matchMedia('(min-width: 900px)').matches && (location.protocol === 'https:' || url.has('qr'))) { // a phone cannot open "localhost"
    import('../qr.js').then(({ qrSvg }) => { const el = $('#phone'); if (el) { el.innerHTML = `${qrSvg(link(`?lang=${me.lang}`))}<p><b>${t('phone_h')}</b><br>${t('phone_p')}</p>`; el.hidden = false; } }).catch(() => {});
  }
  getPack(me.lang).catch(() => {});

  // Once the names have arrived: draw again, and if the plan moved while you were away, show it moving.
  data.then(async () => {
    if (gone) return;
    let seen = null;
    try { seen = JSON.parse(sessionStorage.getItem(SEEN)); } catch { /* none */ }
    const next = plan(), moved = seen?.day === next.day ? diffPlan(seen, next).map((d) => d.id) : [];
    if (moved.length && !still()) { $('#thread', root).innerHTML = rows(seen, openRow); redraw(next, moved); } else redraw(next);
    const changed = next.items.filter((i) => moved.includes(i.id));
    if (changed.length) toast(`${w('updated')}: ${changed.slice(0, 2).map((i) => `${w(i.kind)}, ${clock(i.at)}`).join(' · ')}`, { action: w('show'), ms: 7000, run: () => {
      const row = root.querySelector(`.thread [data-key="${changed[0].id}"]`);
      row?.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' });
      if (!still()) play(row?.querySelector('.row-head'), [{ backgroundColor: 'var(--jade-wash)' }, { backgroundColor: 'transparent' }], { channel: 'mark', duration: 2200, delay: 350 });
    } });
    await buddy.ready();
    if (!gone) greet1(next);
  });

  let timer = 0;
  function greet1(p) {
    const up = upNext(p), line = workoutsToday().length ? w('upDone')
      : !up ? w('allDoneP') : up.kind === 'recover' ? `${w('recover')}, ${clock(up.at)}` : up.kind === 'train' ? w('upWorkout', { t: clock(up.at), n: up.session.items.length, m: up.mins })
        : up.kind === 'meal' ? w('upMeal', { t: clock(up.at), meal: w(up.id) }) : up.kind === 'water' ? w('upWater', { n: up.ml }) : w('upSleep', { t: clock(p.items.find((i) => i.id === 'winddown')?.at ?? book.profile.bed) });
    const box = $('#say .say-text', root);
    if (!box) return;
    const tell = (text) => { box.textContent = text; if (!still()) play(box, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], spring('snappy')); };
    if (sessionStorage.getItem('wefit.greeted')) return tell(line);
    sessionStorage.setItem('wefit.greeted', '1');
    tell(w('hey', { name }));
    buddy.hail(w('hey', { name }));
    timer = setTimeout(() => tell(line), 4200);
  }
  // The clock moves on: what is next changes with it.
  const tick = setInterval(() => { const next = plan(); if (diffPlan(current, next).length || upNext(next)?.id !== upNext(current)?.id) redraw(next); }, 60000);

  return () => { gone = true; clearTimeout(timer); clearInterval(tick); offReveal(); offTilt(); offCall(); buddy.quiet(); for (const f of Object.values(figs)) f.stop(); };
}
