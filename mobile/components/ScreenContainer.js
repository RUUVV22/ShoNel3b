import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {Scene} from './Midnight';
import { colors } from '../theme/colors';
import { spacing } from '../theme/layout';

export function ScreenContainer({ children, scroll = true, scrollRef, contentStyle, edgeScroll = false, keyboard = false }) {
  const {width}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  // Keep the scroll viewport edge-to-edge. Only the final row clears the home indicator.
  const bleed=scroll && edgeScroll;
  const bottom=bleed ? {paddingBottom:insets.bottom+(StyleSheet.flatten(contentStyle)?.paddingBottom??0)} : null;
  const adaptivePadding={paddingHorizontal:width<440?10:width<820?16:24,paddingTop:width<440?12:20};
  const content = scroll ? (
    <ScrollView testID={bleed?"menu-scroll":undefined} ref={scrollRef} nestedScrollEnabled style={{flex:1,width:'100%'}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.scrollContent, adaptivePadding, contentStyle, bottom]}>
      {children}
    </ScrollView>
  ) : <View style={[styles.fixedContent, adaptivePadding, contentStyle]}>{children}</View>;
  return (
    <View style={styles.background}>
      <Scene shade={.22}/>
      <SafeAreaView style={styles.safeArea} edges={bleed?['top','right','left']:['top','right','bottom','left']}>
        {keyboard ? (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
            {content}
          </KeyboardAvoidingView>
        ) : content}
      </SafeAreaView>
    </View>
  );
}
const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: colors.cream },
  safeArea: { flex: 1 },
  keyboard: { flex: 1 },
  scrollContent: { flexGrow: 1, width: '100%', maxWidth: '100%', minWidth: 0, padding: spacing.lg, paddingBottom: spacing.xxl + 20, boxSizing:'border-box' },
  fixedContent: { flex: 1, width:'100%', minWidth:0, padding: spacing.lg },
});