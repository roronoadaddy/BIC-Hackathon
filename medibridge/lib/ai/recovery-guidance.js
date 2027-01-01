// These messages are also available offline and when Gemini cannot return a review.
const guidance = {
  en: {
    headings: ["Recovery review", "Summary", "Change over time", "Possible reasons", "Who to see", "Why", "What to do now", "What to tell the doctor", "Warning signs"],
    urgency: { emergency: "Emergency", today: "Today", soon: "Soon", monitor: "Monitor" },
    call: "Call 102 now. Ask someone nearby to stay with you.",
    today: "Seek medical care today.",
    soon: "Arrange a visit with a clinician soon. Seek help sooner if symptoms worsen.",
    emergency: "Your check-in includes a possible emergency warning sign.",
    unavailable: "AI review unavailable. This is general guidance.",
    uncertain: "I’m unsure what is causing this. A clinician needs to assess it.",
    service: "Emergency services",
    gp: "General physician",
    routing: {
      model: "Suggested by MediBridge’s trained model. A clinician should confirm this suggestion.",
      uncertain: "The model was unsure which specialist fits. Start with a general physician.",
      unavailable: "The specialist model was unavailable. A general physician can assess your symptoms first.",
      mental_health: "Mental health concerns are handled separately from the specialist model.",
      unclear: "The symptoms are unclear. A general physician can help assess them.",
    },
    immediate: "These symptoms may need immediate assessment.",
    assess: "A clinician can examine you and review your recent symptoms.",
    tell: "Describe what changed, when it began, your pain, any temperature readings and your current medicines.",
    warnings: "Call 102 for chest pain, breathing trouble, loss of consciousness, seizures, sudden weakness or slurred speech, heavy bleeding or risk of self-harm.",
    unclear: "There isn’t enough information to judge a change in your symptoms.",
    improving: "Your pain score is lower than the average of your recent entries. Overall recovery is uncertain.",
    worsening: "Your pain score is higher than the average of your recent entries. Overall recovery is uncertain.",
    stable: "Your pain score is similar to the recent average. Overall recovery is uncertain.",
    more: "A few questions about your symptoms", finish: "Finish review", optional: "Skip any question you’re unsure about.",
    clarify: "What change are you feeling, and where do you notice it most?",
    quote: "You wrote", waiting: "Preparing your review…",
  },
  ne: {
    headings: ["स्वास्थ्य समीक्षा", "सारांश", "समयसँगै आएको परिवर्तन", "सम्भावित कारण", "कसलाई भेट्ने", "किन", "अहिले के गर्ने", "डाक्टरलाई के बताउने", "खतराका सङ्केत"],
    urgency: { emergency: "आपतकालीन", today: "आजै", soon: "छिट्टै", monitor: "निगरानी गर्नुहोस्" },
    call: "अहिले नै 102 मा फोन गर्नुहोस्। नजिकको कसैलाई साथमा बस्न भन्नुहोस्।",
    today: "आजै स्वास्थ्यकर्मीलाई भेट्नुहोस्।",
    soon: "छिट्टै स्वास्थ्यकर्मीलाई भेट्नुहोस्। लक्षण बढेमा तुरुन्तै सहायता लिनुहोस्।",
    emergency: "तपाईंको विवरणमा आपतकालीन अवस्थाको सङ्केत देखिन्छ।",
    unavailable: "एआई समीक्षा उपलब्ध भएन। यो सामान्य मार्गदर्शन हो।",
    uncertain: "कारण स्पष्ट छैन। स्वास्थ्यकर्मीले जाँच गर्नुपर्छ।",
    service: "आपतकालीन सेवा", gp: "सामान्य चिकित्सक",
    routing: {
      model: "यो मेडिब्रिजको प्रशिक्षित मोडेलको सुझाव हो। स्वास्थ्यकर्मीसँग पुष्टि गर्नुहोस्।",
      uncertain: "कुन विशेषज्ञ उपयुक्त हुन्छ भन्नेमा मोडेल निश्चित छैन। पहिले सामान्य चिकित्सकलाई भेट्नुहोस्।",
      unavailable: "विशेषज्ञ सुझाव दिने मोडेल उपलब्ध भएन। पहिले सामान्य चिकित्सकलाई भेट्नुहोस्।",
      mental_health: "मानसिक स्वास्थ्यका लागि विशेषज्ञ छान्ने मोडेल प्रयोग गरिएको छैन।",
      unclear: "लक्षण स्पष्ट छैनन्। सामान्य चिकित्सकले जाँच गर्न सक्नुहुन्छ।",
    },
    immediate: "यी लक्षणका लागि तत्काल जाँच आवश्यक पर्न सक्छ।",
    assess: "चिकित्सकले जाँच गरेर हालका लक्षणहरू बुझ्न सक्नुहुन्छ।",
    tell: "के परिवर्तन भयो, कहिलेदेखि, दुखाइ कति छ, तापक्रम नापेको भए सो र खाइरहेका औषधिबारे बताउनुहोस्।",
    warnings: "छाती दुखेमा, सास फेर्न गाह्रो भएमा, बेहोस भएमा, दौरा आएमा, अचानक कमजोरी वा बोली लर्बराएमा, धेरै रगत बगेमा वा आफूलाई चोट पुर्‍याउने जोखिम भएमा 102 मा फोन गर्नुहोस्।",
    unclear: "लक्षणमा आएको परिवर्तन बुझ्न पर्याप्त जानकारी छैन।",
    improving: "अघिल्ला विवरणको औसतभन्दा दुखाइ कम छ। समग्र स्वास्थ्यमा सुधार भए नभएको स्पष्ट छैन।",
    worsening: "अघिल्ला विवरणको औसतभन्दा दुखाइ बढी छ। समग्र स्वास्थ्यमा परिवर्तन स्पष्ट छैन।",
    stable: "दुखाइ अघिल्ला विवरणको औसत जस्तै छ। समग्र स्वास्थ्यमा परिवर्तन स्पष्ट छैन।",
    more: "लक्षणबारे केही प्रश्न", finish: "समीक्षा पूरा गर्नुहोस्", optional: "थाहा नभएको प्रश्न छोड्न सक्नुहुन्छ।",
    clarify: "तपाईंलाई कस्तो परिवर्तन महसुस भएको छ र शरीरको कुन भागमा बढी महसुस हुन्छ?",
    quote: "तपाईंले लेख्नुभएको विवरण", waiting: "समीक्षा तयार हुँदै छ…",
  },
  roman: {
    headings: ["Swasthya samiksha", "Saar", "Samay sangai aayeko pariwartan", "Sambhawit karan", "Kaslai bhetne", "Kina", "Ahile ke garne", "Doctor lai ke bhanne", "Khataraka sanket"],
    urgency: { emergency: "Aapatkalin", today: "Aajai", soon: "Chhittai", monitor: "Nigarani garnuhos" },
    call: "Ahile nai 102 ma phone garnuhos. Najik kasailai saathma basna bhannuhos.",
    today: "Aajai swasthyakarmilai bhetnuhos.",
    soon: "Chhittai doctor lai bhetnuhos. Lakshan badhe turuntai sahayata linuhos.",
    emergency: "Tapainko bibaranma aapatkalin awasthako sanket dekhinchha.",
    unavailable: "AI samiksha upalabdha bhayena. Yo samanya sujhab ho.",
    uncertain: "Karan prasta chhaina. Doctor le jaanch garnuparchha.",
    service: "Aapatkalin sewa", gp: "Samanya chikitsak",
    routing: {
      model: "Yo MediBridge ko prashikshit model ko sujhab ho. Swasthyakarmisanga pushti garnuhos.",
      uncertain: "Kun bisheshagya upayukta hunchha bhanne ma model nischit chhaina. Pahile samanya chikitsaklai bhetnuhos.",
      unavailable: "Bisheshagya sujhab dine model upalabdha bhayena. Pahile samanya chikitsaklai bhetnuhos.",
      mental_health: "Manasik swasthyaka lagi bisheshagya chhanne model prayog gariyeko chhaina.",
      unclear: "Lakshan spashta chhainan. Samanya chikitsakle jaanch garna saknuhunchha.",
    },
    immediate: "Yi lakshanko lagi turuntai jaanch chahina sakchha.",
    assess: "Doctor le jaanch garera haalaka lakshan bujhna saknuhunchha.",
    tell: "Ke badliyo, kahile dekhi, dukhai kati chha, taapkram naapeko bhaye kati thiyo ra kun ausadhi linu hunchha bhannuhos.",
    warnings: "Chhati dukhda, saas ferna garo hunda, behos hunda, daura aauda, ekkasi kamjori huda wa boli larbarauda, dherai ragat bagda wa aafulai chot puryaune jokhim huda 102 ma phone garnuhos.",
    unclear: "Lakshanma aayeko pariwartan bujhna paryapta jaankari chhaina.",
    improving: "Aghilla bibaranko ausat bhanda dukhai kam chha. Samagra sudhar prasta chhaina.",
    worsening: "Aghilla bibaranko ausat bhanda dukhai badhi chha. Samagra pariwartan prasta chhaina.",
    stable: "Dukhai aghilla bibaranko ausat jastai chha. Samagra pariwartan prasta chhaina.",
    more: "Lakshanbare kehi prashna", finish: "Samiksha pura garnuhos", optional: "Thaha nabhayeko prashna chhodna saknuhunchha.",
    clarify: "Tapainlai kasto pariwartan mahasus bhayeko chha ra sharirko kun bhagma badhi mahasus hunchha?",
    quote: "Tapainle lekhnu bhayo", waiting: "Samiksha tayar hudai chha…",
  },
};

export function messages(language) {
  return guidance[language] ?? guidance.en;
}

export function localReview(language, minimum, pain, history = []) {
  const t = messages(language);
  const emergency = minimum === "emergency";
  const urgency = minimum === "monitor" ? "soon" : minimum;
  let trend = t.unclear;
  if (history.length) {
    const average = history.reduce((sum, row) => sum + row.pain, 0) / history.length;
    trend = pain > average ? t.worsening : pain < average ? t.improving : t.stable;
  }
  return {
    status: "review", source: emergency ? "emergency" : "fallback", language, urgency,
    summary: emergency ? t.emergency : t.unavailable,
    trend, possibleReasons: t.uncertain, professional: emergency ? t.service : t.gp,
    why: emergency ? t.immediate : t.assess,
    whatToDoNow: emergency ? t.call : t[urgency],
    whatToTellDoctor: t.tell, warningSigns: t.warnings,
  };
}
