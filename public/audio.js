// Convert a short, user-selected/recorded clip locally to bounded mono PCM WAV.
// No recording is sent until the explicit transcription action.
export const SAMPLE_RATE=16000;
export const MAX_SECONDS=30;
export function encodePcm(samples){
 if(!samples.length||samples.length>MAX_SECONDS*SAMPLE_RATE)throw Error("Choose a recording shorter than 30 seconds.");
 const buffer=new ArrayBuffer(44+samples.length*2),v=new DataView(buffer);
 const ascii=(at,s)=>[...s].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));
 ascii(0,"RIFF");v.setUint32(4,buffer.byteLength-8,true);ascii(8,"WAVE");ascii(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,SAMPLE_RATE,true);v.setUint32(28,SAMPLE_RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ascii(36,"data");v.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++){const n=Math.max(-1,Math.min(1,samples[i]));v.setInt16(44+i*2,n<0?n*32768:n*32767,true);}
 return buffer;
}
export async function localWav(file){
 if(!file.size||file.size>5*1024*1024)throw Error("Select an audio file no larger than 5 MiB.");
 const AudioCtx=window.AudioContext||window.webkitAudioContext;
 const OfflineCtx=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 if(!AudioCtx||!OfflineCtx)throw Error("Audio decoding is not supported in this browser. Enter receipt text manually.");
 const ctx=new AudioCtx();
 try{
  let decoded;try{decoded=await ctx.decodeAudioData(await file.arrayBuffer());}catch{throw Error("This audio format could not be read. Try a WAV, MP3, M4A or WebM file.");}
  if(!Number.isFinite(decoded.duration)||decoded.duration<=0||decoded.duration>MAX_SECONDS)throw Error("Use an audio clip of 30 seconds or less.");
  const frames=Math.floor(decoded.duration*SAMPLE_RATE);
  const offline=new OfflineCtx(1,frames,SAMPLE_RATE),source=offline.createBufferSource();
  source.buffer=decoded;source.connect(offline.destination);source.start();
  const rendered=await offline.startRendering();
  const buffer=encodePcm(rendered.getChannelData(0));
  const bytes=new Uint8Array(buffer);let binary="";
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return {audio:btoa(binary),seconds:frames/SAMPLE_RATE};
 }finally{await ctx.close().catch(()=>{});}
}
