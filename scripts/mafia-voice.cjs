// Offline production only. No game sessions, player data or runtime dependencies.
const fs=require('node:fs'),path=require('node:path'),{execFileSync:run}=require('node:child_process');
const {lines}=require('../server/src/games/mafia/stories');
const root=path.resolve(__dirname,'../server/mafia-audio'), manifest=path.join(root,'index.json');
const index=require(manifest), model='gemini-3.8-flash-tts';
const [mode,arg,source]=process.argv.slice(2);
const voice=process.env.MAFIA_VOICE||'Neno';
function info(key,v=voice){
 const text=lines[key];
 if(typeof text!=='string')throw Error('Unknown cue');
 const style='Native Jordanian Arabic, Amman dialect. Warm deep male storyteller at a late-night table with friends. Slight smile, soft suspense. '+(/\.intro$|\.n\d/.test(key)?'Unhurried with measured pauses.':'Crisp clear directions.');
 const fingerprint=require('node:crypto').createHash('sha256').update(JSON.stringify({text,v,model,style})).digest('hex');
 return {voice:v,model,text,style,fingerprint,file:'voice-'+fingerprint.slice(0,24)+'.mp3'};
}
const keys=['preview','cards','1.intro','night','open.meet','close.mob','1.d0','1.talk','1.vote','open.mob','close.mob','open.doctor','close.doctor','open.detective','close.detective','1.d0','1.d1','settle','1.talk','1.vote','out','noOut','1.town','1.mob',...Object.keys(lines)].filter(k=>Object.hasOwn(lines,k));
const unique=new Map();
for(const k of keys)if(!unique.has(info(k).fingerprint))unique.set(info(k).fingerprint,k);
const queue=[...unique.values()];
function report(){
 const todo=queue.filter(k=>index[k]?.fingerprint!==info(k).fingerprint||!fs.existsSync(path.join(root,info(k).file)));
 const seconds=Math.ceil(todo.reduce((n,k)=>n+Math.max(2.3,lines[k].split(' ').length*.41),0));
 console.log({model,voice,entries:Object.keys(lines).length,unique:queue.length,remaining:todo.length,seconds,estimatedAudioUSD:seconds*25*9/1e6});
 return todo;
}
function save(meta,bytes,test=false){
 const out=path.join(root,meta.file), tmp=out+'.tmp.mp3';
 run('ffmpeg',['-loglevel','error','-y','-i','pipe:0','-af','loudnorm=I=-17:TP=-2:LRA=8','-ar','24000','-ac','1','-b:a','96k',tmp],{input:bytes});
 const pcm=run('ffmpeg',['-loglevel','error','-i',tmp,'-f','s16le','pipe:1'],{maxBuffer:12e6});
 let peak=0,power=0;
 for(let i=0;i<pcm.length;i+=2){const a=pcm.readInt16LE(i);peak=Math.max(peak,Math.abs(a));power+=a*a;}
 const duration=Math.ceil(+run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',tmp])*1000);
 if(!(duration>=400&&duration<120000)||peak>=32767||Math.sqrt(power/(pcm.length/2))<180)throw Error('Check duration, clipping or silence');
 fs.renameSync(tmp,out);
 console.log(meta.voice,meta.file,duration);
 if(test)return;
 for(const k of Object.keys(lines))if(info(k).fingerprint===meta.fingerprint)index[k]={...meta,duration};
 fs.writeFileSync(manifest+'.tmp',JSON.stringify(index,null,2)+'\n');
 fs.renameSync(manifest+'.tmp',manifest);
}
async function synth(m){
 const token=process.env.GEMINI_API_KEY;
 if(!token)throw Error('Set GEMINI_API_KEY in generator environment');
 const res=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),headers:{'x-goog-api-key':token,'Content-Type':'application/json'},body:JSON.stringify({model,store:false,input:[{type:'user_input',content:[{type:'text',text:m.text,annotations:[{type:'speech_metadata',style:m.style}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice:m.voice}]}})});
 if(!res.ok){const e=(await res.json()).error;throw Error(res.status+' '+(e?.status||'Gemini')+' '+String(e?.message).replaceAll(token,'[redacted]').slice(0,280));}
 const data=(await res.json()).steps.flatMap(s=>s.content||[]).find(c=>c.type==='audio')?.data;
 if(!data)throw Error('Missing audio');
 return Buffer.from(data,'base64');
}
async function main(){
 const todo=report();
 if(mode==='--import')return save(info(arg),fs.readFileSync(source));
 if(mode==='--samples'){
  for(const v of ['Neno','Jett']){const m=info('preview',v);if(!fs.existsSync(path.join(root,m.file)))save(m,await synth(m),true);}
 }else if(mode==='--generate'){
  if(!Number.isInteger(+arg)||+arg<1)throw Error('Specify maximum requests');
  for(const k of todo.slice(0,+arg)){
   const m=info(k);console.log(k);
   save(m,await synth(m));
   await new Promise(r=>setTimeout(r,20500));
  }
  report();
 }
}
main().catch(e=>{console.error(e.message,e.cause?.code||'');process.exitCode=1;});


