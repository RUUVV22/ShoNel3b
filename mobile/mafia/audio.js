import {Platform} from 'react-native';
import {createAudioPlayer} from 'expo-audio';
import {Asset} from 'expo-asset';
import {useSyncExternalStore} from 'react';
import {preferences} from '../services/partyPreferences';
let voice,bed,active=false,generation=0,fade;
const listeners=new Set();
function state(value){active=value;listeners.forEach(f=>f());}
export const useEnabled=()=>useSyncExternalStore(f=>{listeners.add(f);return ()=>listeners.delete(f);},()=>active,()=>false);
const web=Platform.OS==='web';
function player(){
 if(web)return new Audio();
 return createAudioPlayer(null);
}
const silence='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
export function activate(){
 voice??=player();bed??=player();
 state(true);
 if(web)for(const p of [voice,bed]){
  p.src=silence;
  p.play().catch(e=>{if(e.name==='NotAllowedError'&&p.src===silence)state(false);});
 }
}
function play(p,url,offset,vol,loop=false){
 const id=generation;
 p.pause();p.volume=vol*preferences().volume;p.loop=loop;
 if(web){
  p.src=url;
  p.currentTime=offset;
  p.play().catch(e=>{if(id===generation&&e.name==='NotAllowedError')state(false);});
 }else{
  p.replace(typeof url==='string'?{uri:url}:url);
  if(offset)p.seekTo(offset).catch(()=>{});
  p.play();
 }
}
export function stopVoice(){generation++;voice?.pause();}
export function stopAudio(){stopVoice();clearInterval(fade);bed?.pause();}
export function previewVoice(base,file){
 stopVoice();
 const sample=require('../../assets/sounds/menuCard.wav');
 play(voice,file?base+'/mafia-audio/'+file:web?Asset.fromModule(sample).uri:sample,0,.8);
}
export function ambient(base,theme){
 play(bed,base+'/mafia-audio/room-'+theme+'.mp3',0,.1,true);
}
export function duck(talking){
 clearInterval(fade);
 if(!bed)return;
 const dest=preferences().volume*(talking?.05:.24);
 fade=setInterval(()=>{
  if(Math.abs(bed.volume-dest)<.015){bed.volume=dest;clearInterval(fade);}
  else bed.volume+=(dest-bed.volume)*.25;
 },70);
}
export function narrate(base,cue,offset){
 stopVoice();
 const elapsed=Date.now()+offset-cue.at;
 if(!cue.file||elapsed>=cue.duration)return;
 play(voice,base+'/mafia-audio/'+cue.file,Math.max(0,elapsed/1000),.94);
}
