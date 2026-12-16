import {soundService} from '../services/sounds';
import React,{useEffect,useRef,useState} from 'react';
import {Pressable} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../theme/colors';
import {useLanguage} from '../context/LanguageContext';

export function useLayoutChoice(screen){
  const key='layout.v1.'+screen;
  const [compact,setCompact]=useState(false);
  const changed=useRef(false);
  useEffect(()=>{
    let active=true;
    AsyncStorage.getItem(key).then(value=>{
      if(active&&!changed.current)setCompact(value==='compact');
    }).catch(()=>{});
    return ()=>{active=false;};
  },[key]);
  function toggle(){
    changed.current=true;
    setCompact(!compact);
    AsyncStorage.setItem(key,compact?'theatre':'compact').catch(()=>{});
  }
  return {compact,toggle};
}

export function LayoutChoice({layout}){
  const {t}=useLanguage();
  return <Pressable accessibilityRole="button" testID="layout-choice"
    accessibilityLabel={layout.compact?t('العرض المسرحي','Theatre layout'):t('العرض المختصر','Compact layout')}
    onPress={()=>{soundService.play('tap');layout.toggle();}} style={({pressed})=>({
      width:38,height:38,borderRadius:13,alignItems:'center',justifyContent:'center',
      backgroundColor:pressed?'#07665e':'#0a1829ec',borderWidth:1.5,borderColor:'#e3c791a9',
    })}>
    <Ionicons size={20} color={colors.cream} name={layout.compact?'grid-outline':'albums-outline'}/>
  </Pressable>;
}
