import React,{useEffect,useRef,useState} from 'react';
import {StyleSheet,View} from 'react-native';
import {createTabletop} from './tabletopRenderer';

export function Tabletop({board, fallback, ...view}) {
  const canvas=useRef(null);
  const [failed,setFailed]=useState(false);
  const redraw=useRef(null);
  const current=useRef(view);
  current.current=view;
  useEffect(()=>{
    const node=canvas.current;
    if (!node) return;
    // Composite the rendered frame into a regular canvas. WebKit can lose
    // the visible GL layer on rotation even when the GL pixels are intact.
    const surface=document.createElement('canvas');
    const display=node.getContext('2d',{alpha:false});
    let engine,frame;
    const lost=()=>setFailed(true);
    try {
      const gl=surface.getContext('webgl2',{antialias:true,alpha:false});
      if (!gl || !display) return lost();
      engine=createTabletop(surface,gl,board,()=>redraw.current?.(),lost);
    } catch { return lost(); }
    const draw=()=>{
      // Read untransformed dimensions even when the parent is rotated 90°.
      const {clientWidth:w, clientHeight:h}=node;
      if (!w || !h) return;
      const ratio=Math.min(1.75,window.devicePixelRatio||1,1500/w);
      try {
        const width=Math.round(w*ratio),height=Math.round(h*ratio);
        if (!engine.draw({...current.current,width,height}))return;
        if (node.width!==width) node.width=width;
        if (node.height!==height) node.height=height;
        display.drawImage(surface,0,0);
        node.dataset.board=board;
        node.style.opacity='1';
      } catch { lost(); }
    };
    const schedule=()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(draw);
    };
    const timer=setInterval(()=>{if(!document.hidden)schedule();},240);
    redraw.current=schedule;
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null;
    observer?.observe(node);
    surface.addEventListener('webglcontextlost',lost);
    window.addEventListener('resize',schedule);
    window.addEventListener('pageshow',schedule);
    schedule();
    return ()=>{
      cancelAnimationFrame(frame);
      clearInterval(timer);
      observer?.disconnect();
      surface.removeEventListener('webglcontextlost',lost);
      window.removeEventListener('resize',schedule);
      window.removeEventListener('pageshow',schedule);
      redraw.current=null;
      engine.dispose();
    };
  },[board,failed]);
  const key=JSON.stringify(view);
  useEffect(()=>{redraw.current?.();},[key]);
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {fallback}
    {!failed&&<canvas ref={canvas} aria-hidden="true"
      style={{position:'absolute',inset:0,opacity:0,display:'block',width:'100%',height:'100%'}}/>}
  </View>;
}
