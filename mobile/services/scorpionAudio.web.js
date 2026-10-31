import {Asset} from 'expo-asset';
import CUE_DURATIONS from '../../server/src/games/scorpionCueDurations.json';
import {setScorpionNarrationDucking,clearScorpionNarrationDucking} from './scorpionSfxPlayer';

const sources=new Map();
const played=new Set();
let narrator=null;
let playback=0;
// Reuse one media element: iOS grants playback to the element activated by a
// gesture. Creating a new element for each timed role loses that permission.
function getNarrator(){
 if(!narrator){
  narrator=new Audio();
  narrator.preload='auto';
  narrator.volume=.96;
  narrator.addEventListener('ended',clearScorpionNarrationDucking);
  narrator.addEventListener('error',clearScorpionNarrationDucking);
 }
 return narrator;
}
export function unlockScorpionNarration(){
 const player=getNarrator();
 if(!player.paused)return Promise.resolve(true);
 // A silent WAV activates this element without announcing a private role.
 const silence='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
 player.src=silence;
 return player.play().then(()=>{if(player.src===silence)player.pause();return true;}).catch(()=>{
  if(player.src===silence)player.removeAttribute('src');
  return false;
 });
}
export function registerScorpionNarrationSource(id,source){
 const uri=typeof source==='string'?source:Asset.fromModule(source).uri;
 sources.set(id,uri);
 return()=>{
  if(sources.get(id)!==uri)return;
  sources.delete(id);
  // SETUP, rotation prompts and the table remount this layer. Preserve the
  // gesture-activated element across those transitions, while stopping sound.
  if(!sources.size){stopAllScorpionNarration();narrator?.removeAttribute('src');}
 };
}
export function stopAllScorpionNarration(){
 playback++;
 narrator?.pause();
 clearScorpionNarrationDucking();
}
export async function playScorpionCue(cue,metadata,serverClockOffsetMs=0){
 if(!cue||!metadata||!sources.has(cue.id))return false;
 if(Date.now()+serverClockOffsetMs-cue.at>Math.max(5000,(CUE_DURATIONS[cue.id]||metadata.fallbackDurationMs)+1500))return false;
 const token=cue.sequence+':'+cue.at+':'+cue.id;
 if(played.has(token))return false;
 const player=getNarrator();
 const attempt=++playback;
 player.pause();
 player.src=sources.get(cue.id);
 try{
  await player.play();
  if(attempt!==playback)return false;
  if(played.size>200)played.clear();
  played.add(token);
  setScorpionNarrationDucking(CUE_DURATIONS[cue.id]||metadata.fallbackDurationMs);
  return true;
 }catch{return false;}
}
