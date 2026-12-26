import {test} from "node:test";
import assert from "node:assert/strict";
import {encodeBackup,inspectBackup,decodeBackup,restoreBackup,validate,evidenceSave,stats,opportunities,meaningfulLegacyReviewNote} from "../public/core.js";
import {SAMPLE_LEDGER} from "../public/fixtures.js";
import {translationInput,translationSelection,createTranslationGate} from "../public/translation-state.js";
const v1=()=>{const d=JSON.parse(encodeBackup(SAMPLE_LEDGER,400000));d.format="rupeelens-personal-v1";return d;};
function newlyFlag(d,i=0,item=0){
 const r=d.receipts[i],it=r.items[item],newQuote=it.label+" price "+(it.amount/100).toFixed(2);
 r.source=r.source.replace(it.evidence,newQuote);it.evidence=newQuote;return d;
}
const json=JSON.stringify;
const note="I checked the printed receipt line amount and exact product identifier.";
const review=(index=0,extra={})=>({index,confirmed:true,note,...extra});
test("older valid v1 backup without newly flagged evidence restores with existing explicit consent",()=>{
 const raw=json(v1());assert.equal(inspectBackup(raw).reviewRequired.length,0);assert.equal(decodeBackup(raw).rows.length,5);
 const r=restoreBackup(raw,{confirmed:true});assert.equal(r.ledger.length,5);assert.equal(r.budget,400000);
});
test("preview identifies only newly tightened legacy warnings without marking records reviewed",()=>{
 const d=newlyFlag(v1()),parsed=inspectBackup(json(d));
 assert.deepEqual(parsed.reviewRequired.map(r=>r.index),[0]);assert.match(parsed.reviewRequired[0].warnings.join(" "),/unambiguously/);
 assert.ok(parsed.rows.every(r=>!Object.hasOwn(r,"reviewed")));assert.ok(validate(parsed.rows[0]).valid);
 assert.throws(()=>decodeBackup(json(d)),/newly flagged/);
});
test("legacy receipt requires overall consent plus exact per-receipt confirmation and meaningful note",()=>{
 const raw=json(newlyFlag(v1()));
 for(const opts of [{confirmed:false,legacyReviews:[review()]},{confirmed:true},{confirmed:true,legacyReviews:[review(0,{confirmed:false})]},{confirmed:true,legacyReviews:[review(0,{note:"ok"})]},{confirmed:true,legacyReviews:[review(1)]},{confirmed:true,legacyReviews:[review(0),review(0)]},{confirmed:true,legacyReviews:[{...review(0),extra:true}]}])assert.throws(()=>restoreBackup(raw,opts));
 const r=restoreBackup(raw,{confirmed:true,legacyReviews:[review()]});assert.equal(stats(r.ledger,r.budget).total,167000);
 assert.equal(r.ledger[0].reviewNote,note);assert.ok(r.ledger[0].evidenceWarnings.length>0);assert.ok(r.ledger[0].reviewed);
});
test("legacy migration rechecks every flagged receipt, never partially restores or applies stale extra reviews",()=>{
 const d=newlyFlag(newlyFlag(v1(),0),1),raw=json(d),p=inspectBackup(raw);
 assert.deepEqual(p.reviewRequired.map(r=>r.index),[0,1]);
 assert.throws(()=>restoreBackup(raw,{confirmed:true,legacyReviews:[review(0)]}),/every/);
 assert.throws(()=>restoreBackup(raw,{confirmed:true,legacyReviews:[review(0),review(0)]}),/Each/);
 assert.equal(restoreBackup(raw,{confirmed:true,legacyReviews:[review(0),review(1)]}).ledger.length,5);
 assert.throws(()=>restoreBackup(json(v1()),{confirmed:true,legacyReviews:[review(0)]}),/every/);
 assert.equal(json(d),raw);
});
test("migration preserves exact previous note and evidence; re-export v2 does not require migration twice",()=>{
 const d=newlyFlag(v1()),prior="Previously checked the original printed receipt. "+"x".repeat(450);d.receipts[0].reviewNote=prior;
 const raw=json(d),r=restoreBackup(raw,{confirmed:true,legacyReviews:[review()]});
 assert.equal(r.ledger[0].priorReviewNote,prior);assert.equal(r.ledger[0].source,d.receipts[0].source);assert.equal(r.ledger[0].items[0].evidence,d.receipts[0].items[0].evidence);
 const v2=encodeBackup(r.ledger,r.budget);assert.equal(JSON.parse(v2).format,"rupeelens-personal-v2");assert.equal(inspectBackup(v2).reviewRequired.length,0);
 const restored=restoreBackup(v2,{confirmed:true});assert.equal(restored.ledger[0].priorReviewNote,prior);assert.equal(restored.ledger[0].reviewNote,note);
});
test("v1 backup invalid under previously applied evidence policy is not eligible for migration",()=>{
 const d=v1();d.receipts[0].items[0].evidence="unrelated fabricated quote";
 assert.throws(()=>inspectBackup(json(d)),/not eligible/);
 assert.throws(()=>restoreBackup(json(d),{confirmed:true,legacyReviews:[review()]}),/not eligible/);
});
test("invalid totals, shape, duplicate records, unknown format and v2 missing review note never qualify",()=>{
 for(const mutate of [d=>d.receipts[0].total++,d=>d.receipts[0].items[0].amount++,d=>d.receipts[0].items[0].unit="unknown",d=>d.receipts[0].apiKey="secret",d=>d.receipts.push(d.receipts[0]),d=>d.format="unknown",d=>d.receipts[0].priorReviewNote="unexpected v1"]) {
  const d=newlyFlag(v1());mutate(d);assert.throws(()=>inspectBackup(json(d)));assert.throws(()=>restoreBackup(json(d),{confirmed:true,legacyReviews:[review()]}));
 }
 const d=newlyFlag(v1());d.format="rupeelens-personal-v2";assert.throws(()=>inspectBackup(json(d)),/unaddressed/);
});
test("review note length and distinct words are bounded while Indic text is accepted",()=>{
 for(const v of ["okay","confirmed confirmed confirmed","123456 789012 345678","a b c","x".repeat(501),null])assert.equal(meaningfulLegacyReviewNote(v),false);
 assert.equal(meaningfulLegacyReviewNote(note),true);assert.equal(meaningfulLegacyReviewNote("मैंने मूल रसीद देखकर रकम और सामान की पुष्टि की है।"),true);
});
const list=()=>opportunities(SAMPLE_LEDGER);
const selection=(language="hi-IN",mode="demo",data=list())=>translationSelection(mode,language,data);
test("translation input contains complete sentences, source caution and hard length cap",()=>{
 const long=Array.from({length:5},(_,i)=>({...list()[0],label:"Longest label "+String(i)+" x".repeat(59)}));
 const input=translationInput(long);assert.ok(input.length<=900);assert.match(input,/Check current prices before buying\.$/);assert.match(input,/historical/i);assert.match(input,/quantity: ₹50\./);assert.ok(!input.includes("Longest label 4"));
 assert.equal(translationInput([]),"");assert.equal(translationSelection("demo","en-IN",list()),null);
});
test("translation consent immutable, one-use and bound to exact language/mode/input",()=>{
 const g=createTranslationGate(),s=selection();g.bind(s);
 assert.equal(g.begin(selection("pa-IN")),null);assert.equal(g.begin(s),null);
 g.bind(s);const request=g.begin(s);assert.ok(request);assert.equal(g.begin(s),null);assert.ok(g.current(request,s));
 assert.equal(g.current(request,selection("hi-IN","personal")),false);
 assert.equal(g.current(request,selection("hi-IN","demo",list().slice(1))),false);
 g.invalidate();assert.equal(g.current(request,s),false);
});
test("delayed mock response discarded after selection invalidation, even if original choice returns",async()=>{
 const g=createTranslationGate(),s=selection();g.bind(s);const old=g.begin(s);
 let finish;const pending=new Promise(resolve=>{finish=resolve;});let visible="";
 const display=pending.then(text=>{if(g.current(old,s))visible=text;});
 g.invalidate();g.bind(selection("pa-IN"));const latest=g.begin(selection("pa-IN"));
 assert.ok(g.current(latest,selection("pa-IN")));finish("stale Hindi result");await display;assert.equal(visible,"");
 g.invalidate();g.bind(s);const returned=g.begin(s);assert.equal(g.current(old,s),false);assert.ok(g.current(returned,s));
});
test("duplicate quote newly flagged by strengthened policy is a per-receipt review candidate only",()=>{
 const d=v1(),r=d.receipts[0];r.total-=r.items[1].amount-r.items[0].amount;r.items[1].amount=r.items[0].amount;r.items[1].evidence=r.items[0].evidence;
 const total=r.totalEvidence,newTotal=total.replace("331.00","267.00");r.totalEvidence=newTotal;r.source=r.source.replace(total,newTotal);
 const raw=json(d),p=inspectBackup(raw);assert.ok(p.reviewRequired[0].warnings.some(x=>x.includes("same evidence quote")));
 assert.throws(()=>restoreBackup(raw,{confirmed:true}),/every/);
});
test("v1 former invalid Indic-only evidence cannot be silently accepted by new numeral support",()=>{
 const d=v1(),r=d.receipts[0],old=r.totalEvidence,newer=old.replace("331.00","३३१.००");r.source=r.source.replace(old,newer);r.totalEvidence=newer;
 assert.equal(validate(r).warnings.length,0);assert.throws(()=>inspectBackup(json(d)),/not eligible/);
});
test("legacy note for already-known warnings does not waive newly tightened warnings",()=>{
 const d=newlyFlag(v1()),r=d.receipts[0];r.items[2].evidence="unmatched old note";r.reviewNote=PRIOR_NOTE_FOR_TEST;
 const p=inspectBackup(json(d));assert.equal(p.reviewRequired.length,1);assert.equal(p.reviewRequired[0].warnings.length,1);assert.equal(p.reviewRequired[0].allWarnings.length,2);
 assert.throws(()=>restoreBackup(json(d),{confirmed:true}),/every/);
 assert.equal(restoreBackup(json(d),{confirmed:true,legacyReviews:[review()]}).ledger[0].priorReviewNote,PRIOR_NOTE_FOR_TEST);
});
const PRIOR_NOTE_FOR_TEST="Earlier reviewed the missing quote directly.";
