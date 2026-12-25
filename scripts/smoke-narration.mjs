// Optional: make exactly one paid Bulbul call for a fictional historical comparison.
// Securely provide SARVAM_API_KEY only in the environment and optionally pass a private WAV output path.
import {performAction} from "../lib/sarvam.mjs";
import {comparisonSpeech} from "../public/insight-speech.js";
import {writeFile} from "node:fs/promises";
const key=process.env.SARVAM_API_KEY;
if(!key){console.error("Set SARVAM_API_KEY securely for the one-call fictional narration smoke.");process.exit(1);}
const selected={latestUnit:7000,earlierUnit:5600,difference:1400,language:"en-IN"};
try{
 const result=await performAction({action:"narrate",consent:true,...selected},key);
 if(process.argv[2])await writeFile(process.argv[2],Buffer.from(result.audio,"base64"),{mode:0o600});
 console.log(JSON.stringify({provider:result.provider,model:result.model,language:result.language,seconds:result.seconds,bytes:Buffer.from(result.audio,"base64").length,fictional:true,script:comparisonSpeech(selected),audioWritten:!!process.argv[2]},null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
