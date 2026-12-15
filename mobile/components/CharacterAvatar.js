import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme/colors';

// Deterministic tabletop tokens; silhouettes vary with the player's name.
export function CharacterAvatar({ name = '', size = 58, accent }) {
  const hash = [...name].reduce((n, char) => ((n * 33) + char.charCodeAt(0)) >>> 0, 7);
  const variant = hash % 4;
  const bg = accent || (hash % 2 === 0 ? colors.coral : colors.mustard);
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" accessibilityLabel={'Character for ' + name}>
      <Rect x="1.5" y="1.5" width="77" height="77" rx="19" fill={bg} stroke={colors.plum} strokeWidth="3" />
      <Path d="M12 69 Q16 52 40 52 T68 69 Q45 82 12 69" fill={colors.plum}/>
      <Path d="M27 55 L40 71 L53 55 L46 52 H34 Z" fill={colors.cream}/>
      <Path d="M37 58 L40 65 L43 58 L40 56Z" fill={colors.coral}/>
      <Circle cx="40" cy="35" r="21" stroke={colors.plum} strokeWidth="3" fill={['#ffcd8b','#ffdcaa','#d28a60','#eeb076'][(hash>>3)&3]}/>
      <Path d={['M18 35 Q14 13 36 12 Q62 8 62 34 Q50 31 42 21 Q32 32 18 35',
        'M18 34 L22 14 Q40 6 58 14 L62 34 Q41 23 18 34',
        'M17 34 Q10 23 21 20 Q23 6 36 12 Q44 4 53 14 Q68 14 62 33 Q49 25 40 29 Q26 24 17 34',
        'M16 36 Q17 12 40 12 Q63 14 63 37 Q47 31 35 21 L16 36'][variant]} fill={colors.plum}/>
      {variant===1&&<Path d="M16 26 L64 26 61 19 H19 Z" fill={colors.cream} stroke={colors.plum} strokeWidth="2"/>}
      {[32,48].map(x=><Circle key={x} cx={x} cy="37" r="2.5" fill={colors.plum}/>)}
      {hash%3===0&&<Path d="M24 33 H38 V38 Q32 48 24 38Z M42 33 H56 V38 Q49 48 42 38Z M38 35 H42" fill="none" stroke={colors.plum} strokeWidth="2"/>}
      <Path d={variant===1?'M28 47 Q34 41 40 44 Q46 41 52 47 Q48 50 40 47 Q33 50 28 47':'M34 46 Q40 52 46 46'} stroke={colors.plum} strokeWidth="2.6" fill="none" strokeLinecap="round"/>
    </Svg>
  );
}