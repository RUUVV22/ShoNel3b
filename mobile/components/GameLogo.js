import React from 'react';
import {Image,StyleSheet,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {ArabicText} from './ArabicText';
import {useLanguage} from '../context/LanguageContext';

export const library=[
 ['WEREWOLF','ليلة العقارب','Scorpion Night','4 – 16',require('../../assets/midnight/cover3.jpg')],
 ['MEN_WARAHA','مين وراها','Who did it?','3 – 6',require('../../assets/midnight/cover2.jpg')],
 ['CODENAMES','كود نيمز','Codenames','4 – 20',require('../../assets/midnight/cover1.jpg')],
 ['DRAWING','أُرسمها','Draw It!','2 – 20',require('../../assets/midnight/cover0.jpg')],
 ['MAFIA','مافيا','Mafia','5 – 20',require('../../assets/mafia/cover.png')],
 ['RACE','سباق الصور','Picture Race','2 – 20',require('../../assets/midnight/race3.jpg')],
];
export function GameLogo({id,size=80,compact=false,fluid=false,style,poster=false,banner=false,shortLabel=false,font=18}){
 const {t}=useLanguage();
 const [,ar,en,count,source]=library.find(g=>g[0]===id)||library[0];
 const genre={MAFIA:['استنتاج','Deduction'],WEREWOLF:['خداع','Bluff'],MEN_WARAHA:['تحقيق','Mystery'],CODENAMES:['كلمات','Words'],DRAWING:['رسم','Drawing'],RACE:['سرعة','Speed']}[id];
 const arabicCount=count.replace(/[0-9]/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]);
 const range=t(arabicCount.replace(' – ',' إلى ')+' لاعبين',count+' players');
 const details=<ArabicText weight="bold" testID="game-range" numberOfLines={1} adjustsFontSizeToFit
   style={{color:'#f4dec2',fontSize:shortLabel?13:Math.min(17,font*.72),textAlign:t('right','left'),maxWidth:'100%'}}>
   {shortLabel?t(arabicCount+' لاعبين',range):t(...(genre||['','']))+' · '+range}
 </ArabicText>;
 return <View style={[styles.frame,fluid?{width:'100%',aspectRatio:poster?.72:1.5}:{width:size*1.48,height:size},style]}>
   {banner?<View style={{flex:1,direction:'ltr',flexDirection:'row'}}>
     <Image accessibilityLabel={ar} source={source} resizeMode="cover" style={{height:'100%',width:'53%'}}/>
     <LinearGradient start={{x:0,y:0}} end={{x:1,y:0}} colors={['transparent','#112c45']} style={{position:'absolute',left:'14%',width:'40%',height:'100%'}}/>
     <View style={{width:'51%',position:'absolute',right:13,height:'100%',alignItems:t('flex-end','flex-start'),justifyContent:'center',gap:6}}>
       <ArabicText dir={t('rtl','ltr')} weight="extraBold" numberOfLines={1} adjustsFontSizeToFit style={[styles.name,{fontSize:t(font,font*(en.length>11?.75:.9))}]}>{t(ar,en)}</ArabicText>
       {details}
     </View>
   </View>:<>
   <Image accessibilityLabel={ar} source={source} resizeMode="cover" style={[StyleSheet.absoluteFill,{width:'100%',height:'100%'}]}/>
   {!compact&&<LinearGradient colors={['transparent','#050b1590','#04101ff5']} locations={[0,.54,1]} style={[styles.caption,{alignItems:t('flex-start','flex-end')}]}>
    <ArabicText weight="extraBold" adjustsFontSizeToFit numberOfLines={1} dir={t('rtl','ltr')} style={[styles.name,{writingDirection:t('rtl','ltr'),fontSize:t(font,font*(en.length>11?.72:.9))}]}>{t(ar,en)}</ArabicText>
    {poster&&details}
   </LinearGradient>}</>}
 </View>
}
const styles=StyleSheet.create({
 frame:{alignSelf:'center',borderRadius:23,borderWidth:2,borderColor:'#e1f4fd44',boxShadow:'0 4px 0 #041322',overflow:'hidden',backgroundColor:'#112c45'},
 caption:{position:'absolute',bottom:0,width:'100%',height:'77%',justifyContent:'flex-end',alignItems:'center',paddingBottom:11,paddingHorizontal:11,gap:2},
 name:{color:'#fff1da',textAlign:'center',textShadowColor:'#000',textShadowRadius:5,textShadowOffset:{width:0,height:2}}
});
