import {performAction} from "../lib/sarvam.mjs";
const key=process.env.SARVAM_API_KEY;
if(!key){console.error("Set SARVAM_API_KEY in a private shell environment.");process.exit(2);}
try{
 const input="Historical receipt price comparison only: the latest price was INR 70 and the earlier price was INR 56 for the same quantity. Difference: INR 14. Check today's price before buying.";
 const r=await performAction({action:"translate",input,language:"hi-IN",consent:true},key);
 console.log(JSON.stringify({provider:r.provider,model:r.model,requestId:r.requestId,inputCharacters:input.length,language:"hi-IN",translation:r.translated,containsExpectedNumbers:[70,56,14].every(n=>r.translated.includes(String(n)))},null,2));
}catch(e){console.error("Translation live test unsuccessful:",e.message);process.exit(1);}
