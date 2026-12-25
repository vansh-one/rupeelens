// All monetary arithmetic is performed in integer paise, never floating-point rupees.
export const CATEGORIES = ["Groceries","Dining","Transport","Household","Health","Other"];
export const UNITS = ["item","kg","g","L","ml","pack","piece"];
export const MAX_PAISE = 100000000;
export function money(n) {
 return new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:2,minimumFractionDigits: Number(n)%100===0?0:2}).format(Number(n)/100);
}
export function paise(s) {
 if (typeof s === "number") s=String(s);
 const raw=String(s??"").trim().replace(/^(?:₹|INR|Rs\.?)[\s]*/i,"");
 if(raw.includes(",")&&!(/^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(raw)))return null;
 const v=raw.replaceAll(",","");
 if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(v)) return null;
 const [whole, frac=""]=v.split(".");
 const p=Number(whole)*100+Number(frac.padEnd(2,"0"));
 return Number.isSafeInteger(p)&&p<=MAX_PAISE?p:null;
}
export function amountInput(v) {return Number.isSafeInteger(v)?(v/100).toFixed(2):"";}
export function norm(s) {return String(s??"").normalize("NFKC").toLocaleLowerCase("en-IN").replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim();}
export function dateValid(s) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s??""))return false;
 const d=new Date(s+"T00:00:00Z");
 return !isNaN(d)&&d.toISOString().slice(0,10)===s;
}
export function exactQuote(source,evidence) {
 return typeof source==="string" && typeof evidence==="string" && evidence.trim().length>=2 && source.includes(evidence.trim());
}
export function containsAmount(quote,p) {
 if(!Number.isSafeInteger(p)||typeof quote!=="string")return false;
 // Avoid accepting the amount as a substring of a different numeral.
 return [...quote.matchAll(/(?<![\p{L}\d.])\d[\d,]*(?:\.\d{1,2})?(?![\d.])/gu)].some(m=>paise(m[0])===p);
}
function integer(v) {return Number.isSafeInteger(v)&&v>=0&&v<=MAX_PAISE;}
export function validate(receipt) {
 const errors=[], warnings=[];
 if(!receipt||typeof receipt!=="object")return {valid:false,errors:["Missing receipt."],warnings:[],subtotal:0,computed:null,delta:null};
 const {merchant,date,items,total,tax,discount,fees,source,totalEvidence}=receipt;
 if(typeof merchant!=="string"||!merchant.trim()||merchant.length>100)errors.push("Enter a merchant name.");
 if(!dateValid(date))errors.push("Enter a valid date.");
 if(typeof source!=="string"||!source.trim()||source.length>10000)errors.push("Original receipt text is required.");
 if(!Array.isArray(items)||items.length<1||items.length>40)errors.push("Include between 1 and 40 line items.");
 let subtotal=0;
 for(const [i,it] of (Array.isArray(items)?items:[]).entries()){
  if(!it||typeof it!=="object"||Array.isArray(it)){errors.push(`Item ${i+1}: invalid item shape.`);continue;}
  if(typeof it.label!=="string"||!it.label.trim()||it.label.length>120)errors.push(`Item ${i+1}: enter a name.`);
  if(typeof it.identity!=="string"||!it.identity.trim()||it.identity.length>120)errors.push(`Item ${i+1}: confirm exact product identity.`);
  if(!CATEGORIES.includes(it.category))errors.push(`Item ${i+1}: choose a category.`);
  if(!UNITS.includes(it.unit)||!Number.isFinite(it.quantity)||it.quantity<=0||it.quantity>1000||Math.abs(Math.round(it.quantity*1000)-it.quantity*1000)>1e-7)errors.push(`Item ${i+1}: invalid quantity or unit.`);
  if(!integer(it.amount))errors.push(`Item ${i+1}: invalid line amount.`);else subtotal+=it.amount;
  if(!exactQuote(source,it.evidence)||!containsAmount(it.evidence,it.amount))warnings.push(`Item ${i+1}: copied evidence does not show that amount unambiguously.`);
 }
 if(![total,tax,discount,fees].every(integer))errors.push("Total, tax, discount and other fees must be nonnegative amounts.");
 const computed=[tax,discount,fees].every(integer)?subtotal+tax-discount+fees:null;
 const delta=integer(total)&&computed!==null?total-computed:null;
 if(computed!==null&&(computed<0||computed>MAX_PAISE))errors.push("Computed amount is outside supported bounds.");
 if(delta!==0&&delta!==null)errors.push(`Amounts do not reconcile: difference ${money(delta)}.`);
 if(!exactQuote(source,totalEvidence)||!containsAmount(totalEvidence,total))warnings.push("Copied total evidence does not show the reported total.");
 // Exact receipt evidence for non-zero adjustments as well.
 for(const field of ["tax","discount","fees"])if(integer(receipt[field])&&receipt[field]>0&&(!exactQuote(source,receipt[field+"Evidence"])||!containsAmount(receipt[field+"Evidence"],receipt[field])))warnings.push(`Copied ${field} evidence is missing or does not show the amount.`);
 return {valid:errors.length===0,errors,warnings,subtotal,computed,delta};
}
export function fingerprint(r) {
 const ref=norm(r.reference);
 const merchant=norm(r.merchant);
 // Same merchant, reference, day and printed total are a potential duplicate,
 // or exact normalized receipt transcript. Do not silently treat near matches as duplicates.
 return {full:norm(r.source), reference:ref?JSON.stringify([merchant,ref,r.date,r.total]):null};
}
export function duplicateOf(r,ledger) {
 const f=fingerprint(r);
 return ledger.find(s=>{const g=fingerprint(s);return (f.full&&f.full===g.full)||(f.reference&&f.reference===g.reference);})??null;
}
export function evidenceSave(receipt, ledger, {confirmed=false,reason="",id=null}={}) {
 const check=validate(receipt);
 if(!check.valid)throw Error(check.errors.join(" "));
 if(!confirmed)throw Error("Confirm that you compared the source with the edited receipt.");
 if(check.warnings.length && reason.trim().length<8)throw Error("Explain the manual verification for unmatched evidence (at least 8 characters).");
 if(duplicateOf(receipt,ledger))throw Error("Possible duplicate: this receipt already matches a saved receipt.");
 return {...structuredClone(receipt),id:id??globalThis.crypto.randomUUID(),reviewed:true,reviewNote:reason.trim(),evidenceWarnings:[...check.warnings]};
}
export function stats(ledger,budget) {
 const rows=ledger.filter(r=>r.reviewed&&validate(r).valid);
 const total=rows.reduce((a,r)=>a+r.total,0);
 const by=Object.fromEntries(CATEGORIES.map(c=>[c,0]));
 for(const r of rows)for(const it of r.items)by[it.category]+=it.amount;
 // Categories reflect printed line items only, not adjustments; we show this explicitly.
 return {total,receiptCount:rows.length,remaining:budget-total,by,items:rows.reduce((a,r)=>a+r.items.length,0)};
}
const qtyMilli=q=>BigInt(Math.round(q*1000));
const unitCost=(it)=>Number((BigInt(it.amount)*1000n+qtyMilli(it.quantity)/2n)/qtyMilli(it.quantity));
function cheaper(a,b){return BigInt(a.amount)*qtyMilli(b.quantity)<BigInt(b.amount)*qtyMilli(a.quantity);}
function priceAtQuantity(earlier,latest){
 const denominator=qtyMilli(earlier.quantity);
 return Number((BigInt(earlier.amount)*qtyMilli(latest.quantity)+denominator/2n)/denominator);
}
// Compare the latest observed listed line price to the lowest earlier directly observed price.
// Use integer rational arithmetic even for quantities recorded to three decimals.
export function opportunities(ledger) {
 const groups=new Map();
 for(const r of ledger.filter(x=>x.reviewed&&validate(x).valid)){
  for(const it of r.items){
   // Exact identity & unit are user-reviewed. Zero-price items excluded (promotions/freebies).
   if(it.amount<=0)continue;
   const key=norm(it.identity)+"|"+it.unit;
   const arr=groups.get(key)??[];arr.push({receipt:r,item:it});groups.set(key,arr);
  }
 }
 const out=[];
 for(const group of groups.values()){
  group.sort((a,b)=>b.receipt.date.localeCompare(a.receipt.date)||a.receipt.id.localeCompare(b.receipt.id));
  const latest=group[0];
  // Earlier date only, not another line from current receipt; compare pre-adjustment price only.
  const older=group.filter(x=>x.receipt.date<latest.receipt.date);
  if(!older.length)continue;
  const cheapest=older.reduce((a,b)=>cheaper(b.item,a.item)?b:a);
  const earlierEquivalent=priceAtQuantity(cheapest.item,latest.item);
  const diff=latest.item.amount-earlierEquivalent;
  if(diff<100||!Number.isFinite(diff))continue;
  out.push({label:latest.item.identity,unit:latest.item.unit,quantity:latest.item.quantity,latest,earlier:cheapest,latestUnit:unitCost(latest.item),earlierUnit:unitCost(cheapest.item),earlierEquivalent,difference:diff});
 }
 return out.sort((a,b)=>b.difference-a.difference);
}
export function csv(ledger) {
 // Escape formula-significant text before quoting (spreadsheet-safe export).
 const safe=v=>'"'+String(v??"").replace(/^(?=\s*[=+\-@\t\r])/,"'").replaceAll('"','""')+'"';
 return ["Date,Merchant,Reference,Receipt total INR,Item,Category,Quantity,Unit,Line amount INR,Source mode,Reviewed", ...ledger.filter(r=>r.reviewed).flatMap(r=>r.items.map(it=>[r.date,r.merchant,r.reference,amountInput(r.total),it.label,it.category,it.quantity,it.unit,amountInput(it.amount),r.sourceMode,"Yes"].map(safe).join(",")))].join("\r\n");
}

