import {money} from "./core.js";
const LANGUAGES=new Set(["hi-IN","pa-IN","bn-IN","ta-IN","te-IN","mr-IN","gu-IN","kn-IN","ml-IN","od-IN"]);
const START="Historical price comparisons only, not actual or guaranteed savings. ";
const END=" Check current prices before buying.";
// Use complete comparison sentences within the backend's hard 900-character
// limit; never truncate a number or the final historical-price caution.
export function translationInput(list){
 const parts=[];
 for(const o of list.slice(0,5)){
  const part=o.label+": latest unit price "+money(o.latestUnit)+", earlier unit price "+money(o.earlierUnit)+". Difference on latest purchased quantity: "+money(o.difference)+".";
  const candidate=START+[...parts,part].join(" ")+END;
  if(candidate.length>900)break;
  parts.push(part);
 }
 return parts.length?START+parts.join(" ")+END:"";
}
export function translationSelection(mode,language,list){
 const input=translationInput(list);
 if(!["demo","personal"].includes(mode)||!LANGUAGES.has(language)||!input)return null;
 return Object.freeze({mode,language,input});
}
const same=(a,b)=>!!a&&!!b&&a.mode===b.mode&&a.language===b.language&&a.input===b.input;
// One explicit consent per exact immutable selection. Generational invalidation
// rejects a delayed request even when the user later returns to the same state.
export function createTranslationGate(){
 let epoch=0,consent=null;
 return {
  invalidate(){epoch++;consent=null;},
  bind(selection){consent=selection?Object.freeze({...selection}):null;},
  revoke(){consent=null;},
  begin(selection){
   if(!same(consent,selection)){consent=null;return null;}
   const request=Object.freeze({epoch:++epoch,selection:consent});consent=null;return request;
  },
  current(request,selection){return !!request&&epoch===request.epoch&&same(request.selection,selection);}
 };
}
