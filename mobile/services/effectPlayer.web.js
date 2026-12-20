import {createAudioPlayer} from 'expo-audio';
import {Asset} from 'expo-asset';

// Short effects share one low-latency graph, never an HTML media session.
let context;
function unlock(){
 if(context&&context.state!=='running')return context.resume().catch(()=>{});
}
if(typeof window!=='undefined'){
 for(const event of ['pointerdown','touchend','keydown'])window.addEventListener(event,unlock,{capture:true,passive:true});
}
export function effectPlayer(source){
 const AudioGraph=window.AudioContext||window.webkitAudioContext;
 if(!AudioGraph)return createAudioPlayer(source);
 context??=new AudioGraph({latencyHint:'interactive'});
 const ctx=context,gain=ctx.createGain();
 gain.connect(ctx.destination);
 let current,request=0,disposed=false;
 const buffer=fetch(Asset.fromModule(source).uri).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>null);
 const stop=()=>{request++;current?.stop();current?.disconnect();current=null;};
 return {
  currentTime:0,loop:false,
  set volume(v){gain.gain.setTargetAtTime(v,ctx.currentTime,.006);},
  seekTo:stop,pause:stop,
  async play(){
   if(disposed)return;
   stop();const id=request;
   const [data]=await Promise.all([buffer,unlock()]);
   if(!data||request!==id||disposed||ctx.state!=='running')return;
   current=ctx.createBufferSource();current.buffer=data;current.loop=this.loop;
   current.connect(gain);current.start();
  },
  release(){disposed=true;stop();gain.disconnect();}
 };
}