// Portable, explicit local backup for the personal workspace.
// Do not include any unrelated runtime object, key, state, or stale validation flag.
const BACKUP_FORMAT="rupeelens-personal-v1";
const MAX_BACKUP_BYTES=2*1024*1024;
const MAX_BACKUP_RECORDS=100;
const shape=(obj,required,optional=[])=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&required.every(k=>Object.hasOwn(obj,k))&&Object.keys(obj).every(k=>required.includes(k)||optional.includes(k));
const RECEIPT_KEYS=["merchant","date","reference","items","total","tax","discount","fees","source","sourceMode","totalEvidence","taxEvidence","discountEvidence","feesEvidence","reviewNote"];
const RECEIPT_OPT=["ocrRaw","voiceRaw","provider","model"];
const ITEM_KEYS=["label","identity","category","quantity","unit","amount","evidence"];
const safeString=(v,len)=>typeof v==="string"&&v.length<=len;
const subset=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj,k)&&obj[k]!==undefined).map(k=>[k,obj[k]]));
function backupReceipt(r) {
 const x=subset(r,[...RECEIPT_KEYS,...RECEIPT_OPT]);
 x.reference??="";x.reviewNote??="";
 for(const k of ["totalEvidence","taxEvidence","discountEvidence","feesEvidence"])x[k]??="";
 x.items=x.items.map(i=>subset(i,ITEM_KEYS));
 return x;
}
export function encodeBackup(ledger,budget){
 if(!integer(budget)||!Array.isArray(ledger)||ledger.length>MAX_BACKUP_RECORDS)throw Error("Backup supports up to 100 reviewed receipts and a valid session budget.");
 if(ledger.some(r=>!r.reviewed||!validate(r).valid))throw Error("Only reviewed, valid receipts may be backed up.");
 const raw=JSON.stringify({format:BACKUP_FORMAT,createdAt:new Date().toISOString(),budgetPaise:budget,receipts:ledger.map(backupReceipt)},null,2);
 // Apply the same schema and byte cap as restore; no invalid backup can be generated.
 decodeBackup(raw);
 return raw;
}
export function decodeBackup(raw){
 if(typeof raw!=="string"||new TextEncoder().encode(raw).length>MAX_BACKUP_BYTES)throw Error("Backup must be a JSON file no larger than 2 MiB.");
 let doc;try{doc=JSON.parse(raw);}catch{throw Error("Invalid backup JSON.");}
 if(!shape(doc,["format","createdAt","budgetPaise","receipts"])||doc.format!==BACKUP_FORMAT||!safeString(doc.createdAt,40)||!Number.isFinite(Date.parse(doc.createdAt))||!integer(doc.budgetPaise)||!Array.isArray(doc.receipts)||doc.receipts.length>MAX_BACKUP_RECORDS)throw Error("Unrecognized or invalid RupeeLens backup format.");
 const rows=[];
 for(const [i,r] of doc.receipts.entries()){
  if(!shape(r,RECEIPT_KEYS,RECEIPT_OPT)||!Array.isArray(r.items)||r.items.length<1||r.items.length>40||
    !safeString(r.merchant,100)||!safeString(r.date,10)||!safeString(r.reference,100)||!safeString(r.source,10000)||!safeString(r.sourceMode,100)||!safeString(r.reviewNote,500)||
    ["totalEvidence","taxEvidence","discountEvidence","feesEvidence"].some(k=>!safeString(r[k],500))||
    (Object.hasOwn(r,"ocrRaw")&&!safeString(r.ocrRaw,10000))||(Object.hasOwn(r,"voiceRaw")&&!safeString(r.voiceRaw,10000))||["provider","model"].some(k=>Object.hasOwn(r,k)&&!safeString(r[k],120))||
    r.items.some(it=>!shape(it,ITEM_KEYS)||!safeString(it.label,120)||!safeString(it.identity,120)||!safeString(it.evidence,500)||!integer(it.amount)||typeof it.quantity!=="number"))throw Error(`Backup receipt ${i+1} has invalid fields.`);
  const c=validate(r);
  if(!c.valid)throw Error(`Backup receipt ${i+1} fails reconciliation: ${c.errors.join(" ")}`);
  if(c.warnings.length&&r.reviewNote.trim().length<8)throw Error(`Backup receipt ${i+1} has unaddressed source warnings.`);
  if(duplicateOf(r,rows))throw Error(`Backup receipt ${i+1} duplicates another receipt in this backup.`);
  rows.push(structuredClone(r));
 }
 return {budget:doc.budgetPaise,rows};
}
export function restoreBackup(raw,{confirmed=false}={}){
 if(!confirmed)throw Error("Confirm this is your previously reviewed personal backup and you verified its receipts.");
 const parsed=decodeBackup(raw), ledger=[];
 for(const row of parsed.rows)ledger.push(evidenceSave(row,ledger,{confirmed:true,reason:row.reviewNote}));
 return {budget:parsed.budget,ledger};
}
