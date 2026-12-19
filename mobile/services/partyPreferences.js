import AsyncStorage from '@react-native-async-storage/async-storage';
import {useSyncExternalStore} from 'react';

const key='party.design.preferences.v1';
let value={volume:1,haptics:true,reducedMotion:false};
const listeners=new Set();
const snapshot=()=>value;
export function subscribe(listener){
  listeners.add(listener);
  return ()=>listeners.delete(listener);
}
export const preferences=()=>value;
export const usePreferences=()=>useSyncExternalStore(subscribe,snapshot,snapshot);
function apply(change){
  value={...value,...change};
  listeners.forEach(listener=>listener());
}
let edited=false;
AsyncStorage.getItem(key).then(raw=>{
  if(!raw||edited)return;
  const data=JSON.parse(raw);
  if(typeof data.volume==='number'&&data.volume>=0&&data.volume<=1)
    apply({volume:data.volume,haptics:data.haptics!==false,reducedMotion:!!data.reducedMotion});
}).catch(()=>{});
export function setPreference(change){
  edited=true;
  apply(change);
  AsyncStorage.setItem(key,JSON.stringify(value)).catch(()=>{});
}
