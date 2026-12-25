import {test} from "node:test";
import assert from "node:assert/strict";
import {comparisonSpeech, NARRATION_LANGUAGES,NARRATION_SPEAKERS} from "../public/insight-speech.js";
import {performAction,validateNarrationWav,TTS_MODEL} from "../lib/sarvam.mjs";
import {encodePcm} from "../public/audio.js";
import {opportunities} from "../public/core.js";
import {SAMPLE_LEDGER} from "../public/fixtures.js";
const KEY="test_key_not_real_123456789";
const amounts={latestUnit:7025,earlierUnit:5625,difference:1400};
const audio=Buffer.from(encodePcm(new Float32Array(16000))).toString("base64");
const mockResponse=x=>new Response(JSON.stringify(x),{status:200});
const never=()=>assert.fail("upstream called");
test("each of three fixed narration scripts contains exact paise-derived spoken values",()=>{
 for(const language of Object.keys(NARRATION_LANGUAGES)){
  const text=comparisonSpeech({...amounts,language});
  assert.match(text,/70/);assert.match(text,/56/);assert.match(text,/25/);assert.match(text,/14/);assert.ok(text.length<500);
 }
 assert.match(comparisonSpeech({...amounts,language:"en-IN"}),/70 rupees and 25 paise.*56 rupees and 25 paise.*14 rupees.*not actual savings/);
 assert.match(comparisonSpeech({...amounts,language:"hi-IN"}),/वास्तविक बचत नहीं/);
 assert.match(comparisonSpeech({...amounts,language:"pa-IN"}),/ਅਸਲ ਬਚਤ ਨਹੀਂ/);
});
test("deterministic narration takes numeric comparison data from actual opportunity engine only",()=>{
 for(const o of opportunities(SAMPLE_LEDGER)){
  const text=comparisonSpeech({language:"en-IN",latestUnit:o.latestUnit,earlierUnit:o.earlierUnit,difference:o.difference});
  assert.ok(!text.includes(o.label));assert.ok(!text.includes(o.latest.receipt.merchant));assert.ok(text.includes("historical comparison"));
 }
});
test("narration rejects unknown, identifying, out-of-range, malformed or inconsistent input",()=>{
 for(const body of [{...amounts,language:"xx"},{...amounts,language:"en-IN",text:"arbitrary"},{...amounts,language:"en-IN",merchant:"private"},{...amounts,language:"en-IN",difference:1},{...amounts,language:"en-IN",difference:100000001},{...amounts,language:"en-IN",latestUnit:5},{...amounts,language:"en-IN",latestUnit:"7025"},{...amounts,language:"en-IN",latestUnit:1.5}])assert.throws(()=>comparisonSpeech(body));
 assert.throws(()=>comparisonSpeech(null));
});
test("Bulbul stable REST request uses fixed endpoint, public model/voices and generic script",async()=>{
 for(const language of Object.keys(NARRATION_LANGUAGES)){
  let calls=0;
  const r=await performAction({action:"narrate",consent:true,...amounts,language},KEY,async(url,opt)=>{
   calls++;assert.equal(url,"https://api.sarvam.ai/text-to-speech");assert.equal(opt.redirect,"error");assert.equal(opt.headers["api-subscription-key"],KEY);
   assert.deepEqual(JSON.parse(opt.body),{text:comparisonSpeech({...amounts,language}),language_code:language,model:TTS_MODEL,speaker:NARRATION_SPEAKERS[language],speech_sample_rate:16000,output_audio_codec:"wav",pace:1});
   return mockResponse({request_id:"mock-bulbul",audios:[audio]});
  });
  assert.equal(calls,1);assert.deepEqual(r,{audio,seconds:1,provider:"Sarvam Bulbul",model:"bulbul:v4-flash",language,requestId:"mock-bulbul"});
 }
});
test("no Bulbul request without valid key, consent or numeric-only allowlisted fields",async()=>{
 const request={action:"narrate",consent:true,...amounts,language:"en-IN"};
 await assert.rejects(performAction({...request,consent:false},KEY,never),/Confirm/);
 await assert.rejects(performAction(request,"",never),/key/);
 await assert.rejects(performAction({...request,merchant:"private"},KEY,never),/Select/);
 await assert.rejects(performAction({...request,input:"private"},KEY,never),/Select/);
});
test("narration WAV validates canonical format and allows benign padded RIFF chunks",()=>{
 assert.equal(validateNarrationWav(audio).seconds,1);
 const original=Buffer.from(audio,"base64"),chunk=Buffer.alloc(12);chunk.write("JUNK",0);chunk.writeUInt32LE(3,4);chunk.write("abc",8);
 const w=Buffer.concat([original.subarray(0,12),chunk,original.subarray(12)]);w.writeUInt32LE(w.length-8,4);
 assert.equal(validateNarrationWav(w.toString("base64")).seconds,1);
});
test("narration refuses invalid base64, oversized, malformed RIFF, incorrect audio type or duplicate data",()=>{
 const original=Buffer.from(audio,"base64");
 const tamper=fn=>{const b=Buffer.from(original);fn(b);return b.toString("base64");};
 for(const fake of ["!", "x".repeat(1800001),Buffer.from("not audio").toString("base64"),tamper(b=>b.write("MP3X",0)),tamper(b=>b.writeUInt32LE(123,4)),tamper(b=>b.writeUInt16LE(3,20)),tamper(b=>b.writeUInt32LE(8000,24)),tamper(b=>b.writeUInt16LE(8,34)),tamper(b=>b.writeUInt32LE(999999,40)),tamper(b=>b.writeUInt32LE(0,40))])assert.throws(()=>validateNarrationWav(fake),/audio/i);
});
test("missing audio or multiple returned clips fail closed",async()=>{
 for(const audios of [null,[],[audio,audio],[null],["bad"]])await assert.rejects(performAction({action:"narrate",consent:true,...amounts,language:"en-IN"},KEY,()=>mockResponse({audios})),/audio|narration/i);
});
