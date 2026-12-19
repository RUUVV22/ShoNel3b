import Svg,{Defs,Pattern,Circle,Rect,RadialGradient,Stop} from 'react-native-svg';
import {party,surface} from '../theme/party';
import {ButtonSound} from './PrimaryButton';
import {soundService} from '../services/sounds';
import React from 'react';
import {Platform,Pressable,StyleSheet,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import {ArabicText} from './ArabicText';
import {useGame} from '../context/GameContext';

export const ink='#091526', ivory='#FFF1D6', gold='#e6bc79', teal='#02c7b6';
export function Scene(){
 const id=React.useId().replace(/[^a-zA-Z0-9]/g,'');
 return <View testID="party-scene" pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#081624'},
   Platform.OS==='web'&&{backgroundImage:'radial-gradient(#f8f4df0b 1.15px,transparent 1.35px),radial-gradient(ellipse at 65% -10%,#145461,#0b2039 56%,#081624)',backgroundSize:'14px 14px,100% 100%'}]}>
  {Platform.OS!=='web'&&<Svg width="100%" height="100%">
    <Defs>
     <RadialGradient id={'glow'+id} cx="65%" cy="-10%" rx="94%" ry="123%">
      <Stop offset="0" stopColor="#145461"/><Stop offset=".56" stopColor="#0b2039"/><Stop offset="1" stopColor="#081624"/>
     </RadialGradient>
     <Pattern id={'dots'+id} width="14" height="14" patternUnits="userSpaceOnUse"><Circle cx={7} cy={7} r={1.15} fill="#f8f4df" opacity={.045}/></Pattern>
    </Defs>
    <Rect width="100%" height="100%" fill={'url(#glow'+id+')'}/><Rect width="100%" height="100%" fill={'url(#dots'+id+')'}/>
   </Svg>}
 </View>
}
export function IconKey({label,icon,onPress,size=42,active=false,style}){
 const cue=React.useContext(ButtonSound);
 return <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={event=>{soundService.play(cue);onPress?.(event);}}
   style={({pressed})=>[mid.key,{width:size,height:size,borderRadius:size/2},(active||pressed)&&{backgroundColor:'#07665e',borderColor:teal},style]}>
   <Ionicons name={icon} size={size*.53} color={ivory}/>
 </Pressable>
}
export function SoundKey({size,style}){
 const {muted,toggleMute}=useGame();
 return <IconKey label={muted?'إلغاء الكتم':'كتم الصوت'} icon={muted?'volume-mute':'volume-high'} size={size} style={style} onPress={toggleMute}/>
}
export function Plaque({children,style}){
 return <LinearGradient colors={[party.raised,party.panel]} style={[mid.panel,style]}>{children}</LinearGradient>
}
export function Divider({style}){
 return <View style={[{flexDirection:'row',gap:10,alignItems:'center',alignSelf:'stretch',marginVertical:4},style]}>
  <View style={mid.rule}/><View style={{width:7,height:7,transform:[{rotate:'45deg'}],backgroundColor:gold}}/><View style={mid.rule}/>
 </View>
}
export function DockButton({title,onPress,icon,style,disabled}){
 return <Pressable accessibilityLabel={title} accessibilityRole="button" disabled={disabled} onPress={event=>{soundService.play('tap');onPress?.(event);}} style={({pressed})=>[mid.dock,style,pressed&&{backgroundColor:'#124343'}]}>
  <Ionicons name={icon} color={ivory} size={22}/><ArabicText weight="extraBold" adjustsFontSizeToFit numberOfLines={1} style={{textAlign:'center',color:ivory,fontSize:15}}>{title}</ArabicText>
 </Pressable>
}
export const mid=StyleSheet.create({
 panel:{...surface,padding:12,gap:8,overflow:'hidden'},
 key:{alignItems:'center',justifyContent:'center',backgroundColor:'#152e46',borderWidth:1,borderColor:party.line,boxShadow:'0 3px 0 #041424'},
 rule:{height:1,flex:1,backgroundColor:party.line},
 title:{color:ivory,fontSize:26,textAlign:'center'},
 dock:{flex:1,alignItems:'center',justifyContent:'center',padding:6,gap:4,...surface},
});
