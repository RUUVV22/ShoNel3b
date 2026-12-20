import {useEffect,useMemo} from 'react';
import {soundService} from '../services/sounds';
import {useGame} from '../context/GameContext';
import {usePreferences} from '../services/partyPreferences';
import {useEnabled,ambient,duck,narrate,stopAudio,stopVoice} from './audio';

// Owned by the room, not the board, so private actions and navigation cannot restart speech.
export function Narrator(){
 const {gameState:s,serverUrl,connectionStatus,muted}=useGame();
 const enabled=useEnabled(),{volume}=usePreferences();
 const g=s?.mafia,c=g?.cue;
 useEffect(()=>{
  soundService.mafia=!!g;
  return ()=>{soundService.mafia=false;};
 },[!!g]);
 const host=g&&s.currentPlayerId===s.hostId&&connectionStatus==='connected';
 const allowed=!!host&&enabled&&!muted&&volume>0;
 const live=allowed&&g.story&&g.phase!=='FINISHED';
 const offset=useMemo(()=>s?.serverTime-Date.now(),[s?.serverTime]);
 useEffect(()=>{
  if(!allowed||g?.phase==='FINISHED')stopAudio();
  if(live)ambient(serverUrl,g.story.theme);
  if(allowed)return stopAudio;
 },[allowed,!!live,serverUrl,g?.round,g?.story?.theme,s?.roomId]);
 useEffect(()=>{
  if(!live)return;
  if(!c?.file){duck(false);return;}
  const ms=c.at+c.duration-Date.now()-offset;
  if(ms<=0)return;
  duck(true);narrate(serverUrl,c,offset);
  const timeout=setTimeout(()=>{stopVoice();duck(false);},ms);
  return ()=>{clearTimeout(timeout);stopVoice();duck(false);};
 },[!!live,serverUrl,c?.sequence,c?.at,s?.roomId]);
 return null;
}
