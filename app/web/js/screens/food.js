// Food: today's plate, what you ate, water, and your usual meals. Every picture is drawn by WEFIT, every
// number is "about", and nothing is logged until you say so. A photo leaves the phone only on "Agree".
import { $, day, esc, screen } from '../ui.js';
import { ui } from '../text.js';
import { book, dayKey } from '../daybook.js';
import { celebrate, count, flip, play, reveal, spring, still } from '../fx.js';
import { buddy, icons, openSheet, toast } from '../shell.js';
import { said, words } from '../words.js';
import { patchFor, suggestMeal } from '../planner.js';
import { FOODS, byFood } from '../data/foods.js';
import { NUTRIENTS, SLOTS, alternatives, approx, blocked, dayTotal, limit, maxOf, mealData, portion, rounded, search, servings, signature, slotAt, stepOf, total, usualGrams } from '../nutrition.js';
import { hydrate, imgTag, layout, thaliTag } from '../dishes.js';

const w = words({
  en: {
    title: 'Food', photo: 'Photo', breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner', meals: 'Meal', with: '{a} with {b}',
    hide: 'Hide calorie numbers', show: 'Show calorie numbers', planned: 'A suggestion, not logged', logged: 'Logged', about: 'about {n}', atleast: 'at least {n}',
    kcal: '{n} kcal', protein: 'Protein', carbs: 'Carbs', fat: 'Fat', fibre: 'Fibre', gprotein: '{n} g protein', g: '{n} g',
    ate: 'Ate it as planned', change: 'Change portions', gone: 'Not available', edit: 'Edit this meal', more: 'Add something else', ortry: 'Or have', offtoday: 'Off today', bring: 'Bring {x} back',
    which: 'Which one can’t you get?', swapped: '{a} is off today. {b} takes its place.', removedOnly: '{a} is off today.', picked: '{b} instead of {a}.',
    nothing: 'Nothing here fits your diet and allergies today. Search for what you have.',
    snap: 'Photograph my plate', snapSub: 'You see the picture before anything is sent', find: 'Search dishes',
    today: 'Eaten today', none: 'Nothing logged yet. The plate above is only a suggestion.', bar: 'Weight of each today: protein {p} g, carbs {c} g, fat {f} g, fibre {i} g',
    fav: 'Keep {x} in your usuals', unfav: 'Remove {x} from your usuals', remove: 'Remove {x}', removed: '{x} removed', change1: 'Change {x}',
    water: 'Water', ml: '{n} ml', litres: '{n} L', cups: '{n} cups', cup1: '1 cup', add: 'Add {n} ml', undoWater: 'Undo', goalAsk: 'Set a daily goal if you like', goal: 'Goal {n} L', nogoal: 'No goal', jug: 'This jug holds {n} L', glass: 'Water jug: {n} ml today', reached: 'You reached your water goal.',
    usual: 'Have it again', usualNone: 'Meals you log or star wait here, ready in one tap.', again: 'Add', addAgain: 'Add {x} to {s}', addedTo: 'Added to {s}',
    your: 'Your {s}', close: 'Close', save: 'Save to {s}', saveEdit: 'Save changes', saved: '{s} saved', empty: 'Add a dish to start this plate.', addDish: 'Add a dish', done: 'Done adding',
    searchPh: 'Idli, dal, chawal, தயிர்…', noHit: 'Nothing by that name yet. Try the closest dish.', hidden: '{n} dishes are hidden by your diet and allergies.', less: 'Less {x}', plus: 'More {x}', weight: 'Weight of {x} in grams', swap: 'Swap', swapFor: 'Swap {x} for something close',
    has: 'Has {x}, which you listed as an allergy.', notdiet: 'Not part of your food choices.', ateIt: 'I did eat this, count it', notlist: 'Not in our list, so it is not counted.', choose: 'Choose the closest dish', chooseFor: 'Choosing a dish for “{x}”',
    consentH: 'Send this picture to Sarvam AI?', consentP: 'It is sent only if you tap Agree, to suggest which dishes are on the plate. Location and camera details are removed first.', agree: 'Agree and send', nosend: 'Don’t send. I’ll pick the dishes', looking: 'Looking at your plate…', cancel: 'Cancel',
    seen: 'Suggested from your photo. Check every dish and portion.', allergen: 'A photo cannot show every ingredient, so it cannot rule out allergens.',
    off: 'You are offline, so nothing was recognised. Pick what you ate. These are your own choices.', nokey: 'Recognition is not available right now, so nothing was recognised. Pick what you ate. These are your own choices.', refused: 'Not sent. Pick what you ate. These are your own choices.', empty503: 'No dish was recognised. Pick what you ate. These are your own choices.', badphoto: 'That file could not be opened as a picture.', yourphoto: 'Your photo of the plate',
    d_dairy: 'dairy', d_gluten: 'gluten', d_peanut: 'peanut', d_nut: 'nuts', d_soy: 'soy', d_egg: 'egg', d_fish: 'fish',
    honest: 'Figures are typical values for home recipes, not lab checked. Your cooking may differ. General wellness only, not medical advice.',
  },
  hi: {
    title: 'खाना', photo: 'फ़ोटो', breakfast: 'नाश्ता', lunch: 'दोपहर', snack: 'शाम', dinner: 'रात', meals: 'भोजन', with: '{a}, साथ में {b}',
    hide: 'कैलोरी के अंक छिपाएँ', show: 'कैलोरी के अंक दिखाएँ', planned: 'सुझाव है, दर्ज नहीं हुआ', logged: 'दर्ज है', about: 'लगभग {n}', atleast: 'कम से कम {n}',
    kcal: '{n} kcal', protein: 'प्रोटीन', carbs: 'कार्ब', fat: 'फ़ैट', fibre: 'रेशा', gprotein: '{n} ग्राम प्रोटीन', g: '{n} ग्राम',
    ate: 'यही खाया', change: 'मात्रा बदलें', gone: 'उपलब्ध नहीं', edit: 'यह भोजन बदलें', more: 'और कुछ जोड़ें', ortry: 'या यह लें', offtoday: 'आज नहीं है', bring: '{x} वापस लाएँ',
    which: 'क्या नहीं मिल रहा?', swapped: 'आज {a} नहीं है। उसकी जगह {b}।', removedOnly: 'आज {a} नहीं है।', picked: '{a} की जगह {b}।',
    nothing: 'आपके खान पान और एलर्जी के हिसाब से यहाँ कुछ नहीं बचा। जो है, उसे खोजें।',
    snap: 'थाली की फ़ोटो लें', snapSub: 'कुछ भेजने से पहले आप फ़ोटो देखेंगे', find: 'व्यंजन खोजें',
    today: 'आज क्या खाया', none: 'अभी कुछ दर्ज नहीं। ऊपर की थाली सिर्फ़ सुझाव है।', bar: 'आज का वज़न: प्रोटीन {p} ग्राम, कार्ब {c} ग्राम, फ़ैट {f} ग्राम, रेशा {i} ग्राम',
    fav: '{x} को पसंदीदा में रखें', unfav: '{x} को पसंदीदा से हटाएँ', remove: '{x} हटाएँ', removed: '{x} हटा दिया', change1: '{x} बदलें',
    water: 'पानी', ml: '{n} ml', litres: '{n} L', cups: '{n} कप', cup1: '1 कप', add: '{n} ml जोड़ें', undoWater: 'वापस लें', goalAsk: 'चाहें तो रोज़ का लक्ष्य रखें', goal: 'लक्ष्य {n} L', nogoal: 'कोई लक्ष्य नहीं', jug: 'इस जग में {n} L आता है', glass: 'पानी का जग: आज {n} ml', reached: 'पानी का लक्ष्य पूरा हुआ।',
    usual: 'फिर से लें', usualNone: 'दर्ज या पसंद किए भोजन यहाँ रहेंगे, एक टैप में तैयार।', again: 'जोड़ें', addAgain: '{x} को {s} में जोड़ें', addedTo: '{s} में जोड़ा',
    your: 'आपका {s}', close: 'बंद करें', save: '{s} में सहेजें', saveEdit: 'बदलाव सहेजें', saved: '{s} सहेजा गया', empty: 'थाली शुरू करने के लिए कोई व्यंजन जोड़ें।', addDish: 'व्यंजन जोड़ें', done: 'जोड़ना हो गया',
    searchPh: 'इडली, दाल, chawal, தயிர்…', noHit: 'इस नाम से कुछ नहीं मिला। सबसे मिलता जुलता चुनें।', hidden: 'आपके खान पान और एलर्जी के कारण {n} व्यंजन छिपे हैं।', less: '{x} कम करें', plus: '{x} बढ़ाएँ', weight: '{x} का वज़न ग्राम में', swap: 'बदलें', swapFor: '{x} की जगह मिलता जुलता लें',
    has: 'इसमें {x} है, जिससे आपको एलर्जी बताई गई है।', notdiet: 'आपकी खान पान पसंद में नहीं है।', ateIt: 'मैंने यह खाया, गिनें', notlist: 'हमारी सूची में नहीं, इसलिए गिना नहीं गया।', choose: 'सबसे मिलता व्यंजन चुनें', chooseFor: '“{x}” के लिए व्यंजन चुनें',
    consentH: 'यह फ़ोटो Sarvam AI को भेजें?', consentP: 'आप “हाँ, भेजें” दबाएँगे तभी भेजी जाएगी, ताकि थाली के व्यंजन सुझाए जा सकें। जगह और कैमरे की जानकारी पहले हटा दी जाती है।', agree: 'हाँ, भेजें', nosend: 'मत भेजें, मैं खुद चुनूँगा', looking: 'आपकी थाली देख रहे हैं…', cancel: 'रद्द करें',
    seen: 'फ़ोटो से सुझाव। हर व्यंजन और मात्रा जाँचें।', allergen: 'फ़ोटो में हर सामग्री नहीं दिखती, इसलिए एलर्जी की चीज़ न होने का भरोसा नहीं दे सकती।',
    off: 'आप ऑफ़लाइन हैं, इसलिए कुछ पहचाना नहीं गया। जो खाया वह चुनें। ये आपकी अपनी पसंद हैं।', nokey: 'पहचान अभी उपलब्ध नहीं, इसलिए कुछ पहचाना नहीं गया। जो खाया वह चुनें। ये आपकी अपनी पसंद हैं।', refused: 'फ़ोटो नहीं भेजी। जो खाया वह चुनें। ये आपकी अपनी पसंद हैं।', empty503: 'कोई व्यंजन पहचाना नहीं गया। जो खाया वह चुनें। ये आपकी अपनी पसंद हैं।', badphoto: 'यह फ़ाइल फ़ोटो की तरह नहीं खुली।', yourphoto: 'आपकी थाली की फ़ोटो',
    d_dairy: 'दूध से बनी चीज़', d_gluten: 'ग्लूटन', d_peanut: 'मूंगफली', d_nut: 'मेवे', d_soy: 'सोया', d_egg: 'अंडा', d_fish: 'मछली',
    honest: 'ये घर के खाने के सामान्य आँकड़े हैं, लैब में जाँचे नहीं। आपका खाना अलग हो सकता है। सिर्फ़ सामान्य सेहत के लिए, डॉक्टरी सलाह नहीं।',
  },
  ta: {
    title: 'உணவு', photo: 'படம்', breakfast: 'காலை', lunch: 'மதியம்', snack: 'மாலை', dinner: 'இரவு', meals: 'உணவு', with: '{a}, உடன் {b}',
    hide: 'கலோரி எண்களை மறை', show: 'கலோரி எண்களைக் காட்டு', planned: 'பரிந்துரை மட்டும், பதிவாகவில்லை', logged: 'பதிவானது', about: 'சுமார் {n}', atleast: 'குறைந்தது {n}',
    kcal: '{n} kcal', protein: 'புரதம்', carbs: 'கார்ப்', fat: 'கொழுப்பு', fibre: 'நார்ச்சத்து', gprotein: '{n} கி புரதம்', g: '{n} கி',
    ate: 'இதையே சாப்பிட்டேன்', change: 'அளவை மாற்று', gone: 'கிடைக்கவில்லை', edit: 'இந்த உணவை மாற்று', more: 'வேறு ஏதாவது சேர்', ortry: 'அல்லது இது', offtoday: 'இன்று இல்லை', bring: '{x} திரும்பச் சேர்',
    which: 'எது கிடைக்கவில்லை?', swapped: 'இன்று {a} இல்லை. அதற்குப் பதில் {b}.', removedOnly: 'இன்று {a} இல்லை.', picked: '{a} பதிலாக {b}.',
    nothing: 'உங்கள் உணவு முறைக்கும் ஒவ்வாமைக்கும் இங்கு எதுவும் பொருந்தவில்லை. உங்களிடம் உள்ளதைத் தேடுங்கள்.',
    snap: 'தட்டைப் படம் எடு', snapSub: 'அனுப்பும் முன் படத்தை நீங்கள் பார்ப்பீர்கள்', find: 'உணவுகளைத் தேடு',
    today: 'இன்று சாப்பிட்டது', none: 'இன்னும் எதுவும் பதிவாகவில்லை. மேலே உள்ள தட்டு ஒரு பரிந்துரை மட்டும்.', bar: 'இன்றைய எடை: புரதம் {p} கி, கார்ப் {c} கி, கொழுப்பு {f} கி, நார்ச்சத்து {i} கி',
    fav: '{x} விருப்பத்தில் வை', unfav: '{x} விருப்பத்திலிருந்து எடு', remove: '{x} நீக்கு', removed: '{x} நீக்கப்பட்டது', change1: '{x} மாற்று',
    water: 'தண்ணீர்', ml: '{n} ml', litres: '{n} L', cups: '{n} கப்', cup1: '1 கப்', add: '{n} ml சேர்', undoWater: 'மீட்டெடு', goalAsk: 'விரும்பினால் தினசரி இலக்கு வையுங்கள்', goal: 'இலக்கு {n} L', nogoal: 'இலக்கு வேண்டாம்', jug: 'இந்தக் கூஜாவில் {n} L பிடிக்கும்', glass: 'தண்ணீர் கூஜா: இன்று {n} ml', reached: 'தண்ணீர் இலக்கை அடைந்தீர்கள்.',
    usual: 'மீண்டும் சாப்பிட', usualNone: 'பதிவு செய்த அல்லது விரும்பிய உணவுகள் இங்கே ஒரே தொடுதலில் கிடைக்கும்.', again: 'சேர்', addAgain: '{x} {s} உணவில் சேர்', addedTo: '{s} உணவில் சேர்ந்தது',
    your: 'உங்கள் {s} உணவு', close: 'மூடு', save: '{s} உணவாகச் சேமி', saveEdit: 'மாற்றங்களைச் சேமி', saved: '{s} உணவு சேமிக்கப்பட்டது', empty: 'தட்டைத் தொடங்க ஒரு உணவைச் சேர்க்கவும்.', addDish: 'உணவு சேர்', done: 'சேர்த்து முடிந்தது',
    searchPh: 'இட்லி, பருப்பு, dahi, पोहा…', noHit: 'அந்தப் பெயரில் எதுவும் இல்லை. நெருக்கமான உணவைத் தேர்வு செய்யுங்கள்.', hidden: 'உங்கள் உணவு முறை, ஒவ்வாமை காரணமாக {n} உணவுகள் மறைக்கப்பட்டன.', less: '{x} குறை', plus: '{x} கூட்டு', weight: '{x} எடை கிராமில்', swap: 'மாற்று', swapFor: '{x} பதிலாக ஒத்த உணவு',
    has: 'இதில் {x} உள்ளது, அது உங்கள் ஒவ்வாமைப் பட்டியலில் உள்ளது.', notdiet: 'உங்கள் உணவுத் தேர்வில் இல்லை.', ateIt: 'இதைச் சாப்பிட்டேன், கணக்கில் சேர்', notlist: 'எங்கள் பட்டியலில் இல்லை, அதனால் கணக்கில் இல்லை.', choose: 'நெருக்கமான உணவைத் தேர்வு செய்', chooseFor: '“{x}” க்கு ஒரு உணவைத் தேர்வு செய்யுங்கள்',
    consentH: 'இந்தப் படத்தை Sarvam AI க்கு அனுப்பவா?', consentP: 'நீங்கள் “ஒப்புக்கொள்” தொட்டால் மட்டுமே அனுப்பப்படும், தட்டில் உள்ள உணவுகளைப் பரிந்துரைக்க. இடம், கேமரா விவரங்கள் முதலில் நீக்கப்படும்.', agree: 'ஒப்புக்கொண்டு அனுப்பு', nosend: 'அனுப்ப வேண்டாம், நானே தேர்வு செய்கிறேன்', looking: 'உங்கள் தட்டைப் பார்க்கிறோம்…', cancel: 'ரத்து',
    seen: 'படத்திலிருந்து பரிந்துரை. ஒவ்வொரு உணவையும் அளவையும் சரிபார்க்கவும்.', allergen: 'படத்தில் எல்லாப் பொருட்களும் தெரியாது, அதனால் ஒவ்வாமைப் பொருள் இல்லை என்று உறுதி செய்ய முடியாது.',
    off: 'நீங்கள் ஆஃப்லைனில் உள்ளீர்கள், அதனால் எதுவும் அடையாளம் காணப்படவில்லை. சாப்பிட்டதைத் தேர்வு செய்யுங்கள். இவை உங்கள் சொந்தத் தேர்வுகள்.', nokey: 'அடையாளம் காணும் வசதி இப்போது இல்லை, அதனால் எதுவும் அடையாளம் காணப்படவில்லை. சாப்பிட்டதைத் தேர்வு செய்யுங்கள். இவை உங்கள் சொந்தத் தேர்வுகள்.', refused: 'படம் அனுப்பப்படவில்லை. சாப்பிட்டதைத் தேர்வு செய்யுங்கள். இவை உங்கள் சொந்தத் தேர்வுகள்.', empty503: 'எந்த உணவும் அடையாளம் காணப்படவில்லை. சாப்பிட்டதைத் தேர்வு செய்யுங்கள். இவை உங்கள் சொந்தத் தேர்வுகள்.', badphoto: 'அந்தக் கோப்பைப் படமாகத் திறக்க முடியவில்லை.', yourphoto: 'உங்கள் தட்டின் படம்',
    d_dairy: 'பால் பொருள்', d_gluten: 'க்ளூட்டன்', d_peanut: 'நிலக்கடலை', d_nut: 'கொட்டைகள்', d_soy: 'சோயா', d_egg: 'முட்டை', d_fish: 'மீன்',
    honest: 'இவை வீட்டுச் சமையலுக்கான பொதுவான மதிப்புகள், ஆய்வகத்தில் சோதிக்கப்பட்டவை அல்ல. உங்கள் சமையல் வேறுபடலாம். பொது நலத்துக்காக மட்டும், மருத்துவ ஆலோசனை அல்ல.',
  },
});

