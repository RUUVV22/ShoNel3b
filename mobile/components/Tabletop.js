import React,{useEffect,useRef,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import {GLView} from 'expo-gl';
import {createTabletop} from './tabletopRenderer';

export function Tabletop({board, fallback, ...view}) {
  const [revision,update]=useState(0);
  const engine=useRef(null);
  const [failed,setFailed]=useState(false);
  const [gl,setGl]=useState(null);
  useEffect(()=>{
    if (!gl) return;
    const canvas={width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,style:{},
      addEventListener(){},removeEventListener(){},getContext(){return gl;}};
    try {engine.current=createTabletop(canvas,gl,board,()=>update(v=>v+1),()=>setFailed(true));}
    catch {setFailed(true);}
    return ()=>{engine.current?.dispose();engine.current=null;};
  },[gl,board]);
  const key=JSON.stringify(view);
  useEffect(()=>{
    if (!gl) return;
    try {engine.current?.draw({...view,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight});}
    catch {setFailed(true);}
  },[key,gl,revision]);
  const [extent,setExtent]=useState('');
  return <View onLayout={({nativeEvent:{layout}})=>setExtent(layout.width+'x'+layout.height)} pointerEvents="none"  style={StyleSheet.absoluteFill}>
    {failed?fallback:extent?<GLView key={extent} style={{flex:1}} msaaSamples={2} onContextCreate={setGl}/>:null}
  </View>;
}
