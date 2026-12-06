/**
 * Multilingual search helper for English, Hindi, Telugu, and Kannada queries
 * (including native scripts and common phonetic spellings).
 * Maps spoken/typed terms to English catalog terms and scores matching products.
 */

const TERM_SYNONYMS = [
  // Crops
  { terms: ['tomato', 'tamatar', 'टमाटर', 'టమాటో', 'టమోటా', 'టమాటా', 'ಟೊಮೆಟೊ', 'ಟೊಮೇಟೊ'], target: ['tomato'] },
  { terms: ['potato', 'aloo', 'alu', 'आलू', 'బంగాళదుంప', 'ఆలూగడ్డ', 'ಆಲೂಗಡ್ಡೆ', 'ಬಟಾಟೆ'], target: ['potato'] },
  {
    terms: ['chilli', 'chili', 'mirch', 'mirchi', 'मिर्च', 'मिर्ची', 'మిరప', 'మిర్చి', 'ಮೆಣಸಿನಕಾಯಿ', 'ಮೆಣಸು'],
    target: ['chili', 'chilli']
  },
  {
    terms: ['paddy', 'rice', 'dhan', 'dhaan', 'chawal', 'धान', 'चावल', 'వరి', 'బియ్యం', 'భత్త', 'ಭತ್ತ', 'ಅಕ್ಕಿ'],
    target: ['paddy', 'rice']
  },
  { terms: ['wheat', 'gehu', 'gehun', 'गेहूं', 'गेहूँ', 'గోధుమ', 'గోధుమలు', 'ಗೋಧಿ'], target: ['wheat'] },
  { terms: ['cotton', 'kapas', 'कपास', 'पత్తి', 'పత్తి', 'ಹತ್ತಿ'], target: ['cotton'] },
  { terms: ['maize', 'corn', 'makka', 'मक्का', 'మొక్కజొన్న', 'మెక్కజొన్న', 'ಮೆಕ್ಕೆಜೋಳ', 'ಜೋಳ'], target: ['maize'] },
  { terms: ['banana', 'kela', 'केला', 'అరటి', 'బనానా', 'ಬಾಳೆ', 'ಬಾಳೆಹಣ್ಣು'], target: ['banana'] },
  { terms: ['sugarcane', 'ganna', 'गन्ना', 'చెరకు', 'చెరుకు', 'ಕಬ್ಬು'], target: ['sugarcane'] },
  { terms: ['mango', 'aam', 'आम', 'మామిడి', 'మావిడి', 'ಮಾವು', 'ಮಾವಿನ'], target: ['mango'] },
  { terms: ['grapes', 'grape', 'angoor', 'अंगूर', 'ద్రాక్ష', 'ದ್ರಾಕ್ಷಿ'], target: ['grapes'] },
  {
    terms: ['groundnut', 'peanut', 'moongfali', 'मूंगफली', 'వేరుశెనగ', 'పల్లీలు', 'ಶೇಂಗಾ', 'ಕಡಲೆಕಾಯಿ'],
    target: ['groundnut']
  },
  { terms: ['onion', 'pyaz', 'pyaaz', 'प्याज', 'ప्याज', 'ఉల్లిపాయ', 'ఉల్లి', 'ಈರುಳ್ಳಿ'], target: ['onion'] },
  { terms: ['mustard', 'sarson', 'सरसों', 'ఆవాలు', 'ಸಾಸಿವೆ'], target: ['mustard'] },
  { terms: ['citrus', 'lemon', 'orange', 'nimbu', 'नींबू', 'సంత్రా', 'నిమ్మ', 'నిమ్మకాయ', 'ನಿಂಬೆ', 'ಕಿತ್ತಳೆ'], target: ['citrus'] },
  { terms: ['pomegranate', 'anar', 'अनार', 'దానిమ్మ', 'ದಾಳಿಂಬೆ'], target: ['pomegranate'] },
  { terms: ['cucumber', 'kheera', 'खीरा', 'దోసకాయ', 'కీరదోస', 'ಸೌತೆಕಾಯಿ'], target: ['cucumber'] },
  { terms: ['watermelon', 'tarbooj', 'तरबूज', 'పుచ్చకాయ', 'ಕಲ್ಲಂಗಡಿ'], target: ['watermelon'] },
  { terms: ['okra', 'bhindi', 'भिंडी', 'బెండకాయ', 'ಬೆಂಡೆಕಾಯಿ'], target: ['okra'] },
  { terms: ['pulses', 'dal', 'दाल', 'दलहन', 'పప్పుధాన్యాలు', 'పప్పు', 'ಬೇಳೆ', 'ದ್ವಿದಳ'], target: ['pulses'] },
  { terms: ['vegetables', 'vegetable', 'sabzi', 'सब्जी', 'सब्जियां', 'కూరగాయలు', 'ತರಕಾರಿ'], target: ['vegetables'] },
  { terms: ['fruits', 'fruit', 'phal', 'फल', 'పండ్లు', 'ಹಣ್ಣು', 'ಹಣ್ಣುಗಳು'], target: ['fruits'] },
  { terms: ['flowers', 'flower', 'phool', 'फूल', 'పూలు', 'పువ్వులు', 'ಹೂವು', 'ಹೂಗಳು'], target: ['flowers'] },

  // Products, categories & nutrients
  { terms: ['npk', 'एनपीके', 'ఎన్‌పికె', 'ఎన్పికె', 'ಎನ್‌ಪಿಕೆ', '19 19 19', '19:19:19'], target: ['npk', '19:19:19'] },
  {
    terms: ['potassium', 'potash', 'पोटाश', 'पोटैशियम', 'పొటాష్', 'పొటాషియం', 'ಪೊಟ್ಯಾಶ್', 'ಪೊಟ್ಯಾಸಿಯಮ್'],
    target: ['potassium', 'potash', '0:0:50']
  },
  { terms: ['zinc', 'जिंक', 'जस्ता', 'జింక్', 'ಜಿಂಕ್', 'ಸತು'], target: ['zinc', 'zn-edta'] },
  { terms: ['boron', 'बोरॉन', 'बोरान', 'బోరాన్', 'ಬೋರಾನ್'], target: ['boron'] },
  { terms: ['sulphur', 'sulfur', 'सल्फर', 'गंधक', 'సల్ఫర్', 'గంధకం', 'ಸಲ್ಫರ್', 'ಗಂಧಕ'], target: ['sulphur', 'sulfur'] },
  { terms: ['copper', 'कॉपर', 'तांबा', 'కాపర్', 'రాగి', 'ತಾಮ್ರ', 'ಕಾಪರ್'], target: ['copper'] },
  { terms: ['neem', 'नीम', 'వేప', 'వేపనూనె', 'ಬೇವು', 'ಬೇವಿನ'], target: ['neem'] },
  {
    terms: ['vermicompost', 'compost', 'वर्मीकम्पोस्ट', 'केंचुआ खाद', 'గోబర్', 'వర్మీకంపోస్ట్', 'ఎరువు', 'ಎರೆಹುಳು', 'ಕಾಂಪೋಸ್ಟ್'],
    target: ['vermicompost', 'compost']
  },
  {
    terms: ['organic', 'bio', 'jaivik', 'जैविक', 'बायो', 'సేంద్రీయ', 'బయో', 'ಸಾವಯವ', 'ಜೈವಿಕ'],
    target: ['organic', 'bio']
  },
  {
    terms: ['micronutrient', 'micronutrients', 'सूक्ष्म पोषक', 'సూక్ష్మ పోషకాలు', 'సూక్ష్మపోషకాలు', 'ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶ'],
    target: ['micronutrient']
  },
  {
    terms: ['fungicide', 'फफूंदनाशी', 'कवकनाशी', 'ఫంగిసైడ్', 'శిలీంద్ర', 'ಶಿಲೀಂಧ್ರನಾಶಕ'],
    target: ['fungicide']
  },
  {
    terms: ['pesticide', 'insecticide', 'keetnashak', 'कीटनाशक', 'पुరుగుమందు', 'పురుగుల మందు', 'క్రిమిసంహారక', 'ಕೀಟನಾಶಕ'],
    target: ['pesticide', 'insecticide', 'repellent']
  },
  { terms: ['bactericide', 'जीवाणुनाशी', 'బ్యాక్టీరిసైడ్', 'ಬ್ಯಾಕ್ಟೀರಿಯಾನಾಶಕ'], target: ['bactericide'] },
  {
    terms: ['fertilizer', 'fertilizers', 'khad', 'khaad', 'खाद', 'उर्वरक', 'ఎరువు', 'ఎరువులు', 'ಗೊಬ್ಬರ', 'ರಸಗೊಬ್ಬರ'],
    target: ['fertilizer', 'npk', 'organic', 'micronutrient']
  },

  // Pests & diseases
  { terms: ['blight', 'झुलसा', 'తెగులు', 'ఎండుతెగులు', 'అంకురతెగులు', 'ಅಂಗಮಾರಿ', 'ರೋಗ'], target: ['blight'] },
  { terms: ['rice blast', 'blast', 'బ్లాస్ట్', 'అగ్గితెగులు', 'బెంకి ರೋಗ', 'ಬೆಂಕಿ ರೋಗ'], target: ['blast'] },
  { terms: ['leaf spot', 'धब्बा', 'पत्ती धब्बा', 'ఆకు మచ్చ', 'ఆకుమచ్చ', 'ಎಲೆ ಚುಕ್ಕೆ'], target: ['leaf spot'] },
  { terms: ['leaf curl', 'मरोड़िया', 'पत्ती मुड़ना', 'ఆకు ముడత', 'ముడత', 'ಎಲೆ ಸುರುಳಿ'], target: ['leaf curl'] },
  {
    terms: ['powdery mildew', 'mildew', 'चूर्णिल', 'सफेद फफूंद', 'బూడిద తెగులు', 'ಬೂದಿ ರೋಗ'],
    target: ['mildew', 'powdery mildew']
  },
  { terms: ['rust', 'रतुआ', 'गेरुआ', 'కుంకుమ తెగులు', 'ತುಕ್ಕು ರೋಗ'], target: ['rust'] },
  { terms: ['wilt', 'उकठा', 'మुरझाना', 'ఎండు తెగులు', 'వడలు', 'ಸೊರಗು ರೋಗ'], target: ['wilt'] },
  { terms: ['root rot', 'rot', 'सड़न', 'जड़ सड़न', 'వేరు కుళ్ళు', 'కుళ్ళు', 'ಬೇರು ಕೊಳೆ'], target: ['rot', 'root rot'] },
  { terms: ['whitefly', 'सफेद मक्खी', 'తెల్లదోమ', 'తెల్ల దోమ', 'ಬಿಳಿ ನೊಣ'], target: ['whitefly'] },
  { terms: ['aphids', 'aphid', 'माहू', 'चेपा', 'पेनुबంక', 'పేనుబంక', 'ಹೇನು'], target: ['aphids'] },
  { terms: ['thrips', 'थ्रिप्स', 'తామర పురుగు', 'నుసి', 'ನುಸಿ'], target: ['thrips'] },
  { terms: ['mites', 'mite', 'माइट', 'నల్లి', 'నల్లి పురుగు', 'ನುಶಿ'], target: ['mites'] },
  { terms: ['yellow', 'yellowing', 'पीला', 'पीले पत्ते', 'పసుపు', 'పసుపు ఆకులు', 'హಳದಿ', 'ಹಳದಿ ಎಲೆ'], target: ['yellowing', 'pale yellow', 'chlorosis'] },
  { terms: ['flower drop', 'fruit drop', 'झड़ना', 'फूल झड़ना', 'పూత రాలడం', 'కాయ రాలడం', 'ಹೂವು ಉದುರುವಿಕೆ'], target: ['flower drop', 'fruit cracking'] }
];

