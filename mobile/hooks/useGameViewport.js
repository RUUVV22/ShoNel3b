import {useEffect,useState} from 'react';
import {Platform,useWindowDimensions} from 'react-native';

// iOS browser chrome and embedded Google browsers can resize the visual viewport
// independently of React Native Web's window dimensions.
export function useGameViewport(){
 const dimensions=useWindowDimensions();
 const [viewport,setViewport]=useState(null);
 useEffect(()=>{
  if(Platform.OS!=='web')return;
  let frame;
  const update=()=>{
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
    const view=window.visualViewport;
    const width=Math.round(view?.width||window.innerWidth);
    const height=Math.round(view?.height||window.innerHeight);
    const offsetTop=Math.round(view?.offsetTop||0);
    if(width>0&&height>0)setViewport(previous=>
     previous?.width===width&&previous?.height===height&&previous?.offsetTop===offsetTop?previous:{width,height,offsetTop});
   });
  };
  update();
  window.addEventListener('resize',update);
  window.addEventListener('orientationchange',update);
  window.visualViewport?.addEventListener('resize',update);
  window.visualViewport?.addEventListener('scroll',update);
  return()=>{
   cancelAnimationFrame(frame);
   window.removeEventListener('resize',update);
   window.removeEventListener('orientationchange',update);
   window.visualViewport?.removeEventListener('resize',update);
  window.visualViewport?.removeEventListener('scroll',update);
  };
 },[]);
 return Platform.OS==='web'&&viewport?viewport:dimensions;
}
