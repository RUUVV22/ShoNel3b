import {SoundKey,IconKey} from '../components/Midnight';
import {soundService} from '../services/sounds';
import {useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import React, { useState } from 'react';
import { ScrollView, Pressable, StyleSheet, View } from 'react-native';

import { ScreenContainer } from '../components/ScreenContainer';
import { ArabicText } from '../components/ArabicText';
import { ButtonSound, PrimaryButton } from '../components/PrimaryButton';
import { ConnectionPill } from '../components/ConnectionPill';
import {Community} from '../components/Community';


import { library,GameLogo } from '../components/GameLogo';
import { useGame } from '../context/GameContext';
import { useLanguage } from '../context/LanguageContext';
import { STATUS } from '../constants/game';
import { colors } from '../theme/colors';
import { spacing } from '../theme/layout';

export function HomeScreen({ navigation }) {

  const { connectionStatus, session, gameState } = useGame();
  const { language, changeLanguage, t } = useLanguage();
  const [panel,open]=useState(null);
  const {width,height}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const availableWidth=width-insets.left-insets.right;
  const availableHeight=height-insets.top-insets.bottom;
  const horizontalPadding=width<360?12:width<440?16:width<820?16:24;
  const wide=width>height;
  const shelf=Math.min(1510,availableWidth-2*horizontalPadding,wide?availableHeight*1.72:620);
  const tile=wide?Math.max(116,Math.floor((shelf-40)/5)):Math.floor((shelf-10)/2);
  const actionGap=wide?Math.max(16,Math.min(28,Math.round(availableHeight*.04))):0;
  const thumb=wide?Math.min(tile*1.42,Math.max(136,availableHeight-(session?250:190)-actionGap)):Math.min(255,tile*1.08);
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
      <View style={{flexDirection:'row',alignSelf:'center',width:wide?'75%':'100%',gap:10,marginTop:tiny?10:2}}>
        <PrimaryButton style={{flex:1}} compact={tiny||width<350} icon="add" accessibilityLabel={t('أنشئ غرفة للّمة','Create a party room')} title={t('أنشئ غرفة','Create room')} onPress={()=>navigation.navigate('CreateRoom',{gameId:picked})}/>
        <PrimaryButton style={{flex:1}} compact={tiny||width<350} accessibilityLabel={t('انضم للشِلّة','Join your friends')} title={t('انضم لغرفة','Join room')} variant="ghost" onPress={()=>navigation.navigate('JoinRoom')}/>
      </View>
  </>;
  return (
    <ButtonSound.Provider value="menuPress">
    <ScreenContainer edgeScroll contentStyle={[styles.content,{maxWidth:shelf+2*horizontalPadding,padding:0,paddingHorizontal:horizontalPadding,paddingTop:tiny?8:14,paddingBottom:18,justifyContent:wide?'center':'flex-start'}]}>
      <View style={[styles.topBar,{marginBottom:tiny?8:11}]}>
        <View>
            <ArabicText weight="extraBold" dir={t('rtl','ltr')} style={{writingDirection:t('rtl','ltr'),fontSize:width<360?21:tiny?25:wide?48:29,color:colors.cream}}>{t('شو نلعب؟','Sho Nel3b?')}</ArabicText>

        </View>
        <View style={styles.topRight}>
          <SoundKey size={width<360?36:42}/>
          <IconKey size={width<360?36:42} label={t('صوّت للّمة','Party picks')} icon="star-outline" onPress={()=>open('vote')}/>
          <IconKey size={width<360?36:42} label={t('الإعدادات','Settings')} icon="options-outline" onPress={()=>open('settings')}/>
        </View>
      </View>
      {panel&&<Community picked={picked} mode={panel} close={()=>open(null)}/>}
      {!wide&&roomActions}
      {!wide&&<View style={{flexDirection:'row',justifyContent:'space-between',marginTop:10}}>
        <ArabicText weight="bold">{t('اختار لعبتك','Choose your game')}</ArabicText>
        <ArabicText weight="bold" style={{color:colors.muted,fontSize:14}}>{t('٥ ألعاب','5 games')}</ArabicText>
      </View>}
      <Shelf {...shelfProps} testID="game-shelf"
        style={[{flexGrow:0,flexShrink:0},!wide&&{marginTop:11,gap:10,flexDirection:'row',flexWrap:'wrap'}]}>
       {library.map(([id,ar,en],i)=><Pressable key={id} accessibilityRole="button" accessibilityLabel={t(ar,en)}
        accessibilityState={{selected:picked===id}} onPress={()=>{soundService.play('menuCard');setPicked(prev=>prev===id?null:id);}}
        style={({pressed})=>({width:!wide&&!i?shelf:Math.floor(tile),opacity:pressed?.8:1,transform:[{translateY:picked===id?-5:0}]})}>
         <GameLogo fluid poster shortLabel={(wide||i!==0)&&tile<161} banner={!wide&&!i} id={id} font={wide?Math.min(40,Math.max(15,tile*.129)):Math.min(26,Math.max(16,tile*(i?.113:.125)))}
          style={{height:!wide&&!i?Math.min(180,shelf*.33):thumb,aspectRatio:undefined,borderColor:picked===id?'#6fe2d2':'#e1f4fd44',borderWidth:picked===id?3:2,borderRadius:23}}/>
       </Pressable>)}
      </Shelf>
      {wide&&<View testID="room-actions" style={{marginTop:actionGap}}>{roomActions}</View>}
      <View style={[styles.bottomActions,{flexDirection:'row',flexWrap:'wrap',marginTop:13}]}>
        <ConnectionPill status={connectionStatus}/>
        <Pressable accessibilityRole="button" accessibilityLabel={language==='ar'?'English':'عربي'} onPress={()=>{soundService.play('menuPress');changeLanguage(language==='ar'?'en':'ar');}}><ArabicText weight="bold">{language==='ar'?'EN':'عربي'}</ArabicText></Pressable>

      </View>
    </ScreenContainer>
    </ButtonSound.Provider>
  );
}
const styles = StyleSheet.create({
  content: { maxWidth: 670, width: '100%', alignSelf: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  topRight: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  bottomActions: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, marginTop: spacing.xl },
});