const STOP_WORDS = new Set([
  'for', 'of', 'in', 'to', 'the', 'a', 'an', 'and', 'with', 'show', 'me', 'give', 'find', 'search', 'buy', 'best',
  'crop', 'crops', 'plant', 'plants', 'disease', 'problem', 'medicine', 'spray',
  'के', 'लिए', 'में', 'का', 'की', 'को', 'और', 'दिखाओ', 'चाहिए', 'दवा', 'फसल', 'पौधे', 'रोग', 'बीमारी',
  'కోసం', 'కు', 'లో', 'మరియు', 'చూపించు', 'కావాలి', 'మందు', 'పంట', 'వ్యాధి',
  'ಗಾಗಿ', 'ಗೆ', 'ನಲ್ಲಿ', 'ಮತ್ತು', 'ತೋರಿಸಿ', 'ಬೇಕು', 'ಔಷಧಿ', 'ಬೆಳೆ', 'ರೋಗ'
]);

/**
 * Filter and rank products against a raw search query (English, Hindi, Telugu, or Kannada).
 */
export function searchProductsMultilingual(products, rawQuery) {
  const q = String(rawQuery || '').toLowerCase().trim();
  if (!q) return products;

  // Direct English substring check first
  const directMatches = products.filter((p) => matchesTerm(p, q));

  // Collect translated English target terms from any synonym phrase found in the query
  const mappedTargets = new Set();
  for (const entry of TERM_SYNONYMS) {
    for (const term of entry.terms) {
      if (q.includes(term.toLowerCase())) {
        for (const t of entry.target) {
          mappedTargets.add(t);
        }
      }
    }
  }

  // Also include individual non-stopword tokens from the raw query
  const tokens = q
    .split(/[\s,।?!.]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && !STOP_WORDS.has(s));

  const searchTerms = Array.from(new Set([...mappedTargets, ...tokens]));
  if (searchTerms.length === 0) {
    return directMatches;
  }

  const scored = [];
  for (const product of products) {
    let score = 0;
    if (matchesTerm(product, q)) score += 10;

    for (const term of searchTerms) {
      if (product.name.toLowerCase().includes(term)) score += 4;
      else if (product.suitableCrops.some((c) => c.toLowerCase().includes(term))) score += 3;
      else if (product.targetProblems.some((prob) => prob.toLowerCase().includes(term))) score += 3;
      else if (product.category.toLowerCase().includes(term)) score += 2;
      else if (product.description.toLowerCase().includes(term)) score += 1;
    }

    if (score > 0) {
      scored.push({ product, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.product);
}

function matchesTerm(product, q) {
  return (
    product.name.toLowerCase().includes(q) ||
    product.description.toLowerCase().includes(q) ||
    product.category.toLowerCase().includes(q) ||
    product.suitableCrops.some((c) => c.toLowerCase().includes(q)) ||
    product.targetProblems.some((problem) => problem.toLowerCase().includes(q))
  );
}
