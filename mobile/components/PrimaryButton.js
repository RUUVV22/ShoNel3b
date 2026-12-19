import {soundService} from '../services/sounds';
import React from 'react';
import {Pressable,ActivityIndicator,StyleSheet} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {ArabicText} from './ArabicText';

export const ButtonSound = React.createContext('tap');

export function PrimaryButton({title,accessibilityLabel,icon,variant='gold',loading,disabled,compact,style,onPress}){
 const cue=React.useContext(ButtonSound);
 const ghost=variant==='ghost', danger=variant==='danger';
 const stops=ghost?['#203c54','#1a334c']:danger?['#c34832','#ae3f2c']:['#3ddaca','#19bdae'];
 const foreground=ghost||danger?'#fff1d7':'#05242b';
 const shadow=ghost||danger?'#041121':'#087d7a';
 return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel||title} accessibilityState={{disabled:!!(disabled||loading)}}
  disabled={disabled||loading} onPress={event=>{soundService.play(cue);onPress?.(event);}} style={({pressed})=>[styles.button,compact&&styles.small,
  {borderColor:ghost||danger?'#ffffff2e':'#89f1da',boxShadow:pressed?'none':'0 4px 0 '+shadow},(loading||disabled)&&{opacity:.56},pressed&&{transform:[{translateY:3}]},style]}>
   <LinearGradient colors={stops} style={StyleSheet.absoluteFill}/>
   {loading?<ActivityIndicator color={foreground}/>:icon?<Ionicons name={icon} color={foreground} size={compact?17:22}/>:null}
   <ArabicText weight="extraBold" numberOfLines={2} adjustsFontSizeToFit style={{color:foreground,fontSize:compact?15:17,textAlign:'center',flexShrink:1}}>{title}</ArabicText>
 </Pressable>
}
const styles=StyleSheet.create({
 button:{minHeight:48,borderWidth:2,borderRadius:23,marginBottom:4,overflow:'hidden',flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:7,paddingHorizontal:12,paddingVertical:6,backgroundColor:'#091624'},
 small:{minHeight:42,paddingHorizontal:10,borderRadius:21}
});
