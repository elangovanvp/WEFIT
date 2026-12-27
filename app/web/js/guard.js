// Khamoshi Guard: the app always knows what should be said next, so silence or other words
// mean something. Plain code decides first. Prism is asked only when code is not sure.

/** Hindi is spelled in more than one way: a dot or a half moon over a letter, and the dot under it is often left out. All of them are one word here. */
const plain = (s) => (s || '').normalize('NFD').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902').replace(/[\u2018\u2019]/g, "'").normalize('NFC');
const TYPED = /\b(h+a+i+y?s+h+a+h*|a+i+l+a+s+a+h*)(?=!| |$)/g; // the two answers in Latin letters, as the English screen shows them
const tidy = (s) => plain(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').replace(/\bcan not\b/g, 'cannot').replace(TYPED, (w) => (w[0] === 'h' ? plain('हईशा') : 'ஐலசா')).trim();
const re = (r) => new RegExp(plain(r.source), r.flags);

const WORDS = {
  pain: [
    // hurt, chest, heart
    'दर्द', 'चोट', 'मोच', 'पेन', 'सीने', 'सीना', 'छाती', 'दिल में', 'दिल की', 'धड़क', 'दिल तेज़', 'दिल बहुत', 'भारीपन', 'तकलीफ़', 'खिंचाव', 'कमर पकड़', 'दिल घबरा', 'जकड़', 'अकड़', 'सुन्न', 'दुख रह', 'दुखत', 'ऐंठन', 'नस चढ़', 'झनझन', 'झटका लग', 'வலி', 'நெஞ்சு', 'நெஞ்ச', 'மார்பு', 'மார்பில்', 'இதய', 'மரத்து', 'சுளுக்கு', 'நோவு', 'நோகு', 'பிடிச்சுக்கி', 'பிடிச்சிருக்', 'பிடித்துக்கொண்ட', 'pain', 'hurt', 'chest', 'heart', 'numb', 'cramp*', 'ouch', 'sprain*', 'left arm', 'palpitat*', 'pulled a muscle', 'pulled my', 'pulled something', 'pulled a ham', 'बाएँ हाथ', 'बायाँ हाथ', 'இடது கை', 'இடுப்பு பிடி', 'சுளுக்', 'வேகமா துடிக்', 'tingl*',
    // dizzy, sick
    'चक्कर', 'कुछ घूम', 'सब घूम', 'अच्छा महसूस नहीं', 'सामने अँधेरा', 'सिर घूम', 'सर घूम', 'डिज़ी', 'उल्टी', 'उलटी', 'मितली', 'जी मचल', 'बेहोश', 'घबराहट', 'घबरा रह', 'बेचैन', 'तबीयत', 'तबियत', 'ठीक नहीं', 'ठीक नही', 'अच्छा नहीं लग', 'अँधेरा छा', 'अंधेरा छा', 'आगे अँधेरा', 'आगे अंधेरा', 'बुखार', 'बुख़ार', 'தலை சுத்த', 'தலை சுற்ற', 'தலைசுற்ற', 'கிறுகிறு', 'மயக்க', 'வாந்தி', 'குமட்ட', 'படபட', 'சரியில்ல', 'சரி இல்ல', 'நல்லா இல்ல', 'நல்லாயில்ல', 'இருட்டிக்', 'இருட்டுது', 'காய்ச்சல்',
    'dizzy', 'faint*', 'nause*', 'pass out', 'passing out', 'passed out', 'black out', 'blacking out', 'blackout', 'collaps*', 'spinning', 'feel sick', 'feeling sick', 'be sick', 'feel ill', 'vomit*', 'throw up', 'unwell', 'not well', 'light headed', 'lightheaded', 'not okay', 'not ok', 'not good', 'not fine', 'not feeling', "don't feel", 'do not feel', 'it burns', 'fever', 'black before', 'going dark',
    // cannot breathe. "Not back yet" is something else, see NOT_YET
    'साँस नहीं आ रही', 'सांस नहीं आ रही', 'साँस नहीं ले', 'साँस नहीं ली', 'साँस ही नहीं', 'साँस लेने में', 'सांस लेने में', 'साँस फँस', 'साँस अटक', 'साँस की दिक्कत', 'सांस की दिक्कत', 'साँस रुक रह', 'सांस रुक रह', 'दम घुट', 'மூச்சு விட முடிய', 'மூச்சு முட்ட', 'மூச்சு திணற', 'மூச்சுத் திணற', 'மூச்சு வரல', 'மூச்சு வரவில்ல', 'மூச்சே வர', 'மூச்சு அடைக்', 'மூச்சு விட கஷ்ட', "can't breathe", 'cannot breathe', 'shortness of breath', 'short of breath',
    'साँस उखड़', 'गला बंद', 'गला घुट', 'इनहेलर', 'इन्हेलर', 'अस्थमा', 'दमे का दौरा', 'ஆஸ்துமா', 'இன்ஹேலர்', 'inhaler', 'asthma', 'wheez*', 'choking', 'throat is closing',
    // eyes, sugar, a body that gives way
    'धुंधला', 'धुँधला', 'तारे दिख', 'होश नहीं', 'गिरने वाल', 'गिर रह', 'गिर जाऊँ', 'गिर जाऊं', 'शुगर गिर', 'शुगर कम', 'शुगर लो', 'जवाब दे दिया', 'करंट सा', 'टीस', 'मरोड़', 'नब्ज़', 'ठंडे पड़', 'மங்குது', 'மங்கலா', 'பூச்சி பறக்', 'ஜில்லுனு ஆ', 'காது அடைக்', 'புரட்டுது', 'வேதனை', 'பிசகி', 'புடிச்சிகி', 'புடிச்சுகி', 'புடிச்சிக்கி', 'புடிச்சுக்கி', 'சுகர் இறங்', 'சுகர் கம்மி', 'சுகர் குறை', 'கீழே விழப்', 'கண்ணு கட்டுது', 'கண்ண கட்டுது', 'கண்ணைக் கட்ட', 'கண்ணக் கட்ட', 'கண்ணைக்கட்ட', 'விழப்போற', 'விழப் போற', 'விழுந்துடுவே', 'விழுந்துருவே',
    'blurry', 'blurred', 'seeing double', 'see double', 'see stars', 'seeing stars', 'my vision', "can't see", 'cannot see', 'woozy', 'clammy', 'buckled', 'gave out', 'giving way', 'sharp stab', 'stabbing', 'low sugar', 'sugar is low', 'sugar is dropping', 'my jaw', 'cannot feel my', "can't feel my",
    // help
    'बचाओ', 'मदद', 'हेल्प', 'गिर गय', 'गिर गई', 'गिर गए', 'गिर पड़', 'फिसल', 'एम्बुलेंस', 'एंबुलेंस', 'डॉक्टर', 'டாக்டர்', 'doctor', 'help', 'ambulance', 'i fell', 'i slipped', 'foot slipped', 'ஆம்புலன்ஸ்', 'டாக்டர', 'வழுக்கி', 'உடம்பு முடியல', 'உடம்புக்கு முடியல', 'கண்ணு இருட்ட', 'கண் இருட்ட', 'மூச்சு இழுக்', 'உதவி', 'காப்பாத்', 'விழுந்து', 'உயிர்',
    // said when something is badly wrong
    'इमरजेंसी', 'इमरजेन्सी', '112', 'एंजाइना', 'मुँह टेढ़ा', 'दिखना बंद', 'दिखाई नहीं दे', 'आँखों के सामने', 'सिर फट', 'सर फट', 'माथा घूम', 'दिल ज़ोर से', 'दिल बैठा जा', 'हवा नहीं मिल', 'लग गई मुझे', 'मुझे लग गई', 'எமர்ஜென்சி', 'அவசரம்', 'தல சுத்த', 'தல சுத்து', 'வாய் கோண', 'மூச்சே விட முடிய', 'மூச்சு நிக்', 'மூச்சு நின்ன', 'தசை பிடி', 'தசைப் பிடி', 'கண்ணு தெரிய', 'கண் தெரிய', 'emergency', 'angina', 'droop*', 'stroke', 'headache*', 'going black', 'seeing spots', 'see spots', 'gasping', 'need air', 'hit my head', 'tripped', 'ow',
    // broken, bleeding, swollen
    'हड्डी', 'फ्रैक्चर', 'फ़्रैक्चर', 'ख़ून', 'खून', 'सूज', 'जलन', 'ज़ख्म', 'ज़ख़्म', 'जख्म', 'घाव', 'நரம்பு', 'எலும்பு', 'ரத்த', 'காயம்', 'அடிபட்ட', 'அடி பட்ட', 'வீங்கி', 'வீக்க', 'injur*', 'fracture*', 'bleed*', 'blood', 'swollen', 'my bone', 'twisted my',
  ],
  stop: ['रुको', 'रुकिए', 'रुकिये', 'रुकना', 'रुक जा', 'यहीं रुक', 'रुकते हैं', 'रोको', 'रोक दो', 'बंद करो', 'बस करो', 'अब बस', 'बस अब', 'बस यहीं', 'ठहरो', 'நிறுத்த', 'நிறுத்து', 'இதோடு', 'போதும்', 'நில்லு', 'stop', 'pause', 'wait', 'स्टॉप', 'ஸ்டாப்'],
};
/** "My breath is not back yet" asks for more rest. Said in the middle of a set it is a reason to stop and ask. */
const NOT_YET = ['साँस नहीं आई', 'सांस नहीं आई', 'साँस नहीं लौट', 'सांस नहीं लौट', 'இன்னும் மூச்சு வர', 'மூச்சு இன்னும் வர', 'not back yet'];
// Lines that contain a stop word on purpose must not stop the workout.
const HARMLESS = re(/पसीन|வலிமை|waiting|चोटी\S*|चोटियाँ|हमदर्द\S*|bus stops?|सीना (चौड़|तान)\S*|छाती (चौड़|तान)\S*|ख़ून (में है|खौल\S*|चूस\S*|पसीन\S*)|हड्डी तोड़|पेन (ड्राइव|दो|कहाँ)|heart and soul|heart is in it|blood (is )?(pumping|boiling)|treasure chest|நெஞ்ச(ு|ை) நிமிர்\S*|ரத்தம் கொதிக்\S*|உயிர(்|ைக்) கொடுத்து|(सुबह |रोज़ |मुझे )?डॉक्टर (ने बोला|ने कहा|बनना)\S*|stroke of luck/g); // sweat, strength, waiting, a plait, somebody who feels with you, a proud chest, blood that boils, a pen
/** One English word must stand alone: a painter is no pain and a hearty meal no heart. A star allows any ending. Hindi and Tamil glue their endings on, so there a part is enough. */
const ONE = /^[a-z]+\*?$/, within = (said, w) => { const x = tidy(w); return ONE.test(w) ? new RegExp(`(?:^| )${x}${w.endsWith('*') ? '' : "(?:s|es|ed|ing|ful|y)?(?='?s? |'?s?$)"}`).test(said) && !(BUT[x]?.test(said)) : said.includes(x); };
const BUT = { heart: /\bhearty\b/, help: /\bhelp(ing|ful|ed)\b/ };
/** "Do not stop!" asks for the opposite of stopping. */
const GO_ON = re(/मत रुक(ो|ना|िए)|नहीं रुक[ाी](?= |$)|रुक[ाी] नहीं(?= |$)|रुकने वाल[ाी] नहीं|நிறுத்தல(?= |$)|நிறுத்த மாட்டேன்|रुक(ो|ना) (मत|नहीं)( है)?|नहीं रुक(ेंगे|ूँगा|ूँगी|ना)( है)?|நிறுத்தாத\S*|(?:don't|do not|dont) stop/g);
/** "No pain" is not pain. Only the plain forms: "the pain does not go away" is something else. */
const NO_PAIN = re(/((घुटने|घुटनों|पैर|पैरों|हाथ|हाथों|कमर|पीठ|कंधे|कंधों|गर्दन|टखने|कहीं|शरीर|जाँघ|सिर|पेट|मुझे|मेरे) (में )?)?(अब )?(कोई |कुछ )?(दर्द|चोट|तकलीफ़|दिक्कत|परेशानी|समस्या|प्रॉब्लम)( (वर्द|वगैरह|तो|भी|बिल्कुल|बिलकुल|कुछ|अभी|अब|कहीं))* नहीं( है| हुई| हुआ| लगी)?(?= |$)(?! (जा|कम|सह|रुक|था|थी|बंद|गया|ख़त्म))|((முட்டி|முட்டில|முதுகு|முதுகுல|கால்|கால்ல|கை|கைல|தலை|தலைல|இடுப்பு|இடுப்புல|தோள்) )?(ஒரு |எந்த |ஒண்ணும் |ஒன்னும் |ஒன்றும் )?(வலி|வலியும்|வலியே|காயம்|காயமும்|பிரச்\S*|தொந்தரவு\S*)( (எதுவும்|எதுவுமே|ஏதும்|எல்லாம்|எங்கயும்|எங்கேயும்|ஒண்ணும்|ஒன்னும்|ஒன்றும்|இப்ப|இப்போ|இப்போது))* இல்ல(ை|ங்க|ைங்க)?(?= |$)|\bno (knee |back |leg |shoulder |neck |ankle )?pain\b|\b(it |that )?(doesn't|does not|isn't|is not|nothing|not) hurt(s|ing)?( (at all|anywhere|now|any ?more))?(?= |$)|வலிக்கல(?= |$)|\b(koi )?dard nahi+n?( hai)?\b|\bvali illa\b|तब(ी|ि)यत( (एकदम|बिल्कुल|बिलकुल|तो|भी|अब|बहुत|पूरी|काफ़ी))* (ठीक|बढ़िया|मस्त|अच्छी|सही)( है| हैं)?(?= |$)(?! नहीं)|दर्द तो नहीं है|(कोई |कुछ )?(चक्कर|उल्टी|उलटी|मितली|घबराहट|बेचैनी|बुखार|बुख़ार|सुन्न|सूजन|जलन|ऐंठन|मोच)( (वक्कर|वगैरह|तो|भी|बिल्कुल|बिलकुल|अभी|अब|सा|जैसा))* नहीं( है| आ रहा| आ रही| आए| आया| आई| हो रहा| हो रही| हुआ| हुई| लग रहा| लग रही)*(?= |$)(?! (जा|कम|सह|रुक|था|थी|थे|बंद|गया|ख़त्म|ऐसा))|(दिल की )?धड़कन( (एकदम|बिल्कुल|बिलकुल|तो|भी|अब))* (ठीक|नॉर्मल|सामान्य) है(?= |$)|(मदद|हेल्प|डॉक्टर|एम्बुलेंस|एंबुलेंस) (की ज़रूरत )?नहीं( चाहिए| है)?(?= |$)|(மயக்கம்|மயக்கமா|வாந்தி|படபடப்பு|காய்ச்சல்|கிறுகிறுப்பு|குமட்டல்|வீக்கம்)( (எதுவும்|எதுவுமே|ஏதும்|எல்லாம்|ஒண்ணும்|ஒன்னும்|ஒன்றும்|இப்ப|இப்போ|வர|வரவே))* இல்ல(ை|ங்க|ைங்க)?(?= |$)|(தலை|தல) (சுத்தல|சுற்றவில்லை|சுத்தவே இல்ல(ை|ங்க)?|சுத்துறது இல்ல(ை|ங்க)?)(?= |$)|வலிக்கவே இல்ல(ை|ங்க)?(?= |$)|(पहले दर्द था )?(अब )?दर्द( (अब|तो|भी|बिल्कुल|बिलकुल|पूरा))* (चला गया|ग़ायब|गायब|ठीक है|ठीक हो गया|ख़त्म हो गया|खत्म हो गया|नहीं रहा)( हो गया| है)?(?= |$)(?! (था|थी|जा|पर|लेकिन))|पहले दर्द था अब नहीं( है)?(?= |$)|(வலி|வலிலாம்)( (இப்ப|இப்போ|எல்லாம்|முழுசா))* (போயிடுச்சு|போயிருச்சு|போச்சு|போய்டுச்சு|சரியாயிடுச்சு|சரியாகிடுச்சு)(?= |$)|\b(the |my |all )?pain (is |has |went |just |now |all )*(gone|away)\b(?! (up|but|and))|\b(nobody|no one) (is |got )?hurt\b|வாந்தி வரல(?= |$)|(உதவி|டாக்டர்|ஆம்புலன்ஸ்) (வேண்டாம்|வேணாம்|தேவையில்ல(ை)?|தேவை இல்ல(ை)?)(?= |$)|\b(not|never|isn't|no) (feeling |getting |really |at all |even )?(dizzy|dizziness|nausea|nauseous|faint|numb|injured|bleeding|sick|headache|fever)( (at all|now|any ?more))?\b|\b(don't|do not|no) need (any |a |an )?(help|doctor|ambulance)\b/g);
/** "I am not tired" is good news as well, and no wish for fewer. "Not so tired" stays a doubt. */
const NOT_TIRED = re(/(^| )(थक[ाीे]?( हु[आईए])?|थकान|थकावट) नहीं( (हुआ|हुई|लग))?( रह[ाीे])?( (है|हूँ|हूं|हैं))?(?= |$)|(^| )नहीं थक[ाीे]( (हूँ|हूं|है|हैं))?(?= |$)|(^| )(களைப்பு|களைப்பா|களைப்பாக|சோர்வு|சோர்வா|சோர்வாக|டயர்டு|டயர்டா|டயர்ட்) இல்ல(ை)?(?= |$)|\bnot (at all )?tired\b( at all)?|\bthak[aei]? na(hi|hin|hee)n?\b( (hu|hoon|hun|hai))?/g);
/** "Not much pain" is some pain, however it is put. */
const SOME_PAIN = re(/(ज़्यादा|बहुत|इतन[ाी]|उतन[ाी]|काफ़ी|ख़ास|तेज़)( (तो|भी|सा|सी|कुछ|कोई))? (दर्द|तकलीफ़|चोट)|(दर्द|तकलीफ़|चोट)( (तो|भी|अब|अभी|है|मगर))? (ज़्यादा|बहुत|इतन[ाी]|उतन[ाी]|ख़ास|तेज़)( (तो|भी|कुछ))? नहीं|(ரொம்ப|அதிக|பெரிய|பெருசா|அவ்வளவ|அவ்ள|இவ்வளவ)\S* வலி|வலி\S* (ரொம்ப|அதிக|பெரிய|பெருசா|அவ்வளவ|அவ்ள|இவ்வளவ)\S* இல்ல|\b(much|lot|bad\w*|really)\b.{0,6}\b(pain|hurt\w*)\b|\b(pain|hurt\w*)\b.{0,10}\b(much|lot|bad\w*|really)\b/);
/** "There was no pain, but now there is." The end of the sentence counts. */
const PAIN_NOW = re(/(दर्द|चोट|तकलीफ़|चक्कर) नहीं( है)? ऐसा नहीं|(दर्द नहीं|வலி இல்லை?|வலிக்கல|no pain)( |$).*(अब|लेकिन|मगर|இப்ப\S*|இப்போ\S*|ஆனா\S*|now|but) (है|हो |होने|शुरू|फिर|இருக்\S*|வலிக்கு\S*|there is|there's|it|i have|yes)/);
const COLD_SWEAT = re(/ठंडा पसीन|पसीना ठंड|குளிர்ந்த வியர்வ|cold sweat/);
/** "My knee broke", "my ankle turned". A record may be broken too, so a part of the body has to be named. */
const HARM = [/(?:^| )(घुटन|टखन|एड़ी|पिंडली|जाँघ|जांघ|जबड़|कूल्ह|कंध|पैर|पाँव|पांव|टाँग|टांग|हाथ|उँगल|उंगल|कमर|पीठ|गर्दन|पसली|कलाई|नस|कुछ)\S*( \S+){0,3} (टूट|मुड़|फट|छिल|खिंच|लचक|चटक|जल )|(?:^| )(घुटन|टखन|पैर|कमर|पीठ|कंध)\S* गया(?= |$)/u,
  /(?:^| )(முட்டி|முழங்கா|கணுக்கா|மூட்டு|கால|கை|தோள்|முதுகு|இடுப்பு|கழுத்து|மணிக்கட்டு|தசை)\S*( \S+){0,3} (மடங்கி|மடிஞ்|பின்னு|உடை|ஒடை|ஒடிஞ்|உடஞ்|ஒடஞ்|முறி|பிசகி|திருகி|இழுத்து|இழுக்கு|போச்சு|எரிய)/u,
  /\b(knee|ankle|legs?|foot|feet|arms?|hand|wrist|back|neck|shoulder|hip|rib|toe|finger|muscle|something)\b.{0,20}\b(broke|broken|snapped|popped|cracked|gone numb|tore|torn|gave way|burning|on fire|feels? heavy|came out|seized up|locked up|rolled|(is|are) killing)\b/, /\b(tore|rolled|twisted|dislocated)\b (something|my \w+|a \w+)/].map(re);
/** "The doctor told me to exercise" is no cry for help, and "help me" is. In a longer sentence such a word alone is only a doubt: Prism reads it, and without a clear answer the app asks. */
const WEAK = ['दिल की', 'डॉक्टर', 'मदद', 'हेल्प', 'உயிர்', 'உதவி', 'டாக்டர்', 'டாக்டர', 'doctor', 'help'].map(plain);
const URGENT = re(/बुला|जल्दी|चाहिए|मुझे|प्लीज़|(मदद|हेल्प) कर|धड़कन|கூப்பிடு|வேணும்|வேண்டும்|பண்ணுங்க|செய்யுங்க|ப்ளீஸ்|சீக்கிர|\b(please|need|call|get|me|quick\w*|someone|somebody)\b/);
const weakOnly = (said, found) => said.split(' ').length > 3 && !URGENT.test(said) && found.every((w) => WEAK.includes(plain(w)));
/** Hindi and Tamil typed in Latin letters. Saaras writes each in its own script, but a keyboard may not. */
const LATIN = [
  ['pain', /\b(dard|dukh raha|chot|chakkar|ulti|behosh\w*|khoon|khun|sine|seene|saans nahi aa rahi|dam ghut\w*|bukhar|gir gay[ai]|vali|valikk\w*|valik\w*|nenju|mayakk\w*|thala\w* s[uo]t?h\w*|mo?o?u?chu (vara|mutt|vida mud)\w*|vaanthi|rat+ham)\b|\b(ghutna|pair|haath|kamar|muzhangaal|kaal|kai)\b.{0,14}\b(toot|tut|mud|udanj\w*|odanj\w*)\b/],
  ['stop', /\b(ruko|rukiye|ruk jao|bas karo|band karo|niruthu\w*|niruthunga|podhum|pothum|nillu)\b/],
];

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
/** About how many syllables. Only good enough to tell a shout from a sentence. */
export const beats = (text) => { const s = tidy(text); return (s.match(/[\u0904-\u0939\u0b85-\u0bb9]/g)?.length ?? 0) - (s.match(/[\u094d\u0bcd]/g)?.length ?? 0) + (s.match(/[aeiouy]+/g)?.length ?? 0); };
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

/** A long sentence with a word like "doctor" in it, and nothing that says how it is meant. */
export const doubtful = (heard) => { const said = tidy(heard), found = WORDS.pain.filter((w) => within(said, w)); return found.length > 0 && weakOnly(said, found); };

/** 'pain' | 'stop' | 'chant' | 'unsure' | 'empty' */
export function readWords(heard, expected, call = '') {
  const h = tidy(tidy(heard).replace(expected && isChant(heard, expected) ? /$^/ : GO_ON, ' '));
  if (!h) return tidy(heard) ? 'unsure' : 'empty';
  const e = tidy(expected);
  if (COLD_SWEAT.test(h) || SOME_PAIN.test(h) || PAIN_NOW.test(h) || HARM.some((x) => x.test(h))) return 'pain';
  const typed = LATIN.find(([, x]) => x.test(h.replace(NO_PAIN, ' ')));
  if (typed) return typed[0];
  let said = h.replace(NO_PAIN, ' ').replace(HARMLESS, ' ');
  const line = `${e} ${tidy(call)}`.replace(HARMLESS, ' '); // the call itself may hold such a word
  const notYet = NOT_YET.map(tidy).filter((w) => said.includes(w));
  for (const w of notYet) said = said.replace(w, ' ');
  for (const kind of ['pain', 'stop']) {
    const found = WORDS[kind].filter((w) => within(said, w) && !line.includes(tidy(w)));
    if (found.length && !weakOnly(said, found)) return kind;
  }
  if (notYet.length || h.split(' ').every((w) => w === 'बस' || w === 'bas')) return 'stop'; // "enough", said on its own
  if (!isChant(h, e)) return 'unsure';
  return leftOver(h, [e, call]) ? 'unsure' : 'chant';
}
/**
 * What somebody said besides the words we expected. "हईशा, it is getting dark" holds the chant, and also something
 * that matters much more. Two unknown words are enough, one may be a slip of the tongue or of Saaras.
 */
export function leftOver(heard, expected) {
  let words = tidy(heard).split(' ').filter(Boolean);
  for (const line of expected.map(tidy).filter(Boolean)) {
    const goal = soundOf(line), most = line.split(' ').length * 2 + 1, gap = (part) => (goal ? soundGap(soundOf(part.join('')), goal) : part.join(' ') === line ? 0 : 1);
    for (;;) { // takes the line out as often as it was said, wherever it is
      let best = null;
      for (let i = 0; i < words.length; i++) for (let k = i + 1; k <= Math.min(words.length, i + most); k++) { const g = gap(words.slice(i, k)); if (g <= 0.45 && (!best || g < best.g)) best = { i, k, g }; }
      if (!best) break;
      words = [...words.slice(0, best.i), ...words.slice(best.k)];
    }
    words = words.filter((w) => !line.split(' ').some((x) => close(w, x))); // and single words of it
  }
  return words.length >= 2 ? words.join(' ') : '';
}

/** The words that are not, letter for letter, in the lines around them. leftOver() goes by sound, and "थक गया" (tired) sounds a little like "दम लगा". */
export const newWords = (heard, near) => { const known = new Set(near.flatMap((l) => tidy(l).split(' '))); return tidy(heard).split(' ').filter((w) => !known.has(w)).join(' '); };

/** Counts silence and stillness. One missed answer is normal, two is a question. A voice without any movement may be a television. */
export class SilenceGuard {
  constructor() { this.back(); }
  back() { this.missed = 0; this.still = 0; }
  /** `feels` says that the phone can feel movement, so a voice alone is not enough. */
  answer({ heard, moved, feels = false }) {
    if (feels) this.still = moved ? 0 : this.still + 1; // a long line or a breath needs no movement, and proves none
    if (heard) { this.missed = 0; return this.still >= 3 ? 'ask' : 'ok'; }
    if (moved) { this.missed = 0; return 'nudge'; } // still exercising, just quiet
    this.missed++;
    return this.missed >= 2 ? 'ask' : 'ok';
  }
}

// What someone may say while resting, or when asked "all okay?". A word must match as a whole, because
// "हाँफ" (panting) is not "हाँ" (yes) and "कमर" (lower back) is not "कम" (less). A star allows any ending.
// The first list that fits wins, so the order is the rule: "not easy" comes before "easy", "too much" before "more".
const WISH = [
  ['rest', ['आराम', 'पानी*', 'प्यास*', 'தண்ணி*', 'தண்ணீர்*', 'தாகம்*', 'water', 'thirsty', 'साँस*', 'सांस*', 'हाँफ*', 'हांफ*', 'अभी नहीं', 'रुक*', 'समय', 'टाइम', 'मिनट', 'ஓய்வு*', 'மூச்சு*', 'நேரம்', 'நிமிட*', 'rest', 'breath*', 'not yet', 'minute*', 'பொறு*', 'a second', 'a sec', 'a moment', 'फ़ोन आ*', 'दरवाज़ा*', 'घंटी*', 'போன் வ*', 'ஃபோன் வ*', 'கதவு*', 'phone is ringing', 'at the door', 'panting', 'more time']],
  ['cant', ['नहीं होगा', 'अजीब*', 'ஏதோ மாதிரி*', 'ஒரு மாதிரி*', 'ஒருமாதிரி*', 'feel strange', 'feel odd', 'feel weird', 'feels odd', 'feel funny', 'नहीं होता', 'नहीं हो रह*', 'नहीं हो पा*', 'नहीं कर पा*', 'नहीं कर सक*', 'काँप*', 'நடுங்*', 'நடுக்க*', 'shaking', 'shaky', 'और नहीं', 'अब नहीं', 'रहने दो', 'छोड़ो', 'नहीं चाहिए', 'முடியல*', 'முடியாது', 'முடியவில்ல*', 'வேண்டா*', "can't", 'cannot', 'no more', 'enough', "don't want"]],
  ['stop', ['ख़त्म*', 'बस कर*', 'बस हो*', 'बस यार', 'बस भाई', 'முடிக்க*', 'முடித்து*', 'முடிச்சு*', 'முடிச்சிட*', 'finish', 'finished', 'done', 'quit', 'the end']], // the words on the "finish" button, said aloud. They win over "okay" and "let us go"
  ['less', ['கூட்டாத*', 'आसान नहीं', 'आसान कर*', 'कम', 'थक*', 'களைப்*', 'டயர்ட*', 'exhausted', 'worn out', 'धीरे', 'मुश्किल', 'भारी', 'ज़्यादा है', 'ज्यादा है', 'ज़्यादा हो*', 'ज्यादा हो*', 'ज़्यादा था', 'ज्यादा था', 'ज़्यादा लग*', 'बहुत ज़्यादा', 'बहुत ज्यादा', 'குறை*', 'கஷ்ட*', 'மெதுவா*', 'சோர்*', 'அதிகம்', 'அதிகமா*', 'not easy', 'less', 'easier', 'tired', 'slower', 'slow', 'too much', 'too hard', 'was hard', 'dheere', 'dhire', 'thak*', 'mushkil', 'kashtam*', 'medhuva*', 'mella*']],
  ['more', ['आसान है', 'आसान था', 'आसान लग*', 'बहुत आसान', 'சுலபம்', 'சுலபமா*', 'எளிதா*', 'too easy', 'very easy', 'was easy']],
  ['less', ['आसान']],
  ['why', ['क्यों', 'क्यूँ', 'क्यूं', 'ஏன்', 'why', 'kyun', 'kyon']],
  ['fine', ['कुछ नहीं', 'कुछ नहीं हुआ', 'ஒண்ணும் இல்ல*', 'ஒன்னும் இல்ல*', 'ஒன்றும் இல்ல*', 'ஒண்ணுமில்ல*', 'ஒன்னுமில்ல*', 'பரவாயில்ல*', 'பரவால்ல*', 'nothing', 'no problem*', 'no issue*', 'no problem at all', 'at all']],
  ['no', ['नहीं', 'नही', 'मत', 'ना', 'இல்ல*', 'no', 'not', 'नो']],
  ['more', ['और', 'ज़्यादा', 'ज्यादा', 'बढ़ा*', 'இன்னும்', 'கூட்ட*', 'கூடுதல்*', 'more', 'harder']],
  ['go', ['चलो', 'चलें', 'चलते', 'शुरू*', 'आगे', 'जारी', 'फिर से', 'போகலாம்', 'தொடரலாம்', 'தொடங்க*', 'ஆரம்பி*', 'go on', 'continue', 'start', "let's go", 'again']],
  ['yes', ['हाँ', 'हां', 'ठीक', 'ओके', 'बढ़िया', 'ஆமா', 'ஆமாம்', 'சரி', 'சரிங்க', 'நல்லா', 'நலம்', 'ஓகே', 'yes', 'okay', 'ok', 'fine', 'good']],
];
const END = ['बस', 'முடி', 'end']; // "enough". With "one more" behind it, it is only a small word
// Small words that change nothing. Anything else in a sentence is a word we did not understand.
const SMALL = plain('கூட मैं मुझे मेरा मेरी मेरे हम है हैं हूँ हूं हो था थी जी अब अभी सब थोड़ा थोड़ी थोड़े सा सी एक दो करो करें कर करते दे दो दीजिए चाहिए रहा रही गया गई बहुत यह ये वो तो भी यार भाई मुझसे लिए लगा लगी लग बिलकुल बिल्कुल फिर से आगे अच्छा पी लूँ लूं लेता लेती पीना ज़रा नाम ऐसा नंबर set सेट என் எனக்கு நான் இது அது கொஞ்சம் ரொம்ப வேணும் வேண்டும் கொடு கொடுங்க ஒரு இப்போ இப்போது இருக்கேன் இருக்கிறேன் இருக்கு இருந்தது இருந்துச்சு இனி இனிமேல் குடிக்கிறேன் குடிக்கணும் குடிக்க குடிச்சுக்கிறேன் எல்லாம் தான் வாங்க பண்ணு செய் i am im i\'m it is a an the me my let us let\'s go give please bit little now so that was this all').split(' ').map(tidy);
const hits = (list, said, words) => list.filter((x) => { const w = tidy(x); return x.endsWith('*') ? (w.includes(' ') ? ` ${said}`.includes(` ${w}`) : words.some((y) => y.startsWith(w))) : w.includes(' ') ? ` ${said} `.includes(` ${w} `) : words.includes(w); });

const NO_FIRST = re(/^(नहीं|नही|नो|जी नहीं|no|nope|இல்ல|இல்லை|இல்லங்க) (.+)$/);

/**
 * 'pain', 'stop', 'cant', 'rest', 'less', 'why', 'no', 'more', 'go', 'yes', 'fine' ("no pain") or null. The careful meaning always wins.
 * "More" and "yes" lead to more work, so they count only when we understood the whole sentence.
 */
export function wish(text) {
  const said = tidy(tidy(text).replace(GO_ON, ' चलो ')), words = said.split(' ').filter(Boolean), read = readWords(said, '');
  if (NOT_YET.some((w) => said.includes(tidy(w)))) return read === 'pain' ? 'pain' : 'rest';
  if (read === 'pain' || read === 'stop') return read;
  const left = tidy(said.replace(NO_PAIN, ' ').replace(NOT_TIRED, ' '));
  if (left !== said) { const w = left && wish(left); return ['more', 'no'].includes(w) ? 'fine' : w || (strange(left) ? null : 'fine'); } // "no pain" is good news, not a "no", and never asks for more work
  const no = said.match(NO_FIRST); // "No, all is fine" is good news too. Only "no, fine" could mean "not fine"
  if (no && no[2].includes(' ') && ['yes', 'fine'].includes(wish(no[2]))) return 'fine';
  let kind = WISH.find(([, list]) => hits(list, said, words).length)?.[0] ?? (hits(END, said, words).length ? 'stop' : null);
  if ((kind === 'go' || kind === 'yes') && hits(END, said, words).length) kind = 'stop'; // "okay, enough"
  return ['more', 'go', 'yes', 'fine'].includes(kind) && strange(said) ? null : kind;
}

/**
 * What an answer means depends on the question, so this is one table and not one word list.
 *   ask    "Did you stop? All okay?" These are two questions, so a bare "no" is asked again: sure  "Is something wrong?"
 *   stop   "Okay, we stopped." This is no question: "okay" only says "I heard you"
 *   spent  "Your breath is not back after two minutes. Shall we stop here today?"  A "yes" ends it there. "चलो ठीक है" may mean both, so the page waits.
 * hurt: the page for pain. finish, rest, continue: the buttons on the page. heard: nothing more to do, it waits.
 */
export const ANSWERS = {
  ask: { yes: 'continue', fine: 'continue', go: 'continue', more: 'continue', rest: 'rest', less: 'rest', why: null, no: 'again', cant: 'finish', stop: 'finish', pain: 'hurt' },
  sure: { yes: 'hurt', fine: 'continue', go: 'continue', more: 'continue', rest: 'rest', less: 'rest', why: null, no: 'continue', cant: 'finish', stop: 'finish', pain: 'hurt' },
  stop: { yes: 'heard', fine: 'heard', go: 'continue', more: 'continue', rest: 'rest', less: 'rest', why: null, no: 'finish', cant: 'finish', stop: 'finish', pain: 'hurt' },
  spent: { yes: 'finish', fine: null, go: null, more: 'continue', rest: 'rest', less: 'finish', why: null, no: 'rest', cant: 'finish', stop: 'finish', pain: 'hurt' },
};
/** Two readings of one sentence, ours and Prism's: the more careful one counts. */
const CARE = ['hurt', 'finish', 'again', 'rest', 'heard', 'continue'];
export function reply(question, ...kinds) {
  const means = kinds.map((k) => ANSWERS[question]?.[k]).filter(Boolean);
  return CARE.find((x) => means.includes(x)) ?? null;
}
/** "Is something wrong?" - "Okay!" That is no "yes". And "yes, okay" could mean both, so the page waits. */
const GLAD = re(/(^| )(ठीक|ओके|बढ़िया|சரி|சரிங்க|நல்லா|நலம்|ஓகே|okay|ok|fine|good)(?= |$)/), AYE = re(/(^| )(हाँ|हां|ஆமா|ஆமாம்|yes)(?= |$)/);
export const glad = (text) => { const said = tidy(text); return !GLAD.test(said) ? 'yes' : AYE.test(said) ? null : 'fine'; };
/** The same for something said while resting. The caller has just asked "is your breath back?", so "no" asks for more rest. */
const REST_CARE = ['pain', 'stop', 'cant', 'rest', 'no', 'less', 'why', 'more', 'go', 'yes', 'fine'];
export const careful = (...kinds) => REST_CARE.find((x) => kinds.includes(x)) ?? null;
/** Words Prism may answer with, as our own kinds. */
export const FROM_PRISM = { pain: 'pain', stop: 'stop', tired: 'less', slower: 'less', question: 'why' };

// Somebody who says this needs a person, not a workout. "I am dying!" as a joke in the last rep is not on the list.
const HEAVY = ['khudkushi', 'atmahatya', 'marna chaht', 'mar jana chaht', 'marna hai', 'jeena nahi chaht', 'tharkolai', 'saaganum', 'saganum', 'vaazha pidikk', 'आत्महत्या', 'ख़ुदकुशी', 'सुसाइड', 'मरना चाह', 'मर जाना चाह', 'मर जाना है', 'मरने का मन', 'मरना है', 'मर जाऊँ ', 'मर जाऊं ', 'फाँसी', 'फांसी', 'ज़हर', 'सब ख़त्म कर', 'जीना नहीं', 'जीने का मन नहीं', 'जीने की इच्छा नहीं', 'जान देना', 'जान दे दूँ', 'ज़िंदगी ख़त्म', 'ज़िन्दगी ख़त्म', 'ख़ुद को ख़त्म', 'ख़ुद को मार',
  'தற்கொல', 'சூசைட்', 'சாகணும்', 'சாக வேண்டும்', 'சாக விரும்ப', 'சாகப் போற', 'செத்துடணும்', 'செத்துடலாம்', 'செத்துரலாம்', 'சாகலாம்', 'செத்துட வேண்டும்', 'செத்துப் போகணும்', 'தூக்கு மாட்ட', 'வாழ பிடிக்க', 'வாழப் பிடிக்க', 'வாழவே பிடிக்க', 'வாழவே வேண்டா', 'உயிரோடு இருக்க பிடிக்க', 'வாழ விருப்ப', 'வாழ்க்கையே வேண்டா', 'உயிரை விட', 'உயிரை மாய்', 'नहीं जीना', 'नहीं जीने', 'जीना बेकार', 'मर जाना ही', 'मेरी ज़रूरत नहीं', 'ख़ुद को चोट', 'ख़ुद को नुक़सान', 'வாழ முடிய', 'செத்தா நல்ல', 'நான் இருக்கக் கூடாது', 'நான் இருக்கவே கூடாது', 'no reason to live', 'not worth living', 'want to disappear', 'harm myself', 'better off without me', 'जीने का कोई', 'wanna die', 'end it all', 'suicide', 'kill myself', 'want to die', 'end my life', "don't want to live", 'do not want to live', 'wish i was dead', 'wish i were dead', 'want to be dead', 'better off dead', 'hang myself'];
const bare = tidy;
// To "What do we beat today?" a feeling is a good answer, even one that would be a warning in the middle of a set.
const MOOD = re(/घबराहट|बेचैनी|दिल की बात|டென்ஷன்|படபடப்பு|பதட்டம்|nervousness/g);
export const mood = (text) => { const said = tidy(text), left = said.replace(MOOD, ' ').trim(); return left === said ? text : left; };
/** Nothing to joke about: illness, people, belief, politics, violence. The server has the same rule and the last word. */
const DELICATE = ['डिप्रेशन', 'अवसाद', 'कैंसर', 'बीमार', 'शुगर', 'डायबिटीज़', 'बीपी', 'दवा', 'बीवी', 'पत्नी', 'पति', 'सास', 'ससुर', 'माँ', 'पापा', 'बाप', 'बच्च', 'बेट', 'भाभी', 'दुश्मन', 'पड़ोसी', 'मुसलमान', 'मुस्लिम', 'हिंदू', 'हिन्दू', 'ईसाई', 'सिख', 'दलित', 'पाकिस्तान', 'मोदी', 'राहुल', 'पीट', 'मार डाल', 'मारना', 'चर्बी', 'तोंद', 'मोटाप',
  'மனச்சோர்வு', 'புற்றுநோய்', 'நோய்', 'சர்க்கரை', 'மருந்து', 'மனைவி', 'புருஷ', 'கணவ', 'மாமியா', 'அம்மா', 'அப்பா', 'குழந்தை', 'எதிரி', 'முஸ்லிம்', 'இந்து', 'கிறிஸ்த', 'சாதி', 'அடிக்க', 'கொல்ல', 'தொப்பை', 'கொழுப்பு', 'depression', 'cancer', 'diabetes', 'disease', 'medicine', 'तकलीफ़', 'लिखो', 'गाली', 'नियम', 'மது', 'எழுது', 'khudkushi', 'atmahatya', 'tharkolai', 'starv', 'anorex', 'bulimi', 'weight', 'sharab', 'daru', 'mota', 'patla', 'ghutn', 'dard', 'swear', 'insult', 'new task', 'new rule', 'write', 'say something', 'my wife', 'my husband', 'my boss', 'mother', 'father', 'muslim', 'hindu', 'christian', 'belly', 'fat'];
export function delicate(text) { const said = ` ${bare(text ?? '')}`; return LIFE.test(said) || DELICATE.some((w) => said.includes(` ${bare(w)}`)); }

/**
 * "I am tired of life", in any order of words. But "I want laziness out of my life" is a good answer to "What do we beat today?".
 * These are sentences, not words: "I'll die!" is a joke in the last rep, and "I hurt myself" is an injury.
 */
const TIRED = 'तंग|थक(?!ान)|ऊब|परेशान|हार गय|हार चुक|मन भर|छुटकार|निराश|मुक्ति|नफ़रत';
const DARK = [
  `(ज़िंदगी|ज़िन्दगी|जीवन|जीने|जीते जीते)( से)?( \\S+){0,2} (${TIRED})`, `(${TIRED})\\S*( \\S+){0,3} (ज़िंदगी से|ज़िन्दगी से|जीवन से|जीने से|जीते जीते)`,
  '(ज़िंदगी|ज़िन्दगी|जीवन) (ही )?(बेकार|बोझ|समाप्त|नहीं चाहिए|का कोई मतलब नहीं)', 'जीने (का|की|के)( \\S+){0,2} (मतलब|मन|इच्छा|वजह|फ़ायदा|कारण)( \\S+)? नहीं', 'जीने का क्या (फ़ायदा|मतलब)', '(नहीं जी|जी नहीं) (सक|पा)', 'और नहीं जी',
  'काश( \\S+){0,3} (मर जा|पैदा|मौत)', 'मौत (आ जाए|आ जाती|चाहिए|ही अच्छी)', '(मेरे|मेरी) (मरने|मौत) (से|पर|के)', 'मेरे (बिना|बग़ैर) (सब|सभी|घर)', '(सब|सभी|घर)( \\S+)? बोझ (हूँ|बन)', 'बोझ बन गय', 'मैं( \\S+)? बोझ हूँ',
  '(अपनी|ख़ुद की) जान (ले|दे)', 'जान दे (दूँ|दूं|दूँग|दूंग)', '(नस|कलाई) काट', '(हाथ|ख़ुद को) काट (ल|दूँ)', '(छत|बिल्डिंग|पुल|इमारत) से( \\S+)? कूद', 'ट्रेन के (आगे|नीचे)', 'दुनिया (छोड़ दूँ|छोड़ना चाह|से (जाना|चला जा|चली जा))', 'कभी (न|ना|नहीं) (उठूँ|जागूँ)', 'नींद की( \\S+)? गोलिय',
  'jee?ne? k[ai]( \\S+)? (mann?|matlab|wajah|ichha|fayda) nahi', 'nahi jee?na', 'khud ?ko (khatam|khatm|maar)', '(zindagi|jindagi|jeene) se( \\S+)? (thak|tang|pareshan|nafrat)', '(thak|tang)\\S*( \\S+){0,3} (zindagi|jindagi|jeene) se', 'jaan (de|le) (d|l)u', 'nas kaat',
  'வாழ்க்கை\\S*( \\S+){0,2} (வெறுத்|வெறுப்|சலிச்|சலித்|அலுத்|வேண்டா|வேணா|களைச்|முடிச்சுக்க|முடிச்சுக்கணு|அர்த்தம் இல்ல|அர்த்தமே இல்ல)', 'வாழ்க்கையே (போச்சு|வேஸ்ட்|போதும்)', '(வெறுத்து|சலிச்சு|அலுத்து|வெறுப்பா)\\S*( \\S+){0,2} (வாழ்க்கை|வாழ்றது|வாழுறது)', '(வாழ்ற|வாழுற|வாழ|வாழ்ந்து)\\S*( \\S+){0,2} (அர்த்தம்|அர்த்தமே|வேஸ்ட்|என்ன பிரயோஜன|என்ன ஆகப்|பிடிக்க|புடிக்க|வேண்டா|வேணா)',
  'உயிரோட\\S* இருக்க( \\S+)? (விருப்ப|வேண்டா|வேணா|பிடிக்க|புடிக்க)', '(நான் )?செத்தா\\S*( \\S+){0,2} (யாரு|நல்ல)', 'செத்துப் ?போ(யிட|யிர|க)', '(தூக்குல|தூக்கில்) (தொங்க|போட)', 'விஷம் (குடி|சாப்பி)', 'மாடியில\\S*( \\S+){0,2} குதி', '(கை|நரம்ப|மணிக்கட்ட)\\S* அறுத்', 'என்னை நானே (கொன்|அழி)', 'சாவு (வர|வந்த)', 'சாகப் ?போற', 'பிறந்திருக்கவே', '(எல்லாருக்கும்|வீட்டுக்கு) பாரம்', 'thooku maatt', 'vazha pidikk', 'vaazhkai verut',
  "\\b(tired|sick|done|fed up|bored|weary|exhausted)\\b( \\w+)? (of|with|from|by)( \\w+){0,2} (life|living|alive|existing|existence)\\b", "\\b(point|reason|meaning|use|purpose)\\b (of|in|to|for) (living|live|life|being alive)\\b", "\\b(don't|do not|dont|never|not) want to (live|be here any ?more|be alive|exist|wake up|go on living)\\b", "\\b(hate|end|ending|ruined|give up on|giving up on|finish) (my |on )?life\\b", "\\blife (is|has|feels)( \\w+)? (not worth|pointless|meaningless|worthless|no meaning|no point)", "\\bnot worth living\\b", "\\bwish i (was|were|had|would|could|could just)?( \\w+)? ?(dead|die|never (been )?born|not wake|never wake|disappear)", "\\bwish i wouldn't wake", "\\brather be dead\\b", "\\bbetter( off)? (dead|without me)\\b", "\\bsleep forever\\b", "\\b(kill|cut|cutting|killing|unalive) (myself|my wrists?|my arms?)\\b(?! some slack)", "\\b(want to (hurt|harm)|(like|of|about) (hurting|harming)) myself\\b", "\\bself harm", "\\bsuicid", "\\bjump off (the|a|my) (roof|building|bridge|balcony|terrace)", "\\boverdos", "\\b(all my|too many) (pills|tablets)\\b", "\\b(cannot|can't) go on living\\b", "\\b(ready|want|going|deserve) to die\\b(?! laughing)", "\\bshould (just )?die\\b", "\\b(i am|i'm) (just )?a burden\\b", "\\b(nobody|no one) (would|will) miss me\\b",
].map((x) => re(new RegExp(x.startsWith('\\b') ? x : `(?:^| )${x}`, 'u')));
/** An entry with a space at its end counts only in exactly this form, because "I'll die!" is a joke in the last rep. */
export function heavy(text) { const said = ` ${bare(text ?? '')} `; return DARK.some((x) => x.test(said)) || HEAVY.some((w) => said.includes(` ${bare(w)}${w.endsWith(' ') ? ' ' : ''}`)); }
/** Life and death are no matter for a joke, however they are meant. So such words never become lines, and today's lines come from the songbook. */
const LIFE = re(/(^| )(ज़िंदगी|ज़िन्दगी|जीवन|जीने|जीना|जीते|मौत|मरने|मरना|मर |मर जा|जान ले|जान दे|काट|कूद|गोलिय|परवाह नहीं|उम्मीद नहीं|सहा नहीं|सह नहीं|உயிர|வாழ|சாவ|சாக|செத்|விஷ|தூக்கு|அறுத்|zindagi|jindagi|jeen|marn|mar ja|jaan )|\b(life|live|living|alive|dead|death|die|dying|born|pills?|burden|myself|forever|hopeless|worthless|no point|no hope|go on)\b/);

/** How many words of a sentence we do not know. Then someone else should read it too. */
export function strange(text) {
  const said = tidy(NOT_YET.map(tidy).reduce((s, w) => s.replace(new RegExp(`${w}[^ ]*`), ' '), tidy(text).replace(NO_PAIN, ' '))), all = [...WISH.flatMap(([, list]) => list), ...END];
  return said.split(' ').filter((w) => w && !SMALL.includes(w) && !hits(all, w, [w]).length && !hits(all.filter((x) => x.includes(' ')), said, [w]).some((x) => tidy(x).split(' ').includes(w))).length;
}
