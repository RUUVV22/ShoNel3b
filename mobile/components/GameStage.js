import {Scene} from './Midnight';
import React,{useEffect,useState} from 'react';
import {View,Platform,Pressable} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Orientation from 'expo-screen-orientation';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useGameViewport} from '../hooks/useGameViewport';
import {PrimaryButton} from './PrimaryButton';

function useMode(id){
 const [mode,set]=useState(null);
 const key='game.orientation.'+id;
 useEffect(()=>{
   let active=true;
   AsyncStorage.getItem(key).then(v=>{if(active)set(v??(['WEREWOLF','MEN_WARAHA'].includes(id)?'wide':'auto'));});
   return ()=>{active=false;};
 },[key]);
 return [mode,()=>{const next=mode==='wide'?'auto':'wide';set(next);AsyncStorage.setItem(key,next);}];
}
export function OrientationChoice({id}){
 const [mode,toggle]=useMode(id);
 return <PrimaryButton compact variant="ghost" icon="phone-landscape-outline"
   title={mode==='wide'?'اتجاه شاشتي • أفقي':'اتجاه شاشتي • تلقائي'} onPress={toggle}/>;
}
export function GameStage({id,Screen,...props}){
 const [mode]=useMode(id);
 const {width:w,height:h,offsetTop=0}=useGameViewport();
 const insets=useSafeAreaInsets();
 const rotate=mode==='wide'&&h>w;
 useEffect(()=>{
   if(mode!=='wide'||Platform.OS==='web')return;
   let alive=true;
   const task=Orientation.getOrientationLockAsync().then(async previous=>{
     if(alive)await Orientation.lockAsync(Orientation.OrientationLock.LANDSCAPE);
     return previous;
   });
   task.catch(()=>{});
   return ()=>{alive=false;task.then(previous=>Orientation.lockAsync(previous)).catch(()=>{});};
 },[mode]);

 const padding=rotate?{paddingLeft:insets.top,paddingRight:insets.bottom,paddingTop:insets.right,paddingBottom:insets.left}:
 {paddingLeft:insets.left,paddingRight:insets.right,paddingTop:insets.top,paddingBottom:insets.bottom};
 const width=rotate?h:w,height=rotate?w:h;
 const bounds={safe:padding,width:width-(padding.paddingLeft+padding.paddingRight),height:height-(padding.paddingTop+padding.paddingBottom)};
 return <View style={{flex:1,overflow:'hidden',backgroundColor:'#071528'}}>
   <View style={[{position:'absolute',width,height,top:offsetTop},rotate&&{left:(w-h)/2,top:offsetTop+(h-w)/2,transform:[{rotate:'90deg'}]}]}>
     <Scene id={id==='CODENAMES'?'desk':id==='DRAWING'?'draw':'menu'}
       shade={id==='CODENAMES'?.04:id==='WEREWOLF'?.52:.12}/>
     <View style={[{flex:1},id!=='WEREWOLF'&&padding]}>
       <Screen {...props} viewport={bounds}/>
     </View>
     {Platform.OS==='web'&&document.fullscreenEnabled&&<Pressable accessibilityRole="button" accessibilityLabel="ملء الشاشة"
      onPress={()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});}}
      style={{position:'absolute',bottom:padding.paddingBottom+3,right:padding.paddingRight+3,backgroundColor:'#1c100de0',borderRadius:18,padding:8,zIndex:12}}>
       <Ionicons name="expand-outline" size={17} color="#f5deb1"/>
     </Pressable>}
   </View>
 </View>;
}
