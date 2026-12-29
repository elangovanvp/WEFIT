// Common Indian dishes and ingredients. Per 100 g values are typical published figures for a home recipe,
// written from reference knowledge and NOT lab verified: show them as "about". Recipes differ, so the allergen
// list is what a dish usually holds, never a promise about one plate. An unknown number is null, never 0.
//
// Shape: { id, name{en,hi,ta}, aliases[], per100{kcal,protein,carbs,fat,fibre}, serving{g,label{en,hi,ta},unit{en,hi,ta}}, usual (servings on a usual plate),
//          tags[], contains[], meals[], role, price (1 cheap .. 3 dearer), group, goes[] (sides that suit it), source }

export const SOURCE = 'approximate reference value, not lab verified';

const UNITS = {
  piece: ['piece', 'नग', 'துண்டு'], idli: ['idli', 'इडली', 'இட்லி'], dosa: ['dosa', 'डोसा', 'தோசை'], vada: ['vada', 'वड़ा', 'வடை'],
  katori: ['katori', 'कटोरी', 'கிண்ணம்'], plate: ['plate', 'प्लेट', 'தட்டு'], bowl: ['bowl', 'बड़ा कटोरा', 'பெரிய கிண்ணம்'],
  roti: ['roti', 'रोटी', 'ரொட்டி'], paratha: ['paratha', 'पराठा', 'பராத்தா'], puri: ['puri', 'पूरी', 'பூரி'], slice: ['slice', 'स्लाइस', 'துண்டு'],
  glass: ['glass', 'गिलास', 'டம்ளர்'], cup: ['cup', 'कप', 'கப்'], egg: ['egg', 'अंडा', 'முட்டை'], fruit: ['fruit', 'फल', 'பழம்'],
  handful: ['handful', 'मुट्ठी', 'கைப்பிடி'], spoons: ['2 spoons', '2 चम्मच', '2 கரண்டி'], spoon: ['teaspoon', 'छोटा चम्मच', 'தேக்கரண்டி'],
  dates: ['2 dates', '2 खजूर', '2 பேரீச்சை'], nuts: ['10 almonds', '10 बादाम', '10 பாதாம்'],
};
const three = ([en, hi, ta]) => ({ en, hi, ta });
const label = (unit) => { const u = UNITS[unit]; return three(/^\d/.test(u[0]) ? u : u.map((x) => `1 ${x}`)); };

const VEG = ['veg'], VEGAN = ['vegan'], EGG = ['egg'], MEAT = ['nonveg'];
const B = 'breakfast', L = 'lunch', D = 'dinner', S = 'snack';

function food(id, names, aliases, [kcal, protein, carbs, fat, fibre], grams, unit, tags, contains, meals, role, price, group, goes) {
  return {
    id, name: three(names), aliases: aliases.split('|'), per100: { kcal, protein, carbs, fat, fibre },
    serving: { g: grams, label: label(unit), unit: three(UNITS[unit]) },
    tags, contains, meals, role, price, group, ...(goes ? { goes: goes.split(' ') } : {}), source: SOURCE,
  };
}

const TIFFIN = 'sambar coconut-chutney tomato-chutney';
const RICE = 'dal sambar rajma chole chicken-curry fish-curry egg-curry curd rasam';
const ROTI = 'dal mixed-sabzi paneer-curry palak-paneer chole rajma aloo-gobi bhindi chicken-curry egg-curry curd';

