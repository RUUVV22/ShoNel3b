import React from 'react';
import {View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {ArabicText} from './ArabicText';
import {useLanguage} from '../context/LanguageContext';
export function BrandLogo({size=210,style}){
 const {t}=useLanguage();
 return <View style={[{width:size,height:size,alignItems:'center',justifyContent:'center'},style]}>
   <Ionicons name="moon" size={size*.32} color="#29c8b5"/>
   <ArabicText weight="extraBold" adjustsFontSizeToFit numberOfLines={1} style={{color:'#fff0cd',fontSize:size*.21}}>{t('شو نلعب؟','Sho Nel3b?')}</ArabicText>
 </View>
}
