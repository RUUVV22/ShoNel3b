const {createGameServer}=require('../server/src/createServer');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const idx=require('../server/mafia-audio/index.json');
const server=createGameServer({insights:{memory:true,key:require('node:crypto').randomUUID()}});
async function check(){
 await server.start(0,'127.0.0.1');
 const list=fs.readdirSync('server/mafia-audio').filter(x=>x.endsWith('mp3'));
 for(const file of list){
  const local='server/mafia-audio/'+file;
  const r=await fetch('http://127.0.0.1:'+server.httpServer.address().port+'/mafia-audio/'+file);
  const bytes=await r.arrayBuffer();
  if(!r.ok||!Buffer.from(bytes).equals(fs.readFileSync(local)))throw Error(file);
  const ms=+execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',local])*1000;
  const cue=Object.values(idx).find(x=>x.file===file);
  if(!ms||cue&&Math.abs(cue.duration-ms)>1)throw Error('bad duration '+file);
 }
 console.log('validated',list.length);
}
check().finally(()=>server.stop());
