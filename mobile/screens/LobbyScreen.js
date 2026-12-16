import {GameHelp} from '../components/GameHelp';
import {useLayoutChoice} from '../components/LayoutChoice';
import {OrientationChoice} from '../components/GameStage';
import React, { useEffect, useRef } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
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
import { colors, teamColor } from '../theme/colors';
import { radius, spacing } from '../theme/layout';
import { roomJoinUrl } from '../utils/deepLinks';
import { soundService } from '../services/sounds';

export function LobbyScreen({ navigation }) {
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
  const isWerewolf = gameState.selectedGameId === 'WEREWOLF';
  const selectedGame = (gameState.availableGames || []).find(game => game.id === gameState.selectedGameId);
  const serverNeedsUpdate = !['RACE','CODENAMES','WEREWOLF','DRAWING','MEN_WARAHA'].every(id => (gameState.availableGames || []).some(game => game.id === id));
  const redPlayers = gameState.players.filter(p => p.team === TEAM.RED);
  const bluePlayers = gameState.players.filter(p => p.team === TEAM.BLUE);
  const connectedCount = gameState.players.filter(p => p.connected).length;

  const toggleRole = player => actions.updatePlayer(player.id, player.team,
    player.role === ROLE.SPYMASTER ? ROLE.AGENT : ROLE.SPYMASTER);
  const moveTeam = player => actions.updatePlayer(player.id,
    player.team === TEAM.RED ? TEAM.BLUE : TEAM.RED, player.role);
  const confirm = (title, message, onConfirm) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) onConfirm();
    } else {
      Alert.alert(title, message, [
        { text: t('إلغاء', 'Cancel'), style: 'cancel' },
        { text: t('تأكيد', 'Confirm'), style: 'destructive', onPress: onConfirm },
      ]);
    }
  };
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
          {selectedGame&&<GameHelp id={selectedGame.id}/>}
        <View style={styles.hostPill}>
          <Ionicons name="star" size={14} color={colors.plum} />
          <ArabicText weight="bold" style={styles.hostPillText}>
            {t('المضيف: ', 'Host: ')}{host?.name || '...'}
          </ArabicText>
        </View>
      </View>

      {!selectedGame || showAll ? <>
      <View style={[styles.roomPanel,layout.compact&&{padding:12,gap:7}]}>
        {!layout.compact&&<View style={styles.roomHeading}>
          <ArabicText weight="extraBold" style={styles.roomHeadingText}>{t('بطاقة اللمّة', 'YOUR PARTY PASS')}</ArabicText>
          <ArabicText style={styles.roomInstructions}>{t('ابعث الرمز لأصحابك وخلي اللمّة تكبر!', 'Share your code and gather the gang!')}</ArabicText>
        </View>}
        <RoomCode code={gameState.roomId} onCopied={() => showNotice(t('نسخنا الرمز!', 'Room code copied!'), 'success')} />
        <View style={styles.qrWrap}>
          <QRCodeDisplay roomCode={gameState.roomId} compact />
          <View style={styles.inviteCopy}>
            <ArabicText weight="extraBold" style={styles.inviteTitle}>{t('جاهزين للّمة؟', 'INVITE YOUR FRIENDS')}</ArabicText>
            <ArabicText style={styles.inviteText}>{t('شارك الرابط أو خلّي صاحبك يمسح الرمز.', 'Share the link or scan this code.')}</ArabicText>
            <ArabicText style={styles.deepLink} numberOfLines={2}>{roomJoinUrl(gameState.roomId)}</ArabicText>
          </View>
        </View>
      </View>

      <View style={styles.sectionHead}>
        <ArabicText weight="extraBold" style={styles.sectionTitle}>{t('اللي قاعدين معنا', 'AT THE TABLE')}</ArabicText>
        <View style={styles.countTag}><ArabicText weight="bold" style={styles.countText}>{connectedCount} {t('من','of')} {gameState.maxPlayers}</ArabicText></View>
      </View>
      <View style={styles.roster}>
        {gameState.players.map(player => (
          <View key={player.id} style={[styles.rosterCard, !player.connected && styles.offline]}>
            <CharacterAvatar name={player.name} accent={teamColor(player.team)} size={47} />
            <ArabicText weight="bold" style={styles.rosterName} numberOfLines={1}>{player.name}</ArabicText>
            {player.isHost ? <Ionicons name="star" color={colors.coral} size={14} /> :
              isHost ? <Pressable accessibilityRole="button" accessibilityLabel={'إزالة '+player.name}
                onPress={()=>removePlayer(player)} style={styles.remove}>
                <Ionicons name="close-circle-outline" size={21} color={colors.cream} />
              </Pressable> : null}
          </View>
        ))}
      </View>

      <View style={styles.sectionHead}>
        <ArabicText weight="extraBold" style={styles.sectionTitle}>{t('شو بدنا نلعب؟', "WHAT'S ON THE TABLE?")}</ArabicText>
        <ArabicText style={styles.sectionHint}>{isHost ? t('إنت صاحب القرار', 'Host chooses') : t('المضيف بختار', 'Host picks')}</ArabicText>
      </View>
      {serverNeedsUpdate ? <View style={styles.readiness}><Ionicons name="warning-outline" size={22} color={colors.plum}/><ArabicText style={styles.readinessText}>{t('السيرفر المتصل قديم! لازم تحدّث وتشغّل الـ Node.js backend الجديد (مش بس الويب). ','This room needs a server update.')}</ArabicText></View> : null}
      </> : <RoomCode code={gameState.roomId} onCopied={() => showNotice('نسخنا الرمز', 'success')} />}
      <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:8}}>
      {(gameState.availableGames || []).filter(g => ['RACE','CODENAMES','WEREWOLF','MEN_WARAHA','DRAWING'].includes(g.id)
        && (!selectedGame || showAll || g.id===selectedGame.id)).map(game => {
        const shelf=!layout.compact&&(!selectedGame||showAll);
        const selected = game.id === gameState.selectedGameId;
        return (
          <Pressable key={game.id} accessibilityRole="button" accessibilityLabel={game.englishTitle || game.title}
            accessibilityState={{ selected, disabled: !isHost }}
            disabled={!isHost || busyAction === 'lobby:select-game'}
            onPress={async () => {if (selected) setShowAll(!showAll); else if ((await actions.selectGame(game.id)).ok) setShowAll(false);}}
            style={({ pressed }) => [styles.gameOption, {flexGrow:1,flexBasis:shelf?'46%':'100%',minWidth:0},
              shelf&&{flexDirection:'column',padding:0,gap:0,marginVertical:0,borderWidth:0,borderBottomWidth:0,backgroundColor:'transparent'}, selected && styles.gameSelected, pressed && styles.pressed]}>
            <GameLogo id={game.id} size={52} compact={!shelf} fluid={shelf} poster={shelf}/>
            <View style={[styles.gameCopy,shelf&&{display:'none'}]}>
              <ArabicText weight="extraBold" style={styles.gameTitle}>{t(game.title, game.englishTitle || game.title)}</ArabicText>
              {!shelf&&<ArabicText style={styles.gameDesc}>{t(game.description, game.englishDescription || 'The secret-word party challenge')}</ArabicText>}
              <ArabicText weight="medium" style={styles.gamePlayers}>{game.minPlayers}{t(' إلى ','–')}{game.maxPlayers} {t('لاعبين', 'players')}</ArabicText>
            </View>
            <View style={[styles.selectMark,shelf&&{position:'absolute',top:5,right:5,backgroundColor:colors.mustard,width:25,height:25}, selected && styles.selectMarkActive]}>
              <Ionicons name={selected ? 'checkmark' : 'add'} color={colors.plum} size={23} />
            </View>
          </Pressable>
        );
      })}
      </View>
      {selectedGame && !showAll && <OrientationChoice key={selectedGame.id} id={selectedGame.id}/>}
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
          size={20} color={colors.plum} />
        <ArabicText weight="bold" style={styles.readinessText}>
          {!selectedGame ? t('المضيف يختار اللعبة أولاً', 'Waiting for the host to choose a game')
            : gameState.canStart ? (isWerewolf
              ? t('يلا نبلّش! بعدها المضيف بختار بطاقات الجولة داخل اللعبة', 'Start to select the Scorpion Night cards inside the game')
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
  content: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  loading: { alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: colors.cream },
  pills: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.md },
  hostPill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: colors.plum, borderRadius: radius.pill,
    backgroundColor: colors.mustard, paddingHorizontal: 12, paddingVertical: 6 },
  hostPillText: { color: colors.plum, fontSize: 12 },
  roomPanel: { backgroundColor: colors.plum, borderWidth: 2.5, borderBottomWidth: 1, borderColor: colors.gold,
    borderRadius: 26, padding: spacing.lg, gap: spacing.md, overflow: 'hidden',
    shadowColor: colors.plum, shadowOffset: { width: 4, height: 5 }, shadowOpacity: 0.2, shadowRadius: 0 },
  roomHeading: { gap: 2 },
  roomHeadingText: { color: colors.cream, fontSize: 22 },
  roomInstructions: { color: colors.paperMuted, fontSize: 12 },
  qrWrap: { flexWrap:'wrap',flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.md },
  inviteCopy: { minWidth: 102, flex: 1, gap: 6 },
  inviteTitle: { color: colors.mustard, fontSize: 16 },
  inviteText: { color: colors.cream, fontSize: 12 },
  deepLink: { fontSize: 10, color: colors.paperMuted, writingDirection: 'ltr', textAlign: 'left' },
  sectionHead: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.md },
  sectionTitle: { color: colors.cream, fontSize: 22 },
  sectionHint: { color: colors.cream, fontSize: 11 },
  countTag: { backgroundColor: colors.mustard, borderRadius: radius.pill, borderColor: colors.plum, borderWidth: 1.5, paddingVertical: 3, paddingHorizontal: 11 },
  countText: { color: colors.plum, fontSize: 13 },
  roster: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: spacing.sm },
  rosterCard: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, flexBasis: '45%', flexGrow: 1, minWidth: 158,
    backgroundColor: colors.plum,borderWidth:1,borderColor:colors.gold, borderRadius: radius.md,
    padding: 6, shadowColor: colors.plum, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 0.14, shadowRadius: 0 },
  offline: { opacity: 0.5 },
  remove: { width:40,height:42,alignItems:"center",justifyContent:"center" },
  rosterName: { flex: 1, color: colors.cream, fontSize: 13 },
  gameOption: { marginVertical: 5, flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.md, borderWidth: 2.5,
    borderBottomWidth: 6, borderColor: colors.plum, borderRadius: radius.lg, backgroundColor: colors.cream, padding: spacing.md },
  gameSelected: { backgroundColor: colors.mustard },
  pressed: { transform: [{ translateY: 2 }] },
  gameCopy: { flex: 1, gap: 3 },
  gameTitle: { color: colors.plum, fontSize: 18 },
  gameDesc: { color: colors.plum, fontSize: 13 },
  gamePlayers: { color: colors.plum, fontSize: 12 },
  selectMark: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.cream, borderColor: colors.plum, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center' },
  selectMarkActive: { backgroundColor: colors.coral },
  teamHelp: { fontSize: 12, color: colors.cream, marginBottom: spacing.md },
  teams: { gap: spacing.md },
  readiness: { flexDirection: 'row-reverse', alignItems: 'center', gap: spacing.sm, backgroundColor: '#FFE0BD',
    borderWidth: 2, borderColor: colors.plum, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.xl, marginBottom: spacing.md },
  ready: { backgroundColor: colors.mustard },
  readinessText: { flex: 1, color: colors.plum, fontSize: 12 },
  waitingHost: { minHeight: 56, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    borderRadius: radius.md, backgroundColor: colors.plum, padding: spacing.md },
  waitingHostText: { color: colors.cream, textAlign: 'center', fontSize: 13 },
});