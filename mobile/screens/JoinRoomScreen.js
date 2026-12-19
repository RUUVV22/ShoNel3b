import {useLayoutChoice} from '../components/LayoutChoice';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenContainer } from '../components/ScreenContainer';
import { GameHeader } from '../components/GameHeader';
import { AvatarPicker } from '../components/CharacterAvatar';
import {surface} from '../theme/party';
import { FormField } from '../components/FormField';
import { PrimaryButton } from '../components/PrimaryButton';
import { ArabicText } from '../components/ArabicText';
import { useGame } from '../context/GameContext';
import { useLanguage } from '../context/LanguageContext';
import { parseRoomCode } from '../utils/deepLinks';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/layout';

export function JoinRoomScreen({ navigation, route }) {
  const [avatar,setAvatar]=useState(()=>Math.floor(Math.random()*6));
  const layout=useLayoutChoice('JoinRoom');
  const { actions, busyAction, lastName, session, gameState } = useGame();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  useFocusEffect(useCallback(() => { setName(lastName); }, [lastName]));
  const [roomCode, setRoomCode] = useState(parseRoomCode(route.params?.roomCode) || '');
  useEffect(() => {
    const parsed = parseRoomCode(route.params?.roomCode);
    if (parsed) setRoomCode(parsed);
  }, [route.params?.roomCode]);
  useEffect(() => {
    if (session && route.params?.roomCode === session.roomCode && gameState && navigation.isFocused()) {
      navigation.reset({index:1,routes:[{name:'Home'},{name:gameState.status==='LOBBY'?'Lobby':'Game'}]});
    }
  }, [navigation,route.params?.roomCode,session?.roomCode,gameState]);
  const submit = async () => {
    const code = parseRoomCode(roomCode);
    if (!code || busyAction || name.trim().length < 2) return;
    const response = await actions.joinRoom(code, name,avatar);
    if (response.ok && navigation.isFocused()) navigation.replace('Lobby');
  };
  return (
    <ScreenContainer keyboard contentStyle={styles.content}>
      <GameHeader layout={layout} title={t('انضم للشِلّة!', 'JOIN GAME NIGHT')} subtitle={t('رمز صغير وبصير كلنا مع بعض', 'One code brings everyone together')}
        onBack={() => navigation.goBack()} />
      <View style={styles.formCard}>
        <FormField label={t('رمز الغرفة', 'Room code')} icon="keypad-outline" value={roomCode}
          onChangeText={v => setRoomCode(v.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0,5))}
          placeholder="A7K92" maxLength={5} autoCapitalize="characters" autoCorrect={false}
          inputStyle={styles.codeInput} />
        {roomCode.length>0&&!parseRoomCode(roomCode)&&<ArabicText accessibilityLiveRegion="polite" style={{color:'#ffad91'}}>{t('الرمز ناقص. تأكد من الأحرف والأرقام.','Check the 5-character room code.')}</ArabicText>}
        <View style={styles.dividerRow}>
          <View style={styles.divider} /><ArabicText style={styles.or}>{t('أو امسح', 'OR SCAN')}</ArabicText><View style={styles.divider} />
        </View>
        <PrimaryButton compact title={t('امسح QR', 'SCAN QR CODE')} icon="qr-code-outline"
          variant="ghost" onPress={() => navigation.navigate('QRScanner')} />
        <FormField label={t('اسمك باللعبة', 'Your player name')} icon="person-outline" value={name}
          onChangeText={setName} placeholder={t('مثال: سارة', 'e.g. Sara')}
          maxLength={20} autoCorrect={false} returnKeyType="done" onSubmitEditing={submit} />
        <AvatarPicker value={avatar} onChange={setAvatar}/>
        <PrimaryButton title={t('يلا فوت!', 'JOIN THE ROOM!')} icon="enter-outline" variant="red"
          loading={busyAction === 'room:join'} disabled={!parseRoomCode(roomCode) || name.trim().length < 2} onPress={submit} />
      </View>
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  content: { justifyContent: 'flex-start', maxWidth: 560, width: '100%', alignSelf: 'center' },
  intro: { flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  introText: { flex: 1 },
  heading: { color: colors.cream, fontSize: 29 },
  description: { color: colors.cream, fontSize: 13 },
  formCard: { ...surface, gap:16, padding:17 },
  formTitle: { color: colors.mustard, fontSize: 21,marginBottom:12 },
  codeInput: { writingDirection: 'ltr', textAlign: 'center', letterSpacing: 7, fontSize: 23 },
  dividerRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.sm },
  divider: { height: 1, flex: 1, backgroundColor: colors.line },
  or: { color: colors.paperMuted, fontSize: 11 },
});