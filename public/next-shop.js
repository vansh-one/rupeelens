import {asciiDigits,paise,money,reviewedPriceGroups,cheaper,priceAtQuantity,unitCost,stats} from "./core.js";
export const MAX_PLAN_ROWS=20;
// Exact reviewed identity and unit; never substitute variants or assume
// package mass equals quantity of a loose product.
export function shoppingCatalog(ledger){
 return Array.from(reviewedPriceGroups(ledger),([key,group])=>{
  const best=group.reduce((a,b)=>cheaper(b.item,a.item)?b:a);
  return {key,label:best.item.identity,unit:best.item.unit,best,unitPrice:unitCost(best.item),observations:group.length};
 }).sort((a,b)=>a.label.localeCompare(b.label,"en-IN")||a.unit.localeCompare(b.unit));
}
export function planQuantity(raw){
 const text=asciiDigits(raw).trim();
 if(!/^\d{1,4}(?:\.\d{1,3})?$/.test(text))return null;
 const [whole,f=""]=text.split(".");
 const milli=Number(whole)*1000+Number(f.padEnd(3,"0"));
 return Number.isInteger(milli)&&milli>=1&&milli<=1000000?milli/1000:null;
}
export function planSummary(rows,ledger,budget){
 if(!Array.isArray(rows)||rows.length>MAX_PLAN_ROWS)throw Error("A shopping plan may contain at most 20 rows.");
 const catalog=shoppingCatalog(ledger),byKey=new Map(catalog.map(c=>[c.key,c])),used=new Set(),lines=[];
 let quoteTotal=0,quoted=0;
 for(const row of rows.slice(0,MAX_PLAN_ROWS)){
  const entry=byKey.get(row?.key),quantity=planQuantity(row?.quantityRaw),quoteRaw=String(row?.quoteRaw??"").trim(),quote=quoteRaw?paise(quoteRaw):null;
  const errors=[];
  if(!entry)errors.push("Select a currently reviewed product.");
  if(used.has(row?.key))errors.push("Combine this product into one row.");
  if(entry)used.add(row.key);
  if(quantity===null)errors.push("Use a quantity from 0.001 to 1000, with at most 3 decimal places.");
  if(quoteRaw&&quote===null)errors.push("Enter a valid shelf line price in INR.");
  const historical=entry&&quantity!==null?priceAtQuantity(entry.best.item,{quantity}):null;
  const validQuote=!errors.length&&quote!==null;
  if(validQuote){quoteTotal+=quote;quoted++;}
  lines.push({entry,quantity,quote,quoteRaw,historical,comparison:validQuote?quote-historical:null,validQuote,errors});
 }
 const remaining=stats(ledger,budget).remaining;
 return {catalog,lines,quoteTotal,quoted,planned:lines.length,complete:lines.length>0&&quoted===lines.length,remaining,after:remaining-quoteTotal};
}
const oneLine=s=>String(s??"").replace(/[\r\n\u0000-\u001f\u007f]/g," ").trim();
export function shoppingPlanText(rows,ledger,budget,fictional=false){
 const summary=planSummary(rows,ledger,budget);
 if(!summary.planned||summary.lines.some(x=>x.errors.length))throw Error("Correct the plan fields before exporting.");
 return ["RupeeLens · Next-shop planner",fictional?"FICTIONAL DEMO — NOT ACTUAL MARKET PRICES":"Personal shopping plan — keep private",
 "Manually entered shelf line quotes only. Confirm same item, variant, quantity, tax, fees, discounts and actual availability. Historical reference is not a current offer; nothing is recorded as spending.",
 "",...summary.lines.flatMap(line=>{
  const e=line.entry,b=e.best;
  return ["[ ] "+oneLine(e.label)+" · "+line.quantity+" "+e.unit,
   "Lowest recorded reference: "+oneLine(b.receipt.merchant)+" · "+b.receipt.date+" · "+b.item.quantity+" "+e.unit+" for "+money(b.item.amount),
   "Reference equivalent for your quantity: "+money(line.historical),
   "Shelf quote for your quantity: "+(line.quote===null?"not entered":money(line.quote)),
   line.comparison===null?"Not compared yet":"Quote "+(line.comparison<0?"below historical reference by ":line.comparison>0?"above historical reference by ":"matches historical reference: ")+money(Math.abs(line.comparison)),""];
 }),
 "Quoted lines: "+summary.quoted+" of "+summary.planned,
 "Entered shelf subtotal: "+money(summary.quoteTotal)+(summary.complete?"":" (partial; unquoted lines excluded)"),
 "Remaining session budget before plan: "+money(summary.remaining),
 "Remaining if quoted amounts are paid: "+money(summary.after)+(summary.complete?" (before other charges)":" (partial; excludes unquoted lines and other charges)")].join("\n");
}
