import {effectPlayer} from '../services/effectPlayer';
import { useEffect } from 'react';
import { setAudioModeAsync } from 'expo-audio';
import { soundService } from '../services/sounds';

const sources = {
  menuCard: require('../../assets/sounds/menuCard.wav'),
  menuPress: require('../../assets/sounds/menuPress.wav'),
  investigation: require('../../assets/sounds/investigation.mp3'),
  caseOpen: require('../../assets/sounds/caseOpen.wav'),
  woodLand: require('../../assets/sounds/woodLand.wav'),
  woodB: require('../../assets/sounds/woodB.wav'),
  woodA: require('../../assets/sounds/woodA.wav'),
  dice: require('../../assets/sounds/dice.wav'),
  close: require('../../assets/sounds/close.wav'),
  send: require('../../assets/sounds/send.wav'),
  tap: require('../../assets/sounds/tap.wav'),
  select: require('../../assets/sounds/select.wav'),
  turn: require('../../assets/sounds/turn.wav'),
  clue: require('../../assets/sounds/clue.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  assassin: require('../../assets/sounds/assassin.wav'),
  victory: require('../../assets/sounds/victory.wav'),
  defeat: require('../../assets/sounds/defeat.wav'),
  join: require('../../assets/sounds/join.wav'),
  leave: require('../../assets/sounds/leave.wav'),
};

export function GameAudio() {
  useEffect(()=>{
    setAudioModeAsync({playsInSilentMode:false,shouldPlayInBackground:false,interruptionMode:'mixWithOthers'}).catch(()=>{});
    const effects=[];
    for(const [name,source] of Object.entries(sources)){
      try{
        const player=effectPlayer(source);
        soundService.register(name,player);
        effects.push([name,player]);
      }catch{/* Audio is optional on browsers without Web Audio. */}
    }
    return ()=>effects.forEach(([name,player])=>{
      soundService.unregister(name,player);player.release?.();
    });
  },[]);
  return null;
}
