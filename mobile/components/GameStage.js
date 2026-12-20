import {Scene} from './Midnight';
import React from 'react';
import {View,Platform,Pressable} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useGameViewport} from '../hooks/useGameViewport';
export function GameStage({id,Screen,...props}){
 const {width,height,offsetTop=0}=useGameViewport();
 const insets=useSafeAreaInsets();
 const padding={paddingLeft:insets.left,paddingRight:insets.right,paddingTop:insets.top,paddingBottom:insets.bottom};
 const bounds={safe:padding,width:width-(padding.paddingLeft+padding.paddingRight),height:height-(padding.paddingTop+padding.paddingBottom)};
 return <View style={{flex:1,overflow:'hidden',backgroundColor:'#071528'}}>
   <View style={{position:'absolute',width,height,top:offsetTop}}>
     <Scene/>
     <View style={[{flex:1},id!=='WEREWOLF'&&padding]}>
       <Screen {...props} viewport={bounds}/>
     </View>
     {Platform.OS==='web'&&document.fullscreenEnabled&&<Pressable accessibilityRole="button" accessibilityLabel="ملء الشاشة"
      onPress={()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});}}
      style={{position:'absolute',bottom:padding.paddingBottom+3,right:padding.paddingRight+3,backgroundColor:'#152e46',borderColor:'#8bc2df44',borderWidth:1,borderRadius:18,padding:8,zIndex:12}}>
       <Ionicons name="expand-outline" size={17} color="#f5deb1"/>
     </Pressable>}
   </View>
 </View>;
}
