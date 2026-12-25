import {test} from "node:test";
import assert from "node:assert/strict";
import {encodePcm} from "../public/audio.js";
import {performAction,getSpeechWav,STT_MODEL} from "../lib/sarvam.mjs";
const key="test_key_not_real_123456789";
const audio=Buffer.from(encodePcm(new Float32Array([0,1,-1,.3]))).toString("base64");
const request={action:"transcribe",audio,language:"hi-IN",consent:true};
const never=()=>assert.fail("provider called");
const response=x=>new Response(JSON.stringify(x),{status:200});
test("canonical PCM16 WAV roundtrip is strictly validated",()=>{
 const b=getSpeechWav(audio);assert.equal(b.length,52);assert.equal(b.readInt16LE(46),32767);assert.equal(b.readInt16LE(48),-32768);
 const largest=Buffer.from(encodePcm(new Float32Array(480000))).toString("base64");assert.equal(getSpeechWav(largest).length,960044);
 assert.throws(()=>encodePcm(new Float32Array(480001)),/30 seconds/);
});
test("Saaras uses a fixed multipart endpoint, model, language and input clip",async()=>{
 const r=await performAction(request,key,async(url,opt)=>{
  assert.equal(url,"https://api.sarvam.ai/speech-to-text");assert.equal(opt.headers["api-subscription-key"],key);assert.equal(opt.redirect,"error");
  assert.equal(opt.body.get("model"),STT_MODEL);assert.equal(opt.body.get("mode"),"transcribe");assert.equal(opt.body.get("language_code"),"hi-IN");assert.equal(opt.body.get("file").type,"audio/wav");
  assert.deepEqual(Buffer.from(await opt.body.get("file").arrayBuffer()),getSpeechWav(audio));
  return response({transcript:"दूध 68 रुपये",request_id:"mock-speech",language_code:"hi-IN"});
 });
 assert.equal(r.source,"दूध 68 रुपये");assert.equal(r.provider,"Sarvam Saaras");assert.equal(r.model,"saaras:v4");assert.equal(r.language,"hi-IN");
});
test("Saaras refuses invalid MIME-equivalent, header and duration and language without upstream call",async()=>{
 for(const invalid of ["data:audio/wav;base64,"+audio,"z".repeat(1280061),Buffer.from("this is not a wav").toString("base64")])
  await assert.rejects(performAction({...request,audio:invalid},key,never),/WAV/);
 const tamper=Buffer.from(audio,"base64");tamper.writeUInt32LE(8000,24);
 await assert.rejects(performAction({...request,audio:tamper.toString("base64")},key,never),/WAV/);
 await assert.rejects(performAction({...request,language:"xx-XX"},key,never),/language/);
});
test("Saaras refuses omitted consent/key before forwarding any clip",async()=>{
 await assert.rejects(performAction({...request,consent:false},key,never),/Confirm/);
 await assert.rejects(performAction(request,"",never),/key/);
});
test("missing, oversized or non-text transcript rejected",async()=>{
 for(const transcript of [null,"   ","x".repeat(10001),{text:"milk"}])
  await assert.rejects(performAction(request,key,()=>response({transcript})),/transcript/);
});
