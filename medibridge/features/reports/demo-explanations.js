import { CONTEXT_FIELDS, UNREADABLE } from "../../lib/ai/document-upload";

// Fictional examples, never combined with a user's upload or patient details.
// Background: https://medlineplus.gov/lab-tests/hemoglobin-test/
// https://www.nhs.uk/medicines/paracetamol-for-adults/
export function demoExplanations(kind, language) {
  const t = (en, ne, roman) => ({ en, ne, roman })[language];
  const report = kind !== "prescription";
  const prescription = kind !== "report";
  const result = {
    readable: true, language, urgentWarning: "", missing: Object.keys(CONTEXT_FIELDS),
    summary: [], questions: [],
  };
  if (report) {
    result.summary.push(
      t("The sample lab marked hemoglobin low.", "नमुनामा हेमोग्लोबिन कम छ।", "Namunama hemoglobin kam chha."),
      t("This blood protein carries oxygen.", "रगतको यो प्रोटिनले अक्सिजन बोक्छ।", "Ragatko yo protein le oxygen bokchha."),
    );
    result.results = [{
      test: t("Hemoglobin", "हेमोग्लोबिन", "Hemoglobin"), value: "10.8 g/dL",
      range: "12–16 g/dL", rangeSource: "printed", status: "Low",
      measures: t("This test measures how much of this protein is in the blood.", "यो जाँचले रगतमा यस प्रोटिनको मात्रा देखाउँछ।", "Yo jaanchle ragatma yas proteinko matra dekhaunchha."),
      distance: t("It is 1.2 g/dL below this lab’s lower limit.", "यो प्रयोगशालाको तल्लो सीमाभन्दा १.२ g/dL कम छ।", "Yo labko tallo simabhanda 1.2 g/dL kam chha."),
      links: t("Low iron or blood loss can be linked to this result.", "फलामको कमी वा रगत बगेको कारण यस्तो हुन सक्छ।", "Falamko kami wa ragat bageko karan yasto huna sakchha."),
    }];
    result.connections = t("One test alone cannot show the cause.", "एउटै जाँचबाट कारण थाहा हुँदैन।", "Eutai jaanchbata karan thaha hudaina.");
    result.followUp = t("Ask if a repeat blood count or iron test would help.", "रगतको जाँच दोहोर्‍याउने वा फलाम जाँच्नेबारे सोध्नुहोस्।", "Ragatko jaanch dohoryaune wa falam jaanchne bare sodhnuhos.");
    result.lifestyle = t("Tell your doctor what you usually eat and which foods you avoid.", "आफ्नो खानपान र बार्ने खाना डाक्टरलाई बताउनुहोस्।", "Aafno khanpan ra barne khana doctorlai bataunuhos.");
    result.questions.push(
      t("What could explain the low result?", "यो नतिजा किन कम हुन सक्छ?", "Yo natija kina kam huna sakchha?"),
      t("When should we repeat this test?", "जाँच कहिले दोहोर्‍याउने?", "Jaanch kahile dohoryaune?"),
    );
  }
  if (prescription) {
    if (!report) result.summary.push(t("This sample lists paracetamol.", "नमुनामा पारासिटामोल छ।", "Namunama paracetamol chha."));
    result.summary.push(t("Please check the unclear directions with a pharmacist.", "अस्पष्ट निर्देशनबारे औषधिविज्ञलाई सोध्नुहोस्।", "Aspashta nirdeshanbare ausadhibigyalai sodhnuhos."));
    result.medicines = [{
      brand: "", generic: "Paracetamol", statedReason: "", slots: [],
      dose: UNREADABLE, directions: UNREADABLE, duration: UNREADABLE,
      commonUses: t("Pain or fever", "दुखाइ वा ज्वरो", "Dukhai wa jworo"),
      howItHelps: t("It can ease pain and bring down a fever.", "यसले दुखाइ र ज्वरो घटाउन सक्छ।", "Yasle dukhai ra jworo ghatauna sakchha."),
      sideEffects: t("Side effects are uncommon.", "यसका असर कमै देखिन्छन्।", "Yaska asar kamai dekhinchhan."),
      warningSigns: t("Get emergency help for trouble breathing or a swollen tongue.", "सास फेर्न गाह्रो भए वा जिब्रो सुन्निए तत्काल आपतकालीन सहायता लिनुहोस्।", "Saas ferna garo bhaye wa jibro sunniye turunta aapatkalin sahayata linuhos."),
      interactions: t("Ask the pharmacist about alcohol and any other medicines.", "मदिरा र अरू औषधिबारे औषधिविज्ञलाई सोध्नुहोस्।", "Madira ra aru ausadhibare ausadhibigyalai sodhnuhos."),
    }];
    const unknown = t("No details were supplied for this check.", "यो जाँचका लागि विवरण दिइएको छैन।", "Yo jaanchka lagi bibaran diieko chhaina.");
    result.safety = {
      allergies: unknown,
      duplicates: t("Some cold remedies also contain paracetamol. Ask a pharmacist to check the ingredients.", "केही रुघाका औषधिमा पनि पारासिटामोल हुन्छ। औषधिविज्ञसँग तत्त्व जाँच्नुहोस्।", "Kehi ruga ka ausadhima pani paracetamol hunchha. Ausadhibigyasanga tatwa jaanchnuhos."),
      interactions: unknown, pregnancy: unknown, breastfeeding: unknown, age: unknown,
    };
    result.questions.push(
      t("What is the medicine for in this case?", "यो औषधि किन लेखिएको हो?", "Yo ausadhi kina lekhieko ho?"),
      t("Can you confirm the exact directions?", "निर्देशन स्पष्ट पारिदिनुहुन्छ?", "Nirdeshan spashta paridinuhunchha?"),
    );
  }
  result.questions.push(t("Which changes need urgent help?", "कुन परिवर्तनमा तुरुन्तै सहायता चाहिन्छ?", "Kun pariwartanma turuntai sahayata chahinchha?"));
  return result;
}
