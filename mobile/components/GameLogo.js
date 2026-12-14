import React from 'react';
import {Image, View, StyleSheet} from 'react-native';

// The original illustrated PNGs are bundled as static native/web assets.
// Game IDs stay stable for existing rooms and backend protocol compatibility.
const GAME_ART = {
  CODENAMES: require('../../assets/game-logos/codenames_logo.png'),
  WEREWOLF: require('../../assets/game-logos/werewolf_logo.png'),
  DRAWING: require('../../assets/game-logos/drawing_logo.png'),
  MEN_WARAHA: require('../../assets/mystery/logo.png'),
};

export function GameLogo({id='CODENAMES',size=80,compact=false,fluid=false,style}){
  const source=GAME_ART[id] || GAME_ART.CODENAMES;
  const width=compact ? Math.round(size*1.48) : Math.round(size*2.85);
  const height=compact ? size : Math.round(width*2/3);
  return <View style={[styles.frame,compact&&styles.compact,fluid&&{width:"100%",aspectRatio:1.5},style]}>
    <Image source={source} resizeMode="contain" accessibilityLabel={
      {WEREWOLF:'ليلة العقارب', DRAWING:'ارسمها', MEN_WARAHA:'مين وراها', CODENAMES:'كود نيمز'}[id]
    } style={fluid?{...StyleSheet.absoluteFillObject,width:"100%",height:"100%"}:{width,height,borderRadius:compact?9:15}} />
  </View>;
}
const styles=StyleSheet.create({
 frame:{alignSelf:'center',borderRadius:19,overflow:'hidden',borderWidth:2,borderColor:'#351326',backgroundColor:'#FFF0CF'},
 compact:{borderRadius:12,borderBottomWidth:4}
});
