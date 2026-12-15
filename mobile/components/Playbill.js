import React from 'react';
import {StyleSheet,View} from 'react-native';
import Svg,{Path,G} from 'react-native-svg';
import {colors} from '../theme/colors';
import {ScorpionPokerCard} from './ScorpionPokerCard';

// Bookend the title with a small fan of the game's own illustrated deck.
export function Playbill(){
 return <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
  <Svg width="100%" height="100%" viewBox="0 0 360 212" preserveAspectRatio="none">
   {Array.from({length:24},(_,i)=><G key={i} transform={'rotate('+i*15+' 180 88)'}>
     <Path d="M180 88 L161 -140 H199 Z" fill={colors.coral} opacity=".075"/>
   </G>)}
   {[[88,38],[270,104],[302,36],[72,135]].map(([x,y],i)=>
     <Path key={i} transform={'translate('+x+' '+y+')'} d="M0 -7 Q1 0 6 0 Q1 0 0 7 Q-1 0 -6 0 Q-1 0 0 -7" fill={colors.mustard}/>)}
  </Svg>
  {[-1,1].map(side=><View key={side} style={{position:'absolute',top:'21%',[side<0?'left':'right']:-13}}>
    {[0,1,2].map(i=><View key={i} style={{position:'absolute',left:side<0?i*10:-48-i*10,top:i*9,
     transform:[{rotate:side*(4+i*10)+'deg'}]}}>
      <ScorpionPokerCard width={48} instant/>
    </View>)}
  </View>)}
 </View>;
}
