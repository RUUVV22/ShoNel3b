import {SoundKey} from '../components/Midnight';
import {BrandLogo} from '../components/BrandLogo';
import {soundService} from '../services/sounds';
import {useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {LayoutChoice,useLayoutChoice} from '../components/LayoutChoice';
import React, { useEffect, useState } from 'react';
import { ScrollView, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { ArabicText } from '../components/ArabicText';
import { PrimaryButton } from '../components/PrimaryButton';
import { ConnectionPill } from '../components/ConnectionPill';
import { FormField } from '../components/FormField';
import { InstallAppButton } from '../components/InstallAppButton';

import { library,GameLogo } from '../components/GameLogo';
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
  useEffect(()=>setServerDraft(serverUrl),[serverUrl]);
  const {width,height}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const availableWidth=width-insets.left-insets.right;
  const availableHeight=height-insets.top-insets.bottom;
  const horizontalPadding=width<440?10:width<820?16:24;
  const wide=width>height;
  const shelf=Math.min(1510,availableWidth-2*horizontalPadding,wide?availableHeight*1.72:620);
  const tile=wide?Math.max(132,(shelf-30)/4):shelf;
  const thumb=wide?Math.min(tile*1.42,Math.max(136,availableHeight-(session?250:190))):Math.min(195,tile*.39);
  const tiny=height<530&&wide;
  const [picked,setPicked]=useState(null);
  const continueGame = () => {
    if (!gameState) return;
    navigation.navigate(gameState.status === STATUS.LOBBY ? 'Lobby' : 'Game');
  };
  const Shelf=wide?ScrollView:View;
  const shelfProps=wide?{horizontal:true,nestedScrollEnabled:true,contentContainerStyle:{gap:10,paddingTop:5,flexDirection:'row'}}:{};
  const roomActions=<>
      {session&&<PrimaryButton style={{marginTop:10}} title={gameState?t('كمّل مع شِلّتك','Back to my room'):t('بنرجّع الغرفة...','Restoring room...')} icon="refresh-circle-outline" disabled={!gameState} onPress={continueGame}/>}
      <View style={{flexDirection:'row',alignSelf:'center',width:wide?'75%':'100%',gap:10,marginTop:tiny?10:14}}>
        <PrimaryButton style={{flex:1}} compact={tiny||width<380} accessibilityLabel={t('أنشئ غرفة للّمة','Create a party room')} title={t('أنشئ غرفة','Create room')} onPress={()=>navigation.navigate('CreateRoom',{gameId:picked})}/>
        <PrimaryButton style={{flex:1}} compact={tiny||width<380} accessibilityLabel={t('انضم للشِلّة','Join your friends')} title={t('انضم لغرفة','Join room')} variant="ghost" onPress={()=>navigation.navigate('JoinRoom')}/>
      </View>
  </>;
  return (
    <ScreenContainer contentStyle={[styles.content,{maxWidth:shelf+2*horizontalPadding,padding:0,paddingHorizontal:horizontalPadding,paddingTop:tiny?8:14,paddingBottom:18,justifyContent:'center'}]}>
      <View style={[styles.topBar,{marginBottom:tiny?8:18}]}>
        <View style={styles.topRight}>
          <BrandLogo size={width<360?38:tiny?46:wide?82:54}/>
          <View style={{marginHorizontal:7}}>
            <ArabicText weight="extraBold" dir={t('rtl','ltr')} style={{writingDirection:t('rtl','ltr'),fontSize:width<360?21:tiny?25:wide?48:29,color:colors.cream}}>{t('شو نلعب؟','Sho Nel3b?')}</ArabicText>
            <ArabicText weight="bold" style={{fontSize:tiny?13:wide?21:14,color:colors.cream,textAlign:'center'}}>{t('اختار لعبتك','Choose your game')}</ArabicText>
          </View>
        </View>
        <View style={styles.topRight}>
          <LayoutChoice layout={layout}/>
          <Pressable accessibilityRole="button" accessibilityLabel="Server settings" onPress={()=>{soundService.play('tap');setEditingServer(v=>!v);}} style={styles.settings}>
            <Ionicons name="settings-outline" size={21} color={colors.cream}/>
          </Pressable>
          <SoundKey size={38}/>
        </View>
      </View>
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

      {!wide&&roomActions}
      <Shelf {...shelfProps} testID="game-shelf"
        style={[{flexGrow:0,flexShrink:0},!wide&&{marginTop:16,gap:10,paddingTop:5}]}>
       {library.map(([id,ar,en])=><Pressable key={id} accessibilityRole="button" accessibilityLabel={t(ar,en)}
        accessibilityState={{selected:picked===id}} onPress={()=>{soundService.play('select');setPicked(prev=>prev===id?null:id);}}
        style={({pressed})=>({width:Math.floor(tile),opacity:pressed?.8:1,transform:[{translateY:picked===id?-5:0}]})}>
         <GameLogo fluid poster banner={!wide} id={id} font={wide?Math.min(40,Math.max(17,tile*.146)):Math.min(35,tile*.077)}
          style={{height:layout.compact?thumb*.73:thumb,aspectRatio:undefined,borderColor:picked===id?'#27ffea':'#e7bc78',borderWidth:picked===id?3:1.5,borderRadius:Math.min(26,tile*.1)}}/>
       </Pressable>)}
      </Shelf>
      {wide&&roomActions}
      <View style={[styles.bottomActions,{flexDirection:'row',flexWrap:'wrap',marginTop:13}]}>
        <ConnectionPill status={connectionStatus}/>
        <Pressable accessibilityRole="button" accessibilityLabel={language==='ar'?'English':'عربي'} onPress={()=>{soundService.play('tap');changeLanguage(language==='ar'?'en':'ar');}}><ArabicText weight="bold">{language==='ar'?'EN':'عربي'}</ArabicText></Pressable>
        {editingServer&&<InstallAppButton />}
      </View>
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  content: { maxWidth: 670, width: '100%', alignSelf: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  topRight: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  settings: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.plum, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.plum },
  serverPanel: { backgroundColor: colors.plum, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, marginTop: spacing.lg },
  serverTitle: { color: colors.cream, fontSize: 18 },
  serverHelp: { color: colors.paperMuted, fontSize: 12 },
  bottomActions: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, marginTop: spacing.xl },
  helpButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  helpText: { color: colors.cream, fontSize: 13 },
});