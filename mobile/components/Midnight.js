import {ButtonSound} from './PrimaryButton';
import {soundService} from '../services/sounds';
import React from 'react';
import {Image,Pressable,StyleSheet,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import {ArabicText} from './ArabicText';
import {useGame} from '../context/GameContext';

export const ink='#091526', ivory='#FFF1D6', gold='#e6bc79', teal='#02c7b6';
const scenes={
 menu:require('../../assets/midnight/menu.jpg'),
 draw:require('../../assets/midnight/draw.jpg'),
 desk:require('../../assets/midnight/desk.jpg'),
};
export function Scene({id='menu',shade=.12}){
 return <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:ink}]}>
   <Image source={scenes[id]} style={[StyleSheet.absoluteFill,{width:'100%',height:'100%',opacity:1-shade}]} resizeMode="cover"/>
 </View>;
}
export function IconKey({label,icon,onPress,size=42,active=false,style}){
 const cue=React.useContext(ButtonSound);
 return <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={event=>{soundService.play(cue);onPress?.(event);}}
   style={({pressed})=>[mid.key,{width:size,height:size,borderRadius:size*.27},(active||pressed)&&{backgroundColor:'#07665e',borderColor:teal},style]}>
   <Ionicons name={icon} size={size*.53} color={ivory}/>
 </Pressable>
}
export function SoundKey({size,style}){
 const {muted,toggleMute}=useGame();
 return <IconKey label={muted?'إلغاء الكتم':'كتم الصوت'} icon={muted?'volume-mute':'volume-high'} size={size} style={style} onPress={toggleMute}/>
}
export function Plaque({children,style}){
 return <LinearGradient colors={['#1a2a3ef7','#081120fb','#0d1c30f7']} style={[mid.panel,style]}>{children}</LinearGradient>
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
 panel:{borderWidth:1,borderColor:'#d6b57999',borderRadius:22,padding:12,gap:8,overflow:'hidden'},
 key:{alignItems:'center',justifyContent:'center',backgroundColor:'#091321e8',borderWidth:1,borderColor:'#ffe7c6af'},
 rule:{height:1,flex:1,backgroundColor:gold,opacity:.62},
 title:{color:ivory,fontSize:26,textAlign:'center'},
 dock:{flex:1,alignItems:'center',justifyContent:'center',padding:6,gap:4,borderRadius:14,borderWidth:1,borderColor:gold,backgroundColor:'#0b1829cf'},
});
