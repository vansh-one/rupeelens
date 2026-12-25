import {performAction,ApiError} from "../lib/sarvam.mjs";
export default async function handler(req,res){
 const send=(status,v)=>{res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");res.end(JSON.stringify(v));};
 if(req.method!=="POST")return send(405,{error:"POST only."});
 // Public live mode is strictly bring-your-own-key. No project-level key is used.
 // Browser callers must be same-origin; no cross-origin API headers are returned.
 const host=req.headers.host, origin=req.headers.origin;
 if(origin){
  try{const u=new URL(origin);if(!host||u.host!==host||!["https:","http:"].includes(u.protocol))return send(403,{error:"Same-origin calls only."});}
  catch{return send(403,{error:"Invalid origin."});}
 }
 if(!String(req.headers["content-type"]??"").toLowerCase().startsWith("application/json"))return send(415,{error:"JSON required."});
 if(Number(req.headers["content-length"]??0)>1500000)return send(413,{error:"Request is too large."});
 let body=req.body;
 try{
  if(typeof body==="string"){if(body.length>1500000)return send(413,{error:"Request is too large."});body=JSON.parse(body);}
  else if(!body){let raw="";for await(const chunk of req){raw+=chunk.toString();if(raw.length>1500000)return send(413,{error:"Request is too large."});}body=JSON.parse(raw);}
  else if(JSON.stringify(body).length>1500000)return send(413,{error:"Request is too large."});
 }catch{return send(400,{error:"Invalid JSON body."});}
 try{return send(200,await performAction(body,req.headers["x-rupeelens-key"]));}
 catch(e){return send(e instanceof ApiError?e.status:500,{error:e instanceof ApiError?e.message:"The request could not be completed."});}
}
