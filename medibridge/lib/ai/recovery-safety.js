// Shared by the form and the API. Earlier check-ins inform the trend only.
const redFlags = [
  // Loss of consciousness
  /\b(unconscious\w*|unresponsive|passed out|blacked out|fainted|lost consciousness|not conscious|won'?t wake up|can'?t wake up)\b/,
  /बेहो[सश]|बिहोस|अचेत|हो[सश]\s*(छैन|गयो|हराय)|चेतना गुम/,
  /\b(behos\w*|hoss? (chh?aina|xaina|gayo))\b/,

  // Chest pain, pressure or tightness
  /\bchest\b.{0,24}\b(pain\w*|hurt\w*|ache\w*|tight\w*|pressure|heavy|squeez\w*)\b/,
  /\b(pain|ache|pressure|tightness|heaviness|hurts?)\b.{0,22}\bchest\b/,
  /छा(?:ती|ति|त्ती).{0,16}(दुख|दबाब|भारी|च्याप|पोल|पीडा)/,
  /ch{1,2}a{1,2}ti.{0,17}(du[kx]|pol|daba[bv]|bhari|pain)/,

  // Breathing trouble
  /\b(short(ness)? of breath|breathless\w*|gasping|choking|struggl\w* to breathe|out of breath|not breathing)\b/,
  /\b(can(?:not|'?t| not)|hard to|unable to|difficult to) (catch my breath|breathe?)\b/,
  /\b(breathing (trouble|difficult\w*|problem\w*|is hard|is difficult)|(?:trouble|difficulty|problems?) (?:in |with |to )?breath\w*)\b/,
  /(?:सास|साँस|स्वास|श्वास|दम).{0,22}(गार्?हो|गाह्रो|गाहरो|गारो|अप्ठ|सक्दिन|सकिरहेको छैन|फुल|फूल|रोक|बन्द|समस्या|कठिन|फेर्न नसक)/,
  /\b(?:saa?s|sw[aā]s|shwas|saans|dam).{0,24}(gar[h]?o|gahro|sakdi|sak[iy]na|foo?l|ful|phul|rok|band|apthyaro|samasya)/,

  // Seizure
  /\b(seizures?|convuls\w*|having (a )?fit|had a fit|fits|daura|chhare|chare rog|mirgi)\b|दौरा|छारे|मिर्गी|झट्का|आक्षेप/,

  // Stroke signs
  /\b(stroke|slurr\w* speech|speech (is )?slurr\w*|speech difficulty|(?:trouble|difficulty) (?:speaking|talking)|can'?t (?:speak|talk))\b/,
  /\b(face.{0,14}droop\w*|drooping face|arm weakness|sudden (?:weakness|numbness|vision loss)|can'?t (?:raise|lift|move) (?:my |one )?(?:left |right )?arm)\b/,
  /(?:one side|one sided|(?:left|right|one) (?:arm|leg|side)).{0,28}(?:weak|numb|paraly)/,
  /(?:weak|numb|paraly).{0,28}(?:one side|left side|right side|one arm)/,
  /स्ट्रोक|पक्षघात|लकवा|(?:अनुहार|मुख).{0,12}(बाङ|बांग|टेढ|लत्र)/,
  /(?:एकातिर|एक पक्ष|एकतर्फ|एक भाग|एक छेउ|हात|खुट्टा).{0,22}(कमजोर|लाटो|सुन्न|चल्दैन|नचल|उठाउन सक्दिन)/,
  /बोल्न.{0,12}(गार|गाह्र|सक्दिन|नसक)|बोली.{0,10}(लर्बर|लटपट|अस्पष्ट)/,
  /(?:mukh|anuhar).{0,10}(?:bang|baang|ted)|(?:ekatira|ek side|haat|khutta).{0,18}(?:kamjor|chaldaina|sunna)/,
  /bolna.{0,12}(?:garo|gahro|sakdi)|boli.{0,10}(?:larbar|latpat)/,

  // Heavy bleeding
  /\b(heavy|severe|profuse|excessive|uncontrolled|nonstop|a lot of) (bleeding|blood)/,
  /bleed\w*.{0,20}(heavily|a lot|won'?t stop|doesn'?t stop|nonstop|profusely)|(?:can'?t|cannot) stop (?:the )?bleeding|losing (?:a lot of )?blood/,
  /(?:धेरै|अत्यधिक|भारी|लगातार).{0,10}(?:रगत|रक्तस्राव|रक्तश्राव)|रगत.{0,25}(?:रोकि[एनँ]|नरोकि|धेरै|बगिर|बग्दै)/,
  /(?:dherai|derai|att[iy]).{0,10}(?:ragat|blood|bleeding)|ragat.{0,18}(?:dherai|bagir|rokie?na|rokidaina)/,

  // Self-harm
  /\b(suicid\w*|self ?harm\w*|(?:kill|cut|harm|hurt|injure|hang) myself|end (?:it all|my life)|want to die|don'?t want to (?:live|be alive)|wish i (?:were|was) dead|overdos\w*)\b/,
  /आत्महत्या|आत्मघात|आफ[ूै]लाई.{0,12}(चोट|हानि|मार|काट|नोक्सान)|मर्न.{0,10}(मन|चाह)|बाँच्न मन छैन|ज्यान लिन/,
  /a{1,2}tmahatya|marna (?:man|chahan)|bachna man (?:chh?aina|xaina)|a{1,2}fulai.{0,14}(?:chot|hani|mar|kat)/,
];

function normalize(value) {
  return value.normalize("NFC").toLowerCase().replace(/[’‘]/g, "'")
    .replace(/[\u200b-\u200d]/g, "").replace(/[\s/-]+/g, " ").trim();
}

function hasRedFlag(value) {
  const text = normalize(value);
  return redFlags.some((pattern) => pattern.test(text));
}

export function detectLanguage(notes) {
  if (/[\u0900-\u097f]/u.test(notes)) return "ne";
  const roman = [
    /\b(ma(?:lai|laai)|mero|maile|malai|malaai|petma|tauko\w*|dukh\w*|dukcha|polch\w*|jwor\w*|j[ao]ro|khoki|bhay\w*|bha[ek]\w*|lagyo)\b/i,
    /\b(chh?a|chh?aina|xa|xaina|garo|gahro|ghuda|pish?ab|hunch\w*|dekhi|sanch[ao]|chh?aa?ti|saas|bolna|ragat|behos\w*|marna|daura)\b/i,
    /\b(pakhalaa?|ruga|aaja|dherai|kamjor|anuhar|aayo|aaucha|ausadhi|birami|nindra|thakai|bhok|ghati|ghau|ghumcha|aatmahatya)\b/i,
  ];
  return roman.some((pattern) => pattern.test(notes)) ? "roman" : "en";
}

export const levels = ["monitor", "soon", "today", "emergency"];

export function higherUrgency(first, second) {
  return levels[Math.max(levels.indexOf(first), levels.indexOf(second))];
}

export function minimumUrgency(details, answers = [], questions = []) {
  const current = [
    details.notes, details.duration, details.existingConditions, details.currentMedicines, ...answers,
  ].filter(Boolean);
  const temp = details.temperature;
  if (Number.isFinite(temp) && temp >= 30 && temp < 35) return "emergency";
  if (current.some(hasRedFlag)) return "emergency";
  const affirmative = /^(?:(?:yes|yeah|yep|ho|chha|cha|xa)\b|(?:हो|छ|अँ)(?:\s|[।,.!]|$))/;
  if (answers.some((answer, i) => affirmative.test(normalize(answer)) && hasRedFlag(questions[i] ?? ""))) {
    return "emergency";
  }
  if (details.pain === 10 || temp >= 40 ||
      current.some((value) => /unbearable pain|pain is unbearable|असह्य दुखाइ|असहनीय पीडा|asahya dukh/.test(normalize(value)))) {
    return "today";
  }
  return "monitor";
}

export function isFlagged(check) {
  return check.pain >= 7 || (check.temperature != null && check.temperature >= 38);
}
