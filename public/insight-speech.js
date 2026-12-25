// Auditable read-aloud scripts for one historical comparison. No receipt text,
// merchant, product name, date, account details or user-authored text enters the TTS adapter.
import {MAX_PAISE} from "./core.js";

export const NARRATION_LANGUAGES=Object.freeze({
 "en-IN":"English",
 "hi-IN":"Hindi · हिन्दी",
 "pa-IN":"Punjabi · ਪੰਜਾਬੀ"
});
export const NARRATION_SPEAKERS=Object.freeze({
 "en-IN":"shubh_en_narration",
 "hi-IN":"anand_hi_documentary",
 "pa-IN":"harpreet_pa_narration"
});
const fields=["language","latestUnit","earlierUnit","difference"];
const validAmount=(num,max)=>Number.isSafeInteger(num)&&num>=0&&num<=max;
function cash(amount,language){
 const r=Math.floor(amount/100),p=amount%100;
 if(language==="hi-IN")return r+(r===1?" रुपया":" रुपये")+(p?" और "+p+(p===1?" पैसा":" पैसे"):"");
 if(language==="pa-IN")return r+(r===1?" ਰੁਪਇਆ":" ਰੁਪਏ")+(p?" ਅਤੇ "+p+(p===1?" ਪੈਸਾ":" ਪੈਸੇ"):"");
 return r+(r===1?" rupee":" rupees")+(p?" and "+p+(p===1?" paisa":" paise"):"");
}
export function comparisonSpeech(input){
 if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).length!==fields.length||!fields.every(k=>Object.hasOwn(input,k)))throw Error("Select one comparison and a supported narration language.");
 const {language,latestUnit,earlierUnit,difference}=input;
 if(!Object.hasOwn(NARRATION_LANGUAGES,language))throw Error("Unsupported narration language.");
 // Per-unit rates may exceed the maximum individual line amount if
 // quantity is fractional (minimum 0.001), but the line difference may not.
 if(!validAmount(latestUnit,MAX_PAISE*1000)||!validAmount(earlierUnit,MAX_PAISE*1000)||!validAmount(difference,MAX_PAISE)||latestUnit<earlierUnit||difference<100)throw Error("Invalid amounts for narration.");
 const a=cash(latestUnit,language),b=cash(earlierUnit,language),d=cash(difference,language);
 if(language==="hi-IN")return "इस सामान की प्रति इकाई सबसे हाल की कीमत "+a+" थी। पहले की कीमत "+b+" थी। पिछली बार खरीदी गई मात्रा पर कीमत का अंतर "+d+" था। यह पुरानी कीमतों की तुलना है, वास्तविक बचत नहीं। खरीदने से पहले आज की कीमत जाँचें।";
 if(language==="pa-IN")return "ਇਸ ਚੀਜ਼ ਦੀ ਪ੍ਰਤੀ ਇਕਾਈ ਆਖ਼ਰੀ ਦਰ "+a+" ਸੀ। ਪਹਿਲਾਂ ਦੀ ਦਰ "+b+" ਸੀ। ਪਿਛਲੀ ਵਾਰ ਖਰੀਦੀ ਮਾਤਰਾ ਉੱਤੇ ਕੀਮਤ ਦਾ ਫ਼ਰਕ "+d+" ਸੀ। ਇਹ ਪੁਰਾਣੀਆਂ ਕੀਮਤਾਂ ਦੀ ਤੁਲਨਾ ਹੈ, ਅਸਲ ਬਚਤ ਨਹੀਂ। ਖਰੀਦਣ ਤੋਂ ਪਹਿਲਾਂ ਅੱਜ ਦੀ ਕੀਮਤ ਵੇਖ ਲਵੋ।";
 return "For the selected item, the latest price per unit was "+a+". The earlier price per unit was "+b+". The difference for the quantity last purchased was "+d+". This is a historical comparison, not actual savings. Check today's price before buying.";
}
