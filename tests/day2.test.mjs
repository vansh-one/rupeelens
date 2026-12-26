import {test} from "node:test";
import assert from "node:assert/strict";
import {opportunities,ambiguousLatestCount,containsAmount,paise,validate,identityKey,stats,evidenceSave} from "../public/core.js";
import {shoppingCatalog,planQuantity,planSummary,shoppingPlanText} from "../public/next-shop.js";
import {SAMPLE_LEDGER,SAMPLE_DRAFT} from "../public/fixtures.js";
import {evidenceTour} from "../public/evidence-tour.js";
const rows=()=>structuredClone(SAMPLE_LEDGER),draft=()=>structuredClone(SAMPLE_DRAFT);
const key=(label,unit="kg",ledger=SAMPLE_LEDGER)=>shoppingCatalog(ledger).find(c=>c.label===label&&c.unit===unit).key;
test("same-day latest tie suppresses arbitrary price comparison but retains historical planner evidence",()=>{
 const r=rows(),d=draft();d.date=r[4].date;
 r.push(evidenceSave(d,r,{confirmed:true,id:"a-new"}));
 assert.equal(ambiguousLatestCount(r),2);
 assert.ok(!opportunities(r).some(x=>x.label==="Basmati rice"||x.label.includes("Milk")));
 assert.equal(shoppingCatalog(r).find(c=>c.label==="Basmati rice").best.receipt.id,"f01");
});
test("punctuation and variant differences remain distinct",()=>{
 assert.notEqual(identityKey("Mix 2.5","pack"),identityKey("Mix 2/5","pack"));
 assert.notEqual(identityKey("Milk 500 ml","pack"),identityKey("Milk 1 L","pack"));
 assert.notEqual(identityKey("Rice","kg"),identityKey("Rice","g"));
 assert.equal(identityKey(" Rice   GRADE A ","kg"),identityKey("rice grade a","kg"));
});
test("quantity/package-size token is not automatic amount evidence",()=>{
 assert.equal(containsAmount("Milk 500 ml | 2 pack | ₹68.00",50000),false);
 assert.equal(containsAmount("Milk 500 ml | 2 pack | ₹68.00",200),false);
 assert.equal(containsAmount("Milk 500 ml | 2 pack | ₹68.00",6800),true);
 assert.equal(containsAmount("Milk 500 ml 2 pack",200),false);
 assert.equal(containsAmount("Milk | 68",6800),false);
 assert.equal(containsAmount("Milk | 2 pack | 68",6800),true);
 assert.equal(containsAmount("Milk 0.5",50),false);
 assert.equal(containsAmount("Milk 68",6800),false);
 assert.equal(containsAmount("Milk ₹25 · line total ₹50",2500),false);
});
test("duplicate line quote is a warning that requires human review",()=>{
 const d=draft();d.items[1].evidence=d.items[0].evidence;
 const c=validate(d);assert.equal(c.valid,true);assert.ok(c.warnings.some(x=>x.includes("same evidence quote")));
 assert.throws(()=>evidenceSave(d,[],{confirmed:true}),/Explain/);
});
test("native Indic decimal numerals preserve exact paise and grouping validation",()=>{
 for(const sample of ["२८०.००","২৮০.০০","੨੮੦.੦੦","૨૮૦.૦૦","୨୮୦.୦୦","௨௮௦.௦௦","౨౮౦.౦౦","೨೮೦.೦೦","൨൮൦.൦൦"])assert.equal(paise(sample),28000,sample);
 assert.equal(paise("₹१,२३,४५६.७८"),12345678);assert.equal(paise("१,२"),null);
 assert.equal(containsAmount("कुल ₹२८०.००",28000),true);
});
test("planner exact rational arithmetic and fictional example budget",()=>{
 const input=[{key:key("Basmati rice"),quantityRaw:"2",quoteRaw:"250"},{key:key("Amul Taaza Milk 500 ml","pack"),quantityRaw:"2",quoteRaw:"56"},{key:key("Laundry detergent 1 kg","pack"),quantityRaw:"1",quoteRaw:"145"}];
 const s=planSummary(input,SAMPLE_LEDGER,400000);
 assert.equal(s.complete,true);assert.equal(s.quoteTotal,45100);assert.equal(s.remaining,233000);assert.equal(s.after,187900);assert.deepEqual(s.lines.map(l=>l.historical),[24000,5600,15500]);assert.deepEqual(s.lines.map(l=>l.comparison),[1000,0,-1000]);
 assert.match(shoppingPlanText(input,SAMPLE_LEDGER,400000,true),/FICTIONAL DEMO/);
 assert.equal(stats(SAMPLE_LEDGER,400000).total,167000,"planner must not mutate actual ledger");
});
test("planner rejects adversarial quantities and accepts only 0.001–1000 with three decimals",()=>{
 for(const v of ["0","-1","1e3","1.0001","1000.001","10000","1,000","1/2","Infinity","NaN","","0.000"])assert.equal(planQuantity(v),null,v);
 for(const [v,n] of [["1000",1000],["0.001",.001],["2.025",2.025],["२.२५",2.25]])assert.equal(planQuantity(v),n);
});
test("planner partial/invalid/unavailable/duplicate rows never inflate quoted subtotal",()=>{
 const rice=key("Basmati rice"),milk=key("Amul Taaza Milk 500 ml","pack"),input=[{key:rice,quantityRaw:"2",quoteRaw:"250"},{key:milk,quantityRaw:"2",quoteRaw:""},{key:rice,quantityRaw:"2",quoteRaw:"900"},{key:"missing",quantityRaw:"1",quoteRaw:"100"}];
 const s=planSummary(input,SAMPLE_LEDGER,400000);assert.equal(s.quoted,1);assert.equal(s.quoteTotal,25000);assert.equal(s.complete,false);
 assert.throws(()=>shoppingPlanText(input,SAMPLE_LEDGER,400000),/Correct/);
 const partial=shoppingPlanText(input.slice(0,2),SAMPLE_LEDGER,400000);assert.match(partial,/partial; unquoted lines excluded/i);
});
test("planner quote zero remains explicit, malformed quote is excluded",()=>{
 const rice=key("Basmati rice");
 assert.equal(planSummary([{key:rice,quantityRaw:"1",quoteRaw:"0"}],SAMPLE_LEDGER,400000).quoted,1);
 assert.equal(planSummary([{key:rice,quantityRaw:"1e2",quoteRaw:"250"}],SAMPLE_LEDGER,400000).quoted,0);
 assert.equal(planSummary([{key:rice,quantityRaw:"1",quoteRaw:"2,50"}],SAMPLE_LEDGER,400000).quoted,0);
});
test("planner historical equivalent uses original line ratio not rounded display rate",()=>{
 const r=rows();r[0].items[0].quantity=1.333;r[0].items[0].amount=10001;r[0].total=r[0].items.reduce((s,i)=>s+i.amount,0);r[1].items[0].identity="Other milk";r[4].items[0].identity="Other milk";
 const k=key("Amul Taaza Milk 500 ml","pack",r);
 assert.equal(planSummary([{key:k,quantityRaw:"2.001",quoteRaw:"200"}],r,400000).lines[0].historical,Math.round(10001*2001/1333));
});
test("tour explicitly separates exact transcript, observed summary, authored practice",()=>{
 const html=evidenceTour(true,{"en-IN":"English","hi-IN":"Hindi"});
 assert.match(html,/never calls Sarvam/);assert.match(html,/EXACT TRANSCRIPT/);assert.match(html,/OBSERVED SUMMARY/);assert.match(html,/separately authored/);assert.match(html,/19.680 s/);assert.match(html,/no new generation/i);
});

test("planner rejects oversized or malformed plan shape",()=>{
 assert.throws(()=>planSummary(Array.from({length:21},()=>({key:"x"})),SAMPLE_LEDGER,400000),/20 rows/);
 assert.throws(()=>planSummary(null,SAMPLE_LEDGER,400000),/20 rows/);
});
