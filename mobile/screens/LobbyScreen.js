import {PartySheet,ConfirmSheet} from '../components/PartySheet';
import {surface} from '../theme/party';
import {ScrollView} from 'react-native';
import {GameHelp} from '../components/GameHelp';
import {useLayoutChoice} from '../components/LayoutChoice';
import {useWindowDimensions} from 'react-native';
import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { GameHeader } from '../components/GameHeader';
import { RoomCode } from '../components/RoomCode';
import { QRCodeDisplay } from '../components/QRCodeDisplay';
import { TeamPanel } from '../components/TeamPanel';
import { PrimaryButton } from '../components/PrimaryButton';
import { ArabicText } from '../components/ArabicText';
import { ConnectionPill } from '../components/ConnectionPill';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { GameLogo } from '../components/GameLogo';
import { MysteryLobbyPicker } from '../components/MysteryLobbyPicker';
import { useGame } from '../context/GameContext';
import { useLanguage } from '../context/LanguageContext';
import { ROLE, STATUS, TEAM } from '../constants/game';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/layout';
import { roomJoinUrl } from '../utils/deepLinks';
import { soundService } from '../services/sounds';

export function LobbyScreen({ navigation }) {
  const [invite,setInvite]=React.useState(false);
  const [prompt,setPrompt]=React.useState(null);
  const {width,height}=useWindowDimensions();
  const portrait=height>=width;
  const layout=useLayoutChoice('Lobby');
  const { actions, busyAction, connectionStatus, gameState, session, showNotice } = useGame();
  const { t } = useLanguage();
  const [showAll, setShowAll] = React.useState(false);
  const scrollRef = useRef(null);
  useEffect(() => {
    if (!showAll && gameState?.selectedGameId) {
      const frame = requestAnimationFrame(() => scrollRef.current?.scrollTo({y:0, animated:false}));
      return () => cancelAnimationFrame(frame);
    }
  }, [gameState?.selectedGameId, showAll]);
  const previousPlayerCount = useRef(null);

  useEffect(() => {
    if (!session) navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    else if (gameState?.status === STATUS.ACTIVE || gameState?.status === STATUS.FINISHED) navigation.replace('Game');
  }, [gameState?.status, navigation, session]);

  useEffect(() => {
    const n = gameState?.players?.length;
    if (Number.isInteger(n) && Number.isInteger(previousPlayerCount.current) && n !== previousPlayerCount.current) {
      soundService.play(n > previousPlayerCount.current ? 'join' : 'leave');
    }
    if (Number.isInteger(n)) previousPlayerCount.current = n;
  }, [gameState?.players?.length]);

  if (!gameState) return (
    <ScreenContainer scroll={false} contentStyle={styles.loading}>
      <ArabicText style={styles.loadingText}>{t('بنرجّع لمّتك...', 'Restoring your room...')}</ArabicText>
    </ScreenContainer>
  );

  const me = gameState.players.find(player => player.id === gameState.currentPlayerId);
  const host = gameState.players.find(player => player.id === gameState.hostId);
  const isHost = Boolean(me?.isHost);
  const isCodenames = gameState.selectedGameId === 'CODENAMES';
  const isWerewolf = ['WEREWOLF','MAFIA'].includes(gameState.selectedGameId);
  const selectedGame = (gameState.availableGames || []).find(game => game.id === gameState.selectedGameId);
  const serverNeedsUpdate = !['MAFIA','RACE','CODENAMES','WEREWOLF','DRAWING','MEN_WARAHA'].every(id => (gameState.availableGames || []).some(game => game.id === id));
  const redPlayers = gameState.players.filter(p => p.team === TEAM.RED);
  const bluePlayers = gameState.players.filter(p => p.team === TEAM.BLUE);
  const connectedCount = gameState.players.filter(p => p.connected).length;

  const toggleRole = player => actions.updatePlayer(player.id, player.team,
    player.role === ROLE.SPYMASTER ? ROLE.AGENT : ROLE.SPYMASTER);
  const moveTeam = player => actions.updatePlayer(player.id,
    player.team === TEAM.RED ? TEAM.BLUE : TEAM.RED, player.role);
  const confirm = (title,message,accept)=>setPrompt({title,message,accept,danger:true});
  const removePlayer = player => confirm('إزالة لاعب', 'إزالة ' + player.name + ' من اللمّة؟',
    () => actions.removePlayer(player.id));
  const leave = () => confirm('مغادرة الغرفة', 'متأكد إنك بدك تترك اللمّة؟', async () => {
    await actions.leaveRoom();
  });
  const playerListProps = {
    editable: isHost, currentPlayerId: me?.id, onToggleRole: toggleRole, onMoveTeam: moveTeam, onRemove: removePlayer,
  };

  return (
    <ScreenContainer scrollRef={scrollRef} contentStyle={styles.content}>
      <GameHeader layout={layout} title={t('غرفة الشِلّة', 'THE GAME ROOM')} subtitle={t('الكل هون.. شو نلعب؟', "Everyone's here. What's next?")} onBack={navigation.goBack} rightIcon="exit-outline" rightLabel="مغادرة الغرفة" onRightPress={leave} />
      <View style={styles.pills}>
        <ConnectionPill status={connectionStatus} />
        <View style={{flexDirection:'row',alignItems:'center',gap:8,flexShrink:1}}>
          {selectedGame&&<GameHelp size={36} id={selectedGame.id}/>}
        <View style={[styles.hostPill,{flexShrink:1}]}>
          <Ionicons name="star" size={14} color={colors.blueSoft} />
          <ArabicText weight="bold" numberOfLines={1} style={[styles.hostPillText,{flexShrink:1}]}>
            {t('المضيف: ', 'Host: ')}{host?.name || '...'}
          </ArabicText>
        </View></View>
      </View>

      <ConfirmSheet prompt={prompt} close={()=>setPrompt(null)}/>
      {invite&&<PartySheet title={t('اعزم أصحابك','Invite friends')} close={()=>setInvite(false)}>
        <View style={{alignItems:'center'}}><QRCodeDisplay roomCode={gameState.roomId} compact/></View>
        <RoomCode code={gameState.roomId} onCopied={()=>showNotice(t('نسخنا الرمز!','Code copied!'),'success')}/>
        <ArabicText selectable style={{textAlign:'center',writingDirection:'ltr'}}>{roomJoinUrl(gameState.roomId)}</ArabicText>
        <PrimaryButton title={t('رجوع للغرفة','Back to room')} onPress={()=>setInvite(false)}/>
      </PartySheet>}
      <View style={[surface,{padding:13,gap:10,marginBottom:14}]}>
       <RoomCode code={gameState.roomId} onCopied={()=>showNotice(t('نسخنا الرمز!','Code copied!'),'success')}/>
       <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{gap:5,paddingVertical:4}}>
        {gameState.players.map(player=><View key={player.id} style={[{alignItems:'center',width:50,gap:4},!player.connected&&styles.offline]}>
         <CharacterAvatar name={player.name} index={player.avatar} size={43}/>
         <ArabicText weight="bold" style={{fontSize:13}} numberOfLines={1}>{player.name}</ArabicText>
         {isHost&&!player.isHost&&<Pressable accessibilityRole="button" accessibilityLabel={'إزالة '+player.name} hitSlop={5} onPress={()=>removePlayer(player)} style={{position:'absolute',top:0,left:0,backgroundColor:colors.ink,borderRadius:12}}>
          <Ionicons name="close-circle-outline" color={colors.cream} size={19}/>
         </Pressable>}
        </View>)}
       </ScrollView>
       <PrimaryButton compact variant="ghost" icon="qr-code-outline" title={t('اعزم أصحابك','Invite friends')+' · '+connectedCount+'/'+gameState.maxPlayers} onPress={()=>setInvite(true)}/>
      </View>
      {(!selectedGame || showAll)&&<>
      <View style={styles.sectionHead}>
        <ArabicText weight="extraBold" style={styles.sectionTitle}>{t('شو بدنا نلعب؟', "WHAT'S ON THE TABLE?")}</ArabicText>
        <ArabicText style={styles.sectionHint}>{isHost ? t('إنت صاحب القرار', 'Host chooses') : t('المضيف بختار', 'Host picks')}</ArabicText>
      </View>
      {serverNeedsUpdate ? <View style={styles.readiness}><Ionicons name="warning-outline" size={22} color={colors.plum}/><ArabicText style={styles.readinessText}>{t('السيرفر المتصل قديم! لازم تحدّث وتشغّل الـ Node.js backend الجديد (مش بس الويب). ','This room needs a server update.')}</ArabicText></View> : null}
      </>}
      <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:8}}>
      {(gameState.availableGames || []).filter(g => ['MAFIA','RACE','CODENAMES','WEREWOLF','MEN_WARAHA','DRAWING'].includes(g.id)
        && (!selectedGame || showAll || g.id===selectedGame.id)).map(game => {

        const selected = game.id === gameState.selectedGameId;
        return (
          <Pressable key={game.id} accessibilityRole="button" accessibilityLabel={game.englishTitle || game.title}
            accessibilityState={{ selected, disabled: !isHost }}
            disabled={!isHost || busyAction === 'lobby:select-game'}
            onPress={async () => {if (selected) setShowAll(!showAll); else if ((await actions.selectGame(game.id)).ok) setShowAll(false);}}
            style={({ pressed }) => [styles.gameOption, {flexGrow:1,flexBasis:!portrait&&(!selectedGame||showAll)?'46%':'100%',minWidth:0},
              {flexDirection:'column',padding:0,gap:0,marginVertical:0,borderWidth:0,borderBottomWidth:0,backgroundColor:'transparent'}, selected && styles.gameSelected, pressed && styles.pressed]}>
            <GameLogo id={game.id} size={52} fluid poster banner={portrait} shortLabel={!portrait&&(!selectedGame||showAll)} style={{aspectRatio:undefined,height:portrait?Math.min(160,Math.max(112,width*.34)):!selectedGame||showAll?176:154,borderColor:selected?'#6fe2d2':colors.line}}/>
            <View style={[styles.selectMark,{position:'absolute',top:5,right:5,backgroundColor:colors.blue,width:25,height:25}, selected && styles.selectMarkActive]}>
              <Ionicons name={selected ? 'checkmark' : 'add'} color={colors.plum} size={23} />
            </View>
          </Pressable>
        );
      })}
      </View>

      {selectedGame && <PrimaryButton compact variant="ghost" icon={showAll?'chevron-up':'chevron-down'}
        title={showAll?t('العودة للتحضير','Back to setup'):t('الدعوة واللاعبون والألعاب','Invites, players & games')}
        onPress={() => setShowAll(!showAll)} />}

      {!showAll && gameState.selectedGameId === 'MEN_WARAHA' ?
        <MysteryLobbyPicker players={gameState.players} viewerId={me?.id}
          busy={busyAction==='lobby:mystery-character'} onSelect={actions.selectMysteryCharacter} /> : null}
      {!showAll&&gameState.selectedGameId==='RACE'&&<View style={{gap:8}}>
        {[[TEAM.RED,'البرتقالي','Orange'],[TEAM.BLUE,'الأزرق','Blue']].map(([team,ar,en])=>
          <PrimaryButton key={team} compact variant={me?.team===team?'gold':'ghost'}
            title={t(ar,en)+' • '+gameState.players.filter(p=>p.connected&&p.team===team).map(p=>p.name).join('، ')}
            onPress={()=>actions.chooseTeam(team)} disabled={!!busyAction}/>)}
        <ArabicText style={{textAlign:'center'}}>{t('اضغط على فريق للانضمام إليه','Tap a team to join')}</ArabicText>
      </View>}
      {!showAll && isCodenames ? (
        <>
          <View style={styles.sectionHead}>
            <ArabicText weight="extraBold" style={styles.sectionTitle}>{t('وزّعوا الفرق!', 'CHOOSE YOUR TEAM')}</ArabicText>
          </View>
          <ArabicText style={styles.teamHelp}>{t('اختار فريقك. المضيف بقدر يغيّر الأدوار وينقل اللاعبين.', 'Join a team. The host can manage roles and players.')}</ArabicText>
          <View style={styles.teams}>
            <TeamPanel compact={layout.compact} team={TEAM.RED} players={redPlayers}
              selected={me?.team === TEAM.RED} joining={busyAction === 'lobby:choose-team'}
              onJoin={() => actions.chooseTeam(TEAM.RED)} {...playerListProps} />
            <TeamPanel compact={layout.compact} team={TEAM.BLUE} players={bluePlayers}
              selected={me?.team === TEAM.BLUE} joining={busyAction === 'lobby:choose-team'}
              onJoin={() => actions.chooseTeam(TEAM.BLUE)} {...playerListProps} />
          </View>
        </>
      ) : null}

      {!showAll && <>
      <View style={[styles.readiness, gameState.canStart && styles.ready]}>
        <Ionicons name={gameState.canStart ? 'checkmark-circle' : 'information-circle'}
          size={20} color={colors.blueSoft} />
        <ArabicText weight="bold" style={styles.readinessText}>
          {!selectedGame ? t('المضيف يختار اللعبة أولاً', 'Waiting for the host to choose a game')
            : gameState.canStart ? (isWerewolf
              ? t('يلا نبلّش! بعدها المضيف بختار بطاقات الجولة داخل اللعبة', 'Start to select the role cards inside the game')
              : t('جاهزين! يلا نبلّش الجولة', "Everyone's ready to play!"))
              : isCodenames ? t('كود نيمز تحتاج ٤: قائد ولاعب في كل فريق', 'Codenames needs 4 players: a spymaster and agent on each team') : t('بانتظار العدد المطلوب من اللاعبين','Waiting for enough players')}
        </ArabicText>
      </View>
      {isHost ? (
        <PrimaryButton title={selectedGame ? t('يلا نلعب!', 'START GAME!') : t('اختار لعبة أولاً', 'CHOOSE A GAME')}
          icon="play" variant="red" disabled={!gameState.canStart}
          loading={busyAction === 'game:start'} onPress={actions.startGame} />
      ) : (
        <View style={styles.waitingHost}>
          <Ionicons name="hourglass-outline" size={18} color={colors.cream} />
          <ArabicText weight="bold" style={styles.waitingHostText}>
            {t('بنستنى المضيف يبلّش اللعبة...', 'Waiting for the host to start...')}
          </ArabicText>
        </View>
      )}
      </>}
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 720, alignSelf: 'center',gap:10 },
  loading: { alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: colors.cream },
  pills: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.md },
  hostPill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: colors.plum, borderRadius: radius.pill,
    backgroundColor: colors.panel, paddingHorizontal: 12, paddingVertical: 6 },
  hostPillText: { color: colors.cream, fontSize: 12 },
  sectionHead: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.md },
  sectionTitle: { color: colors.cream, fontSize: 22 },
  sectionHint: { color: colors.cream, fontSize: 11 },
  offline: { opacity: 0.5 },
  gameOption: { marginVertical: 5, flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.md, borderWidth: 2.5,
    borderBottomWidth: 6, borderColor: colors.plum, borderRadius: radius.lg, backgroundColor: colors.cream, padding: spacing.md },
  gameSelected: { backgroundColor: 'transparent' },
  pressed: { transform: [{ translateY: 2 }] },
  selectMark: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.cream, borderColor: colors.plum, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center' },
  selectMarkActive: { backgroundColor: colors.coral },
  teamHelp: { fontSize: 12, color: colors.cream, marginBottom: spacing.md },
  teams: { gap: spacing.md },
  readiness: { flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.panel,
    borderWidth: 2, borderColor: colors.plum, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.xl, marginBottom: spacing.md },
  ready: { backgroundColor:'#19bdae22',borderColor:'#19bdae66' },
  readinessText: { flex: 1, color: colors.cream, fontSize: 15 },
  waitingHost: { minHeight: 56, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    borderRadius: radius.md, backgroundColor: colors.plum, padding: spacing.md },
  waitingHostText: { color: colors.cream, textAlign: 'center', fontSize: 13 },
});