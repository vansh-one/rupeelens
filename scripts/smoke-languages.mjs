import { performAction, TRANSLATE_LANGS } from '../lib/sarvam.mjs';
if(!process.env.SARVAM_API_KEY){console.error('Set SARVAM_API_KEY privately; each call uses credits.');process.exit(2);}
const source='Earlier price INR 56, latest INR 70. Check today’s price.';
const scripts={"pa-IN":/\p{Script=Gurmukhi}/u,"bn-IN":/\p{Script=Bengali}/u,"ta-IN":/\p{Script=Tamil}/u,"te-IN":/\p{Script=Telugu}/u,"mr-IN":/\p{Script=Devanagari}/u,"gu-IN":/\p{Script=Gujarati}/u,"kn-IN":/\p{Script=Kannada}/u,"ml-IN":/\p{Script=Malayalam}/u,"od-IN":/\p{Script=Oriya}/u};
let results=[];
for(const language of TRANSLATE_LANGS.filter(l=>l!=='hi-IN')){
 try {const r=await performAction({action:'translate',input:source,language,consent:true},process.env.SARVAM_API_KEY); results.push({language,chars:source.length,pass:scripts[language].test(r.translated)&&['56','70'].every(x=>r.translated.includes(x)),translation:r.translated,requestSuffix:r.requestId.slice(-8)});}
 catch(e){results.push({language,error:e.message,status:e.status});if([401,402,429].includes(e.status))break;}
}
console.log(JSON.stringify(results,null,2));
