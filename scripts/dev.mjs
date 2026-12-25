import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import handler from "../api/sarvam.js";
const root=fileURLToPath(new URL("../public/",import.meta.url)), mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".json":"application/json"};
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,"http://localhost");
 if(u.pathname==="/api/sarvam")return handler(req,res);
 if(req.method!=="GET"){res.writeHead(405);res.end();return;}
 try{
  const p=path.resolve(root,"."+decodeURIComponent(u.pathname==="/"?"/index.html":u.pathname));
  if(!p.startsWith(root+path.sep)&&!p.startsWith(root))throw Error();
  // Explicit file allowlist limits this tiny development server to app assets.
  if(!Object.keys(mime).includes(path.extname(p))||path.relative(root,p).startsWith(".."))throw Error();
  const data=await fs.readFile(p);
  res.writeHead(200,{"Content-Type":mime[path.extname(p)],"X-Content-Type-Options":"nosniff","Cache-Control":"no-store","Content-Security-Policy":"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"});
  res.end(data);
 }catch{res.writeHead(404);res.end("Not found");}
});
server.listen(Number(process.env.PORT??8787),"127.0.0.1",()=>console.log("RupeeLens dev: http://127.0.0.1:"+server.address().port));
