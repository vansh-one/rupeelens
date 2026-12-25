// Explicitly optional: one small paid request to Sarvam. No API key, raw receipt, or provider response printed.
import {performAction} from "../lib/sarvam.mjs";
import {SAMPLE_TEXT} from "../public/fixtures.js";
import {validate} from "../public/core.js";
const key=process.env.SARVAM_API_KEY;
if(!key){console.error("Set SARVAM_API_KEY in a private shell environment.");process.exit(2);}
try{
 const r=await performAction({action:"extract",source:SAMPLE_TEXT,consent:true},key);
 const c=validate(r.draft);
 console.log(JSON.stringify({request:"single synthetic receipt",provider:r.provider,model:r.model,responseId:r.responseId,usage:r.usage,itemCount:r.draft.items.length,checks:{reconciled:c.valid,warnings:c.warnings.length,deltaPaise:c.delta},expected:{merchant:r.draft.merchant==="Ghar Ka Store • काल्पनिक",total:r.draft.total===28000,items:r.draft.items.length===3}},null,2));
}catch(e){console.error("Live test unsuccessful:",e.message);process.exit(1);}
