import {soundService} from '../services/sounds';
import {LayoutChoice} from './LayoutChoice';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ArabicText } from './ArabicText';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/layout';

export function GameHeader({ layout,title, subtitle, onBack, rightIcon, rightLabel, onRightPress }) {
  return (
    <View style={[styles.header,layout?.compact&&{padding:4,marginBottom:6,borderRadius:12,borderBottomWidth:2}]}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="العودة" onPress={()=>{soundService.play('tap');onBack();}} style={styles.iconButton} hitSlop={2}>
          <Ionicons name="arrow-forward" size={22} color={colors.cream} />
        </Pressable>
      ) : <View style={styles.placeholder} />}
      <View style={styles.copy}>
        <ArabicText weight="extraBold" numberOfLines={2} adjustsFontSizeToFit style={[styles.title,layout?.compact&&{fontSize:16}]}>{title}</ArabicText>
        {subtitle&&!layout?.compact ? <ArabicText style={styles.subtitle}>{subtitle}</ArabicText> : null}
      </View>
      {layout&&<LayoutChoice layout={layout}/>}
      {rightIcon ? (
        <Pressable accessibilityRole="button" accessibilityLabel={rightLabel || "خيارات"} onPress={()=>{soundService.play('tap');onRightPress();}} style={styles.iconButton} hitSlop={2}>
          <Ionicons name={rightIcon} size={22} color={colors.cream} />
        </Pressable>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 5, marginBottom: 10,
    backgroundColor: colors.plum, borderWidth: 1, borderColor: '#bd9c66',
    borderBottomWidth: 1, borderRadius: radius.lg, padding: spacing.sm,
  },
  copy: { flex: 1, alignItems: 'center' },
  title: { fontSize: 21, textAlign: 'center', color: colors.cream },
  subtitle: { fontSize: 11, textAlign: 'center', color: colors.paperMuted },
  iconButton: { width: 38, height: 38, borderRadius: radius.sm, backgroundColor: colors.panelRaised,
    borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  placeholder: { width: 38, height: 38 },
});