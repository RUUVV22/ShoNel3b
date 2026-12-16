import {GameHelp} from '../components/GameHelp';
import {SoundKey,IconKey,Divider,mid} from '../components/Midnight';
import {LayoutChoice} from '../components/LayoutChoice';
import {CharacterAvatar} from '../components/CharacterAvatar';
import {useLayoutChoice} from '../components/LayoutChoice';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Alert, Keyboard, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { GameHeader } from '../components/GameHeader';
import { GameLogo } from '../components/GameLogo';
import { TurnIndicator } from '../components/TurnIndicator';
import { CluePanel } from '../components/CluePanel';
import { CARD_SUSPENSE_MS, GameCard } from '../components/GameCard';
import { TurnTransitionOverlay } from '../components/TurnTransitionOverlay';
import { GameResultModal } from '../components/GameResultModal';
import { PrimaryButton } from '../components/PrimaryButton';
import { ArabicText } from '../components/ArabicText';
import { useGame } from '../context/GameContext';
import { ROLE, STATUS, TEAM, TEAM_LABEL } from '../constants/game';
import { soundService } from '../services/sounds';
import { colors, teamColor } from '../theme/colors';
import { radius, spacing } from '../theme/layout';

export function GameScreen({ navigation,viewport }) {
  const layout=useLayoutChoice('Game');
  const {
    actions,
    busyAction,
    gameState,
    muted,
    toggleMute,
  } = useGame();
  const {width,height}=viewport;
  const [editing,setEditing]=useState(false);
  const idleHeight=useRef(height);
  useEffect(()=>{if(!editing)idleHeight.current=height;},[height,editing]);
  const [keyboard,setKeyboard]=useState(false);
  useEffect(()=>{
    if(Platform.OS==='web') return;
    const show=Keyboard.addListener('keyboardDidShow',()=>setKeyboard(true));
    const hide=Keyboard.addListener('keyboardDidHide',()=>setKeyboard(false));
    return ()=>{show.remove();hide.remove();};
  },[]);
  const focused=editing && !gameState?.clue && (keyboard || height<300 || idleHeight.current-height>85 ||
    (Platform.OS==='web' && window.visualViewport && window.innerHeight-height>85));

  const [selectingCardId, setSelectingCardId] = useState(null);
  const pendingSelection = useRef(false);
  useEffect(() => () => { pendingSelection.current = false; }, []);
  const revealedIds = useRef(null);
  const previousClue = useRef(null);
  const previousStatus = useRef(null);

  const me = gameState?.players.find((player) => player.id === gameState.currentPlayerId);
  const isMyTurn = me?.team === gameState?.currentTeam;
  const isSpymaster = me?.role === ROLE.SPYMASTER;
  const canSelect = gameState?.status === STATUS.ACTIVE && isMyTurn && !isSpymaster && Boolean(gameState.clue);
  // React Native / web share this layout; size by available viewport, not user agent.
  const desktopLayout = width > height && width>=500;
  const boardWidth=Math.max(205,Math.floor(desktopLayout?Math.max(224,Math.min(width-Math.max(228,width*.34),(height-71)*1.32,1300)):Math.min(width-34,(height-191)*1.18)));
  const cardGap = width < 370 ? 4 : width < 650 ? 5 : width < 1024 ? 7 : 9;
  const cardWidth = (boardWidth - cardGap * 4) / 5;
  const playerRole = isSpymaster ? 'قائد الفريق — ترى هويات البطاقات' : 'لاعب — اختر كلمات فريقك';

  useEffect(() => {
    const cards = gameState?.board || [];
    const nextRevealed = new Set(cards.filter((card) => card.revealed).map((card) => card.id));
    if (revealedIds.current) {
      const revealedCard = cards.find((card) => card.revealed && !revealedIds.current.has(card.id));
      if (revealedCard) {
        const revealer = gameState.players.find((player) => player.id === revealedCard.revealedBy);
        const effect = revealedCard.type === 'ASSASSIN'
          ? 'assassin'
          : revealedCard.type === revealer?.team
            ? 'correct'
            : 'wrong';
        soundService.play(effect);
      }
    }
    revealedIds.current = nextRevealed;
  }, [gameState?.board, gameState?.players]);

  useEffect(() => {
    const clueKey = gameState?.clue ? `${gameState.clue.team}:${gameState.clue.word}:${gameState.clue.count}` : null;
    if (clueKey && clueKey !== previousClue.current) soundService.play('clue');
    previousClue.current = clueKey;
  }, [gameState?.clue]);

  useEffect(() => {
    if (gameState?.status === STATUS.FINISHED && previousStatus.current === STATUS.ACTIVE && me) {
      soundService.play(gameState.winner === me.team ? 'victory' : 'defeat');
    }
    previousStatus.current = gameState?.status;
  }, [gameState?.status, gameState?.winner, me]);

  const teams = useMemo(() => [TEAM.RED, TEAM.BLUE], []);
  if (!gameState || !me) {
    return <ScreenContainer scroll={false} contentStyle={styles.center}><ArabicText style={styles.muted}>جارٍ تحميل الجولة…</ArabicText></ScreenContainer>;
  }

  const handleSelect = async (cardId) => {
    if (selectingCardId || pendingSelection.current) return;
    pendingSelection.current = true;
    setSelectingCardId(cardId);
    soundService.play('select');
    await new Promise((resolve) => setTimeout(resolve, CARD_SUSPENSE_MS));
    if (!pendingSelection.current) return;
    await actions.selectCard(cardId);
    pendingSelection.current = false;
    setSelectingCardId(null);
  };

  const redistribute = () => {
    const message = 'تنهي الجولة وترجّع الكل لتوزيع الفرق بنفس الغرفة؟';
    if (Platform.OS === 'web') {
      if (window.confirm(message)) actions.returnToLobby();
    } else Alert.alert('توزيع الفرق', message, [
      {text:'إلغاء', style:'cancel'}, {text:'تأكيد', onPress: actions.returnToLobby},
    ]);
  };

  const scores=<View style={[styles.scoreRow,{marginBottom:3}]}>
   {teams.map(team=><View key={team} style={{flex:1,alignItems:'center',gap:4}}>
     <CharacterAvatar size={desktopLayout?Math.min(97,height*.13):46} accent={teamColor(team)} index={team==='RED'?2:1}/>
     <View style={[styles.score,{alignSelf:'stretch',flex:undefined,backgroundColor:team==='RED'?'#a33820':'#165790',borderColor:teamColor(team),borderWidth:1,borderBottomWidth:1}]}>
      <ArabicText weight="bold" adjustsFontSizeToFit numberOfLines={2} style={[styles.scoreName,{textAlign:'center',lineHeight:17}]}>{TEAM_LABEL[team]}</ArabicText>
      <ArabicText weight="extraBold" style={styles.scoreNumber}>{gameState.remainingCards[team]}</ArabicText>
     </View>
   </View>)}
  </View>;
  const turn = <View style={styles.turnSection}><TurnIndicator team={gameState.currentTeam} isMyTurn={isMyTurn} /></View>;
  const board = (
    <View style={{display:focused?'none':'flex',width:boardWidth+16,padding:8,alignSelf:'center'}}>
      <View style={[styles.board, { width: boardWidth, gap: cardGap }]}>
        {gameState.board.map((card,index) => (
          <GameCard
            key={gameState.round+'-'+card.id}
            slot={index} gap={cardGap} deal={!gameState.board.some(c=>c.revealed)&&!layout.compact}
            card={card}
            width={cardWidth}
            selecting={selectingCardId === card.id}
            disabled={!canSelect || Boolean(selectingCardId) || busyAction === 'game:select-card'}
            onPress={handleSelect}
          />
        ))}
      </View>
    </View>
  );
  const clueControls = (
    <>
      <CluePanel onEditing={setEditing} compact={focused}
        clue={gameState.clue}
        clueHistory={gameState.clueHistory}
        showHistory
        team={gameState.currentTeam}
        canGiveClue={gameState.status === STATUS.ACTIVE && isMyTurn && isSpymaster && !gameState.clue}
        waitingForClue={isMyTurn}
        loading={busyAction === 'game:give-clue'}
        onGiveClue={actions.giveClue}
        scopeKey={`${gameState.roomId}:${gameState.round}:${gameState.currentTeam}:${gameState.clueHistory?.length || 0}`}
      />
      {canSelect ? (
        <View style={styles.agentActions}>
          <ArabicText style={styles.guesses}>المحاولات المتاحة: {gameState.guessesRemaining}</ArabicText>
          <PrimaryButton compact title="إنهاء الدور" icon="stop-circle-outline" loading={busyAction === 'game:end-turn'} disabled={Boolean(selectingCardId)} onPress={actions.endTurn} />
        </View>
      ) : null}
    </>
  );

  const controls=<ScrollView style={[mid.panel,{backgroundColor:'#081326f5',padding:0,flex:1,maxWidth:focused?540:desktopLayout?Math.max(215,width*.31):undefined,alignSelf:focused?'center':'stretch',width:focused?'100%':undefined}]} contentContainerStyle={{padding:8,gap:5,paddingBottom:focused?6:36,flexGrow:1,justifyContent:'space-evenly'}} keyboardShouldPersistTaps="handled">
      {!focused&&<>
      <ArabicText weight="extraBold" style={[mid.title,{fontSize:desktopLayout?Math.min(41,width*.039):24}]}>كود نيمز</ArabicText>
      <ArabicText style={{textAlign:'center',fontSize:12}}>{playerRole}</ArabicText>
      <Divider/>
      {layout.compact?turn:scores}{layout.compact?scores:turn}</>}
      {clueControls}
      {!focused&&me.isHost&&<PrimaryButton compact variant="ghost" title="إعادة توزيع الفرق" icon="people-outline" onPress={redistribute} disabled={Boolean(busyAction||selectingCardId)}/>}
  </ScrollView>;
  return (
    <View style={{flex:1,padding:7}}>
      <View style={{display:focused?'none':'flex',flexDirection:'row',gap:7,alignItems:'center',paddingBottom:6}}>
       <IconKey size={38} label="العودة" icon="arrow-forward" onPress={navigation.goBack}/>
       <LayoutChoice layout={layout}/>
       <View style={{flex:1}}/><GameHelp id="CODENAMES"/><SoundKey size={38}/>
      </View>
      <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:6,flexDirection:desktopLayout&&!focused?(layout.compact?'row':'row-reverse'):'column'}}>
       {board}{controls}
      </View>
      <TurnTransitionOverlay team={gameState.currentTeam}/>
      <GameResultModal
        visible={gameState.status === STATUS.FINISHED}
        winner={gameState.winner}
        reason={gameState.resultReason}
        myTeam={me.team}
        isHost={me.isHost}
        loading={busyAction === 'game:return-lobby'}
        onBack={navigation.goBack}
        onLobby={actions.returnToLobby}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { width: '100%', minWidth: 0, paddingHorizontal: spacing.md, paddingBottom: spacing.xxl },
  wideScreen: { maxWidth: 1500, alignSelf: 'center' },
  desktopColumns: { flexDirection: 'row-reverse', alignItems: 'flex-start', justifyContent: 'center', gap: spacing.xl },
  sidebar: { width: 315, flexShrink: 0, gap: spacing.sm },
  logo: { marginVertical: spacing.sm },
  turnSection: { marginBottom: 6 },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { color: colors.plum },
  tabletop: { alignSelf: 'center', backgroundColor: '#481d31', borderColor: colors.plum,
    borderWidth: 2, borderBottomWidth: 6, borderRadius: radius.lg, padding: 6, marginBottom: 0,
    shadowColor: colors.plum, shadowOffset: { width: 3, height: 4 }, shadowOpacity: 0.22, shadowRadius: 0 },
  scoreRow: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  score: { flex: 1, minHeight: 43, flexDirection: 'row-reverse', alignItems: 'center', gap: 5, paddingHorizontal: spacing.sm,
    borderWidth: 2, borderBottomWidth: 5, borderRadius: radius.sm, backgroundColor: colors.plum },
  scoreDot: { width: 7, height: 22, borderRadius: 4 },
  scoreName: { flex: 1, fontSize: 13 },
  scoreNumber: { fontSize: 18, textAlign: 'center' },
  board: { alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', marginVertical: spacing.xs },
  agentActions: { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.lg },
  guesses: { color: colors.cream, fontSize: 12 },
});
