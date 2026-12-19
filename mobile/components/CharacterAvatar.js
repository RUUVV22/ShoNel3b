import React from 'react';
import {useLanguage} from '../context/LanguageContext';
import {ArabicText} from './ArabicText';
import {Image,View,Pressable} from 'react-native';
export const profiles=[
 require('../../assets/midnight/profile0.jpg'),require('../../assets/midnight/profile1.jpg'),
 require('../../assets/midnight/profile2.jpg'),require('../../assets/midnight/profile3.jpg'),
 require('../../assets/midnight/profile4.jpg'),require('../../assets/midnight/profile5.jpg'),
];
export function CharacterAvatar({name='',size=58,accent,index}){
 const hash=[...name].reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,7);
 return <View style={{width:size,height:size,borderRadius:size/2,borderWidth:2,borderColor:accent||'#efc17c',overflow:'hidden',backgroundColor:'#04101c'}}>
  <Image source={profiles[(index??hash)%6]} style={{width:'100%',height:'100%'}}/>
 </View>
}

export function AvatarPicker({value,onChange}){
 const {t}=useLanguage();
 return <View style={{gap:10}}>
  <ArabicText weight="bold">{t('اختار صورتك','Choose an avatar')}</ArabicText>
  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:6}}>
   {profiles.map((source,i)=><Pressable key={i} accessibilityRole="button" accessibilityLabel={t('صورة ','Avatar ')+(i+1)}
    accessibilityState={{selected:value===i}} onPress={()=>onChange(i)}
    style={{borderRadius:28,padding:2,borderWidth:2,borderColor:value===i?'#6fe2d2':'transparent'}}>
    <CharacterAvatar size={40} index={i}/>
   </Pressable>)}
  </View>
 </View>
}
