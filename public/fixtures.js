import {evidenceSave} from "./core.js";
function make(id,merchant,date,ref,lines,adjust={},sourceMode="Fictional example"){
 const subtotal=lines.reduce((s,l)=>s+l[3],0), {tax=0,discount=0,fees=0}=adjust, total=subtotal+tax-discount+fees;
 const strs=lines.map(l=>`${l[0]} | ${l[1]} ${l[2]} | ₹${(l[3]/100).toFixed(2)}`);
 const totalEvidence=`TOTAL / कुल ₹${(total/100).toFixed(2)}`;
 const taxEvidence=tax?`Tax ₹${(tax/100).toFixed(2)}`:"";
 const discountEvidence=discount?`Discount ₹${(discount/100).toFixed(2)}`:"";
 const feesEvidence=fees?`Charge ₹${(fees/100).toFixed(2)}`:"";
 const source=[merchant,`Date: ${date}`,`Receipt: ${ref}`,...strs,taxEvidence,discountEvidence,feesEvidence,totalEvidence].filter(Boolean).join("\n");
 return {id,merchant,date,reference:ref,items:lines.map((l,i)=>({label:l[0],quantity:l[1],unit:l[2],amount:l[3],category:l[4],identity:l[5]??l[0],evidence:strs[i]})),total,tax,discount,fees,taxEvidence,discountEvidence,feesEvidence,totalEvidence,source,sourceMode};
}
const r=[
 make("f01","Nukkad Fresh Market","2026-12-19","DEMO-001",[["Amul Taaza Milk 500 ml",2,"pack",5600,"Groceries"],["Basmati rice",1,"kg",12000,"Groceries"],["Laundry detergent 1 kg",1,"pack",15500,"Household"]]),
 make("f02","Sunflower Grocers","2026-12-21","DEMO-002",[["Amul Taaza Milk 500 ml",2,"pack",6400,"Groceries"],["Basmati rice",2,"kg",26000,"Groceries"],["Tomato / टमाटर",1,"kg",3800,"Groceries"]],{discount:1000}),
 make("f03","Chai & Co. (Fictional)","2026-12-22","DEMO-003",[["Masala chai",2,"item",10000,"Dining"],["Poha",2,"item",14000,"Dining"]],{tax:1200}),
 make("f04","City Metro Kiosk","2026-12-23","DEMO-004",[["Metro day tickets",4,"item",16000,"Transport"]]),
 make("f05","Apna Bazaar","2026-12-24","DEMO-005",[["Amul Taaza Milk 500 ml",2,"pack",7000,"Groceries"],["Basmati rice",2,"kg",29000,"Groceries"],["Laundry detergent 1 kg",1,"pack",18500,"Household"],["Bread 400 g",1,"pack",4500,"Groceries"]],{discount:1500}),
];
export const SAMPLE_LEDGER=r.map(x=>evidenceSave(x,[],{confirmed:true,id:x.id}));
export const SAMPLE_DRAFT=make("f06","Ghar Ka Store • काल्पनिक","2026-12-25","DEMO-006",[["Amul Taaza Milk 500 ml / दूध",2,"pack",6800,"Groceries","Amul Taaza Milk 500 ml"],["Basmati rice / चावल",1,"kg",14500,"Groceries","Basmati rice"],["Green peas / मटर",1,"kg",7000,"Groceries","Green peas"]],{discount:300});
export const SAMPLE_DUPLICATE=structuredClone(r[4]);
export const SAMPLE_TEXT=SAMPLE_DRAFT.source;
export function blank(source="",sourceMode="Manual text"){
 return {merchant:"",date:new Date().toISOString().slice(0,10),reference:"",items:[{label:"",identity:"",quantity:1,unit:"item",category:"Other",amount:null,evidence:""}],total:null,tax:0,discount:0,fees:0,taxEvidence:"",discountEvidence:"",feesEvidence:"",totalEvidence:"",source,sourceMode};
}
