import {profiles} from './CharacterAvatar';
import {usePreferences} from '../services/partyPreferences';
import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { ArabicText } from './ArabicText';
import { colors } from '../theme/colors';
import { SCORPION_CARD_BACK, SCORPION_CARD_HEIGHT_PER_WIDTH } from '../constants/scorpionCards';
import { getScorpionRole,SCORPION_ROLES } from '../constants/scorpionAssets';

// The server never sends other players' cards until RESULT. Front artwork is
// rendered only for an authorized private reveal, observation, or final result.
export function ScorpionPokerCard({ roleId, variant = 0, width, faceUp = false, instant = false }) {
  const {reducedMotion}=usePreferences();
  const flip = useRef(new Animated.Value(faceUp ? 1 : 0)).current;
  useEffect(() => {
    if (instant||reducedMotion) {
      flip.setValue(faceUp ? 1 : 0);
      return;
    }
    const animation = Animated.timing(flip, {
      toValue: faceUp ? 1 : 0,
      duration: 370,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [faceUp, flip, instant,reducedMotion]);
  const index=Math.max(0,SCORPION_ROLES.findIndex(r=>r.id===roleId));
  const art=profiles[(index+variant)%profiles.length];
  const backRotation = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const frontRotation = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const cardHeight = width * SCORPION_CARD_HEIGHT_PER_WIDTH;
  return (
    <View accessibilityLabel={faceUp ? (getScorpionRole(roleId)?.name || 'بطاقة') : 'بطاقة مقلوبة'}
      style={[styles.frame, { width, height: cardHeight, borderRadius: Math.max(3, width * 0.055) }]}>
      <Animated.View style={[styles.face, { transform: [{ rotateY: backRotation }] }]}>
        <Image source={SCORPION_CARD_BACK} resizeMode="stretch" style={styles.art} />
      </Animated.View>
      {roleId ? <Animated.View style={[styles.face, { transform: [{ rotateY: frontRotation }] }]}>
        <View style={{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:['#0a192c','#482129','#07413c'][index%3]}}>
          <Image source={art} style={{width:width*.79,height:width*.79,borderRadius:width*.4,borderWidth:1,borderColor:colors.gold}}/>
          <ArabicText weight="extraBold" adjustsFontSizeToFit numberOfLines={2}
            style={{color:colors.cream,fontSize:Math.max(8,width*.17),textAlign:'center',marginTop:width*.04}}>
            {getScorpionRole(roleId)?.name}
          </ArabicText>
        </View>
      </Animated.View> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.plum, borderWidth: 1, borderColor: colors.cream },
  face: { ...StyleSheet.absoluteFillObject, backfaceVisibility: 'hidden', overflow: 'hidden' },
  art: { width: '100%', height: '100%' },
});
