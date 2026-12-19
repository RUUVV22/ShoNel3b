import {useLayoutChoice} from '../components/LayoutChoice';
import React, { useState, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenContainer } from '../components/ScreenContainer';
import { GameHeader } from '../components/GameHeader';
import { AvatarPicker } from '../components/CharacterAvatar';
import {GameLogo} from '../components/GameLogo';
import {surface} from '../theme/party';
import { FormField } from '../components/FormField';
import { PrimaryButton } from '../components/PrimaryButton';
import { ArabicText } from '../components/ArabicText';
import { useGame } from '../context/GameContext';
import { useLanguage } from '../context/LanguageContext';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/layout';

export function CreateRoomScreen({ navigation,route }) {
  const [avatar,setAvatar]=useState(()=>Math.floor(Math.random()*6));
  const layout=useLayoutChoice('CreateRoom');
  const { actions, busyAction, lastName } = useGame();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  useFocusEffect(useCallback(() => { setName(lastName); }, [lastName]));
  const submit = async () => {
    if (busyAction || name.trim().length < 2) return;
    const response = await actions.createRoom(name,avatar);
    if(response.ok&&route?.params?.gameId)await actions.selectGame(route.params.gameId);
    if (response.ok && navigation.isFocused()) navigation.replace('Lobby');
  };
  return (
    <ScreenContainer keyboard contentStyle={styles.content}>
      <GameHeader layout={layout} title={t('سوّي لَمّة!', 'HOST GAME NIGHT')} subtitle={t('غرفتك، أصحابك، لعبتك', 'Your room. Your friends. Your games.')}
        onBack={() => navigation.goBack()} />
      {route?.params?.gameId&&<GameLogo id={route.params.gameId} fluid style={{height:165,aspectRatio:undefined,marginBottom:16}}/>}
      <View style={styles.formCard}>
        <FormField label={t('اسمك باللعبة', 'Your player name')} icon="person-outline" value={name}
          onChangeText={setName} placeholder={t('مثال: أحمد', 'e.g. Alex')} maxLength={20} autoCorrect={false}
          returnKeyType="done" onSubmitEditing={submit} />
        <AvatarPicker value={avatar} onChange={setAvatar}/>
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
  formCard: { ...surface, gap:16, padding:17 },
  formTitle: { color: colors.mustard, fontSize: 21,marginBottom:12 },
  note: { color: colors.cream, fontSize: 12, textAlign: 'center', marginTop: spacing.xl },
});