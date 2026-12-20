import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {useLanguage} from '../context/LanguageContext';
import { ArabicText } from './ArabicText';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/layout';

export function FormField({ label, icon, style, inputStyle, ...inputProps }) {
  const {t}=useLanguage();
  return (
    <View style={[styles.field, style]}>
      {label ? <ArabicText weight="bold" style={[styles.label,{textAlign:t('right','left')}]}>{label}</ArabicText> : null}
      <View style={styles.inputShell}>
        {icon ? <Ionicons name={icon} size={21} color={colors.cream} /> : null}
        <TextInput placeholderTextColor={colors.muted} {...inputProps}
          autoComplete="off" style={[styles.input,{textAlign:t('right','left'),writingDirection:t('rtl','ltr')}, inputStyle]} />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  label: { color: colors.cream, fontSize: 14 },
  inputShell: {
    minHeight: 56, flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, borderWidth: 1,
    borderColor: colors.line, borderRadius: 23, backgroundColor: '#ffffff0d',
  },
  input: {
    flex: 1, color: colors.cream, fontFamily: 'Tajawal_500Medium',
    fontSize: 16, textAlign: 'right', writingDirection: 'rtl', paddingVertical: 8,
  },
});