export const FOODS = [
  // ---------- tiffin and breakfast ----------
  food('idli', ['Idli', 'इडली', 'இட்லி'], 'idly|idlee|इडली|இட்லி', [130, 4.2, 26, 0.6, 1.2], 40, 'idli', VEGAN, [], [B, D], 'main', 1, 'tiffin', TIFFIN),
  food('dosa', ['Plain dosa', 'सादा डोसा', 'தோசை'], 'dosa|dosai|dose|sada dosa|डोसा|தோசை', [185, 4.5, 30, 5, 1.5], 80, 'dosa', VEGAN, [], [B, D], 'main', 1, 'tiffin', TIFFIN),
  food('masala-dosa', ['Masala dosa', 'मसाला डोसा', 'மசால் தோசை'], 'masal dosa|aloo dosa|मसाला डोसा|மசால் தோசை', [175, 4, 27, 6, 2], 160, 'dosa', VEGAN, [], [B, D], 'main', 2, 'tiffin', TIFFIN),
  food('uttapam', ['Uttapam', 'उत्तपम', 'ஊத்தப்பம்'], 'uthappam|oothappam|uttappa|उत्तपम|ஊத்தப்பம்', [170, 4.5, 28, 4.5, 1.8], 100, 'piece', VEGAN, [], [B, D], 'main', 1, 'tiffin', TIFFIN),
  food('pesarattu', ['Pesarattu', 'पेसरट्टू', 'பெசரட்டு'], 'green gram dosa|moong dosa|पेसरट्टू|பெசரட்டு|பச்சைப்பயறு தோசை', [170, 8, 24, 4.5, 4], 90, 'dosa', VEGAN, [], [B, D], 'main', 1, 'tiffin', 'coconut-chutney tomato-chutney curd'),
  food('vada', ['Medu vada', 'मेदू वड़ा', 'உளுந்து வடை'], 'vadai|wada|ulundu vadai|वड़ा|வடை|மெது வடை', [330, 10, 32, 18, 4], 40, 'vada', VEGAN, [], [S], 'side', 1, 'tiffin'),
  food('pongal', ['Ven pongal', 'वेन पोंगल', 'வெண் பொங்கல்'], 'pongal|khara pongal|पोंगल|பொங்கல்', [150, 4.2, 20, 6, 1.2], 180, 'katori', VEG, ['dairy', 'nut'], [B], 'main', 2, 'tiffin', TIFFIN),
  food('upma', ['Upma', 'उपमा', 'உப்புமா'], 'uppuma|uppit|rava upma|उपमा|உப்புமா', [135, 3.6, 19, 5, 1.6], 180, 'katori', VEGAN, ['gluten', 'peanut', 'nut'], [B], 'main', 1, 'tiffin', 'coconut-chutney curd banana'),
  food('poha', ['Poha', 'पोहा', 'அவல் உப்புமா'], 'pohe|aval|avalakki|kanda poha|पोहा|அவல்', [150, 3, 25, 4.5, 1.5], 180, 'plate', VEGAN, ['peanut'], [B, S], 'main', 1, 'tiffin', 'curd banana chai'),
  food('paratha', ['Plain paratha', 'सादा पराठा', 'பராத்தா'], 'parantha|parotha|पराठा|பராத்தா', [300, 6.8, 42, 12, 5], 60, 'paratha', VEG, ['gluten', 'dairy'], [B, D], 'main', 1, 'bread', 'curd mixed-sabzi boiled-egg'),
  food('aloo-paratha', ['Aloo paratha', 'आलू पराठा', 'ஆலு பராத்தா'], 'alu paratha|potato paratha|आलू पराठा|ஆலு பராத்தா', [240, 5, 35, 9, 3.5], 100, 'paratha', VEG, ['gluten', 'dairy'], [B, L], 'main', 1, 'bread', 'curd mint-chutney'),
  food('chilla', ['Besan chilla', 'बेसन चीला', 'கடலை மாவு தோசை'], 'cheela|chila|puda|चीला|சில்லா', [200, 9, 22, 8, 4], 70, 'piece', VEGAN, [], [B, S], 'main', 1, 'tiffin', 'mint-chutney curd'),
  food('oats', ['Oats porridge with milk', 'दूध वाला ओट्स', 'பால் ஓட்ஸ் கஞ்சி'], 'oatmeal|oats kanji|ओट्स|ஓட்ஸ்', [102, 4.2, 13.5, 3.2, 1.6], 250, 'bowl', VEG, ['dairy', 'gluten'], [S], 'main', 2, 'porridge', 'banana apple almonds'),
  food('bread', ['Whole wheat bread', 'आटा ब्रेड', 'கோதுமை பிரெட்'], 'brown bread|toast|ब्रेड|பிரெட்', [250, 11, 43, 3.5, 6], 30, 'slice', VEGAN, ['gluten'], [S], 'main', 1, 'bread', 'omelette egg-bhurji milk'),

  // ---------- breads and rice ----------
  food('roti', ['Roti', 'रोटी', 'சப்பாத்தி'], 'chapati|chapathi|phulka|fulka|रोटी|चपाती|சப்பாத்தி|ரொட்டி', [275, 9, 51, 3.7, 7], 40, 'roti', VEGAN, ['gluten'], [L, D], 'main', 1, 'bread', ROTI),
  food('puri', ['Puri', 'पूरी', 'பூரி'], 'poori|पूरी|பூரி', [350, 7, 45, 16, 3], 25, 'puri', VEGAN, ['gluten'], [B, L], 'main', 1, 'bread', 'chole mixed-sabzi curd'),
  food('rice', ['Cooked rice', 'चावल', 'சாதம்'], 'chawal|bhaat|saadam|sadam|white rice|चावल|भात|சாதம்|சோறு', [130, 2.7, 28, 0.3, 0.4], 150, 'katori', VEGAN, [], [L, D], 'main', 1, 'grain', RICE),
  food('brown-rice', ['Brown rice', 'ब्राउन चावल', 'கைக்குத்தல் அரிசி சாதம்'], 'hand pounded rice|ब्राउन राइस|கைக்குத்தல்', [123, 2.7, 26, 1, 1.8], 150, 'katori', VEGAN, [], [L, D], 'main', 2, 'grain', RICE),
  food('jeera-rice', ['Jeera rice', 'जीरा राइस', 'சீரக சாதம்'], 'zeera rice|जीरा राइस|சீரக சாதம்', [162, 3, 28, 4.2, 0.8], 150, 'katori', VEGAN, [], [L, D], 'main', 1, 'grain', RICE),
  food('lemon-rice', ['Lemon rice', 'नींबू चावल', 'எலுமிச்சை சாதம்'], 'chitranna|elumichai sadam|नींबू चावल|எலுமிச்சை சாதம்', [172, 3.2, 28, 5.2, 1], 180, 'plate', VEGAN, ['peanut'], [L], 'main', 1, 'grain', 'curd boiled-egg cabbage-poriyal'),
  food('curd-rice', ['Curd rice', 'दही चावल', 'தயிர் சாதம்'], 'thayir sadam|dahi chawal|दही चावल|தயிர் சாதம்', [115, 3.2, 18, 3.2, 0.5], 220, 'katori', VEG, ['dairy'], [L, D], 'main', 1, 'grain', 'salad cabbage-poriyal banana'),
  food('pulao', ['Veg pulao', 'वेज पुलाव', 'காய்கறி புலாவ்'], 'pulav|pilaf|पुलाव|புலாவ்', [150, 3.4, 24, 4.5, 1.8], 220, 'plate', VEGAN, [], [L, D], 'main', 2, 'grain', 'curd salad boiled-egg'),
  food('veg-biryani', ['Veg biryani', 'वेज बिरयानी', 'காய்கறி பிரியாணி'], 'veg biriyani|वेज बिरयानी|வெஜ் பிரியாணி', [155, 3.6, 24, 5, 2], 300, 'plate', VEG, ['dairy'], [L, D], 'main', 2, 'grain', 'curd salad'),
  food('chicken-biryani', ['Chicken biryani', 'चिकन बिरयानी', 'சிக்கன் பிரியாணி'], 'biryani|biriyani|बिरयानी|பிரியாணி', [180, 9, 21, 6.8, 1], 300, 'plate', MEAT, ['dairy'], [L, D], 'main', 3, 'grain', 'curd salad boiled-egg'),
  food('khichdi', ['Khichdi', 'खिचड़ी', 'கிச்சடி'], 'khichri|kichadi|खिचड़ी|கிச்சடி', [120, 4.5, 19, 2.8, 2], 250, 'bowl', VEG, ['dairy'], [L, D], 'main', 1, 'grain', 'curd salad'),

  // ---------- dals, legumes and gravies ----------
  food('dal', ['Dal (oil tadka)', 'दाल (तेल तड़का)', 'பருப்பு'], 'daal|dhal|toor dal|arhar dal|tadka dal|dal fry|paruppu|दाल|अरहर|பருப்பு', [105, 6, 14, 2.8, 3], 150, 'katori', VEGAN, [], [L, D], 'side', 1, 'dal'),
  food('sambar', ['Sambar', 'सांभर', 'சாம்பார்'], 'sambhar|saambar|सांभर|சாம்பார்', [65, 3, 9, 2, 2.2], 150, 'katori', VEGAN, [], [B, L, D], 'side', 1, 'dal'),
  food('rasam', ['Rasam', 'रसम', 'ரசம்'], 'saaru|chaaru|रसम|ரசம்', [30, 1.1, 4.6, 0.8, 0.8], 150, 'katori', VEGAN, [], [L, D], 'side', 1, 'soup'),
  food('rajma', ['Rajma', 'राजमा', 'ராஜ்மா'], 'kidney beans|rajmah|राजमा|ராஜ்மா', [125, 6.8, 18, 3, 5.5], 160, 'katori', VEGAN, [], [L, D], 'side', 2, 'legume'),
  food('chole', ['Chole', 'छोले', 'கொண்டைக்கடலை மசாலா'], 'chana masala|chickpea curry|channa|छोले|चना मसाला|கொண்டைக்கடலை|சன்னா', [150, 7.4, 20, 5, 6], 160, 'katori', VEGAN, [], [L, D], 'side', 1, 'legume'),
  food('kala-chana', ['Boiled black chana', 'उबला काला चना', 'வேகவைத்த கருப்பு கடலை'], 'sundal|black chickpeas|काला चना|சுண்டல்|கருப்பு கொண்டைக்கடலை', [160, 8.5, 26, 2.6, 7.5], 100, 'katori', VEGAN, [], [S], 'main', 1, 'legume'),
  food('sprouts', ['Sprouted moong', 'अंकुरित मूंग', 'முளைகட்டிய பயறு'], 'moong sprouts|ankurit|sprout salad|अंकुरित|स्प्राउट्स|முளைப்பயிறு|முளைகட்டிய', [105, 7.5, 18, 0.7, 5], 100, 'katori', VEGAN, [], [S], 'main', 1, 'legume'),
  food('soya-curry', ['Soya chunk curry', 'सोया बड़ी की सब्ज़ी', 'சோயா கறி'], 'nutrela|meal maker|soya chunks|सोया|மீல் மேக்கர்|சோயா', [130, 12, 10, 4.8, 4], 150, 'katori', VEGAN, ['soy'], [L, D], 'side', 1, 'protein'),
  food('tofu', ['Tofu', 'टोफू', 'டோஃபு'], 'soya paneer|bean curd|टोफू|டோஃபு', [120, 12, 3, 7, 1.5], 100, 'katori', VEGAN, ['soy'], [S], 'side', 2, 'protein'),
  food('paneer', ['Paneer', 'पनीर', 'பன்னீர்'], 'cottage cheese|panner|पनीर|பன்னீர்|பனீர்', [290, 18, 4, 22, 0], 60, 'katori', VEG, ['dairy'], [S], 'side', 3, 'protein'),
  food('paneer-curry', ['Paneer butter masala', 'पनीर बटर मसाला', 'பன்னீர் பட்டர் மசாலா'], 'paneer masala|shahi paneer|पनीर मसाला|பன்னீர் மசாலா', [220, 8, 8, 17, 1.5], 150, 'katori', VEG, ['dairy', 'nut'], [L, D], 'side', 3, 'protein'),
  food('palak-paneer', ['Palak paneer', 'पालक पनीर', 'பாலக் பன்னீர்'], 'saag paneer|spinach paneer|पालक पनीर|பாலக் பன்னீர்', [150, 7, 6, 11, 2.2], 160, 'katori', VEG, ['dairy'], [L, D], 'side', 3, 'protein'),

  // ---------- eggs, chicken, fish ----------
  food('boiled-egg', ['Boiled egg', 'उबला अंडा', 'அவித்த முட்டை'], 'egg|anda|muttai|उबला अंडा|अंडा|முட்டை', [150, 12.5, 1.1, 10.6, 0], 50, 'egg', EGG, ['egg'], [B, S, D], 'side', 1, 'protein'),
  food('omelette', ['Omelette', 'ऑमलेट', 'ஆம்லெட்'], 'omlet|omelet|egg omelette|आमलेट|ऑमलेट|ஆம்லேட்|ஆம்லெட்', [190, 12, 2.2, 15, 0.3], 110, 'piece', EGG, ['egg'], [B, D], 'main', 1, 'protein', 'bread salad chai'),
  food('egg-bhurji', ['Egg bhurji', 'अंडा भुर्जी', 'முட்டை பொடிமாஸ்'], 'anda bhurji|muttai podimas|scrambled egg|भुर्जी|பொடிமாஸ்', [180, 11, 4, 13.5, 1], 120, 'katori', EGG, ['egg'], [B, D], 'main', 1, 'protein', 'bread chai'),
  food('egg-curry', ['Egg curry', 'अंडा करी', 'முட்டைக் குழம்பு'], 'anda curry|muttai kulambu|अंडा करी|முட்டை குழம்பு', [140, 8, 5, 10, 1], 180, 'katori', EGG, ['egg'], [L, D], 'side', 2, 'protein'),
  food('chicken-curry', ['Chicken curry', 'चिकन करी', 'சிக்கன் குழம்பு'], 'murgh|kozhi curry|chicken gravy|चिकन|मुर्ग|சிக்கன்|கோழி', [160, 15, 4, 9.5, null], 180, 'katori', MEAT, [], [L, D], 'side', 3, 'protein'),
  food('grilled-chicken', ['Grilled chicken breast', 'ग्रिल्ड चिकन', 'கிரில் சிக்கன்'], 'chicken breast|tandoori chicken|ग्रिल्ड चिकन|கிரில் சிக்கன்', [165, 31, 0, 3.6, 0], 100, 'piece', MEAT, [], [L, D, S], 'side', 3, 'protein'),
  food('fish-curry', ['Fish curry', 'मछली करी', 'மீன் குழம்பு'], 'machli|meen kulambu|मछली|மீன் குழம்பு|மீன்', [130, 13, 4, 7, null], 180, 'katori', MEAT, ['fish'], [L, D], 'side', 3, 'protein'),
  food('fish-fry', ['Fish fry', 'मछली फ्राई', 'மீன் வறுவல்'], 'fried fish|meen varuval|फिश फ्राई|மீன் வறுவல்', [220, 20, 7, 12.5, null], 100, 'piece', MEAT, ['fish'], [L, D], 'side', 3, 'protein'),
  food('mutton-curry', ['Mutton curry', 'मटन करी', 'மட்டன் குழம்பு'], 'gosht|lamb curry|मटन|गोश्त|மட்டன்', [200, 15, 4, 14, null], 180, 'katori', MEAT, [], [L, D], 'side', 3, 'protein'),

  // ---------- vegetables ----------
  food('mixed-sabzi', ['Mixed vegetable sabzi', 'मिक्स सब्ज़ी', 'காய்கறி கூட்டு'], 'sabji|subzi|kootu|vegetable curry|सब्ज़ी|सब्जी|கூட்டு|காய்கறி', [90, 2.4, 10, 4.5, 3], 150, 'katori', VEGAN, [], [L, D], 'side', 1, 'veg'),
  food('aloo-gobi', ['Aloo gobi', 'आलू गोभी', 'உருளை காலிஃபிளவர்'], 'gobhi|alu gobi|आलू गोभी|ஆலு கோபி', [102, 2.5, 11, 5.5, 2.6], 150, 'katori', VEGAN, [], [L, D], 'side', 1, 'veg'),
  food('aloo-sabzi', ['Potato sabzi', 'आलू की सब्ज़ी', 'உருளைக்கிழங்கு பொரியல்'], 'aloo|batata bhaji|urulai|आलू|உருளைக்கிழங்கு', [120, 2, 17, 5, 2], 150, 'katori', VEGAN, [], [B, L, D], 'side', 1, 'veg'),
  food('bhindi', ['Bhindi fry', 'भिंडी', 'வெண்டைக்காய் பொரியல்'], 'okra|lady finger|vendakkai|भिंडी|வெண்டைக்காய்', [112, 2.2, 9, 7.4, 3.5], 100, 'katori', VEGAN, [], [L, D], 'side', 1, 'veg'),
  food('cabbage-poriyal', ['Cabbage poriyal', 'पत्ता गोभी की सब्ज़ी', 'முட்டைக்கோஸ் பொரியல்'], 'patta gobhi|muttaikose|पत्ता गोभी|முட்டைகோஸ்', [80, 1.8, 8, 4.5, 2.8], 100, 'katori', VEGAN, [], [L, D], 'side', 1, 'veg'),
  food('avial', ['Avial', 'अवियल', 'அவியல்'], 'aviyal|अवियल|அவியல்', [112, 2.4, 9, 7.5, 3], 150, 'katori', VEG, ['dairy'], [L, D], 'side', 2, 'veg'),
  food('salad', ['Kachumber salad', 'कचूमर सलाद', 'சாலட்'], 'salad|cucumber tomato|सलाद|ककड़ी|சாலட்|வெள்ளரி', [30, 1.1, 6, 0.2, 1.7], 100, 'katori', VEGAN, [], [D, S], 'side', 1, 'veg'),

  // ---------- chutneys and fats ----------
  food('coconut-chutney', ['Coconut chutney', 'नारियल चटनी', 'தேங்காய் சட்னி'], 'nariyal chutney|thengai chutney|नारियल चटनी|தேங்காய் சட்னி', [180, 3.2, 8, 15.5, 4], 40, 'spoons', VEGAN, ['peanut'], [B, D], 'side', 1, 'chutney'),
  food('tomato-chutney', ['Tomato chutney', 'टमाटर चटनी', 'தக்காளி சட்னி'], 'thakkali chutney|kara chutney|टमाटर चटनी|தக்காளி சட்னி|கார சட்னி', [85, 1.6, 9, 4.6, 1.6], 40, 'spoons', VEGAN, [], [B, D], 'side', 1, 'chutney'),
  food('mint-chutney', ['Mint chutney', 'पुदीना चटनी', 'புதினா சட்னி'], 'pudina chutney|green chutney|पुदीना|हरी चटनी|புதினா', [48, 2, 7, 1, 2.6], 30, 'spoons', VEGAN, [], [B], 'side', 1, 'chutney'),
  food('ghee', ['Ghee', 'घी', 'நெய்'], 'clarified butter|nei|घी|நெய்', [900, 0, 0, 100, 0], 5, 'spoon', VEG, ['dairy'], [], 'side', 2, 'fat'),

  // ---------- dairy and drinks ----------
  food('curd', ['Curd', 'दही', 'தயிர்'], 'dahi|yogurt|yoghurt|thayir|दही|தயிர்', [65, 3.5, 4.6, 3.5, 0], 120, 'katori', VEG, ['dairy'], [B, L, D, S], 'side', 1, 'dairy'),
  food('buttermilk', ['Buttermilk', 'छाछ', 'மோர்'], 'chaas|chhaas|majjige|neer mor|छाछ|मट्ठा|மோர்', [25, 1.4, 2.5, 1, 0], 220, 'glass', VEG, ['dairy'], [S], 'side', 1, 'drink'),
  food('lassi', ['Sweet lassi', 'मीठी लस्सी', 'லஸ்ஸி'], 'lassi|लस्सी|லஸ்ஸி', [90, 3, 13.5, 2.6, 0], 250, 'glass', VEG, ['dairy'], [S], 'side', 2, 'drink'),
  food('milk', ['Milk', 'दूध', 'பால்'], 'doodh|paal|दूध|பால்', [65, 3.3, 5, 3.5, 0], 200, 'glass', VEG, ['dairy'], [S], 'side', 1, 'drink'),
  food('chai', ['Chai with milk and sugar', 'दूध चीनी वाली चाय', 'பால் டீ'], 'tea|chaya|masala chai|चाय|டீ|தேநீர்', [55, 1.5, 8, 2, 0], 120, 'cup', VEG, ['dairy'], [S], 'side', 1, 'drink'),
  food('coffee', ['Filter coffee', 'फ़िल्टर कॉफ़ी', 'ஃபில்டர் காபி'], 'kaapi|coffee|कॉफी|காபி', [52, 1.6, 6.5, 2, 0], 120, 'cup', VEG, ['dairy'], [S], 'side', 1, 'drink'),

  // ---------- fruit, nuts and small bites ----------
  food('banana', ['Banana', 'केला', 'வாழைப்பழம்'], 'kela|vazhaipazham|केला|வாழைப்பழம்', [89, 1.1, 23, 0.3, 2.6], 100, 'fruit', VEGAN, [], [S], 'side', 1, 'fruit'),
  food('apple', ['Apple', 'सेब', 'ஆப்பிள்'], 'seb|सेब|ஆப்பிள்', [52, 0.3, 14, 0.2, 2.4], 150, 'fruit', VEGAN, [], [S], 'main', 3, 'fruit'),
  food('guava', ['Guava', 'अमरूद', 'கொய்யா'], 'amrood|peru|koyya|अमरूद|पेरू|கொய்யா', [68, 2.6, 14, 1, 5.4], 100, 'fruit', VEGAN, [], [S], 'main', 1, 'fruit'),
  food('orange', ['Orange', 'संतरा', 'ஆரஞ்சு'], 'santra|narangi|mosambi|संतरा|ஆரஞ்சு', [47, 0.9, 12, 0.1, 2.4], 130, 'fruit', VEGAN, [], [S], 'side', 2, 'fruit'),
  food('mango', ['Mango', 'आम', 'மாம்பழம்'], 'aam|mambazham|आम|மாம்பழம்', [60, 0.8, 15, 0.4, 1.6], 150, 'katori', VEGAN, [], [S], 'side', 2, 'fruit'),
  food('papaya', ['Papaya', 'पपीता', 'பப்பாளி'], 'papita|pappali|पपीता|பப்பாளி', [43, 0.5, 11, 0.3, 1.7], 150, 'katori', VEGAN, [], [S], 'side', 1, 'fruit'),
  food('dates', ['Dates', 'खजूर', 'பேரீச்சம்பழம்'], 'khajur|pericham|खजूर|பேரீச்சை|பேரீச்சம்', [282, 2.5, 75, 0.4, 8], 16, 'dates', VEGAN, [], [S], 'side', 2, 'fruit'),
  food('peanuts', ['Roasted peanuts', 'भुनी मूंगफली', 'வறுத்த நிலக்கடலை'], 'peanut|groundnut|moongphali|verkadalai|मूंगफली|நிலக்கடலை|வேர்க்கடலை', [585, 25, 20, 49, 8], 30, 'handful', VEGAN, ['peanut'], [S], 'main', 1, 'nuts'),
  food('roasted-chana', ['Roasted chana', 'भुना चना', 'பொட்டுக்கடலை'], 'bhuna chana|chana|pottukadalai|भुना चना|चना|பொட்டுக்கடலை', [370, 20, 58, 5.5, 15], 30, 'handful', VEGAN, [], [S], 'main', 1, 'legume'),
  food('almonds', ['Almonds', 'बादाम', 'பாதாம்'], 'badam|बादाम|பாதாம்', [579, 21, 22, 50, 12.5], 12, 'nuts', VEGAN, ['nut'], [S], 'side', 3, 'nuts'),
];

// How many household servings make a usual plate: nobody eats one idli.
const USUAL = { idli: 3, dosa: 2, pesarattu: 2, vada: 2, paratha: 2, 'aloo-paratha': 2, chilla: 2, bread: 2, roti: 2, puri: 3 };
for (const f of FOODS) f.usual = USUAL[f.id] ?? 1;

const BY_ID = new Map(FOODS.map((f) => [f.id, f]));
export const byFood = (id) => BY_ID.get(id) ?? null;
