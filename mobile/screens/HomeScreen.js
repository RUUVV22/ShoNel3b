import {Playbill} from '../components/Playbill';
import {LayoutChoice,useLayoutChoice} from '../components/LayoutChoice';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { BrandLogo } from '../components/BrandLogo';
import { ArabicText } from '../components/ArabicText';
import { PrimaryButton } from '../components/PrimaryButton';
import { ConnectionPill } from '../components/ConnectionPill';
import { FormField } from '../components/FormField';
import { InstallAppButton } from '../components/InstallAppButton';

import { GameLogo } from '../components/GameLogo';
import { PaperTexture } from '../components/PaperTexture';
import { useGame } from '../context/GameContext';
import { useLanguage } from '../context/LanguageContext';
import { STATUS } from '../constants/game';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/layout';

export function HomeScreen({ navigation }) {
  const layout=useLayoutChoice('Home');
  const { serverUrl, connectionStatus, session, gameState, updateServerUrl } = useGame();
  const { language, changeLanguage, t } = useLanguage();
  const [editingServer, setEditingServer] = useState(false);
  const [serverDraft, setServerDraft] = useState(serverUrl);
  const heroScale = useRef(new Animated.Value(0.94)).current;
  useEffect(() => setServerDraft(serverUrl), [serverUrl]);
  useEffect(() => {
    Animated.spring(heroScale, { toValue: 1, friction: 6, tension: 68, useNativeDriver: true }).start();
  }, [heroScale]);
  const continueGame = () => {
    if (!gameState) return;
    navigation.navigate(gameState.status === STATUS.LOBBY ? 'Lobby' : 'Game');
  };
  return (
    <ScreenContainer contentStyle={styles.content}>
      <View style={styles.topBar}>
        <View style={styles.languageRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Arabic" onPress={() => changeLanguage('ar')}
            style={[styles.langOption, language === 'ar' && styles.langSelected]}>
            <ArabicText weight="bold" style={[styles.langText, language === 'ar' && styles.langSelectedText]}>عربي</ArabicText>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="English" onPress={() => changeLanguage('en')}
            style={[styles.langOption, language === 'en' && styles.langSelected]}>
            <ArabicText weight="bold" style={[styles.langText, language === 'en' && styles.langSelectedText]}>EN</ArabicText>
          </Pressable>
        </View>
        <View style={styles.topRight}>
          <LayoutChoice layout={layout}/>
          <ConnectionPill status={connectionStatus} />
          <Pressable accessibilityRole="button" accessibilityLabel="Server settings" onPress={() => setEditingServer(v => !v)} style={styles.settings}>
            <Ionicons name="settings-outline" size={21} color={colors.cream} />
          </Pressable>
        </View>
      </View>

      <Animated.View style={[styles.hero, layout.compact&&{minHeight:90,padding:8,borderRadius:18}, { transform: [{ scale: heroScale }] }]}>
        <PaperTexture dark />
        {!layout.compact&&<Playbill/>}
        <View style={{position:'absolute',top:6,left:6,right:6,bottom:6,borderWidth:1,borderColor:'#f2b52985',borderRadius:layout.compact?12:24}}/>
        <BrandLogo size={layout.compact?82:142} />
        <ArabicText style={styles.heroBody}>
          {t('غرفة وحدة، أصحابك كلهم، وألعاب ما بتخلص.', 'One room. All your friends. Endless fun.')}
        </ArabicText>
        {!layout.compact&&<View style={styles.confettiBar}><View style={styles.confettiCoral}/><View style={styles.confettiMustard}/><View style={styles.confettiCream}/></View>}
      </Animated.View>

      {editingServer ? (
        <View style={styles.serverPanel}>
          <ArabicText weight="extraBold" style={styles.serverTitle}>{t('عنوان سيرفر اللعب', 'GAME SERVER ADDRESS')}</ArabicText>
          <ArabicText style={styles.serverHelp}>{t('استعمل عنوان السيرفر الذي يلعب عليه أصدقاؤك.', 'Use the server address shared by your friends.')}</ArabicText>
          <FormField icon="globe-outline" value={serverDraft} onChangeText={setServerDraft}
            autoCapitalize="none" autoCorrect={false} keyboardType="url"
            inputStyle={{ writingDirection: 'ltr', textAlign: 'left', fontSize: 13 }} />
          <PrimaryButton compact title={t('حفظ', 'Save')} onPress={async () => {
            if (await updateServerUrl(serverDraft)) setEditingServer(false);
          }} />
        </View>
      ) : null}

      <View style={styles.actions}>
        {session ? (
          <PrimaryButton title={gameState ? t('كمّل مع شِلّتك', 'Back to my room') : t('بنرجّع الغرفة...', 'Restoring room...')}
            icon="refresh-circle-outline" disabled={!gameState} onPress={continueGame} />
        ) : null}
        <PrimaryButton title={t('أنشئ غرفة للّمة', 'Create a party room')} icon="add-circle-outline"
          variant="red" onPress={() => navigation.navigate('CreateRoom')} />
        <PrimaryButton title={t('انضم للشِلّة', 'Join your friends')} icon="enter-outline"
          variant="gold" onPress={() => navigation.navigate('JoinRoom')} />
      </View>

      <View style={styles.gameShelf}>
        <View style={styles.gameShelfHeading}>
          <ArabicText weight="extraBold" style={styles.shelfTitle}>{t('على الطاولة', 'ON THE TABLE')}</ArabicText>
          <View style={styles.shelfPill}><ArabicText weight="bold" style={styles.shelfPillText}>04 / 04</ArabicText></View>
        </View>
        <View style={styles.boxes}>{[
          { id: 'CODENAMES', ar: 'تلميحة وحدة... ومليون احتمال!', en: 'One clue. A million possibilities.' },
          { id: 'WEREWOLF', ar: 'أسرار قرية العقارب، مين رح ينجو؟', en: 'Scorpion Night: hidden roles and mystery' },
          { id: 'DRAWING', ar: 'ارسمها وخليهم يحزروها', en: 'Draw the secret word.' },
          { id: 'MEN_WARAHA', ar: 'مين أخفى صندوق الحارة؟', en: 'Find the missing chest.' },
        ].map(game => (
          <View key={game.id} style={[styles.gameShelfTile,layout.compact&&{flexBasis:'100%',flexDirection:'row-reverse',alignItems:'center',gap:14}]}>
            <GameLogo id={game.id} fluid={!layout.compact} compact={layout.compact} size={50}/>
            <ArabicText style={styles.gameShelfDesc}>{t(game.ar, game.en)}</ArabicText>
          </View>
        ))}</View>
        <ArabicText style={styles.comingSoon}>{t('أربع ألعاب، غرفة وحدة، ونفس الشِلّة!', 'Four games, one room, all your friends!')}</ArabicText>
      </View>
      <View style={styles.bottomActions}>
        <Pressable onPress={() => navigation.navigate('HowToPlay')} style={styles.helpButton}>
          <Ionicons name="help-circle-outline" color={colors.plum} size={17} />
          <ArabicText weight="bold" style={styles.helpText}>{t('كيف نلعب كود نيمز؟', 'How to play Codenames')}</ArabicText>
        </Pressable>
        <InstallAppButton />
      </View>
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  content: { maxWidth: 670, width: '100%', alignSelf: 'center' },
  topBar: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  topRight: { flexDirection: 'row-reverse', gap: 4, alignItems: 'center' },
  languageRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, backgroundColor: colors.plum, borderRadius: radius.pill, padding: 4 },
  langOption: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.pill },
  langSelected: { backgroundColor: colors.mustard },
  langText: { color: colors.cream, fontSize: 12 },
  langSelectedText: { color: colors.plum },
  settings: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.plum, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.plum },
  hero: { alignItems: 'center', backgroundColor: colors.plum, overflow: 'hidden', padding: spacing.lg,
    borderColor: colors.plum, borderWidth: 3, borderBottomWidth: 9, borderRadius: 34, minHeight: 180,
    shadowColor: colors.plum, shadowOffset: { width: 6, height: 6 }, shadowOpacity: 0.27, shadowRadius: 0 },
  heroBody: { textAlign: 'center', color: colors.paperMuted, fontSize: 13, marginTop: 3 },
  confettiBar: { flexDirection: 'row', gap: 7, marginTop: spacing.md },
  confettiCoral: { height: 6, width: 39, backgroundColor: colors.coral, borderRadius: 6 },
  confettiMustard: { height: 6, width: 39, backgroundColor: colors.mustard, borderRadius: 6 },
  confettiCream: { height: 6, width: 39, backgroundColor: colors.cream, borderRadius: 6 },
  actions: { marginTop: 16, gap: 9 },
  serverPanel: { backgroundColor: colors.plum, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, marginTop: spacing.lg },
  serverTitle: { color: colors.cream, fontSize: 18 },
  serverHelp: { color: colors.paperMuted, fontSize: 12 },
  gameShelf: { marginTop: 20,paddingHorizontal:4 },
  gameShelfHeading: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  shelfTitle: { color: colors.plum, fontSize: 19 },
  shelfPill: { backgroundColor: colors.plum, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  shelfPillText: { color: colors.cream, fontSize: 11 },
  boxes: {flexDirection:'row-reverse',flexWrap:'wrap',gap:12},
  gameShelfTile: { flexBasis:'46%',flexGrow:1, minWidth:0,gap:5 },
  gameShelfDesc: { flexShrink:1,color: colors.plum, fontSize: 13, textAlign: 'center' },
  comingSoon: { color: colors.inkMuted, fontSize: 12, textAlign: 'center', marginTop: spacing.md },
  bottomActions: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, marginTop: spacing.xl },
  helpButton: { flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.sm },
  helpText: { color: colors.plum, fontSize: 13 },
});