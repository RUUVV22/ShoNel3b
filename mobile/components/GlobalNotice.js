import {PartySheet} from './PartySheet';
import {PrimaryButton} from './PrimaryButton';
import {useLanguage} from '../context/LanguageContext';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArabicText } from './ArabicText';
import { useGame } from '../context/GameContext';
import { colors } from '../theme/colors';
import { radius, shadow, spacing } from '../theme/layout';

export function GlobalNotice() {
  const { notice, setNotice,connectionStatus,session,actions } = useGame();
  const {t}=useLanguage();
  const [interrupted,show]=React.useState(false);
  useEffect(()=>{
    if(!session||connectionStatus!=='disconnected'){show(false);return;}
    const timer=setTimeout(()=>show(true),1800);
    return ()=>clearTimeout(timer);
  },[connectionStatus,session]);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!notice || notice.type==='expired') return undefined;
    const timer = setTimeout(() => setNotice(null), 4_500);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);

  if(interrupted&&session)return <PartySheet title={t('انقطع الاتصال','Connection lost')} close={()=>show(false)}>
    <ArabicText>{t('عم نحاول نرجّعك لنفس الغرفة.','Reconnecting to your room.')}</ArabicText>
    <PrimaryButton title={t('حاول مرة ثانية','Retry')} onPress={()=>{actions.reconnect();show(false);}}/>
  </PartySheet>;
  if(!notice)return null;
  if(notice.type==='expired')return <PartySheet title={t('الغرفة خلصت','Room expired')} close={()=>setNotice(null)}>
    <ArabicText>{t('اطلب رمز جديد من أصحابك أو افتح لَمّة جديدة.','Ask for a new room code or create another room.')}</ArabicText>
    <PrimaryButton title={t('تمام','OK')} onPress={()=>setNotice(null)}/>
  </PartySheet>;
  const success = notice.type === 'success';
  return (
    <View pointerEvents="box-none" style={[styles.layer, { top: insets.top + spacing.sm }]}>
      <Pressable
        onPress={() => setNotice(null)}
        style={[styles.notice, { borderColor: success ? colors.blueSoft : colors.danger }]}
      >
        <Ionicons name={success ? 'checkmark-circle' : 'alert-circle'} size={22} color={success ? colors.blueSoft : colors.danger} />
        <ArabicText weight="medium" style={styles.text}>{notice.message}</ArabicText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: spacing.md, right: spacing.md, zIndex: 1000, alignItems: 'center' },
  notice: {
    maxWidth: 520,
    width: '100%',
    minHeight: 52,
    padding: spacing.md,
    borderRadius: 23,
    borderWidth: 1,
    backgroundColor: colors.panel,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.sm,
    ...shadow,
  },
  text: { flex: 1, fontSize: 14 },
});
