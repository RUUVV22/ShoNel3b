import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View, useWindowDimensions} from 'react-native';
import {Scene} from '../components/Midnight';
import {ArabicText} from '../components/ArabicText';
import {useLanguage} from '../context/LanguageContext';
import {usePreferences} from '../services/partyPreferences';
import bounds from '../../assets/midnight/intro/bounds.json';

const images = {
  burst: require('../../assets/midnight/intro/burst.png'),
  left: require('../../assets/midnight/intro/left.png'),
  right: require('../../assets/midnight/intro/right.png'),
  center: require('../../assets/midnight/intro/center.png'),
  'first-ar': require('../../assets/midnight/intro/first-ar.png'),
  'first-en': require('../../assets/midnight/intro/first-en.png'),
  'last-ar': require('../../assets/midnight/intro/last-ar.png'),
  'last-en': require('../../assets/midnight/intro/last-en.png'),
  die: require('../../assets/midnight/intro/die.png'),
  pawn: require('../../assets/midnight/intro/pawn.png'),
  spark: require('../../assets/midnight/intro/spark.png'),
  star: require('../../assets/midnight/intro/star.png'),
};

// Keyframes in the approved 600 × 420 artwork coordinate system.
// Each row gives time in ms, x, y, rotation in degrees, scale and opacity.
const tracks = {
  burst: [[530,0,30,0,.2,0],[700,0,-4,0,1.09,1],[850,0,0,0,1,1]],
  left: [[220,90,42,24,.83,0],[310,74,24,20,.93,1],[505,-6,-2,-4,1.02,1],[640,0,0,0,1,1]],
  right: [[270,-90,42,-24,.83,0],[360,-74,24,-20,.93,1],[555,6,-2,4,1.02,1],[690,0,0,0,1,1]],
  center: [[0,0,133,-12,.48,0],[120,0,52,-5,.87,1],[265,0,-9,2,1.06,1],[400,0,0,0,1,1]],
  first: [[530,0,58,7,.48,0],[650,0,9,1,.94,1],[730,0,-5,-2,1.08,1],[865,0,0,0,1,1]],
  last: [[690,0,55,6,.64,0],[850,0,-8,-2,1.07,1],[990,0,2,1,.98,1],[1090,0,0,0,1,1]],
  die: [[640,-146,-55,-203,.6,0],[760,-91,-68,-139,.86,1],[916,-29,1,-48,1,1],[994,-12,-14,-18,1,1],[1090,0,0,0,1,1]],
  pawn: [[745,68,-141,25,.68,0],[850,40,-117,13,.92,1],[1030,0,4,-8,1,1],[1110,-4,-9,4,1.02,1],[1220,0,0,0,1,1]],
  spark: [[1110,0,0,-90,0,0],[1280,0,0,-22,1.46,1],[1470,0,0,0,1,1]],
  star: [[1240,0,0,-90,0,0],[1410,0,0,-22,1.6,1],[1600,0,0,0,1,1]],
};

function interpolate(time,inputRange,outputRange) {
  return time.interpolate({inputRange,outputRange,extrapolate:'clamp'});
}

function opening(time,unit,language) {
  return Object.entries(tracks).map(([id,frames])=>{
    const key = id==='first'||id==='last' ? id+'-'+language : id;
    const [x,y,w,h]=bounds[key];
    const axis=(column,convert=v=>v)=>interpolate(time,frames.map(f=>f[0]),frames.map(f=>convert(f[column])));
    const transform=[
      {translateX:axis(1,v=>(x+w/2-300+v)*unit)},
      {translateY:axis(2,v=>(y+h/2-210+v)*unit)},
      {rotate:axis(3,v=>v+'deg')},
      {scale:axis(4)},
    ];
    return <Animated.Image key={key} source={images[key]} fadeDuration={0} resizeMode="contain"
      style={{position:'absolute',width:w*unit,height:h*unit,opacity:axis(5),transform}}/>;
  });
}

export function SplashScreen({navigation}) {
  const {language,t}=useLanguage();
  const {width,height}=useWindowDimensions();
  const {reducedMotion}=usePreferences();
  const [systemReduced,setSystemReduced]=useState(()=>Platform.OS==='web' && typeof window!=='undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const reduce=reducedMotion||systemReduced;
  const time=useRef(new Animated.Value(reduce?1700:0)).current;
  const unit=Math.min(width*.96,(height-58)/.7,540)/600;
  const artwork=useMemo(()=>opening(time,unit,language),[time,unit,language]);

  useEffect(()=>{
    if(Platform.OS==='web') return;
    AccessibilityInfo.isReduceMotionEnabled().then(setSystemReduced).catch(()=>{});
    const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setSystemReduced);
    return ()=>sub.remove();
  },[]);
  useEffect(()=>{
    const animation=Animated.timing(time,{toValue:2300,duration:2300,easing:Easing.linear,useNativeDriver:Platform.OS!=='web'});
    if(reduce) time.setValue(1700);
    else {time.setValue(0);animation.start();}
    const timer=setTimeout(()=>{
      if(navigation.isFocused()) navigation.replace('Home');
    },reduce?650:2300);
    return ()=>{clearTimeout(timer);animation.stop();};
  },[time,navigation,reduce]);

  return <View style={styles.screen}>
    <Scene/>
    <Animated.View testID="brand-intro" accessible accessibilityLabel={t('شو نلعب؟','Sho Nel3b?')}
      style={[styles.content,{opacity:interpolate(time,[2100,2300],[1,0])}]}>
      <View style={[styles.content,{width:600*unit,height:420*unit}]}>{artwork}</View>
      <Animated.View style={{opacity:interpolate(time,[1120,1490],[0,1]),transform:[{translateY:interpolate(time,[1120,1490],[9,0])}]}}>
        <ArabicText weight="extraBold" style={styles.subtitle}>{t('لَمّة وحدة، ألعاب كثيرة','One room, many games')}</ArabicText>
      </Animated.View>
    </Animated.View>
  </View>;
}

const styles=StyleSheet.create({
  screen:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#091628',overflow:'hidden'},
  content:{alignItems:'center',justifyContent:'center'},
  subtitle:{color:'#fff1d7',fontSize:20,textAlign:'center',marginTop:6},
});
