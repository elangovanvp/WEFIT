// The exercise library: what the planner and the Train screen read. No DOM here, it loads in node.
// General wellness guidance only, nothing medical. The Hindi and Tamil still need a native speaker's check.
// The order of `phases` is the order the 3D demo (js/three/demo-moves.js) reports in onPhase.

const t = (en, hi, ta) => ({ en, hi, ta });
const p = (name, cue) => ({ name: t(...name), cue: t(...cue) });
const reps = (sets, n, rest) => ({ sets, reps: n, rest });
const secs = (sets, n, rest) => ({ sets, secs: n, rest });

// phases shared by several moves
const TALL = p(['Stand tall', 'सीधे खड़े हों', 'நேராக நில்லுங்கள்'], ['Feet steady. Breathe in.', 'पैर जमे रहें। साँस लें।', 'பாதங்கள் உறுதியாக. மூச்சை இழுங்கள்.']);
const HOLD_LOW = p(['Short pause', 'थोड़ा रुकें', 'சற்று நில்லுங்கள்'], ['Stay still for a moment. Keep breathing.', 'पल भर रुकें। साँस चलती रहे।', 'ஒரு நொடி அசையாமல். மூச்சு விடுங்கள்.']);
const HOLD_TOP = p(['Short pause', 'थोड़ा रुकें', 'சற்று நில்லுங்கள்'], ['Hold for a moment without straining.', 'बिना ज़ोर लगाए पल भर रोकें।', 'சிரமப்படாமல் ஒரு நொடி நிறுத்துங்கள்.']);

