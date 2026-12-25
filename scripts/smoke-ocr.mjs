import {performAction} from "../lib/sarvam.mjs";
import {readFile} from "node:fs/promises";
const key=process.env.SARVAM_API_KEY;
if(!key){console.error("Set SARVAM_API_KEY in a private shell environment.");process.exit(2);}
try{
 const bytes=await readFile(new URL("../public/receipt-fixture.png",import.meta.url));
 const job=await performAction({action:"ocr-start",image:bytes.toString("base64"),mime:"image/png",language:"en-IN",consent:true},key);
 console.log(JSON.stringify({provider:job.provider,jobId:job.jobId,status:job.status}));
 for(let i=0;i<20;i++){
  await new Promise(r=>setTimeout(r,3500));
  const s=await performAction({action:"ocr-status",jobId:job.jobId,consent:true},key);
  if(s.status==="completed"){
   console.log(JSON.stringify({provider:s.provider,jobId:job.jobId,status:s.status,usage:s.usage,source:s.source,expected:{merchant:/TEST STORE/i.test(s.source),total:s.source.includes("280.00"),milk:s.source.includes("68.00"),rice:s.source.includes("145.00"),peas:s.source.includes("70.00"),discount:s.source.includes("3.00")}},null,2));
   process.exit(0);
  }
 }
 console.error("Timed out waiting for original job. No new job submitted.");process.exit(1);
}catch(e){console.error("OCR live test unsuccessful:",e.message);process.exit(1);}
