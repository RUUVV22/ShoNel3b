import {useLayoutChoice} from '../components/LayoutChoice';
import React, { useState, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenContainer } from '../components/ScreenContainer';
import { GameHeader } from '../components/GameHeader';
import { BrandLogo } from '../components/BrandLogo';
import { FormField } from '../components/FormField';
import { PrimaryButton } from '../components/PrimaryButton';
import { ArabicText } from '../components/ArabicText';
import { useGame } from '../context/GameContext';
import { useLanguage } from '../context/LanguageContext';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/layout';

export function CreateRoomScreen({ navigation,route }) {
  const layout=useLayoutChoice('CreateRoom');
  const { actions, busyAction, lastName } = useGame();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  useFocusEffect(useCallback(() => { setName(lastName); }, [lastName]));
  const submit = async () => {
    if (busyAction || name.trim().length < 2) return;
    const response = await actions.createRoom(name);
    if(response.ok&&route?.params?.gameId)await actions.selectGame(route.params.gameId);
    if (response.ok && navigation.isFocused()) navigation.replace('Lobby');
  };
  return (
    <ScreenContainer keyboard contentStyle={styles.content}>
      <GameHeader layout={layout} title={t('سوّي لَمّة!', 'HOST GAME NIGHT')} subtitle={t('غرفتك، أصحابك، لعبتك', 'Your room. Your friends. Your games.')}
        onBack={() => navigation.goBack()} />
      {!layout.compact&&<View style={styles.intro}>
        <BrandLogo size={125} />
        <View style={styles.introText}>
          <ArabicText weight="extraBold" style={styles.heading}>{t('صاحب اللمّة؟', 'THE HOST!')}</ArabicText>
          <ArabicText style={styles.description}>{t('افتح غرفة، ابعث الرمز، واختار لعبة الكل يلعبها معك.', 'Open a room, share the code, and pick a game everyone can play.')}</ArabicText>
        </View>
      </View>}
      <View style={[styles.formCard,layout.compact&&{padding:14,gap:12,borderRadius:14}]}>
        <View pointerEvents="none" style={{position:'absolute',left:0,right:0,top:52,borderColor:colors.line,borderTopWidth:1,borderStyle:'dashed'}}/>
        <View style={{position:'absolute',left:-11,top:42,width:20,height:20,borderRadius:10,backgroundColor:colors.cream}}/>
        <View style={{position:'absolute',right:-11,top:42,width:20,height:20,borderRadius:10,backgroundColor:colors.cream}}/>
        <ArabicText weight="extraBold" style={styles.formTitle}>{t('حضّر بطاقة دخولك', 'YOUR PARTY PASS')}</ArabicText>
        <FormField label={t('اسمك باللعبة', 'Your player name')} icon="person-outline" value={name}
          onChangeText={setName} placeholder={t('مثال: أحمد', 'e.g. Alex')} maxLength={20} autoCorrect={false}
          returnKeyType="done" onSubmitEditing={submit} />
        <PrimaryButton title={t('أنشئ الغرفة!', 'CREATE ROOM!')} icon="add-circle-outline" variant="red"
          loading={busyAction === 'room:create'} disabled={name.trim().length < 2} onPress={submit} />
      </View>
      <ArabicText style={styles.note}>{t('ما بدها تسجيل! بس اسم ورمز للغرفة.', 'No account needed, just a name and room code.')}</ArabicText>
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  content: { justifyContent: 'flex-start', maxWidth: 560, width: '100%', alignSelf: 'center' },
  intro: { flexDirection: 'row-reverse', gap: spacing.sm, alignItems: 'center', marginBottom: spacing.xl },
  introText: { flex: 1 },
  heading: { color: colors.cream, fontSize: 30, lineHeight: 38 },
  description: { color: colors.cream, fontSize: 13, marginTop: 3, lineHeight: 20 },
  formCard: { overflow: 'hidden', gap: spacing.lg, padding: spacing.lg, borderWidth: 2.5,
    borderBottomWidth: 1, borderColor: colors.gold, borderRadius: radius.lg, backgroundColor: colors.plum,
    shadowColor: colors.plum, shadowOpacity: 0.23, shadowOffset: { width: 5, height: 6 }, shadowRadius: 0 },
  formTitle: { color: colors.mustard, fontSize: 21,marginBottom:12 },
  note: { color: colors.cream, fontSize: 12, textAlign: 'center', marginTop: spacing.xl },
});