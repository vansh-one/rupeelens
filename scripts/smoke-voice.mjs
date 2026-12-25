// Opt-in: performs exactly one Saaras transcription of a fictional receipt clip.
import {performAction} from "../lib/sarvam.mjs";
import {readFile} from "node:fs/promises";
const key=process.env.SARVAM_API_KEY;
if(!key||!process.argv[2]){console.error("Set SARVAM_API_KEY securely and pass the canonical fictional WAV path.");process.exit(1);}
try{
 const audio=(await readFile(process.argv[2])).toString("base64");
 const result=await performAction({action:"transcribe",audio,language:"en-IN",consent:true},key);
 console.log(JSON.stringify({provider:result.provider,model:result.model,language:result.language,transcript:result.source,fictional:true},null,2));
 if(!/milk/i.test(result.source)||!/(68|sixty[ -]?eight)/i.test(result.source)||!/(280|two hundred (?:and )?eighty)/i.test(result.source))process.exitCode=2;
}catch(e){console.error(e.message);process.exitCode=1;}
