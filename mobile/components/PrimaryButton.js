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
 const stops=ghost?['#203349','#0c192c','#09121f']:danger?['#bb4b36','#92291f','#681d1a']:['#05bbae','#00877f','#005452','#006761'];
 return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel||title} accessibilityState={{disabled:!!(disabled||loading)}}
  disabled={disabled||loading} onPress={event=>{soundService.play(cue);onPress?.(event);}} style={({pressed})=>[styles.button,compact&&styles.small,
  {borderColor:ghost?'#ebca93':danger?'#ffad81':'#69fff3'},(loading||disabled)&&{opacity:.56},pressed&&{transform:[{scale:.975}]},style]}>
   <LinearGradient colors={stops} style={StyleSheet.absoluteFill}/>
   {loading?<ActivityIndicator color="#fff0d1"/>:icon?<Ionicons name={icon} color="#fff2da" size={compact?17:22}/>:null}
   <ArabicText weight="extraBold" numberOfLines={2} adjustsFontSizeToFit style={{color:'#fff3dd',fontSize:compact?15:21,textAlign:'center',flexShrink:1}}>{title}</ArabicText>
 </Pressable>
}
const styles=StyleSheet.create({
 button:{minHeight:54,borderWidth:1.5,borderRadius:18,overflow:'hidden',flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:7,paddingHorizontal:17,paddingVertical:6,backgroundColor:'#091624'},
 small:{minHeight:41,paddingHorizontal:11,borderRadius:12}
});