export const EXERCISES = [
  {
    id: 'squat', name: t('Squat', 'उठक बैठक', 'உட்கார்ந்து எழுவது'), pattern: 'squat', muscles: ['quads', 'glutes', 'hamstrings', 'core'], equipment: [], level: 2, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 8, 45),
    phases: [TALL,
      p(['Go down', 'नीचे जाएँ', 'கீழே போங்கள்'], ['Hips back and down, as if to sit.', 'कूल्हे पीछे और नीचे, जैसे बैठ रहे हों।', 'உட்காருவது போல இடுப்பைப் பின்னால் இறக்குங்கள்.']),
      HOLD_LOW,
      p(['Stand up', 'ऊपर आएँ', 'எழுங்கள்'], ['Press through your heels and breathe out.', 'एड़ियों से ज़ोर लगाएँ, साँस छोड़ें।', 'குதிகாலை அழுத்தி, மூச்சை விட்டு எழுங்கள்.'])],
    setup: { en: ['Feet about shoulder wide, toes a little out.', 'Arms forward for balance.'], hi: ['पैर कंधों जितने खुले, पंजे थोड़े बाहर।', 'संतुलन के लिए हाथ आगे।'], ta: ['கால்கள் தோள் அகலத்தில், விரல்கள் சற்று வெளியே.', 'நிலைக்காகக் கைகளை முன்னால் நீட்டுங்கள்.'] },
    mistakes: { en: ['Heels lifting off the floor.', 'Knees falling inwards.', 'Dropping down fast.'], hi: ['एड़ियाँ ज़मीन से उठना।', 'घुटने अंदर की ओर मुड़ना।', 'झटके से नीचे गिरना।'], ta: ['குதிகால் தரையை விட்டு எழுவது.', 'முழங்கால்கள் உள்ளே சாய்வது.', 'வேகமாக விழுவது போல இறங்குவது.'] },
    easier: 'chair', harder: 'split',
  },
  {
    id: 'chair', name: t('Chair stand', 'कुर्सी से उठना', 'நாற்காலி விட்டு எழுவது'), pattern: 'squat', muscles: ['quads', 'glutes', 'core'], equipment: ['chair'], level: 1, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 8, 45),
    phases: [
      p(['Sit ready', 'तैयार बैठें', 'தயாராக உட்காருங்கள்'], ['Sit near the front, feet flat.', 'कुर्सी के आगे वाले हिस्से पर, पैर ज़मीन पर।', 'முன் பக்கத்தில், பாதம் தரையில் பதிய உட்காருங்கள்.']),
      p(['Lean forward', 'आगे झुकें', 'முன்னால் சாயுங்கள்'], ['Nose over toes, back long.', 'कमर सीधी रखकर आगे झुकें।', 'முதுகை நேராக வைத்து முன்னால் சாயுங்கள்.']),
      p(['Stand up', 'उठें', 'எழுங்கள்'], ['Push the floor away and breathe out.', 'पैरों से ज़मीन दबाएँ, साँस छोड़ें।', 'பாதங்களால் தரையை அழுத்தி, மூச்சை விட்டு எழுங்கள்.']),
      p(['Stand tall', 'सीधे खड़े हों', 'நேராக நில்லுங்கள்'], ['Stand fully, shoulders easy.', 'पूरा खड़े हों, कंधे ढीले।', 'முழுவதும் நில்லுங்கள், தோள்கள் தளர்வாக.']),
      p(['Sit down slowly', 'धीरे बैठें', 'மெதுவாக உட்காருங்கள்'], ['Reach your hips back to the seat. No dropping.', 'कूल्हे पीछे ले जाकर धीरे बैठें, धम्म से नहीं।', 'இடுப்பைப் பின்னால் கொண்டுபோய் மெதுவாக உட்காருங்கள்.'])],
    setup: { en: ['Put a steady chair without wheels against a wall.', 'Keep one hand free to hold on if you need it.'], hi: ['बिना पहियों वाली पक्की कुर्सी दीवार से सटाकर रखें।', 'ज़रूरत पड़े तो पकड़ने के लिए एक हाथ खाली रखें।'], ta: ['சக்கரம் இல்லாத உறுதியான நாற்காலியைச் சுவரோடு ஒட்டி வையுங்கள்.', 'தேவைப்பட்டால் பிடிக்க ஒரு கை சும்மா இருக்கட்டும்.'] },
    mistakes: { en: ['Falling back into the seat.', 'Feet too far forward.'], hi: ['कुर्सी पर धम्म से गिरना।', 'पैर बहुत आगे रखना।'], ta: ['நாற்காலியில் தொப்பென்று விழுவது.', 'பாதங்களை மிக முன்னால் வைப்பது.'] },
    easier: null, harder: 'squat',
  },
  {
    id: 'split', name: t('Split squat', 'एक पैर आगे बैठक', 'ஒரு கால் முன்னே'), pattern: 'single', muscles: ['quads', 'glutes', 'hamstrings', 'core'], equipment: [], level: 2, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 6, 60),
    phases: [
      p(['Tall in a long step', 'लंबे कदम में सीधे', 'நீண்ட அடியில் நேராக'], ['Weight mostly on the front foot.', 'वज़न ज़्यादातर आगे वाले पैर पर।', 'எடை அதிகம் முன் காலில்.']),
      p(['Go down', 'नीचे जाएँ', 'கீழே போங்கள்'], ['Straight down, back knee towards the floor.', 'सीधे नीचे, पिछला घुटना ज़मीन की ओर।', 'நேராகக் கீழே, பின் முழங்கால் தரையை நோக்கி.']),
      HOLD_LOW,
      p(['Come up', 'ऊपर आएँ', 'எழுங்கள்'], ['Press through the front heel.', 'आगे वाली एड़ी से ज़ोर लगाएँ।', 'முன் குதிகாலை அழுத்தி எழுங்கள்.'])],
    setup: { en: ['Take one long step and stay there.', 'Stand near a wall to steady yourself.', 'Swap legs after each set.'], hi: ['एक लंबा कदम लें और वहीं रहें।', 'सहारे के लिए दीवार के पास खड़े हों।', 'हर सेट के बाद पैर बदलें।'], ta: ['ஒரு நீண்ட அடி எடுத்து அங்கேயே நில்லுங்கள்.', 'பிடிக்கச் சுவருக்கு அருகில் நில்லுங்கள்.', 'ஒவ்வொரு செட்டுக்குப் பிறகும் காலை மாற்றுங்கள்.'] },
    mistakes: { en: ['Feet in one line, like on a rope.', 'Front heel lifting.'], hi: ['दोनों पैर एक ही सीध में रखना।', 'आगे वाली एड़ी उठना।'], ta: ['இரண்டு பாதமும் ஒரே கோட்டில் இருப்பது.', 'முன் குதிகால் எழுவது.'] },
    easier: 'squat', harder: 'reverse-lunge',
  },
  {
    id: 'reverse-lunge', name: t('Reverse lunge', 'पीछे कदम बैठक', 'பின்னால் அடி வைத்துக் குனிதல்'), pattern: 'single', muscles: ['glutes', 'quads', 'hamstrings', 'core'], equipment: [], level: 3, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 8, 60),
    phases: [
      p(['Step back', 'पीछे कदम', 'பின்னால் அடி'], ['A long step back onto the ball of the foot.', 'लंबा कदम पीछे, पंजे पर।', 'நீளமாகப் பின்னால், முன் பாதத்தில் ஊன்றுங்கள்.']),
      p(['Go down', 'नीचे जाएँ', 'கீழே போங்கள்'], ['Lower straight down with control.', 'संभलकर सीधे नीचे जाएँ।', 'கட்டுப்பாட்டோடு நேராக இறங்குங்கள்.']),
      HOLD_LOW,
      p(['Come up', 'ऊपर आएँ', 'எழுங்கள்'], ['Press through the front heel.', 'आगे वाली एड़ी से ज़ोर लगाएँ।', 'முன் குதிகாலை அழுத்தி எழுங்கள்.']),
      p(['Step in', 'कदम वापस', 'அடியைத் திரும்பக் கொண்டுவாருங்கள்'], ['Bring the foot home, then change sides.', 'पैर वापस लाएँ, फिर दूसरी तरफ़।', 'காலைத் திரும்பக் கொண்டுவந்து, மறுபக்கம் செய்யுங்கள்.'])],
    setup: { en: ['Stand with feet hip wide.', 'Keep a wall or chair within reach.'], hi: ['पैर कूल्हों जितने खुले।', 'दीवार या कुर्सी हाथ की पहुँच में रखें।'], ta: ['கால்கள் இடுப்பு அகலத்தில்.', 'சுவர் அல்லது நாற்காலி கைக்கு எட்டும் தூரத்தில் இருக்கட்டும்.'] },
    mistakes: { en: ['A step too short, so the front heel lifts.', 'Banging the back knee on the floor.'], hi: ['छोटा कदम, जिससे आगे की एड़ी उठे।', 'पिछला घुटना ज़मीन से टकराना।'], ta: ['அடி சிறியதாகி முன் குதிகால் எழுவது.', 'பின் முழங்கால் தரையில் இடிப்பது.'] },
    easier: 'split', harder: null,
  },
  {
    id: 'hip-hinge', name: t('Hip hinge', 'कूल्हे से झुकना', 'இடுப்பிலிருந்து குனிதல்'), pattern: 'hinge', muscles: ['hamstrings', 'glutes', 'back', 'core'], equipment: [], level: 2, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 8, 45),
    phases: [TALL,
      p(['Tip forward', 'आगे झुकें', 'முன்னால் குனியுங்கள்'], ['Send your hips back. Back stays long.', 'कूल्हे पीछे भेजें, पीठ सीधी रहे।', 'இடுப்பைப் பின்னால் தள்ளுங்கள், முதுகு நேராக.']),
      HOLD_LOW,
      p(['Come up', 'ऊपर आएँ', 'நிமிருங்கள்'], ['Push your hips forward to stand.', 'कूल्हे आगे लाकर खड़े हों।', 'இடுப்பை முன்னால் கொண்டுவந்து நிமிருங்கள்.'])],
    setup: { en: ['Feet hip wide, knees soft.', 'Hands on your hips.'], hi: ['पैर कूल्हों जितने खुले, घुटने ढीले।', 'हाथ कमर पर।'], ta: ['கால்கள் இடுப்பு அகலத்தில், முழங்கால்கள் சற்று மடங்கி.', 'கைகள் இடுப்பில்.'] },
    mistakes: { en: ['Rounding the back.', 'Turning it into a squat.'], hi: ['पीठ गोल करना।', 'झुकने की जगह बैठ जाना।'], ta: ['முதுகு வளைவது.', 'குனிவதற்குப் பதில் உட்காருவது.'] },
    easier: 'glute-bridge', harder: null,
  },
  {
    id: 'glute-bridge', name: t('Glute bridge', 'कूल्हे उठाना', 'இடுப்பு உயர்த்துதல்'), pattern: 'hinge', muscles: ['glutes', 'hamstrings', 'core'], equipment: [], level: 1, impact: 'low', quiet: true, floor: true, seated: false, dose: reps(2, 10, 45),
    phases: [
      p(['Lie ready', 'लेटकर तैयार', 'படுத்துத் தயாராகுங்கள்'], ['Feet flat near your hips.', 'पैर ज़मीन पर, कूल्हों के पास।', 'பாதங்கள் தரையில், இடுப்புக்கு அருகில்.']),
      p(['Lift', 'उठाएँ', 'உயர்த்துங்கள்'], ['Press your heels and lift your hips.', 'एड़ियाँ दबाकर कूल्हे उठाएँ।', 'குதிகாலை அழுத்தி இடுப்பை உயர்த்துங்கள்.']),
      HOLD_TOP,
      p(['Lower', 'नीचे लाएँ', 'இறக்குங்கள்'], ['Come down slowly.', 'धीरे धीरे नीचे आएँ।', 'மெதுவாக இறங்குங்கள்.'])],
    setup: { en: ['Lie on your back on a mat, knees bent.', 'Arms rest by your sides.'], hi: ['चटाई पर पीठ के बल लेटें, घुटने मोड़ें।', 'हाथ बगल में रखें।'], ta: ['பாயில் மல்லாந்து படுத்து, முழங்கால்களை மடக்குங்கள்.', 'கைகள் பக்கத்தில் இருக்கட்டும்.'] },
    mistakes: { en: ['Arching the lower back to go higher.', 'Pushing with the neck.'], hi: ['ऊँचा उठने के लिए कमर मोड़ना।', 'गर्दन से ज़ोर लगाना।'], ta: ['உயரமாகப் போக இடுப்புப் பகுதியை வளைப்பது.', 'கழுத்தால் அழுத்துவது.'] },
    easier: null, harder: 'hip-hinge',
  },
  {
    id: 'wall-pushup', name: t('Wall push-up', 'दीवार पुश-अप', 'சுவர் புஷ்-அப்'), pattern: 'push', muscles: ['chest', 'triceps', 'shoulders', 'core'], equipment: ['wall'], level: 1, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 8, 45),
    phases: [
      p(['Lean ready', 'टिककर तैयार', 'சாய்ந்து தயாராகுங்கள்'], ['Body straight, hands on the wall.', 'शरीर सीधा, हाथ दीवार पर।', 'உடல் நேராக, கைகள் சுவரில்.']),
      p(['Bend your arms', 'कोहनी मोड़ें', 'கைகளை மடக்குங்கள்'], ['Bring your chest towards the wall.', 'छाती को दीवार की ओर लाएँ।', 'மார்பைச் சுவரை நோக்கிக் கொண்டுபோங்கள்.']),
      HOLD_LOW,
      p(['Push away', 'धकेलें', 'தள்ளுங்கள்'], ['Push back and breathe out.', 'साँस छोड़ते हुए पीछे धकेलें।', 'மூச்சை விட்டுத் தள்ளி நிமிருங்கள்.'])],
    setup: { en: ['Stand a little more than an arm away from the wall.', 'Hands at shoulder height, a little wider than shoulders.'], hi: ['दीवार से एक हाथ से थोड़ा ज़्यादा दूर खड़े हों।', 'हाथ कंधे की ऊँचाई पर, कंधों से थोड़ा चौड़े।'], ta: ['சுவரிலிருந்து ஒரு கை நீளத்துக்குச் சற்று தள்ளி நில்லுங்கள்.', 'கைகள் தோள் உயரத்தில், தோள்களைவிடச் சற்று அகலமாக.'] },
    mistakes: { en: ['Hips sagging or sticking out.', 'Shrugging the shoulders.'], hi: ['कूल्हे लटकना या पीछे निकलना।', 'कंधे कानों तक चढ़ाना।'], ta: ['இடுப்பு தொங்குவது அல்லது பின்னால் துருத்துவது.', 'தோள்களைக் காது வரை தூக்குவது.'] },
    easier: null, harder: 'incline-pushup',
  },
  {
    id: 'incline-pushup', name: t('Incline push-up', 'ऊँचा पुश-अप', 'சாய்வு புஷ்-அப்'), pattern: 'push', muscles: ['chest', 'triceps', 'shoulders', 'core'], equipment: ['chair'], level: 2, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 8, 60),
    phases: [
      p(['Hold the plank', 'शरीर सीधा रखें', 'உடலை நேராக வையுங்கள்'], ['Hands on the seat, body in one line.', 'हाथ कुर्सी पर, शरीर एक सीध में।', 'கைகள் இருக்கையில், உடல் ஒரே நேர்கோட்டில்.']),
      p(['Go down', 'नीचे जाएँ', 'கீழே போங்கள்'], ['Chest towards the seat, elbows back.', 'छाती कुर्सी की ओर, कोहनियाँ पीछे।', 'மார்பு இருக்கையை நோக்கி, முழங்கைகள் பின்னால்.']),
      HOLD_LOW,
      p(['Push up', 'ऊपर धकेलें', 'மேலே தள்ளுங்கள்'], ['Push the seat away and breathe out.', 'साँस छोड़ते हुए ऊपर धकेलें।', 'மூச்சை விட்டு மேலே தள்ளுங்கள்.'])],
    setup: { en: ['Put the chair against a wall so it cannot slide.', 'Hands on the front edge, step your feet back.'], hi: ['कुर्सी दीवार से सटाएँ ताकि खिसके नहीं।', 'हाथ आगे के किनारे पर, पैर पीछे ले जाएँ।'], ta: ['நாற்காலி நகராதபடி சுவரோடு ஒட்டி வையுங்கள்.', 'கைகளை முன் விளிம்பில் வைத்து, கால்களைப் பின்னால் கொண்டுபோங்கள்.'] },
    mistakes: { en: ['Hips dropping.', 'Elbows flaring straight out.'], hi: ['कूल्हे नीचे लटकना।', 'कोहनियाँ सीधे बाहर फैलाना।'], ta: ['இடுப்பு தொங்குவது.', 'முழங்கைகள் நேராக வெளியே விரிவது.'] },
    easier: 'wall-pushup', harder: 'pushup',
  },
  {
    id: 'pushup', name: t('Push-up', 'पुश-अप', 'புஷ்-அப்'), pattern: 'push', muscles: ['chest', 'triceps', 'shoulders', 'core'], equipment: [], level: 3, impact: 'low', quiet: true, floor: true, seated: false, dose: reps(2, 6, 60),
    phases: [
      p(['Hold the plank', 'शरीर सीधा रखें', 'உடலை நேராக வையுங்கள்'], ['Hands under shoulders, body in one line.', 'हाथ कंधों के नीचे, शरीर एक सीध में।', 'கைகள் தோளுக்குக் கீழே, உடல் ஒரே கோட்டில்.']),
      p(['Go down', 'नीचे जाएँ', 'கீழே போங்கள்'], ['Lower all of you together.', 'पूरा शरीर एक साथ नीचे।', 'முழு உடலையும் ஒன்றாக இறக்குங்கள்.']),
      HOLD_LOW,
      p(['Push up', 'ऊपर धकेलें', 'மேலே தள்ளுங்கள்'], ['Push the floor away and breathe out.', 'साँस छोड़ते हुए ज़मीन को धकेलें।', 'மூச்சை விட்டுத் தரையைத் தள்ளுங்கள்.'])],
    setup: { en: ['Hands a little wider than shoulders.', 'Squeeze your seat and tummy.'], hi: ['हाथ कंधों से थोड़े चौड़े।', 'पेट और कूल्हे कसें।'], ta: ['கைகள் தோள்களைவிடச் சற்று அகலமாக.', 'வயிற்றையும் பிட்டத்தையும் இறுக்குங்கள்.'] },
    mistakes: { en: ['Sagging in the middle.', 'Poking the chin forward.'], hi: ['बीच से शरीर झुक जाना।', 'ठोड़ी आगे निकालना।'], ta: ['நடுவில் உடல் தொங்குவது.', 'தாடையை முன்னால் நீட்டுவது.'] },
    easier: 'incline-pushup', harder: null,
  },
  {
    id: 'seated', name: t('Seated arm push', 'बैठकर हाथ ऊपर', 'உட்கார்ந்து கை மேலே'), pattern: 'push', muscles: ['shoulders', 'triceps', 'core'], equipment: ['chair'], level: 1, impact: 'low', quiet: true, floor: false, seated: true, dose: reps(2, 8, 45),
    phases: [
      p(['Sit tall', 'सीधे बैठें', 'நிமிர்ந்து உட்காருங்கள்'], ['Hands near your shoulders.', 'हाथ कंधों के पास।', 'கைகள் தோளுக்கு அருகில்.']),
      p(['Push up', 'ऊपर धकेलें', 'மேலே தள்ளுங்கள்'], ['Reach up only as far as is comfortable.', 'उतना ही ऊपर, जितना आराम से हो।', 'வசதியாக இருக்கும் அளவுக்கு மட்டும் உயர்த்துங்கள்.']),
      HOLD_TOP,
      p(['Lower', 'नीचे लाएँ', 'இறக்குங்கள்'], ['Bring your hands down slowly.', 'हाथ धीरे नीचे लाएँ।', 'கைகளை மெதுவாக இறக்குங்கள்.'])],
    setup: { en: ['Sit on a steady chair, both feet flat.', 'Let your shoulders drop.'], hi: ['पक्की कुर्सी पर बैठें, दोनों पैर ज़मीन पर।', 'कंधे ढीले छोड़ें।'], ta: ['உறுதியான நாற்காலியில், இரண்டு பாதமும் தரையில் வைத்து உட்காருங்கள்.', 'தோள்களைத் தளர்த்துங்கள்.'] },
    mistakes: { en: ['Leaning back.', 'Lifting the shoulders to the ears.'], hi: ['पीछे झुकना।', 'कंधे कानों तक उठाना।'], ta: ['பின்னால் சாய்வது.', 'தோள்களைக் காது வரை தூக்குவது.'] },
    easier: null, harder: 'bottle-press',
  },
  {
    id: 'bottle-press', name: t('Bottle overhead press', 'बोतल ऊपर उठाना', 'பாட்டிலை மேலே தூக்குதல்'), pattern: 'push', muscles: ['shoulders', 'triceps', 'core'], equipment: ['bottles'], level: 2, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 8, 60),
    phases: [
      p(['Ready', 'तैयार', 'தயார்'], ['Bottles at your shoulders.', 'बोतलें कंधों के पास।', 'பாட்டில்கள் தோளுக்கு அருகில்.']),
      p(['Press up', 'ऊपर उठाएँ', 'மேலே தூக்குங்கள்'], ['Push up over your head and breathe out.', 'साँस छोड़ते हुए सिर के ऊपर उठाएँ।', 'மூச்சை விட்டுத் தலைக்கு மேலே தூக்குங்கள்.']),
      HOLD_TOP,
      p(['Lower', 'नीचे लाएँ', 'இறக்குங்கள்'], ['Back to the shoulders, slowly.', 'धीरे से कंधों तक वापस।', 'மெதுவாகத் தோள் வரை இறக்குங்கள்.'])],
    setup: { en: ['Two closed water bottles of the same size.', 'Stand with soft knees, tummy firm.'], hi: ['एक जैसी दो बंद पानी की बोतलें।', 'घुटने ढीले, पेट कसा हुआ।'], ta: ['ஒரே அளவுள்ள, மூடிய இரண்டு தண்ணீர் பாட்டில்கள்.', 'முழங்கால்கள் தளர்வாக, வயிறு இறுக்கமாக.'] },
    mistakes: { en: ['Arching the back to get the arms up.', 'Using bottles that feel too heavy.'], hi: ['हाथ ऊपर ले जाने के लिए कमर मोड़ना।', 'बहुत भारी बोतल लेना।'], ta: ['கையைத் தூக்க முதுகை வளைப்பது.', 'மிகக் கனமான பாட்டில் எடுப்பது.'] },
    easier: 'seated', harder: null,
  },
  {
    id: 'bottle-row', name: t('Bent-over bottle row', 'झुककर बोतल खींचना', 'குனிந்து பாட்டில் இழுத்தல்'), pattern: 'pull', muscles: ['back', 'biceps', 'shoulders', 'core'], equipment: ['bottles'], level: 2, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 10, 60),
    phases: [
      p(['Hinge and hang', 'झुककर हाथ लटकाएँ', 'குனிந்து கைகளைத் தொங்கவிடுங்கள்'], ['Hips back, back long, arms down.', 'कूल्हे पीछे, पीठ सीधी, हाथ नीचे।', 'இடுப்பு பின்னால், முதுகு நேராக, கைகள் கீழே.']),
      p(['Pull', 'खींचें', 'இழுங்கள்'], ['Elbows go back past your ribs.', 'कोहनियाँ पसलियों से पीछे ले जाएँ।', 'முழங்கைகளை விலா எலும்பைத் தாண்டிப் பின்னால் கொண்டுபோங்கள்.']),
      p(['Squeeze', 'कसें', 'இறுக்குங்கள்'], ['Shoulder blades gently together.', 'कंधे के पीछे की हड्डियाँ धीरे से पास लाएँ।', 'தோள்பட்டை எலும்புகளை மெதுவாக நெருக்குங்கள்.']),
      p(['Lower', 'नीचे लाएँ', 'இறக்குங்கள்'], ['Let the arms down slowly.', 'हाथ धीरे नीचे लाएँ।', 'கைகளை மெதுவாக இறக்குங்கள்.'])],
    setup: { en: ['Hold a closed bottle in each hand.', 'Knees soft, look at the floor a little ahead.'], hi: ['हर हाथ में एक बंद बोतल।', 'घुटने ढीले, नज़र थोड़ा आगे ज़मीन पर।'], ta: ['ஒவ்வொரு கையிலும் ஒரு மூடிய பாட்டில்.', 'முழங்கால்கள் தளர்வாக, சற்று முன்னால் தரையைப் பாருங்கள்.'] },
    mistakes: { en: ['Rounding the back.', 'Jerking the bottles up.'], hi: ['पीठ गोल करना।', 'झटके से खींचना।'], ta: ['முதுகு வளைவது.', 'வெடுக்கென்று இழுப்பது.'] },
    easier: 'band-row', harder: null,
  },
  {
    id: 'band-row', name: t('Seated band row', 'बैठकर बैंड खींचना', 'உட்கார்ந்து பேண்ட் இழுத்தல்'), pattern: 'pull', muscles: ['back', 'biceps', 'shoulders', 'core'], equipment: ['band'], level: 1, impact: 'low', quiet: true, floor: true, seated: false, dose: reps(2, 10, 45),
    phases: [
      p(['Sit tall', 'सीधे बैठें', 'நிமிர்ந்து உட்காருங்கள்'], ['Arms long, band gently tight.', 'हाथ सीधे, बैंड हल्का तना हुआ।', 'கைகள் நீட்டி, பேண்ட் லேசாக இறுக்கமாக.']),
      p(['Pull', 'खींचें', 'இழுங்கள்'], ['Draw your elbows back by your sides.', 'कोहनियाँ बगल से पीछे खींचें।', 'முழங்கைகளைப் பக்கவாட்டில் பின்னால் இழுங்கள்.']),
      p(['Squeeze', 'कसें', 'இறுக்குங்கள்'], ['Shoulder blades gently together.', 'कंधे के पीछे की हड्डियाँ धीरे से पास लाएँ।', 'தோள்பட்டை எலும்புகளை மெதுவாக நெருக்குங்கள்.']),
      p(['Return', 'वापस', 'திரும்புங்கள்'], ['Reach forward slowly.', 'धीरे से हाथ आगे ले जाएँ।', 'மெதுவாகக் கைகளை முன்னால் கொண்டுபோங்கள்.'])],
    setup: { en: ['Sit on a mat, band around the middle of both feet.', 'Knees soft. Check the band for tears first.'], hi: ['चटाई पर बैठें, बैंड दोनों पैरों के बीच वाले हिस्से पर।', 'घुटने ढीले। पहले देख लें कि बैंड फटा न हो।'], ta: ['பாயில் உட்கார்ந்து, பேண்டை இரண்டு பாதங்களின் நடுப்பகுதியில் சுற்றுங்கள்.', 'முழங்கால்கள் தளர்வாக. முதலில் பேண்ட் கிழிந்திருக்கிறதா என்று பாருங்கள்.'] },
    mistakes: { en: ['Leaning far back to pull.', 'Letting the band snap forward.'], hi: ['खींचते समय बहुत पीछे झुकना।', 'बैंड को झटके से छोड़ना।'], ta: ['இழுக்கும்போது மிகவும் பின்னால் சாய்வது.', 'பேண்டைச் சட்டென்று விடுவது.'] },
    easier: null, harder: 'bottle-row',
  },
  {
    id: 'back-extension', name: t('Back extension', 'पेट के बल छाती उठाना', 'குப்புறப் படுத்து மார்பு உயர்த்துதல்'), pattern: 'core', muscles: ['back', 'glutes', 'hamstrings'], equipment: [], level: 2, impact: 'low', quiet: true, floor: true, seated: false, dose: reps(2, 8, 45),
    phases: [
      p(['Lie face down', 'पेट के बल लेटें', 'குப்புறப் படுங்கள்'], ['Arms by your sides, look down.', 'हाथ बगल में, नज़र नीचे।', 'கைகள் பக்கத்தில், பார்வை கீழே.']),
      p(['Lift a little', 'थोड़ा उठें', 'சற்று உயருங்கள்'], ['Raise your chest a few inches.', 'छाती को थोड़ा सा उठाएँ।', 'மார்பைக் கொஞ்சம் மட்டும் உயர்த்துங்கள்.']),
      HOLD_TOP,
      p(['Lower', 'नीचे आएँ', 'இறங்குங்கள்'], ['Rest down slowly.', 'धीरे से नीचे आराम करें।', 'மெதுவாகக் கீழே வாருங்கள்.'])],
    setup: { en: ['Lie on a mat, legs long and resting.', 'Keep your neck in line with your back.'], hi: ['चटाई पर लेटें, पैर सीधे और ढीले।', 'गर्दन पीठ की सीध में रखें।'], ta: ['பாயில் படுத்து, கால்களை நீட்டித் தளர்வாக வையுங்கள்.', 'கழுத்து முதுகுக்கு நேராக இருக்கட்டும்.'] },
    mistakes: { en: ['Lifting as high as you can.', 'Throwing the head back.'], hi: ['जितना हो सके उतना ऊँचा उठना।', 'सिर पीछे फेंकना।'], ta: ['முடிந்த அளவு உயரமாகத் தூக்குவது.', 'தலையைப் பின்னால் சாய்ப்பது.'] },
    easier: 'bird-dog', harder: null,
  },
  {
    id: 'calf-raise', name: t('Calf raise', 'पंजों पर उठना', 'முன் பாதத்தில் உயர்தல்'), pattern: 'mobility', muscles: ['calves'], equipment: [], level: 1, impact: 'low', quiet: true, floor: false, seated: false, dose: reps(2, 12, 30),
    phases: [TALL,
      p(['Rise', 'ऊपर उठें', 'உயருங்கள்'], ['Lift your heels high.', 'एड़ियाँ ऊपर उठाएँ।', 'குதிகாலை மேலே தூக்குங்கள்.']),
      HOLD_TOP,
      p(['Lower', 'नीचे आएँ', 'இறங்குங்கள்'], ['Heels down slowly.', 'एड़ियाँ धीरे नीचे।', 'குதிகாலை மெதுவாக இறக்குங்கள்.'])],
    setup: { en: ['Feet hip wide.', 'Hold a wall or chair if you wobble.'], hi: ['पैर कूल्हों जितने खुले।', 'डगमगाएँ तो दीवार या कुर्सी पकड़ें।'], ta: ['கால்கள் இடுப்பு அகலத்தில்.', 'தடுமாறினால் சுவர் அல்லது நாற்காலியைப் பிடியுங்கள்.'] },
    mistakes: { en: ['Rolling onto the outer edges of the feet.', 'Bouncing.'], hi: ['पैरों के बाहरी किनारों पर झुकना।', 'उछलना।'], ta: ['பாதத்தின் வெளி ஓரத்தில் சாய்வது.', 'துள்ளுவது.'] },
    easier: null, harder: null,
  },
  {
    id: 'front-plank', name: t('Front plank', 'प्लैंक', 'பிளாங்க்'), pattern: 'core', muscles: ['core', 'shoulders', 'glutes'], equipment: [], level: 2, impact: 'low', quiet: true, floor: true, seated: false, dose: secs(2, 20, 30),
    phases: [
      p(['Set up', 'तैयारी', 'தயாராகுங்கள்'], ['Forearms and knees on the mat.', 'कोहनी से हाथ तक और घुटने चटाई पर।', 'முன்கைகளும் முழங்கால்களும் பாயில்.']),
      p(['Lift', 'उठें', 'உயருங்கள்'], ['Knees up, body in one line.', 'घुटने उठाएँ, शरीर एक सीध में।', 'முழங்கால்களைத் தூக்கி, உடலை ஒரே கோடாக்குங்கள்.']),
      p(['Hold', 'रोकें', 'நிலைத்திருங்கள்'], ['Tummy firm. Keep breathing.', 'पेट कसें। साँस चलती रहे।', 'வயிறு இறுக்கம். மூச்சை நிறுத்தாதீர்கள்.']),
      p(['Lower', 'नीचे आएँ', 'இறங்குங்கள்'], ['Knees down gently.', 'घुटने धीरे से नीचे।', 'முழங்கால்களை மெதுவாக வையுங்கள்.'])],
    setup: { en: ['Elbows under your shoulders.', 'Stay on your knees if the full plank is too much.'], hi: ['कोहनियाँ कंधों के नीचे।', 'पूरा प्लैंक भारी लगे तो घुटनों पर रहें।'], ta: ['முழங்கைகள் தோளுக்குக் கீழே.', 'முழு பிளாங்க் கடினமாக இருந்தால் முழங்காலிலேயே இருங்கள்.'] },
    mistakes: { en: ['Hips sagging.', 'Hips pushed up high.', 'Holding your breath.'], hi: ['कूल्हे लटकना।', 'कूल्हे बहुत ऊँचे करना।', 'साँस रोकना।'], ta: ['இடுப்பு தொங்குவது.', 'இடுப்பை உயரத் தூக்குவது.', 'மூச்சைப் பிடித்துக்கொள்வது.'] },
    easier: 'bird-dog', harder: 'side-plank',
  },
  {
    id: 'side-plank', name: t('Side plank', 'साइड प्लैंक', 'பக்கவாட்டு பிளாங்க்'), pattern: 'core', muscles: ['core', 'hips', 'shoulders'], equipment: [], level: 3, impact: 'low', quiet: true, floor: true, seated: false, dose: secs(2, 15, 30),
    phases: [
      p(['Lie on your side', 'करवट लेटें', 'ஒருக்களித்துப் படுங்கள்'], ['Elbow under your shoulder.', 'कोहनी कंधे के नीचे।', 'முழங்கை தோளுக்குக் கீழே.']),
      p(['Lift', 'उठें', 'உயருங்கள்'], ['Raise your hips into one line.', 'कूल्हे उठाकर शरीर एक सीध में।', 'இடுப்பைத் தூக்கி உடலை ஒரே கோடாக்குங்கள்.']),
      p(['Hold', 'रोकें', 'நிலைத்திருங்கள்'], ['Stay long and keep breathing.', 'शरीर लंबा रखें, साँस लेते रहें।', 'உடலை நீட்டி வைத்து, மூச்சு விடுங்கள்.']),
      p(['Lower', 'नीचे आएँ', 'இறங்குங்கள்'], ['Hips down slowly, then change sides.', 'कूल्हे धीरे नीचे, फिर दूसरी करवट।', 'இடுப்பை மெதுவாக இறக்கி, மறுபக்கம் செய்யுங்கள்.'])],
    setup: { en: ['Feet stacked, or bend your knees to make it easier.', 'Do both sides.'], hi: ['पैर एक के ऊपर एक, आसान करना हो तो घुटने मोड़ें।', 'दोनों तरफ़ करें।'], ta: ['பாதங்கள் ஒன்றின்மேல் ஒன்று; எளிதாக்க முழங்கால்களை மடக்கலாம்.', 'இரண்டு பக்கமும் செய்யுங்கள்.'] },
    mistakes: { en: ['Rolling forward or back.', 'Sinking into the shoulder.'], hi: ['आगे या पीछे लुढ़कना।', 'कंधे में धँस जाना।'], ta: ['முன்னாலோ பின்னாலோ சாய்வது.', 'தோளில் அழுந்திப் போவது.'] },
    easier: 'front-plank', harder: null,
  },
  {
    id: 'bird-dog', name: t('Bird dog', 'बर्ड डॉग', 'பறவை நாய் நிலை'), pattern: 'core', muscles: ['core', 'back', 'glutes'], equipment: [], level: 1, impact: 'low', quiet: true, floor: true, seated: false, dose: reps(2, 8, 30),
    phases: [
      p(['Reach', 'फैलाएँ', 'நீட்டுங்கள்'], ['One arm forward, the opposite leg back.', 'एक हाथ आगे, उलटा पैर पीछे।', 'ஒரு கை முன்னால், எதிர்க் கால் பின்னால்.']),
      HOLD_TOP,
      p(['Return', 'वापस', 'திரும்புங்கள்'], ['Come back slowly, then change sides.', 'धीरे लौटें, फिर दूसरी तरफ़।', 'மெதுவாகத் திரும்பி, மறுபக்கம் செய்யுங்கள்.'])],
    setup: { en: ['Hands under shoulders, knees under hips.', 'A folded cloth can cushion your knees.'], hi: ['हाथ कंधों के नीचे, घुटने कूल्हों के नीचे।', 'घुटनों के नीचे मुड़ा कपड़ा रख सकते हैं।'], ta: ['கைகள் தோளுக்குக் கீழே, முழங்கால்கள் இடுப்புக்குக் கீழே.', 'முழங்காலுக்கு அடியில் மடித்த துணி வைக்கலாம்.'] },
    mistakes: { en: ['Hips tipping to one side.', 'Kicking the leg too high.'], hi: ['कूल्हे एक तरफ़ झुकना।', 'पैर बहुत ऊँचा उठाना।'], ta: ['இடுப்பு ஒரு பக்கம் சாய்வது.', 'காலை மிக உயரத் தூக்குவது.'] },
    easier: null, harder: 'dead-bug',
  },
  {
    id: 'dead-bug', name: t('Dead bug', 'डेड बग', 'மல்லாந்த கை கால் பயிற்சி'), pattern: 'core', muscles: ['core', 'hips'], equipment: [], level: 2, impact: 'low', quiet: true, floor: true, seated: false, dose: reps(2, 8, 30),
    phases: [
      p(['Reach out', 'दूर फैलाएँ', 'நீட்டுங்கள்'], ['Opposite arm and leg go long and low.', 'उलटे हाथ और पैर को दूर और नीचे ले जाएँ।', 'எதிரெதிர் கையையும் காலையும் நீட்டித் தாழ்த்துங்கள்.']),
      HOLD_TOP,
      p(['Return', 'वापस', 'திரும்புங்கள்'], ['Bring them back, then change sides.', 'वापस लाएँ, फिर दूसरी तरफ़।', 'திரும்பக் கொண்டுவந்து, மறுபக்கம் செய்யுங்கள்.'])],
    setup: { en: ['Lie on your back, arms up, knees above hips.', 'Press your lower back gently down.'], hi: ['पीठ के बल लेटें, हाथ ऊपर, घुटने कूल्हों के ऊपर।', 'कमर को धीरे से ज़मीन से लगाएँ।'], ta: ['மல்லாந்து படுத்து, கைகள் மேலே, முழங்கால்கள் இடுப்புக்கு மேலே.', 'கீழ் முதுகை மெதுவாகத் தரையோடு அழுத்துங்கள்.'] },
    mistakes: { en: ['Lower back lifting off the floor.', 'Moving too fast.'], hi: ['कमर का ज़मीन से उठना।', 'बहुत तेज़ करना।'], ta: ['கீழ் முதுகு தரையை விட்டு எழுவது.', 'மிக வேகமாகச் செய்வது.'] },
    easier: 'bird-dog', harder: 'front-plank',
  },
  {
    id: 'march', name: t('Marching in place', 'एक जगह कदमताल', 'நின்ற இடத்தில் நடை'), pattern: 'cardio', muscles: ['hips', 'quads', 'calves', 'core'], equipment: [], level: 1, impact: 'low', quiet: true, floor: false, seated: false, dose: secs(2, 30, 30),
    phases: [
      p(['Knee up', 'घुटना ऊपर', 'முழங்கால் மேலே'], ['Lift one knee, swing the opposite arm.', 'एक घुटना उठाएँ, उलटा हाथ आगे।', 'ஒரு முழங்காலைத் தூக்கி, எதிர்க் கையை வீசுங்கள்.']),
      p(['Foot down', 'पैर नीचे', 'பாதம் கீழே'], ['Place it softly and change sides.', 'पैर धीरे रखें, दूसरी तरफ़।', 'மென்மையாக வைத்து, மறுபக்கம் செய்யுங்கள்.'])],
    setup: { en: ['Stand tall with room around you.', 'Go at a pace where you can still talk.'], hi: ['आस पास जगह रखकर सीधे खड़े हों।', 'इतनी रफ़्तार रखें कि बात कर सकें।'], ta: ['சுற்றிலும் இடம் விட்டு நேராக நில்லுங்கள்.', 'பேச முடிகிற வேகத்தில் செய்யுங்கள்.'] },
    mistakes: { en: ['Stamping.', 'Leaning back.'], hi: ['पैर पटकना।', 'पीछे झुकना।'], ta: ['காலை ஓங்கி மிதிப்பது.', 'பின்னால் சாய்வது.'] },
    easier: null, harder: 'step-jack',
  },
  {
    id: 'step-jack', name: t('Step jack', 'कदम वाला जंपिंग जैक', 'குதிக்காத ஜம்பிங் ஜாக்'), pattern: 'cardio', muscles: ['hips', 'shoulders', 'calves', 'quads'], equipment: [], level: 2, impact: 'low', quiet: true, floor: false, seated: false, dose: secs(2, 30, 30),
    phases: [
      p(['Step out', 'बाहर कदम', 'பக்கவாட்டில் அடி'], ['One foot to the side, arms up.', 'एक पैर बगल में, हाथ ऊपर।', 'ஒரு காலைப் பக்கத்தில் வைத்து, கைகளை உயர்த்துங்கள்.']),
      p(['Step in', 'वापस', 'திரும்புங்கள்'], ['Feet together, arms down. Change sides.', 'पैर पास, हाथ नीचे। दूसरी तरफ़।', 'காலைச் சேர்த்து, கைகளை இறக்குங்கள். மறுபக்கம்.'])],
    setup: { en: ['Clear some space on both sides.', 'Keep your arms lower if your shoulders prefer it.'], hi: ['दोनों तरफ़ थोड़ी जगह रखें।', 'कंधों को आराम न हो तो हाथ नीचे ही रखें।'], ta: ['இரண்டு பக்கமும் இடம் விடுங்கள்.', 'தோளுக்கு வசதி இல்லையென்றால் கைகளைத் தாழ்வாகவே வையுங்கள்.'] },
    mistakes: { en: ['Landing hard.', 'Knee rolling inwards on the step.'], hi: ['पैर ज़ोर से रखना।', 'कदम पर घुटना अंदर मुड़ना।'], ta: ['காலை அழுத்தி இடிப்பது.', 'அடி வைக்கும்போது முழங்கால் உள்ளே சாய்வது.'] },
    easier: 'march', harder: null,
  },
  {
    id: 'cat-cow', name: t('Cat-cow', 'कैट-काउ', 'பூனை-பசு அசைவு'), pattern: 'mobility', muscles: ['back', 'core'], equipment: [], level: 1, impact: 'low', quiet: true, floor: true, seated: false, dose: reps(1, 6, 20),
    phases: [
      p(['Round up', 'पीठ गोल करें', 'முதுகை வளைத்து உயர்த்துங்கள்'], ['Breathe out, tuck your chin.', 'साँस छोड़ें, ठोड़ी अंदर।', 'மூச்சை விட்டு, தாடையை உள்ளிழுங்கள்.']),
      HOLD_TOP,
      p(['Let it dip', 'पीठ नीचे जाने दें', 'முதுகைத் தாழ்த்துங்கள்'], ['Breathe in, look a little up.', 'साँस लें, नज़र थोड़ी ऊपर।', 'மூச்சை இழுத்து, சற்று மேலே பாருங்கள்.']),
      HOLD_LOW],
    setup: { en: ['Hands under shoulders, knees under hips.', 'Move gently, only as far as is comfortable.'], hi: ['हाथ कंधों के नीचे, घुटने कूल्हों के नीचे।', 'धीरे चलें, उतना ही जितना आराम से हो।'], ta: ['கைகள் தோளுக்குக் கீழே, முழங்கால்கள் இடுப்புக்குக் கீழே.', 'வசதியாக இருக்கும் அளவுக்கு மட்டும் மெதுவாக அசையுங்கள்.'] },
    mistakes: { en: ['Forcing the neck.', 'Rushing the breath.'], hi: ['गर्दन पर ज़ोर डालना।', 'साँस में जल्दी करना।'], ta: ['கழுத்தை வலுக்கட்டாயமாக வளைப்பது.', 'மூச்சை அவசரப்படுத்துவது.'] },
    easier: null, harder: null,
  },
];

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));
export const byId = (id) => BY_ID.get(id) ?? null;
