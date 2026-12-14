import React from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ArabicText } from './ArabicText';
import { PrimaryButton } from './PrimaryButton';
import { RESULT_LABEL, TEAM_LABEL } from '../constants/game';
import { colors, teamColor } from '../theme/colors';
import { radius, shadow, spacing } from '../theme/layout';

export function GameResultModal({ visible, winner, reason, myTeam, isHost, loading, onBack, onLobby }) {
  const didWin = winner === myTeam;
  return (
    <Modal onRequestClose={onBack} visible={visible} transparent animationType="fade" statusBarTranslucent>
      <ScrollView style={{backgroundColor:colors.overlay}} contentContainerStyle={styles.overlay}>
        <LinearGradient colors={[colors.panelRaised, colors.inkSoft]} style={[styles.card, { borderColor: teamColor(winner) }]}>
          <View style={[styles.iconShell, { backgroundColor: teamColor(winner) }]}>
            <Ionicons name={didWin ? 'trophy' : 'flag'} size={38} color={colors.plum} />
          </View>
          <ArabicText weight="extraBold" style={styles.eyebrow}>{didWin ? 'انتصار!' : 'انتهت الجولة'}</ArabicText>
          <ArabicText weight="extraBold" style={[styles.winner, { color: teamColor(winner) }]}>
            فاز {TEAM_LABEL[winner]}
          </ArabicText>
          <ArabicText style={styles.reason}>{RESULT_LABEL[reason] || 'انتهت الجولة'}</ArabicText>
          {isHost ? (
            <View style={styles.actions}>
              <PrimaryButton title="جولة جديدة • توزيع الفرق" icon="people-outline" loading={loading} onPress={onLobby} />

            </View>
          ) : (
            <ArabicText style={styles.waiting}>بانتظار المضيف لبدء جولة جديدة…</ArabicText>
          )}
          <PrimaryButton compact title="الرئيسية" variant="ghost" onPress={onBack}/>
        </LinearGradient>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flexGrow: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: {
    width: '100%',
    maxWidth: 430,
    alignItems: 'center',
    padding: spacing.md, gap: 8,
    borderRadius: radius.lg,
    borderWidth: 2,
    ...shadow,
  },
  iconShell: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  eyebrow: { color: colors.gold, fontSize: 18, textAlign: 'center' },
  winner: { fontSize: 28, textAlign: 'center', marginTop: spacing.xs },
  reason: { color: colors.paperMuted, fontSize: 15, textAlign: 'center', marginTop: spacing.sm },
  actions: { width: '100%', gap: spacing.md, marginTop: spacing.xl },
  waiting: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
});
