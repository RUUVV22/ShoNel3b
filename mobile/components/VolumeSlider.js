import React,{useRef,useState} from 'react';
import {Platform,View} from 'react-native';
import {usePreferences,setPreference} from '../services/partyPreferences';
import {soundService} from '../services/sounds';
import {useLanguage} from '../context/LanguageContext';
import {ArabicText} from './ArabicText';

export function VolumeSlider(){
 const {volume}=usePreferences(),{t}=useLanguage();
 const [width,measure]=useState(0),[draft,show]=useState(null);
 const last=useRef(volume),finger=useRef(null);
 const value=draft??volume,span=Math.max(1,width-24);
 function move(x){
  if(!Number.isFinite(x))return;
  last.current=Math.round(Math.max(0,Math.min(1,(x-12)/span))*100)/100;
  show(last.current);
 }
 function save(n){
  setPreference({volume:Math.max(0,Math.min(1,n))});
  show(null);soundService.play('menuPress');
 }
 const handlers=Platform.OS==='web'?{
  tabIndex:0,'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':Math.round(value*100),
  onPointerDown:e=>{
   if(finger.current!=null||e.button!==0)return;
   finger.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);
   move(e.clientX-e.currentTarget.getBoundingClientRect().left);
  },
  onPointerMove:e=>{if(finger.current===e.pointerId)move(e.clientX-e.currentTarget.getBoundingClientRect().left);},
  onPointerUp:e=>{if(finger.current===e.pointerId){finger.current=null;save(last.current);}},
  onPointerCancel:()=>{finger.current=null;show(null);},
  onKeyDown:e=>{
   const next={ArrowRight:volume+.05,ArrowUp:volume+.05,ArrowDown:volume-.05,ArrowLeft:volume-.05,Home:0,End:1}[e.key];
   if(typeof next==='number'){e.preventDefault();save(next);}
  }
 }:{
  onStartShouldSetResponder:()=>true,onResponderTerminationRequest:()=>false,
  onResponderGrant:e=>move(e.nativeEvent.locationX),onResponderMove:e=>move(e.nativeEvent.locationX),
  onResponderRelease:()=>save(last.current),onResponderTerminate:()=>show(null),
  accessibilityActions:[{name:'increment'},{name:'decrement'}],
  onAccessibilityAction:e=>save(volume+(e.nativeEvent.actionName==='increment'?.05:-.05))
 };
 return <View style={{flexDirection:'row',direction:'ltr',alignItems:'center',gap:10}}>
  <View testID="volume-slider" accessibilityRole="adjustable" accessibilityLabel={t('مستوى الصوت','Volume')}
    accessibilityValue={{min:0,max:100,now:Math.round(value*100)}} onLayout={e=>measure(e.nativeEvent.layout.width)}
    {...handlers} style={{height:46,flex:1,justifyContent:'center',direction:'ltr',...Platform.select({web:{touchAction:'none',cursor:'pointer',userSelect:'none'}})}}>
   <View pointerEvents="none" style={{marginHorizontal:12,height:8,borderRadius:5,backgroundColor:'#365069'}}>
    <View style={{width:value*span,height:8,borderRadius:5,backgroundColor:'#52dfcd'}}/>
   </View>
   <View pointerEvents="none" style={{position:'absolute',left:value*span,width:24,height:24,borderRadius:12,backgroundColor:'#1ac5b4',borderWidth:3,borderColor:'#cdfff7',boxShadow:'0 2px 6px #051327',transform:[{scale:draft===null?1:1.14}]}}/>
  </View>
  <ArabicText weight="bold" style={{width:48,color:'#91f4e7',textAlign:'center',fontSize:14}}>{Math.round(value*100)}%</ArabicText>
 </View>;
}