// ---------- small shared pieces ----------
const eye = (open) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>${open ? '' : '<path d="M4 20 20 4"/>'}</svg>`;
const cross = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
// Other screens may mark a dish unavailable by its English name rather than its id.
const resolve = (u) => byFood(u) ?? FOODS.find((f) => f.name.en.toLowerCase() === String(u).toLowerCase()) ?? null;
const offIds = () => (book.today.constraints.unavailable ?? []).map((u) => resolve(u)?.id ?? u);
const nameOf = (id) => (resolve(id) ? said(resolve(id).name) : id);
const listName = (ids) => ids.map(nameOf).join(', ');
const hidden = () => Boolean(book.profile.hideCalories);
/** "about 220 kcal · about 9 g protein", or protein alone when calorie numbers are hidden. */
function rough(t, { energy = true } = {}) {
  const bits = [];
  if (energy && !hidden() && Number.isFinite(t.kcal)) bits.push(w('about', { n: w('kcal', { n: approx(t.kcal, 'kcal') }) }));
  if (Number.isFinite(t.protein)) bits.push(w('about', { n: w('gprotein', { n: approx(t.protein) }) }));
  return bits.join(' · ');
}
/** A saved meal that lacks a total is worked out again from its dishes, so a card never shows an empty figure. */
function totalsOf(meal) {
  if (!meal.items?.length || NUTRIENTS.every((k) => Number.isFinite(meal[k]))) return meal;
  const again = rounded(total(meal.items, byFood));
  return { ...meal, ...Object.fromEntries(NUTRIENTS.map((k) => [k, Number.isFinite(meal[k]) ? meal[k] : again[k]])) };
}
const household = (food, grams) => `${servings(grams, food.serving.g)} × ${said(food.serving.unit)} · ${w('g', { n: Math.round(grams) })}`;
const slotName = (s) => w(s);
const todayMeals = () => book.list('meal', dayKey());
/** Foods a person may be shown at all: allergies and diet are never negotiable. */
const safe = (f) => { const b = blocked(f, book.profile); return !b || b.why === 'dislike'; };

/** A thali with dishes on it. `setPlate` moves, drops in and lifts off dishes. */
const plateHTML = (cls = '') => `<div class="fd-thali ${cls}" aria-hidden="true">${thaliTag()}</div>`;
const HOT = new Set(['tiffin', 'grain', 'dal', 'soup', 'legume', 'protein', 'veg', 'porridge', 'bread']);
function setPlate(plate, ids) {
  if (!plate) return;
  const shown = ids.filter(byFood).slice(0, 5), places = layout(shown.length);
  const old = new Map([...plate.querySelectorAll('.fd-dish:not([data-leaving])')].map((el) => [el.dataset.id, el]));
  const first = !plate.dataset.set; plate.dataset.set = '1';
  for (const [id, el] of old) {
    if (shown.includes(id)) continue;
    el.dataset.leaving = '1';
    play(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate(-34%, -26%) rotate(-12deg) scale(.82)' }], { duration: 420, fill: 'forwards' }).then(() => el.remove());
    if (still()) el.remove();
  }
  shown.forEach((id, i) => {
    const at = places[i];
    let el = old.get(id);
    const was = el?.getBoundingClientRect();
    if (!el) {
      el = document.createElement('div');
      el.className = 'fd-dish'; el.dataset.id = id;
      el.innerHTML = imgTag(id, 'bare');
      plate.append(el);
    }
    Object.assign(el.style, { left: `${at.left}%`, top: `${at.top}%`, width: `${at.width}%`, zIndex: at.depth });
    const steam = el.querySelector('.fd-steam');
    if (i === 0 && HOT.has(byFood(id).group)) { if (!steam) el.insertAdjacentHTML('beforeend', '<svg class="fd-steam" viewBox="0 0 60 60"><path d="M18 52c-9-10 8-16 0-28s2-14 1-18"/><path d="M32 55c-9-12 9-18 0-31s3-15 1-20"/><path d="M45 50c-8-9 7-14 0-24s2-12 1-16"/></svg>'); } else steam?.remove();
    if (was) {
      const is = el.getBoundingClientRect(), k = is.width ? was.width / is.width : 1;
      // A repaint that moves nothing must not cut short a dish that is still landing.
      if (Math.abs(was.left - is.left) + Math.abs(was.top - is.top) > 1 || Math.abs(k - 1) > 0.01) play(el, [{ transformOrigin: '0 0', transform: `translate(${was.left - is.left}px, ${was.top - is.top}px) scale(${k})` }, { transformOrigin: '0 0', transform: 'none' }], spring('soft'));
    } else {
      play(el, [{ opacity: 0, transform: 'translateY(-42%) scale(1.12) rotate(5deg)' }, { opacity: 1, transform: 'none' }], { ...spring('bouncy'), delay: (first ? 120 : 160) + i * 90 });
    }
  });
  hydrate(plate, (img) => play(img, [{ opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1 }], { channel: 'show', duration: 420 }));
}

// ---------- today's suggestion ----------
const picked = new Map(); // a dish the person chose instead, for this day and meal
/** The same suggestions the day plan shows: breakfast, then lunch and dinner without repeating. */
function suggestions(constraints = book.today.constraints) {
  const { profile, today } = book, dayNumber = Math.floor(Date.parse(today.day) / 864e5) || 0;
  const pool = FOODS.filter((f) => blocked(f, profile)?.why !== 'allergy');
  const out = {}, used = [];
  for (const slot of ['breakfast', 'lunch', 'dinner', 'snack']) {
    const logged = todayMeals().filter((e) => e.data.slot === slot);
    const off = (constraints.unavailable ?? []).map((u) => resolve(u)?.id ?? u);
    let ids = suggestMeal(pool, slot, { profile, constraints, dayNumber, skip: used });
    const mine = picked.get(`${today.day}|${slot}`)?.filter((id) => byFood(id) && safe(byFood(id)) && !off.includes(id));
    if (mine?.length) ids = mine;
    used.push(...(logged.length ? logged.flatMap((e) => (e.data.items ?? []).map((i) => i.food)) : ids));
    out[slot] = ids;
  }
  return out;
}
const plannedItems = (ids) => ids.map((id) => ({ food: id, grams: usualGrams(byFood(id)) }));

// ---------- the plate in the hand ----------
/** The big plate leans as the page scrolls past it, follows a finger or the mouse, and settles back. */
function lean(stage) {
  if (still()) return () => {};
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let frame = 0, x = 0, y = 0, held = null;
  const paint = () => {
    frame = 0;
    const box = stage.getBoundingClientRect(), past = 0.42 - (box.top + box.height / 2) / innerHeight;
    stage.style.setProperty('--rx', `${(clamp(past * 24, -3, 13) + y).toFixed(2)}deg`);
    stage.style.setProperty('--ry', `${x.toFixed(2)}deg`);
  };
  const ask = () => { frame ||= requestAnimationFrame(paint); };
  const rest = () => { held = null; x = 0; y = 0; stage.classList.remove('held'); ask(); };
  const down = (e) => { held = { x: e.clientX, y: e.clientY }; stage.classList.add('held'); stage.setPointerCapture?.(e.pointerId); };
  const move = (e) => {
    if (held) { x = clamp((e.clientX - held.x) / 9, -16, 16); y = clamp((held.y - e.clientY) / 14, -8, 8); }
    else if (e.pointerType === 'mouse') { const b = stage.getBoundingClientRect(); x = ((e.clientX - b.left) / b.width - 0.5) * 10; y = (0.5 - (e.clientY - b.top) / b.height) * 8; }
    else return;
    ask();
  };
  const on = { pointerdown: down, pointermove: move, pointerup: rest, pointercancel: rest, pointerleave: rest };
  for (const [type, fn] of Object.entries(on)) stage.addEventListener(type, fn);
  addEventListener('scroll', ask, { passive: true });
  paint();
  return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); for (const [type, fn] of Object.entries(on)) stage.removeEventListener(type, fn); };
}

// ---------- photo ----------
/** Down to 1024 px and re-encoded on a canvas, which leaves the camera's hidden details behind. */
const MOST = 780_000; // characters: the server takes a picture of 600 KB, and a very busy one can be bigger at first
async function shrink(file) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    const url = URL.createObjectURL(file);
    try { src = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); } finally { URL.revokeObjectURL(url); }
  }
  const c = document.createElement('canvas'), g = c.getContext('2d');
  let out = '';
  for (const [side, quality] of [[1024, 0.82], [1024, 0.65], [896, 0.6], [768, 0.55], [640, 0.5]]) {
    const k = Math.min(1, side / Math.max(src.width, src.height));
    c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k));
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    out = c.toDataURL('image/jpeg', quality);
    if (out.length <= MOST) break;
  }
  src.close?.();
  return out;
}

// ---------- the screen ----------
export function mount({ param } = {}) {
  let slot = SLOTS.includes(param) ? param : slotAt(new Date(), book.profile);
  let sheet = null, sheetTidy = null, sending = null, note = null, last = { kcal: 0, protein: 0 }, shownWater = null, served = '', alive = true;

  screen(`<div class="screen wide fd">
    <header class="topline full">
      <div><h1 class="display">${w('title')}</h1><p class="muted">${esc(day(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }))}</p></div>
      <div class="line fd-top"><button type="button" class="fd-shutter" data-act="photo" aria-label="${w('snap')}">${icons.camera}<span aria-hidden="true">${w('photo')}</span></button><button type="button" class="icon-btn" data-act="hide"></button></div>
    </header>
    <div class="cols">
      <section class="fd-hero" data-reveal aria-labelledby="fd-hero-h">
        <div class="seg fd-slots" role="group" aria-label="${w('meals')}">${SLOTS.map((s) => `<button type="button" data-slot="${s}">${slotName(s)}</button>`).join('')}</div>
        <div class="fd-stage">${plateHTML('fd-big')}</div>
        <div class="fd-plan"></div>
      </section>
      <section class="fd-capture" data-reveal>
        <button type="button" class="fd-snap" data-act="photo"><span class="fd-lens">${icons.camera}</span><span><strong>${w('snap')}</strong><span class="tiny">${w('snapSub')}</span></span></button>
        <button type="button" class="btn wide" data-act="find">${icons.plus}<span>${w('find')}</span></button>
        <input type="file" accept="image/*" capture="environment" id="fd-file" hidden>
      </section>
      <section class="section fd-again" data-reveal></section>
    </div>
    <div class="cols">
      <section class="section fd-today" data-reveal></section>
      <section class="panel fd-water" data-reveal></section>
      <p class="tiny faint">${w('honest')}</p>
    </div>
    <p class="fd-say" role="status" aria-live="polite"></p>
  </div>`);
  const root = $('.fd'), plate = $('.fd-big', root), file = $('#fd-file', root);
  const announce = (text) => { $('.fd-say', root).textContent = text; };

  // ----- header -----
  function paintEye() {
    const b = $('[data-act=hide]', root);
    b.innerHTML = eye(!hidden());
    b.setAttribute('aria-label', w(hidden() ? 'show' : 'hide')); b.title = w(hidden() ? 'show' : 'hide');
    b.setAttribute('aria-pressed', String(hidden()));
  }

  // ----- the plate -----
  function paintHero() {
    for (const b of root.querySelectorAll('[data-slot]')) b.setAttribute('aria-pressed', String(b.dataset.slot === slot));
    const logged = todayMeals().filter((e) => e.data.slot === slot);
    const plan = suggestions()[slot] ?? [];
    const ids = logged.length ? [...new Set(logged.flatMap((e) => (e.data.items ?? []).map((i) => i.food)))] : plan;
    setPlate(plate, ids);
    // Another meal on the plate: the whole thali comes down to you and settles.
    const serving = `${slot}:${ids.join()}`;
    if (serving !== served) play(plate, [{ rotate: 'x 24deg', scale: 0.92 }, { rotate: 'x 0deg', scale: 1 }], { channel: 'serve', ...spring('soft') });
    served = serving;
    const off = book.today.constraints.unavailable ?? [];
    const names = ids.map(nameOf);
    const heading = names.length === 2 ? w('with', { a: names[0], b: names[1] }) : names.join(', ') || w('nothing');
    const items = logged.length ? logged.flatMap((e) => e.data.items ?? []) : plannedItems(plan);
    const t = logged.length ? dayTotal(logged.map((e) => e.data), byFood) : total(items, byFood);
    const main = byFood(plan[0]);
    const others = !logged.length && main ? alternatives(main, FOODS, { profile: book.profile, unavailable: offIds(), grams: usualGrams(main), slot, n: 5 }).filter((a) => !plan.includes(a.food.id)).slice(0, 4) : [];
    $('.fd-plan', root).innerHTML = `
      <div class="fd-title">
        <p class="tiny ${logged.length ? 'jade' : 'muted'} fd-state">${logged.length ? `${icons.check}<span>${w('logged')}</span>` : w('planned')}</p>
        <h2 class="${names.length ? 'h2' : 'h3'}" id="fd-hero-h">${esc(heading)}</h2>
        ${ids.length ? `<p class="muted nums">${esc(rough(t))}</p><p class="tiny faint">${esc(items.filter((i) => byFood(i.food)).map((i) => `${nameOf(i.food)} × ${servings(i.grams, byFood(i.food).serving.g)}`).join(' · '))}</p>` : ''}
      </div>
      ${note && note.slot === slot ? `<div class="fd-note"><span>${esc(note.text)}</span><button type="button" class="link" data-act="unswap">${icons.back}<span>${w('undoWater')}</span></button></div>` : ''}
      ${logged.length
    ? `<div class="fd-actions two"><button type="button" class="btn" data-act="editslot">${w('edit')}</button><button type="button" class="btn" data-act="find">${w('more')}</button></div>`
    : ids.length ? `<div class="fd-actions"><button type="button" class="btn go" data-act="ate">${icons.check}<span>${w('ate')}</span></button>
          <div class="two"><button type="button" class="btn" data-act="portions">${w('change')}</button><button type="button" class="btn ghost" data-act="gone">${w('gone')}</button></div></div>` : ''}
      ${others.length ? `<div class="fd-alts"><h3 class="h3">${w('ortry')}</h3><div class="fd-row-scroll">${others.map((a) => `<button type="button" class="fd-alt" data-alt="${a.food.id}" data-key="alt-${a.food.id}">${imgTag(a.food.id)}<span>${esc(said(a.food.name))}</span></button>`).join('')}</div></div>` : ''}
      ${off.length ? `<div class="chips fd-off"><span class="tiny muted">${w('offtoday')}</span>${off.map((id) => `<button type="button" class="chip" data-back="${esc(id)}" aria-label="${esc(w('bring', { x: nameOf(id) }))}">${esc(nameOf(id))}<span aria-hidden="true">+</span></button>`).join('')}</div>` : ''}`;
    hydrate($('.fd-plan', root));
  }

  // ----- eaten today -----
  function paintToday() {
    const meals = todayMeals(), t = dayTotal(meals.map((e) => e.data), byFood);
    const box = $('.fd-today', root);
    const energy = !hidden() && meals.length && t.kcal !== null;
    const figure = energy || t.protein !== null;
    const parts = [['protein', t.protein], ['carbs', t.carbs], ['fat', t.fat], ['fibre', t.fibre]];
    const weight = parts.reduce((n, [, v]) => n + (v ?? 0), 0);
    let at = 0;
    const bar = weight ? `<svg class="fd-bar" viewBox="0 0 100 6" preserveAspectRatio="none" role="img" aria-label="${esc(w('bar', { p: approx(t.protein) ?? '?', c: approx(t.carbs) ?? '?', f: approx(t.fat) ?? '?', i: approx(t.fibre) ?? '?' }))}">${parts.map(([k, v]) => { const wide = ((v ?? 0) / weight) * 100, x = at; at += wide; return `<rect class="fd-${k}" x="${x.toFixed(2)}" y="0" width="${Math.max(0, wide - 0.8).toFixed(2)}" height="6"/>`; }).join('')}</svg>` : '';
    box.innerHTML = `<h2 class="h2">${w('today')}</h2>
      ${meals.length ? `<div class="fd-sum">
          ${figure ? `<p class="fd-big-n nums"><span class="muted">${esc(w('about', { n: '' }).trim())}</span> <strong data-n="${energy ? 'kcal' : 'protein'}">0</strong> <span class="muted">${energy ? 'kcal' : esc(w('gprotein', { n: '' }).trim())}</span></p>` : ''}
          ${bar}
          <dl class="fd-macros">${parts.map(([k, v]) => `<div><dt><i class="fd-${k}" aria-hidden="true"></i>${w(k)}</dt><dd class="nums">${v === null ? '?' : esc(w(t.partial.includes(k) ? 'atleast' : 'about', { n: w('g', { n: approx(v) }) }))}</dd></div>`).join('')}</dl>
        </div>` : `<p class="muted">${w('none')}</p>`}
      <ul class="fd-meals">${meals.map((e) => {
    const ids = (e.data.items ?? []).map((i) => i.food), name = listName(ids) || e.data.note || slotName(e.data.slot);
    const key = `meal:${signature(e.data.items)}`, star = book.favourites.some((f) => f.key === key);
    return `<li data-key="${esc(e.id)}">
          <span class="fd-stack" aria-hidden="true">${ids.slice(0, 3).map((id) => imgTag(id)).join('')}</span>
          <button type="button" class="fd-meal" data-edit="${esc(e.id)}" aria-label="${esc(w('change1', { x: name }))}"><span class="tiny muted">${slotName(e.data.slot)}</span><strong>${esc(name)}</strong><span class="tiny muted nums">${esc(rough(totalsOf(e.data)))}</span></button>
          ${ids.length ? `<button type="button" class="icon-btn fd-star" data-star="${esc(e.id)}" aria-pressed="${star}" aria-label="${esc(w(star ? 'unfav' : 'fav', { x: name }))}">${icons.star}</button>` : ''}
          <button type="button" class="icon-btn" data-remove="${esc(e.id)}" aria-label="${esc(w('remove', { x: name }))}">${cross}</button>
        </li>`;
  }).join('')}</ul>`;
    const big = box.querySelector('[data-n]');
    if (big) { const k = big.dataset.n, to = approx(t[k], k === 'kcal' ? 'kcal' : 'g') ?? 0; count(big, to, { from: last[k] }); last[k] = to; } else last = { kcal: 0, protein: 0 };
    hydrate(box);
  }

  // ----- water -----
  const waterToday = () => book.list('water', dayKey()).reduce((n, e) => n + (e.data.ml || 0), 0);
  const litres = (ml) => +(ml / 1000).toFixed(2);
  const JUG = { top: 16, bottom: 204 };
  const level = (ml, cap) => JUG.bottom - (JUG.bottom - JUG.top - 14) * Math.min(1, ml / cap);
  function paintWater(pour = false) {
    const ml = waterToday(), { cup, waterGoal } = book.profile, cap = waterGoal || 3000, box = $('.fd-water', root);
    if (!box.firstChild) {
      box.innerHTML = `<div class="fd-jug"><svg viewBox="0 0 140 220" role="img">
          <defs><clipPath id="fd-jug-in"><path d="M22 16h96l-9 178c-.4 6-5 10-11 10H42c-6 0-10.6-4-11-10Z"/></clipPath></defs>
          <path class="fd-jug-back" d="M22 16h96l-9 178c-.4 6-5 10-11 10H42c-6 0-10.6-4-11-10Z"/>
          <g clip-path="url(#fd-jug-in)">
            <rect class="fd-stream" x="66" y="0" width="8" height="204" rx="4"/>
            <g class="fd-liquid"><path class="fd-wave back" d="M-140 4q17.5-9 35 0t35 0 35 0 35 0 35 0 35 0 35 0 35 0V240H-140Z"/><path class="fd-wave" d="M-140 6q17.5 8 35 0t35 0 35 0 35 0 35 0 35 0 35 0 35 0V240H-140Z"/></g>
            <circle class="fd-bubble" cx="48" cy="196" r="3"/><circle class="fd-bubble two" cx="86" cy="200" r="2"/><circle class="fd-bubble three" cx="70" cy="190" r="2.4"/>
          </g>
          <g class="fd-marks"></g>
          <path class="fd-jug-glass" d="M18 12h104M22 16l9 178c.4 6 5 10 11 10h56c6 0 10.6-4 11-10l9-178"/>
          <path class="fd-jug-shine" d="M34 30l7 150"/>
        </svg></div><div class="fd-water-body"></div>`;
    }
    const liquid = box.querySelector('.fd-liquid'), y = ml ? level(ml, cap) : JUG.bottom + 8;
    const from = shownWater === null ? JUG.bottom + 8 : shownWater;
    liquid.style.transform = `translateY(${y}px)`;
    play(liquid, [{ transform: `translateY(${from}px)` }, { transform: `translateY(${y}px)` }], { duration: 900, easing: 'cubic-bezier(.34, 1.25, .5, 1)' });
    if (pour && !still()) play(box.querySelector('.fd-stream'), [{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 0.9, transform: 'scaleY(1)', offset: 0.3 }, { opacity: 0.9, offset: 0.65 }, { opacity: 0, transform: `translateY(${y}px)` }], { duration: 720, channel: 'pour' });
    shownWater = y;
    box.querySelector('svg').setAttribute('aria-label', w('glass', { n: ml }));
    box.querySelector('.fd-marks').innerHTML = Array.from({ length: Math.floor(cap / 500) }, (_, i) => { const at = level((i + 1) * 500, cap); return `<path d="M104 ${at.toFixed(1)}h${i % 2 ? 12 : 7}"/>`; }).join('');
    const cups = ml / cup, cupText = cups === 1 ? w('cup1') : w('cups', { n: +cups.toFixed(1) });
    box.querySelector('.fd-water-body').innerHTML = `<h2 class="h2">${w('water')}</h2>
      <p class="fd-big-n nums"><strong>${ml >= 1000 ? w('litres', { n: litres(ml) }) : w('ml', { n: ml })}</strong></p>
      <p class="tiny muted nums">${cupText}${waterGoal ? ` · ${w('goal', { n: litres(waterGoal) })}` : ` · ${w('jug', { n: litres(cap) })}`}</p>
      <div class="line"><button type="button" class="btn fill" data-act="water">${icons.water}<span>${w('add', { n: cup })}</span></button>${ml ? `<button type="button" class="btn quiet small" data-act="unwater">${w('undoWater')}</button>` : ''}</div>
      <details class="fd-goal"><summary class="tiny muted">${w('goalAsk')}</summary><div class="chips">${[1500, 2000, 2500, 3000, null].map((g) => `<button type="button" class="chip" data-goal="${g ?? ''}" aria-pressed="${(waterGoal || null) === g}">${g ? w('litres', { n: litres(g) }) : w('nogoal')}</button>`).join('')}</div></details>`;
  }

  // ----- usual meals -----
  function usuals() {
    const seen = new Set(), out = [];
    const add = (items, star) => {
      const sig = signature(items);
      if (!sig || seen.has(sig) || !items.every((i) => byFood(i.food) && safe(byFood(i.food)))) return;
      seen.add(sig); out.push({ items, star, sig });
    };
    for (const f of book.favourites) {
      if (f.key.startsWith('meal:')) add(f.value.items ?? [], true);
      if (f.key.startsWith('food:')) add([f.value], true);
    }
    for (const e of [...book.list('meal')].reverse()) { if (out.length >= 10) break; add(e.data.items ?? [], false); }
    return out;
  }
  function paintAgain() {
    const list = usuals(), box = $('.fd-again', root);
    box.innerHTML = `<h2 class="h2">${w('usual')}</h2>${list.length ? `<div class="fd-row-scroll">${list.map((u, i) => {
      const name = listName(u.items.map((x) => x.food));
      return `<article class="fd-usual" data-key="u-${esc(u.sig)}">
        <span class="fd-stack" aria-hidden="true">${u.items.slice(0, 3).map((x) => imgTag(x.food)).join('')}</span>
        <strong>${esc(name)}</strong><span class="tiny muted nums">${esc(rough(total(u.items, byFood)))}</span>
        <span class="line apart"><button type="button" class="btn small" data-again="${i}" aria-label="${esc(w('addAgain', { x: name, s: slotName(slot) }))}">${icons.plus}<span>${w('again')}</span></button>
        <button type="button" class="icon-btn fd-star" data-usual-star="${i}" aria-pressed="${u.star}" aria-label="${esc(w(u.star ? 'unfav' : 'fav', { x: name }))}">${icons.star}</button></span>
      </article>`;
    }).join('')}</div>` : `<p class="muted">${w('usualNone')}</p>`}`;
    hydrate(box);
  }

  const paintAll = () => { paintEye(); paintHero(); paintToday(); paintAgain(); };

  // ----- saving -----
  function store(data, { id, message } = {}) {
    const e = book.add('meal', data, id ? { id } : undefined);
    toast(message ?? w('saved', { s: slotName(data.slot) }), { run: () => book.remove(e.id) });
    announce(message ?? w('saved', { s: slotName(data.slot) }));
    return e;
  }
  function toggleStar(key, value) { book.toggleFavourite(key, value); }

  // ----- not available today -----
  function markGone(id) {
    const before = suggestions()[slot];
    const mine = picked.get(`${book.today.day}|${slot}`);
    if (mine) picked.set(`${book.today.day}|${slot}`, mine.filter((x) => x !== id));
    const { patch } = patchFor([{ type: 'food_unavailable', food: id }], book.today);
    const off = patch.constraints.unavailable;
    // The note has to be there before the book tells us to redraw, so ask what the plan will be.
    const after = suggestions({ ...book.today.constraints, unavailable: off })[slot] ?? [];
    const came = after.find((x) => !before.includes(x));
    note = { slot, text: came ? w('swapped', { a: nameOf(id), b: nameOf(came) }) : w('removedOnly', { a: nameOf(id) }), token: null };
    note.token = book.setToday({ constraints: { unavailable: off } }, 'food_unavailable');
    announce(note.text);
  }
  function askGone() {
    const ids = suggestions()[slot] ?? [];
    if (ids.length === 1) return markGone(ids[0]);
    open(`<h2 class="h2">${w('which')}</h2><div class="fd-grid">${ids.map((id) => `<button type="button" class="fd-tile" data-gone="${id}">${imgTag(id)}<strong>${esc(nameOf(id))}</strong></button>`).join('')}</div>`, w('which'));
    sheet.body.onclick = (e) => { const b = e.target.closest('[data-gone]'); if (b) { const id = b.dataset.gone; sheet.close(); markGone(id); } };
    hydrate(sheet.body);
  }

  // ----- sheets -----
  function open(html, label) {
    sheet?.close();
    const mine = openSheet(html, { label, onClose: () => { sheetTidy?.(); sheetTidy = null; if (sheet === mine) sheet = null; sending?.abort(); sending = null; } });
    sheet = mine;
    return mine;
  }

  /**
   * One plate builder for search, portions, corrections and photos. Rows are
   * { key, food: id|null, name, grams, note, count } and nothing is stored until Save.
   */
  function editor({ rows = [], meal = slot, via = 'search', editing = null, photo = null, notice = '', question = '', finding = false, fromPhoto = false }) {
    let mealSlot = meal, n = 0, replacing = null, query = '', shown = { kcal: 0, protein: 0 };
    const newId = `meal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const make = (r) => {
      const food = byFood(r.food), why = food ? blocked(food, book.profile) : null;
      const flag = why && why.why !== 'dislike' && why.why !== 'unavailable' ? why : null;
      return { key: `r${n++}`, food: food ? food.id : null, name: r.name ?? '', grams: food ? limit(food, r.grams || usualGrams(food)) : r.grams || 0, note: r.note ?? '', flag, count: !flag || !fromPhoto };
    };
    let list = rows.map(make);
    const label = w('your', { s: slotName(mealSlot) });
    if (!sheet) open('', label);
    const body = sheet.body;
    sheetTidy?.();
    body.innerHTML = `<div class="fd-ed">
      <header class="line apart"><h2 class="h2 fd-ed-title"></h2><button type="button" class="icon-btn" data-x aria-label="${w('close')}">${cross}</button></header>
      ${photo ? `<figure class="fd-shot"><img src="${photo}" alt="${w('yourphoto')}"><figcaption>${esc(notice)}${fromPhoto ? `<span class="tiny muted">${w('allergen')}</span>` : ''}</figcaption></figure>` : ''}
      ${question ? `<p class="fd-coach">${esc(question)}</p>` : ''}
      <div class="fd-stage mini">${plateHTML()}</div>
      <ul class="fd-rows"></ul>
      <p class="muted fd-empty">${w('empty')}</p>
      <button type="button" class="btn wide" data-addmore></button>
      <div class="fd-find" hidden>
        <p class="tiny lilac fd-for" hidden></p>
        <input type="search" class="field" placeholder="${w('searchPh')}" aria-label="${w('find')}" autocomplete="off" enterkeyhint="search">
        <div class="fd-grid"></div>
        <p class="tiny faint fd-hidden"></p>
      </div>
      <div class="seg fd-slots" role="group" aria-label="${w('meals')}">${SLOTS.map((s) => `<button type="button" data-ms="${s}" aria-pressed="${s === mealSlot}">${slotName(s)}</button>`).join('')}</div>
      <div class="fd-save"><p class="nums" aria-live="polite"><strong data-tk></strong> <span class="muted" data-tp></span></p><button type="button" class="btn go" data-save></button></div>
    </div>`;
    const ed = body.firstElementChild, ul = ed.querySelector('.fd-rows'), finder = ed.querySelector('.fd-find'), input = finder.querySelector('input'), mini = ed.querySelector('.fd-thali');

    const counted = () => list.filter((r) => r.food && r.count);
    const rowHTML = (r) => {
      const food = byFood(r.food);
      if (!food) {
        return `<li class="fd-item unknown" data-key="${r.key}" data-row="${r.key}">
          <div class="fd-item-head"><span class="fd-pic fd-unknown" aria-hidden="true">?</span><div><strong>${esc(r.name)}</strong><span class="tiny muted">${w('notlist')}</span>${r.note ? `<span class="tiny faint">${esc(r.note)}</span>` : ''}</div>
          <button type="button" class="icon-btn" data-del aria-label="${esc(w('remove', { x: r.name }))}">${cross}</button></div>
          <button type="button" class="btn small" data-choose>${w('choose')}</button></li>`;
      }
      const name = said(food.name);
      return `<li class="fd-item ${r.flag ? 'flag' : ''}" data-key="${r.key}" data-row="${r.key}">
        <div class="fd-item-head"><span class="fd-pic" aria-hidden="true">${imgTag(food.id)}</span><div><strong>${esc(name)}</strong><span class="tiny muted nums" data-est></span>${r.note ? `<span class="tiny faint">${esc(r.note)}</span>` : ''}</div>
          <button type="button" class="icon-btn" data-del aria-label="${esc(w('remove', { x: name }))}">${cross}</button></div>
        ${r.flag ? `<div class="fd-warn"><p>${esc(r.flag.why === 'allergy' ? w('has', { x: r.flag.list.map((a) => w(`d_${a}`)).join(', ') }) : w('notdiet'))}</p><label><input type="checkbox" data-count ${r.count ? 'checked' : ''}><span>${w('ateIt')}</span></label></div>` : ''}
        <div class="fd-portion"><button type="button" class="icon-btn" data-step="-1" aria-label="${esc(w('less', { x: name }))}">−</button><output class="nums" data-house></output><button type="button" class="icon-btn" data-step="1" aria-label="${esc(w('plus', { x: name }))}">+</button></div>
        <input type="range" min="${Math.min(food.serving.g / 2, 10)}" max="${maxOf(food)}" step="${food.serving.g < 20 ? 1 : 5}" value="${r.grams}" aria-label="${esc(w('weight', { x: name }))}">
        <button type="button" class="link tiny" data-swap aria-expanded="false" aria-label="${esc(w('swapFor', { x: name }))}">${w('swap')}</button>
        <div class="fd-swaps fd-row-scroll" hidden></div></li>`;
    };
    function paintRow(r) {
      const li = ul.querySelector(`[data-row="${r.key}"]`), food = byFood(r.food);
      if (!li || !food) return;
      li.querySelector('[data-house]').textContent = household(food, r.grams);
      li.querySelector('[data-est]').textContent = rough(portion(food, r.grams));
      const range = li.querySelector('input[type=range]');
      if (Math.abs(+range.value - r.grams) > 0.5) range.value = r.grams;
      range.setAttribute('aria-valuetext', household(food, r.grams));
    }
    function paintTotals(animate = true) {
      const items = counted().map((r) => ({ food: r.food, grams: r.grams })), t = rounded(total(items, byFood));
      const tk = ed.querySelector('[data-tk]'), tp = ed.querySelector('[data-tp]');
      const energy = !hidden() && items.length && t.kcal !== null;
      const k = energy ? 'kcal' : 'protein', to = items.length ? approx(t[k], k === 'kcal' ? 'kcal' : 'g') ?? 0 : 0;
      tk.innerHTML = items.length ? `${esc(w('about', { n: '' }).trim())} <span data-v>0</span> ${energy ? 'kcal' : esc(w('gprotein', { n: '' }).trim())}` : '';
      if (items.length) { const v = tk.querySelector('[data-v]'); if (animate) count(v, to, { from: shown[k], ms: 500 }); else v.textContent = to; shown[k] = to; }
      tp.textContent = energy && t.protein !== null ? w('gprotein', { n: approx(t.protein) }) : '';
      const save = ed.querySelector('[data-save]');
      save.disabled = !items.length;
      save.textContent = editing ? w('saveEdit') : w('save', { s: slotName(mealSlot) });
      ed.querySelector('.fd-ed-title').textContent = w('your', { s: slotName(mealSlot) });
      ed.querySelector('.fd-empty').hidden = list.length > 0 || finding;
    }
    function paintPlate() { setPlate(mini, [...new Set(counted().map((r) => r.food))]); ed.querySelector('.fd-stage').hidden = !counted().length; }
    function paintRows(change = null) {
      flip(ul, () => {
        // Keep the rows that are there, so their pictures and focus stay.
        const have = new Map([...ul.children].map((li) => [li.dataset.row, li]));
        for (const [key, li] of have) if (!list.some((r) => r.key === key)) li.remove();
        for (const r of list) {
          if (have.has(r.key)) continue;
          ul.insertAdjacentHTML('beforeend', rowHTML(r));
        }
        for (const r of list) { ul.append(ul.querySelector(`[data-row="${r.key}"]`)); paintRow(r); }
        change?.();
      });
      hydrate(ul);
      paintPlate(); paintTotals();
    }
    function paintFinder() {
      const usable = FOODS.filter(safe), hiddenN = FOODS.length - usable.length;
      const favs = new Set(book.favourites.filter((f) => f.key.startsWith('food:')).map((f) => f.key.slice(5)));
      const order = query ? search(usable, query) : [...usable].sort((a, b) => favs.has(b.id) - favs.has(a.id) || b.meals.includes(mealSlot) - a.meals.includes(mealSlot) || (b.role === 'main') - (a.role === 'main'));
      const inPlate = new Set(list.map((r) => r.food));
      finder.querySelector('.fd-grid').innerHTML = order.length ? order.map((f) => `<div class="fd-tile-wrap">
          <button type="button" class="fd-tile ${inPlate.has(f.id) ? 'in' : ''}" data-pick="${f.id}">${imgTag(f.id)}<strong>${esc(said(f.name))}</strong><span class="tiny muted">${esc(said(f.serving.label))}${!hidden() ? ` · ${esc(w('about', { n: w('kcal', { n: approx(portion(f, f.serving.g).kcal, 'kcal') }) }))}` : ''}</span></button>
          <button type="button" class="fd-pin" data-pin="${f.id}" aria-pressed="${favs.has(f.id)}" aria-label="${esc(w(favs.has(f.id) ? 'unfav' : 'fav', { x: said(f.name) }))}">${icons.star}</button></div>`).join('') : `<p class="muted">${w('noHit')}</p>`;
      finder.querySelector('.fd-hidden').textContent = hiddenN ? w('hidden', { n: hiddenN }) : '';
      hydrate(finder);
    }
    function setFinding(on, scroll = true) {
      finding = on;
      if (!on) replacing = null;
      finder.hidden = !on;
      const more = ed.querySelector('[data-addmore]');
      more.innerHTML = on ? `${icons.check}<span>${w('done')}</span>` : `${icons.plus}<span>${w('addDish')}</span>`;
      more.setAttribute('aria-expanded', String(on));
      const tag = finder.querySelector('.fd-for'), r = list.find((x) => x.key === replacing);
      tag.hidden = !r; tag.textContent = r ? w('chooseFor', { x: r.name }) : '';
      if (on) { paintFinder(); if (scroll) { more.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }); if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true }); } }
      paintTotals(false);
    }

    body.onclick = (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      const li = t.closest('[data-row]'), r = li && list.find((x) => x.key === li.dataset.row);
      if (t.hasAttribute('data-x')) return sheet.close();
      if (t.dataset.ms) {
        mealSlot = t.dataset.ms;
        for (const b of ed.querySelectorAll('[data-ms]')) b.setAttribute('aria-pressed', String(b === t));
        if (finding) paintFinder();
        return paintTotals(false);
      }
      if (t.hasAttribute('data-addmore')) return setFinding(!finding);
      if (t.dataset.pin) { toggleStar(`food:${t.dataset.pin}`, { food: t.dataset.pin, grams: usualGrams(byFood(t.dataset.pin)) }); return paintFinder(); }
      if (t.dataset.pick) {
        const food = byFood(t.dataset.pick);
        const target = list.find((x) => x.key === replacing), same = list.find((x) => x.food === food.id);
        if (target) { const fresh = make({ food: food.id, note: target.note }); list.splice(list.indexOf(target), 1, fresh); setFinding(false); return paintRows(); }
        if (same) { same.grams = limit(food, same.grams + food.serving.g); paintRows(); } else { list.push(make({ food: food.id })); paintRows(); }
        t.classList.add('in');
        play(t, [{ transform: 'scale(.9)' }, { transform: 'none' }], spring('bouncy'));
        return announce(`${said(food.name)}, ${household(food, (same ?? list.at(-1)).grams)}`);
      }
      if (!r) return;
      if (t.hasAttribute('data-del')) { list = list.filter((x) => x !== r); paintRows(); if (finding) paintFinder(); return; }
      if (t.hasAttribute('data-choose')) { replacing = r.key; return setFinding(true); }
      const food = byFood(r.food);
      if (t.dataset.step) {
        const s = stepOf(food), next = (Math.round(r.grams / s) + +t.dataset.step) * s;
        r.grams = limit(food, next); paintRow(r); paintTotals();
        return play(li.querySelector('[data-house]'), [{ transform: `translateY(${+t.dataset.step * 8}px)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], spring('snappy'));
      }
      if (t.hasAttribute('data-swap')) {
        const box = li.querySelector('.fd-swaps');
        box.hidden = !box.hidden; t.setAttribute('aria-expanded', String(!box.hidden));
        if (!box.hidden) {
          box.innerHTML = alternatives(food, FOODS, { profile: book.profile, unavailable: offIds(), grams: r.grams, n: 4 })
            .map((a) => `<button type="button" class="fd-alt" data-to="${a.food.id}" data-grams="${a.grams}">${imgTag(a.food.id)}<span>${esc(said(a.food.name))}</span></button>`).join('');
          hydrate(box);
        }
        return;
      }
      if (t.dataset.to) {
        const fresh = make({ food: t.dataset.to, grams: +t.dataset.grams });
        play(li, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-40px)' }], { duration: 200, fill: 'forwards' }).then(() => {
          if (!list.includes(r)) return;
          list.splice(list.indexOf(r), 1, fresh); paintRows();
          const added = ul.querySelector(`[data-row="${fresh.key}"]`);
          play(added, [{ opacity: 0, transform: 'translateX(40px)' }, { opacity: 1, transform: 'none' }], spring('snappy'));
          added?.querySelector('[data-swap]')?.focus({ preventScroll: true });
        });
      }
    };
    body.oninput = (e) => {
      if (e.target === input) { query = input.value; return paintFinder(); }
      const li = e.target.closest('[data-row]'), r = li && list.find((x) => x.key === li.dataset.row);
      if (r && e.target.type === 'range') { r.grams = +e.target.value; paintRow(r); paintTotals(false); }
    };
    body.onchange = (e) => {
      const li = e.target.closest('[data-row]'), r = li && list.find((x) => x.key === li.dataset.row);
      if (r && e.target.hasAttribute('data-count')) { r.count = e.target.checked; paintPlate(); paintTotals(); }
    };
    ed.querySelector('[data-save]').addEventListener('click', (e) => {
      e.stopPropagation();
      const items = counted().map((r) => ({ food: r.food, grams: r.grams }));
      if (!items.length) return;
      const extra = list.filter((r) => !r.food).map((r) => r.name).join(', ');
      const data = mealData({ slot: mealSlot, items, via, note: [editing?.data.note, extra].filter(Boolean).join(', ') || undefined }, byFood);
      sheet.close();
      slot = mealSlot; note = null;
      if (editing) {
        const fresh = book.correct(editing.id, data);
        if (fresh) toast(w('saved', { s: slotName(data.slot) }), { run: () => { book.remove(fresh.id); book.restoreEntry(editing.id); } });
      } else store(data, { id: newId });
    });

    paintRows();
    setFinding(finding, false);
    // The dishes come in one after another, as if the picture were being laid out on a plate.
    if (fromPhoto) [...ul.children].forEach((li, i) => play(li, [{ opacity: 0, transform: 'translateY(26px) scale(.96)' }, { opacity: 1, transform: 'none' }], { ...spring('soft'), delay: 140 + i * 130 }));
  }

  // ----- the photo -----
  async function takePhoto(f) {
    let image;
    try { image = await shrink(f); } catch { return toast(w('badphoto')); }
    if (!alive) return;
    open(`<div class="fd-ed fd-consent">
      <header class="line apart"><h2 class="h2">${w('consentH')}</h2><button type="button" class="icon-btn" data-x aria-label="${w('close')}">${cross}</button></header>
      <figure class="fd-shot big"><img src="${image}" alt="${w('yourphoto')}"><i class="fd-scan" aria-hidden="true"></i></figure>
      <p class="muted fd-say-why">${w('consentP')}</p>
      <div class="fd-actions"><button type="button" class="btn go" data-agree>${w('agree')}</button><button type="button" class="btn wide" data-own>${w('nosend')}</button></div>
    </div>`, w('consentH'));
    const body = sheet.body;
    const own = (notice) => editor({ photo: image, notice, finding: true, via: 'search' });
    body.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-x') || b.hasAttribute('data-cancel')) return sheet.close();
      if (b.hasAttribute('data-own')) return own(w('refused'));
      if (!b.hasAttribute('data-agree')) return;
      // Only this tap sends anything.
      const box = body.firstElementChild;
      box.querySelector('h2').textContent = w('looking');
      box.querySelector('.fd-shot').classList.add('looking');
      box.querySelector('.fd-say-why').hidden = true;
      box.querySelector('.fd-actions').innerHTML = `<button type="button" class="btn wide" data-cancel>${w('cancel')}</button>`;
      box.querySelector('[data-cancel]').focus({ preventScroll: true });
      announce(w('looking'));
      const mine = new AbortController(), timer = setTimeout(() => mine.abort('slow'), 45000);
      sending = mine;
      let answer = null, why = w('nokey');
      try {
        const r = await fetch('api/food/photo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image, menu: FOODS.map((x) => ({ id: x.id, name: `${x.name.en} (1 = ${x.serving.g} g)` })), lang: ui() }), signal: mine.signal });
        if (r.ok) answer = await r.json();
      } catch { if (!navigator.onLine) why = w('off'); else if (!mine.signal.aborted) why = w('off'); }
      clearTimeout(timer);
      // Closed or cancelled meanwhile: say nothing and keep nothing.
      if (sending !== mine || !alive || !sheet) return;
      sending = null;
      if (!answer) return own(why);
      const found = (Array.isArray(answer.items) ? answer.items : []).slice(0, 12).map((x) => {
        const id = typeof x?.food === 'string' && byFood(x.food) ? x.food : null;
        const grams = Number.isFinite(+x?.grams) && +x.grams > 0 ? Math.min(1500, +x.grams) : 0;
        return { food: id, name: String(x?.name ?? '').slice(0, 60) || (id ? '' : '?'), grams, note: String(x?.note ?? '').slice(0, 120) };
      });
      if (!found.length) return own(w('empty503'));
      editor({ rows: found, photo: image, notice: w('seen'), question: String(answer.question ?? '').slice(0, 200), via: 'photo', fromPhoto: true });
    };
  }

  // ----- taps -----
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !root.contains(t)) return;
    const act = t.dataset.act;
    if (t.dataset.slot) { slot = t.dataset.slot; paintHero(); paintAgain(); return; }
    if (act === 'hide') { book.setProfile({ hideCalories: !hidden() }); return; }
    if (act === 'ate') {
      const items = plannedItems(suggestions()[slot]);
      if (!items.length) return;
      note = null;
      store(mealData({ slot, items, via: 'plan' }, byFood));
      buddy.mood('nod');
      return;
    }
    if (act === 'portions') return editor({ rows: plannedItems(suggestions()[slot]), via: 'plan' });
    if (act === 'find') return editor({ finding: true, via: 'search' });
    if (act === 'gone') return askGone();
    if (act === 'editslot') return edit(todayMeals().filter((x) => x.data.slot === slot).at(-1)?.id);
    if (act === 'photo') { file.value = ''; return file.click(); }
    if (act === 'unswap') {
      const token = note?.token;
      note = null; picked.delete(`${book.today.day}|${slot}`); // forget a chosen dish; an "off today" is undone in the book
      if (token) book.undoToday(token); else paintHero();
      return;
    }
    if (act === 'water') {
      const before = waterToday(), goal = book.profile.waterGoal;
      book.add('water', { ml: book.profile.cup });
      if (goal && before < goal && before + book.profile.cup >= goal) { celebrate(); buddy.celebrate(w('reached')); }
      announce(w('glass', { n: waterToday() }));
      return;
    }
    if (act === 'unwater') { const e2 = book.list('water', dayKey()).at(-1); if (e2) book.remove(e2.id); return; }
    if (t.dataset.goal !== undefined) { book.setProfile({ waterGoal: t.dataset.goal ? +t.dataset.goal : null }); return; }
    if (t.dataset.alt) {
      const ids = suggestions()[slot], from = ids[0];
      picked.set(`${book.today.day}|${slot}`, [t.dataset.alt, ...ids.slice(1).filter((x) => x !== t.dataset.alt)]);
      note = { slot, text: w('picked', { a: nameOf(from), b: nameOf(t.dataset.alt) }), token: null };
      flip(root, paintHero, { selector: '.fd-alt[data-key]' });
      announce(note.text);
      plate.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
      return;
    }
    if (t.dataset.back) {
      note = null;
      book.setToday({ constraints: { unavailable: (book.today.constraints.unavailable ?? []).filter((x) => x !== t.dataset.back) } }, 'food_back');
      return;
    }
    if (t.dataset.edit) return edit(t.dataset.edit);
    if (t.dataset.remove) {
      const entry = todayMeals().find((x) => x.id === t.dataset.remove);
      if (!entry) return;
      book.remove(entry.id);
      toast(w('removed', { x: listName((entry.data.items ?? []).map((i) => i.food)) || slotName(entry.data.slot) }), { run: () => book.restoreEntry(entry.id) });
      return;
    }
    if (t.dataset.star) { const entry = todayMeals().find((x) => x.id === t.dataset.star); if (entry) toggleStar(`meal:${signature(entry.data.items)}`, { items: entry.data.items }); return; }
    if (t.dataset.usualStar !== undefined) {
      const u = usuals()[+t.dataset.usualStar];
      if (!u) return;
      const single = `food:${u.items[0].food}`;
      toggleStar(u.items.length === 1 && book.favourites.some((f) => f.key === single) ? single : `meal:${u.sig}`, { items: u.items });
      return;
    }
    if (t.dataset.again !== undefined) {
      const u = usuals()[+t.dataset.again];
      if (!u) return;
      store(mealData({ slot, items: u.items, via: 'repeat' }, byFood), { message: w('addedTo', { s: slotName(slot) }) });
      buddy.mood('nod');
    }
  });
  function edit(id) {
    const entry = todayMeals().find((x) => x.id === id);
    if (entry) editor({ rows: entry.data.items ?? [], meal: entry.data.slot, via: entry.data.via ?? 'search', editing: entry });
  }
  file.addEventListener('change', () => { const f = file.files?.[0]; file.value = ''; if (f) takePhoto(f); }); // the same picture can be chosen again

  const off = book.on((what) => {
    if (what === 'water') return paintWater(true);
    if (what === 'favourites') { paintToday(); paintAgain(); return; }
    if (['meal', 'correct', 'remove', 'restore'].includes(what)) { paintHero(); paintToday(); paintAgain(); paintWater(); return; }
    if (what === 'today') return paintHero();
    paintAll(); paintWater();
  });

  paintAll(); paintWater();
  const unreveal = reveal(root), unlean = lean($('.fd-hero .fd-stage', root));
  if (param === 'water') $('.fd-water', root).scrollIntoView({ block: 'center' });

  return () => {
    alive = false;
    sending?.abort(); sending = null;
    sheet?.close(); sheet = null;
    sheetTidy?.(); off(); unreveal(); unlean();
  };
}
