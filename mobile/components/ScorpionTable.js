import React,{memo,useEffect,useRef} from 'react';
import {Animated,Easing,StyleSheet,View,Image} from 'react-native';
import {ScorpionPokerCard} from './ScorpionPokerCard';
import {SCORPION_CARD_HEIGHT_PER_WIDTH as ratio} from '../constants/scorpionCards';

// The rail hides the front edge of each cushion.
export const Chair=memo(function Chair({x,y,size,angle}){
 return <View testID="chair" pointerEvents="none" style={{position:'absolute',left:x-size/2,top:y-size/2,
   width:size,height:size,transform:[{rotate:angle+'deg'},{translateY:-size*.19}]}}>
   <View style={{width:size,height:size*.71,overflow:'hidden'}}>
    <Image source={require('../../assets/midnight/chair.png')} style={{width:size,height:size}}/>
   </View>
 </View>;
});

export function Deal({size,count,position,width,center,gap,middleCount=3,back}){
 const progress=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
   const flight=Animated.timing(progress,{toValue:1,duration:1430,easing:Easing.linear,useNativeDriver:true});
   flight.start();
   return ()=>flight.stop();
 },[progress]);
 const {width:w,height:h}=size;
 return <View testID="deal" pointerEvents="none" style={[StyleSheet.absoluteFill,{zIndex:18}]}>
  {Array.from({length:count+middleCount},(_,i)=>{
    const middle=i>=count;
    const cw=middle?center:width;
    const [x,y]=middle?[.5,.5]:position(i,count);
    const dx=middle?(1-i+count)*(center+10+gap):(x-.5)*w;
    const dy=(y-.5)*h;
    const start=.07+i*.68/(count+2);
    const tween=(a,b,c)=>progress.interpolate({inputRange:[start,start+.15,start+.24],outputRange:[a,b,c],extrapolate:'clamp'});
    return <Animated.View key={i} style={{position:'absolute',left:(w-cw)/2,top:h*.5-cw*ratio/2,
      transform:[{translateX:tween(i%4,dx*.8,dx)},{translateY:tween(-i%5,dy*.8-h*.055,dy)},
       {rotate:tween((i%3-1)*7+'deg',(dx>0?18:-18)+'deg','0deg')},{scale:tween(center/cw,1.08,1)}]}}>
      {back?<Image source={back} style={{width:cw,height:cw*ratio}}/>:<ScorpionPokerCard width={cw} instant/>}
    </Animated.View>;
  }).reverse()}
 </View>;
}
