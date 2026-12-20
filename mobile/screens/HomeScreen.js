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
  const shelf=Math.min(1510,availableWidth-2*horizontalPadding,wide?availableHeight*2.55:620);
  const tile=wide?Math.max(130,Math.floor((shelf-60)/6)):shelf;
  const tiny=availableHeight<530&&wide;
  const keySize=width<365||availableHeight<355?34:40;
  const wing=keySize*2+8;
  const thumb=wide?Math.min(400,tile*1.45):Math.min(186,Math.max(110,shelf*.355));
  const [rail,setRail]=useState(0);
  const [picked,setPicked]=useState(null);
  const continueGame = () => {
    if (!gameState) return;
    navigation.navigate(gameState.status === STATUS.LOBBY ? 'Lobby' : 'Game');
  };
  const roomActions=<>
      {session&&<PrimaryButton compact={tiny} title={gameState?t('كمّل مع شِلّتك','Back to my room'):t('بنرجّع الغرفة...','Restoring room...')} icon="refresh-circle-outline" disabled={!gameState} onPress={continueGame}/>}
      <View style={{flexDirection:'row',alignSelf:'center',width:wide?'75%':'100%',gap:12}}>
        <PrimaryButton style={{flex:1}} compact={tiny||width<350} icon="add" accessibilityLabel={t('أنشئ غرفة للّمة','Create a party room')} title={t('أنشئ غرفة','Create room')} onPress={()=>navigation.navigate('CreateRoom',{gameId:picked})}/>
        <PrimaryButton style={{flex:1}} compact={tiny||width<350} accessibilityLabel={t('انضم للشِلّة','Join your friends')} title={t('انضم لغرفة','Join room')} variant="ghost" onPress={()=>navigation.navigate('JoinRoom')}/>
      </View>
  </>;
  return (
    <ButtonSound.Provider value="menuPress">
    <ScreenContainer scroll={false} contentStyle={[styles.content,{maxWidth:shelf+2*horizontalPadding,padding:0,paddingHorizontal:horizontalPadding,paddingTop:tiny?6:12,paddingBottom:tiny?4:10}]}>
      <View style={[styles.topBar,{direction:'ltr',marginBottom:tiny?8:14}]}>
        <View style={[styles.topRight,{width:wing}]}>
          <IconKey size={keySize} label={t('الإعدادات','Settings')} icon="options-outline" onPress={()=>open('settings')}/>
          <SoundKey size={keySize}/>
        </View>
        <ArabicText testID="party-title" weight="extraBold" dir={t('rtl','ltr')} numberOfLines={1} adjustsFontSizeToFit style={{flex:1,marginTop:10,textAlign:'center',writingDirection:t('rtl','ltr'),fontSize:Math.min(tiny?26:wide?46:32,(shelf-2*wing-10)/5.4),color:colors.cream}}>{t('شو نلعب؟','Sho Nel3b?')}</ArabicText>
        <View style={{width:wing,alignItems:'flex-end'}}>
          <IconKey size={keySize} label={t('صوّت للّمة','Party picks')} icon="star-outline" onPress={()=>open('vote')}/>
        </View>
      </View>
      {panel&&<Community picked={picked} mode={panel} close={()=>open(null)}/>}

      {!wide&&<View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:6}}>
        <ArabicText weight="bold">{t('اختار لعبتك','Choose your game')}</ArabicText>
        <ArabicText weight="bold" style={{color:colors.muted,fontSize:14}}>{t('٦ ألعاب','6 games')}</ArabicText>
      </View>}
      <View style={{flex:1,minHeight:0}} onLayout={e=>setRail(e.nativeEvent.layout.height)}>
      <ScrollView key={wide?'row':'column'} horizontal={wide} testID="game-shelf" style={{flex:1}}
        showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
        contentContainerStyle={{gap:12,paddingTop:6,paddingBottom:5,alignItems:'center',flexGrow:1,justifyContent:wide?'center':'flex-start'}}>
       {library.map(([id,ar,en],i)=><Pressable key={id} accessibilityRole="button" accessibilityLabel={t(ar,en)}
        accessibilityState={{selected:picked===id}} onPress={()=>{soundService.play('menuCard');setPicked(prev=>prev===id?null:id);}}
        style={({pressed})=>({width:tile,opacity:pressed?.8:1,transform:[{translateY:picked===id?-5:0}]})}>
         <GameLogo fluid poster shortLabel={wide&&tile<161} banner={!wide} id={id} font={wide?Math.min(40,Math.max(15,tile*.129)):Math.min(26,Math.max(16,tile*.068))}
          style={{height:wide?Math.min(thumb,Math.max(72,rail-12)):thumb,aspectRatio:undefined,borderColor:picked===id?'#6fe2d2':'#e1f4fd44',borderWidth:picked===id?3:2,borderRadius:23}}/>
       </Pressable>)}
      </ScrollView></View>
      <View testID="room-actions" style={{gap:8,marginTop:tiny?9:14}}>{roomActions}</View>
      <View style={[styles.bottomActions,{flexDirection:'row',flexWrap:'wrap',marginTop:tiny?3:8}]}>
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
