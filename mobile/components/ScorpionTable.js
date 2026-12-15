import React,{memo,useEffect,useRef} from 'react';
import {Animated,Easing,StyleSheet,View} from 'react-native';
import Svg,{Path,Rect,Circle,Ellipse,G} from 'react-native-svg';
import {ScorpionPokerCard} from './ScorpionPokerCard';
import {SCORPION_CARD_HEIGHT_PER_WIDTH as ratio} from '../constants/scorpionCards';

// Front-facing cutouts keep the upholstered seats aligned with the touch targets.
export const Chair=memo(function Chair({width,height,own,eligible,selected}){
 const rim=selected?'#ff7857':own?'#fff0cf':eligible?'#ffca46':'#dba95f';
 return <View pointerEvents="none" testID="chair" style={StyleSheet.absoluteFill}>
  <Svg width={width} height={height} viewBox="0 0 100 128" preserveAspectRatio="none">
   <Ellipse cx="50" cy="116" rx="48" ry="10" fill="#160918" opacity=".72"/>
   <Path d="M12 111 L7 27 Q6 14 21 12 Q50 -9 79 12 Q94 14 93 27 L88 111Z"
    fill="#542519" stroke="#200e13" strokeWidth="5"/>
   <Path d="M14 101 L10 25 Q11 15 23 15 Q50 -6 77 15 Q89 15 90 25 L86 101Z"
    fill={selected?'#b93729':own?'#8d3429':'#452036'} stroke={rim} strokeWidth={eligible||selected?5:2}/>
   <Path d="M17 83 L15 26 Q16 20 25 20 Q50 3 75 20 Q84 20 85 26 L83 83" stroke="#a65c45" strokeDasharray="2 3" strokeWidth="2" fill="none"/>
   <Path d="M50 2 L56 8 50 14 44 8Z" fill={rim}/>
   <Rect x="9" y="89" width="82" height="20" rx="8" fill="#7d3e28" stroke="#230c18" strokeWidth="3"/>
   {[0,1].map(i=><G key={i} transform={i?'translate(100 0) scale(-1 1)':'translate(0 0)'}>
    <Path d="M6 68 L9 115 H18 L21 60Z" fill="#64321e" stroke="#210f13" strokeWidth="3"/>
    <Path d="M5 67 L10 53 Q17 47 21 55 L19 71Z" fill="#995730" stroke={rim} strokeWidth="2"/>
    <Circle cx="12" cy="70" r="9" fill="#70321f" stroke="#250d17" strokeWidth="3"/>
    <Circle cx="12" cy="69" r="5" fill="#c17a40" stroke={rim} strokeWidth="2"/>
    <Circle cx="11" cy="68" r="2" fill="#ffdf9b"/>
    <Circle cx="11" cy="17" r="5" fill="#ae6536" stroke={rim} strokeWidth="2"/>
   </G>)}
  </Svg>
 </View>;
});

export function Deal({size,count,position,width,center,gap}){
 const progress=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
   const flight=Animated.timing(progress,{toValue:1,duration:1430,easing:Easing.linear,useNativeDriver:true});
   flight.start();
   return ()=>flight.stop();
 },[progress]);
 const {width:w,height:h}=size;
 return <View testID="deal" pointerEvents="none" style={[StyleSheet.absoluteFill,{zIndex:18}]}>
  {Array.from({length:count+3},(_,i)=>{
    const middle=i>=count;
    const cw=middle?center:width;
    const [x,y]=middle?[.5,.46]:position(i,count);
    const dx=middle?(1-i+count)*(center+10+gap):(x-.5)*w;
    const dy=middle?4:(y-.46)*h-Math.max(9,Math.min(15,width*.22))/2+.5;
    const start=.07+i*.68/(count+2);
    const tween=(a,b,c)=>progress.interpolate({inputRange:[start,start+.15,start+.24],outputRange:[a,b,c],extrapolate:'clamp'});
    return <Animated.View key={i} style={{position:'absolute',left:(w-cw)/2,top:h*.46-cw*ratio/2,
      transform:[{translateX:tween(i%4,dx*.8,dx)},{translateY:tween(-i%5,dy*.8-h*.055,dy)},
       {rotate:tween((i%3-1)*7+'deg',(dx>0?18:-18)+'deg','0deg')},{scale:tween(center/cw,1.08,1)}]}}>
      <ScorpionPokerCard width={cw} instant/>
    </Animated.View>;
  }).reverse()}
 </View>;
}
