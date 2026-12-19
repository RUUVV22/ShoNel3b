import {ConfirmSheet} from '../components/PartySheet';
import {usePreferences} from '../services/partyPreferences';
import {GameHelp} from '../components/GameHelp';
import {CharacterAvatar} from '../components/CharacterAvatar';

import {PrimaryButton} from '../components/PrimaryButton';
import {Chair,Deal} from '../components/ScorpionTable';
import {useLayoutChoice} from '../components/LayoutChoice';
import React,{useEffect,useRef,useState} from 'react';
import {Animated,Alert,Image,Platform,Pressable,ScrollView,StyleSheet,View} from 'react-native';


import {Ionicons} from '@expo/vector-icons';
import {ArabicText} from '../components/ArabicText';
import {useGame} from '../context/GameContext';
import {Tabletop} from '../components/Tabletop';
import {getScorpionRole} from '../constants/scorpionAssets';
import {ScorpionPokerCard} from '../components/ScorpionPokerCard';
import {ScorpionAudioLayer} from '../components/ScorpionAudioLayer';
import {WerewolfRoleSetup} from '../components/WerewolfRoleSetup';
import {SCORPION_CARD_HEIGHT_PER_WIDTH} from '../constants/scorpionCards';
import {playScorpionSfx,stopScorpionSfx} from '../services/scorpionSfxPlayer';
import {SCORPION_AUDIO_MODES,SCORPION_NARRATION} from '../constants/scorpionNarration';
import SCORPION_CUE_DURATIONS from '../../server/src/games/scorpionCueDurations.json';
import {playScorpionCue,stopAllScorpionNarration,unlockScorpionNarration} from '../services/scorpionAudio';

import {colors} from '../theme/colors';

const EMPTY_SELECTION=Object.freeze({type:null,ids:[]});
const NIGHT_LABELS={MIMIC:'المقلّد',COPIED_HELPER:'معلومات المساعد',SCORPIONS:'العقارب',
 MINION:'المساعد',MASON:'الصحاب',SEER:'العرّافة',ROBBER:'الحرامي',TROUBLEMAKER:'القلّاب',
 DRUNK:'السكران',INSOMNIAC:'السهران',COPIED_NIGHT_GIRL:'السهران المقلّد'};
const WINNER_LABELS={VILLAGE:'أهل الحارة فازوا!',SCORPIONS:'العقارب فازوا!',
 TANNER:'كبش الفدا فاز وحده!',TANNER_AND_VILLAGE:'أهل الحارة وكبش الفدا فازوا!',NONE:'ما في فائز هالجولة'};
function roleTitle(id){return getScorpionRole(id)?.name||'بطاقة مخفية';}

// Positions are fractions of the visible table texture. The same anchors
// drive picking, dealing and exchanges, including asymmetric parties.
function seatPosition(index,count){
 const ends=count<=4?0:count<=10?1:count<=12?2:3;
 const horizontal=count-2*ends;
 const second=index%2===1;
 if(index>=horizontal){
   const row=Math.floor((index-horizontal)/2);
   const offset=(row-(ends-1)/2)*.167;
   const inset=Math.abs(offset)*.245;
   return [second? .777-inset:.223+inset,.5+offset,second? .886-inset:.114+inset,.5+offset,second?90:-90];
 }
 const n=second?Math.floor(horizontal/2):Math.ceil(horizontal/2);
 const t=n===1?0:Math.floor(index/2)/(n-1)-.5;
 const span=n<=2?.345:count>=11?.316:.42;
 const curve=Math.max(0,Math.abs(t)-.34)*.17;
 return [.5+t*span,second?.686-curve:.314+curve,.5+t*(count>10?.412:span*1.08),second?.817-curve:.183+curve,second?180:0];
}
function seatCardWidth({width,height,compact},count){
 return Math.min(width*(count>10?.052:.062),height*(count>10?.088:.098),98)*(compact?.87:1);
}
function Seat({player,index,count,size,onPress,selected,disabled,eligible,ownSeat,faceRole,faceVariant,eliminated,moving}){
 const [x,y,u,v,angle]=seatPosition(index,count);
 const card=seatCardWidth(size,count), h=card*SCORPION_CARD_HEIGHT_PER_WIDTH;
 const side=Math.abs(angle)===90;
 const badge=Math.min(size.width*(side?.142:count>12?.096:count>8?.112:.14),176);
 const badgeH=Math.min(size.height*.079,badge*.35,50);
 const accent=selected?'#ff8355':ownSeat?'#ffd06c':eligible?'#27ffe2':'#dfbf8c';
 const chair=Math.min(size.height*(side&&count>10?.16:.25),size.width*(count>12?.097:count>8?.118:.16));
 return <>
  <Chair size={chair} x={size.width*u} y={size.height*v} angle={angle}/>
  <Pressable accessibilityRole="button" accessibilityLabel={player.name+(selected?'، محدد':'')}
   accessibilityState={{disabled,selected}} testID={'seat-'+index} disabled={disabled} onPress={onPress} hitSlop={3}
   style={{position:'absolute',width:card+4,height:h+4,left:x*size.width-card/2-2,top:y*size.height-h/2-2,
    alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:selected||eligible?accent:'transparent',
    shadowColor:'#000',shadowRadius:5,shadowOpacity:.84,shadowOffset:{width:0,height:4},borderRadius:6}}>
    <View style={{opacity:moving?0:1}}><ScorpionPokerCard roleId={faceRole} variant={faceVariant||0} faceUp={Boolean(faceRole)} width={card}/></View>
  </Pressable>
  <Pressable accessible={false} onPress={onPress} disabled={disabled}
   style={{position:'absolute',left:u*size.width-badge/2,top:v*size.height-badgeH/2,width:badge,height:badgeH,
    flexDirection:'row-reverse',alignItems:'center',backgroundColor:ownSeat?'#49331bf5':'#091726f5',borderWidth:ownSeat?2:1,
    borderColor:accent,borderRadius:badgeH,opacity:player.connected?1:.62,
    shadowColor:accent,shadowOpacity:ownSeat?1:0,shadowRadius:9,shadowOffset:{width:0,height:0}}}>
    <CharacterAvatar name={player.name} size={badgeH+2} index={player.avatar??index} accent={accent}/>
    <ArabicText weight="extraBold" numberOfLines={1} adjustsFontSizeToFit style={{flex:1,fontSize:Math.max(9,badgeH*.415),textAlign:'center'}}>{player.name}</ArabicText>
    {eliminated&&<Ionicons name="close" color={colors.coral} size={15}/>}
  </Pressable>
 </>;
}

function Memory({observations,players}){
 if(!observations?.length)return <ArabicText style={st.infoText}>لسه ما في معلومات خاصة عندك.</ArabicText>;
 const playerName=id=>players.find(p=>p.id===id)?.name;
 const describe=value=>{
  if(Array.isArray(value))return value.length?value.map(v=>playerName(v)||roleTitle(v)).join('، '):'ما في حدا';
  if(typeof value==='object'&&value)return (value.changed?'تغيّرت':'ما تغيّرت')+' — '+roleTitle(value.role);
  return playerName(value)||getScorpionRole(value)?.name||String(value);
 };
 return <View style={st.memory}>{observations.map((entry,i)=>
  <View key={i} style={st.memoryLine}>
   <ArabicText weight="bold" style={st.memoryTitle}>{entry.description}</ArabicText>
   <ArabicText style={st.memoryValue}>{describe(entry.seen)}</ArabicText>
  </View>)}</View>;
}
export function WerewolfScreen({navigation,viewport}){
  const layout=useLayoutChoice('Werewolf');
 const {gameState:s,actions,busyAction,muted,toggleMute}=useGame();
 const [prompt,setPrompt]=React.useState(null);
 const {reducedMotion}=usePreferences();
 const {width,height}=viewport;

 const [tableSize,setTableSize]=useState(null);
 const game=s?.werewolf;
 const [now,setNow]=useState(Date.now());
 const [reveal,setReveal]=useState(false);
 const [revealPressedAt,setRevealPressedAt]=useState(0);
 const [memoryOpen,setMemoryOpen]=useState(false);
 const [audioMode,setAudioMode]=useState(SCORPION_AUDIO_MODES.SAME_ROOM);
 const [audioUnlocked,setAudioUnlocked]=useState(false);
 const [eventsOpen,setEventsOpen]=useState(false);
 const [lobbyPanel,setLobbyPanel]=useState(false);
 const [peek,setPeek]=useState({players:{},center:{}});
 const [swap,setSwap]=useState(null);
 const swapProgress=useRef(new Animated.Value(0)).current;
 const [selection,setSelection]=useState(EMPTY_SELECTION);
 const [shuffled,setShuffled]=useState(false);
 const dealing=!reducedMotion&&game?.phase==='REVEAL'&&!shuffled&&!game.revealReady&&
  (!game.serverNow||game.serverNow-game.phaseStartedAt<1600||!game.phaseStartedAt);
 const [audioAttempted,setAudioAttempted]=useState('');
 const serverOffsetRef=useRef(0);
 const sfxRoundRef=useRef(null);
 const sfxResultsRef=useRef(null);
 const scope=`${s?.roomId}:${game?.round}:${game?.phase}:${game?.step}:${game?.copiedRole}`;
 useEffect(()=>{setSelection(EMPTY_SELECTION);setPeek({players:{},center:{}});setSwap(null);},[scope]);
 const players=(game?.seats||[]).map(id=>s?.players.find(p=>p.id===id)||{id,name:'لاعب',connected:false});
 const me=s?.players.find(p=>p.id===s?.currentPlayerId);
 const isHost=Boolean(me?.isHost);
 const sharedSfxAllowed=audioUnlocked&&!muted&&
  (audioMode===SCORPION_AUDIO_MODES.REMOTE||isHost);

 const isBusy=busyAction==='game:action';
 const currentPhase=game?.currentRole;
 const activeRole=currentPhase==='MIMIC'&&game?.copiedRole?game.copiedRole:
  currentPhase==='SCORPIONS'?(game?.role==='MIMIC'?game?.copiedRole:game?.role):currentPhase;
 const isPairedScorpion=(game?.partnerIds?.length||0)>0;
 const isSoloScorpioness=game?.phase==='NIGHT'&&game?.currentRole==='SCORPIONS'&&
  (game?.role==='SCORPIONESS'||game?.role==='MIMIC'&&game?.copiedRole==='SCORPIONESS')&&!isPairedScorpion;
 const observations=game?.privateObservation||[];

 const boardWidth=tableSize?.width||width;
 const boardHeight=tableSize?.height||height;
 const centerCardWidth=Math.min(104,boardWidth*.061,boardHeight*.103);
 const centerCardHeight=centerCardWidth*SCORPION_CARD_HEIGHT_PER_WIDTH;
 const centerGap=Math.max(5,boardWidth*.012);
 const seatSize={width:boardWidth,height:boardHeight,compact:layout.compact};
 const serverNow=now+serverOffsetRef.current;
 const countdownFrom=game?.phase==='DISCUSSION'&&game.discussionStartAt
  ?Math.max(serverNow,game.discussionStartAt)
  :game?.phase==='VOTING'&&game.voteOpensAt?Math.max(serverNow,game.voteOpensAt):serverNow;
 const remaining=Math.max(0,Math.ceil(((game?.deadline||now)-countdownFrom)/1000));
 const timeLabel=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(timer);},[]);
 useEffect(()=>{if(game?.serverNow)serverOffsetRef.current=game.serverNow-Date.now();},[game?.serverNow]);
 useEffect(()=>{if(muted||audioMode===SCORPION_AUDIO_MODES.SAME_ROOM&&!isHost)stopAllScorpionNarration();},[muted,audioMode,isHost]);
 useEffect(()=>{setReveal(false);setRevealPressedAt(0);setShuffled(false);setMemoryOpen(false);setEventsOpen(false);},[game?.round]);
 useEffect(()=>{
  if(game?.phase!=='REVEAL')return;
  const timer=setTimeout(()=>setShuffled(true),1480);
  return()=>clearTimeout(timer);
 },[game?.round,game?.phase]);
 useEffect(()=>{
  const cue=game?.cue;
  if(!cue||muted||!audioUnlocked)return;
  if(audioMode===SCORPION_AUDIO_MODES.SAME_ROOM&&!isHost)return;
  const token=cue.id+':'+cue.sequence;
  if(audioAttempted===token)return;
  setAudioAttempted(token);
  // Future recordings can be registered in the audio service by cue ID.
  playScorpionCue(cue,SCORPION_NARRATION[cue.id],serverOffsetRef.current)
   .then(ok=>{if(!ok)setAudioAttempted('');}).catch(()=>setAudioAttempted(''));
 },[game?.cue?.id,game?.cue?.sequence,audioMode,isHost,muted,audioUnlocked]);
 useEffect(()=>{
  const cue=game?.cue;
  if(!cue||!sharedSfxAllowed||Date.now()-cue.at>2500)return;
  const id=cue.id;
  if(id==='night_start')playScorpionSfx('night_bell');
  else if(id.endsWith('_open'))playScorpionSfx('role_wake');
  else if(id.endsWith('_close'))playScorpionSfx('role_sleep');
  else if(id==='dawn')playScorpionSfx('dawn_transition');
  else if(id==='one_minute_left'||id==='thirty_seconds_left')playScorpionSfx('timer_warning');
  else if(id==='vote_now'||id==='vote_early')playScorpionSfx('night_bell');
 },[game?.cue?.id,game?.cue?.sequence,sharedSfxAllowed]);
 useEffect(()=>{
  if(!audioUnlocked||muted||audioMode!==SCORPION_AUDIO_MODES.REMOTE||
    game?.phase!=='NIGHT'||!game?.isActor)return;
  let openId=null,closeId=null;
  if(game.currentRole==='COPIED_HELPER'){
    openId='copied_helper_open';closeId='copied_helper_close';
  }else if(game.currentRole==='COPIED_NIGHT_GIRL'){
    openId='copied_night_girl_open';closeId='copied_night_girl_close';
  }else if(game.currentRole==='MIMIC'&&game.copiedRole){
    openId='copied_'+game.copiedRole.toLowerCase()+'_open';
  }
  if(!openId||!SCORPION_NARRATION[openId])return;
  // These announcements are audible ONLY on the actor's own device.
  const serverNow=Date.now()+serverOffsetRef.current;
  if(game.currentRole!=='MIMIC'&&
      serverNow-game.phaseStartedAt>SCORPION_CUE_DURATIONS[openId]+1500)return;
  playScorpionCue({id:openId,at:Date.now(),sequence:game.step},SCORPION_NARRATION[openId]).catch(()=>{});
  if(!closeId||!SCORPION_NARRATION[closeId])return;
  const lead=Math.max(3000,(SCORPION_CUE_DURATIONS[closeId]||1600)+350);
  const delay=Math.max(0,(game.deadline-lead)-serverNow);
  const timer=setTimeout(()=>{
    playScorpionCue({id:closeId,at:Date.now(),sequence:game.step},SCORPION_NARRATION[closeId]).catch(()=>{});
  },delay);
  return()=>clearTimeout(timer);
 },[game?.phase,game?.step,game?.currentRole,game?.copiedRole,game?.isActor,
    game?.phaseStartedAt,game?.deadline,audioMode,audioUnlocked,muted]);
 useEffect(()=>{
  if(!sharedSfxAllowed){stopScorpionSfx('courtyard_ambience');return;}
  playScorpionSfx('courtyard_ambience');
  return()=>stopScorpionSfx('courtyard_ambience');
 },[sharedSfxAllowed]);
 useEffect(()=>{
  if(!sharedSfxAllowed||!game||game.phase!=='REVEAL'||sfxRoundRef.current===game.round)return;
  sfxRoundRef.current=game.round;
  playScorpionSfx('shuffle_cards');
  const timers=[];
  const total=Math.min(5,game.seats?.length||0);
  for(let index=0;index<total;index++){
   timers.push(setTimeout(()=>playScorpionSfx('deal_card'),200+index*190));
  }
  return()=>timers.forEach(clearTimeout);
 },[sharedSfxAllowed,game?.phase,game?.round,game?.seats?.length]);
 useEffect(()=>{
  if(!sharedSfxAllowed||!game||game.phase!=='RESULT'||sfxResultsRef.current===game.round)return;
  sfxResultsRef.current=game.round;
  // One shared reveal, followed by an appropriate results sting.
  playScorpionSfx('flip_card');
  const revealTimer=setTimeout(()=>playScorpionSfx('results_reveal'),800);
  const outcomeTimer=setTimeout(
    ()=>playScorpionSfx(game.winner==='NONE'?'lose_sting':'win_sting'),3600);
  return()=>{clearTimeout(revealTimer);clearTimeout(outcomeTimer);};
 },[sharedSfxAllowed,game?.phase,game?.round,game?.winner]);

 useEffect(()=>{
  const observations=game?.privateObservation||[];
  if(game?.phase!=='NIGHT'||!game?.isActor||!observations.length){
   setPeek({players:{},center:{}});return;
  }
  const playersVisible={},centerVisible={};
  for(const entry of observations){
   const role=typeof entry.seen==='string'?entry.seen:entry.seen?.role;
   // Only location-tagged, server-authorized observations may flip a card.
   if(entry.target&&role&&getScorpionRole(role))playersVisible[entry.target]={role,variant:entry.cardVariant||0};
   if(Array.isArray(entry.centerIndices)){
    entry.centerIndices.forEach((index,i)=>{
     const cardRole=Array.isArray(entry.seen)?entry.seen[i]:role;
     if(Number.isInteger(index)&&getScorpionRole(cardRole))centerVisible[index]={role:cardRole,variant:entry.cardVariants?.[i]||0};
    });
   }
  }
  setPeek({players:playersVisible,center:centerVisible});
  const timeout=setTimeout(()=>setPeek({players:{},center:{}}),5200);
  return()=>clearTimeout(timeout);
 },[scope,game?.phase,game?.isActor,game?.privateObservation?.length]);
 if(!game||!me)return null;
 const myId=me.id;
 const localSfx=id=>{if(audioUnlocked&&!muted)playScorpionSfx(id);};
 const send=async payload=>{
   const reply=await actions.gameAction(payload);
   if(reply?.ok)setSelection(EMPTY_SELECTION);
   return reply;
 };
 const animateSwap=(a,b)=>{
  swapProgress.setValue(0);
  setSwap({a,b});
  Animated.timing(swapProgress,{toValue:1,duration:reducedMotion?0:660,useNativeDriver:true}).start(()=>setSwap(null));
 };
 const swapAt=location=>{
  if(location.type==='player'){
   const i=players.findIndex(p=>p.id===location.id);
   const [x,y]=seatPosition(Math.max(i,0),players.length);
   return [x*boardWidth,y*boardHeight];
  }
  const start=(boardWidth-(centerCardWidth+10)*3-centerGap*2)/2;
  return [start+(2-location.index)*(centerCardWidth+10+centerGap)+centerCardWidth*.5+5,boardHeight*.5];
 };
 const canChoose=game.phase==='NIGHT'&&game.isActor&&!game.acted&&!isBusy
  &&serverNow>=(game.phaseOpensAt||0);
 const requiresTwo=activeRole==='TROUBLEMAKER'||
  (activeRole==='SCORPIONESS'&&currentPhase==='SCORPIONS'&&!isPairedScorpion);
 const canTargetPlayer=canChoose&&(
  currentPhase==='MIMIC'&&!game.copiedRole||
  ['SEER','ROBBER','TROUBLEMAKER'].includes(activeRole));
 const selectableMiddle=canChoose&&(
  ['DRUNK','SEER'].includes(activeRole)||
  currentPhase==='SCORPIONS'&&!isPairedScorpion&&['SCORPION','SCORPIONESS'].includes(activeRole));
 const chosen=selection.ids;
 const desired=selection.type==='center'
   &&(activeRole==='SEER'||isSoloScorpioness)||requiresTwo?2:1;
 const selectionValid=chosen.length===desired&&chosen.length>0;
 const selectAt=(type,id)=>{
  if(type==='vote'){
   if(game.phase!=='VOTING'||game.voted||id===myId||isBusy||serverNow<(game.voteOpensAt||0))return;
   localSfx('vote_select');
   setSelection({type:'vote',ids:[id]});return;
  }
  if(!canChoose||(type==='player'&&!canTargetPlayer)||
    (type==='center'&&!selectableMiddle))return;
  if(type==='player'&&id===myId)return;
  const max=type==='center'&&(activeRole==='SEER'||isSoloScorpioness)||requiresTwo?2:1;
  const original=selection.type===type?selection.ids:[];
  const next=original.includes(id)?original.filter(item=>item!==id):
    original.length>=max?[...original.slice(1),id]:[...original,id];
  localSfx(original.includes(id)?'deselect_card':'select_card');
  setSelection({type,ids:next});
 };
 const confirmAction=async()=>{
  if(!selectionValid||!canChoose)return;
  const reply=await send({action:'role',target:chosen[0],...(desired===2?{second:chosen[1]}:{})});
  if(reply?.ok){
   if(activeRole==='ROBBER')animateSwap({type:'player',id:myId},{type:'player',id:chosen[0]});
   else if(activeRole==='TROUBLEMAKER')animateSwap({type:'player',id:chosen[0]},{type:'player',id:chosen[1]});
   else if(activeRole==='DRUNK')animateSwap({type:'player',id:myId},{type:'center',index:chosen[0]});
   localSfx(['ROBBER','TROUBLEMAKER','DRUNK'].includes(activeRole)?'replace_card':'secret_look');
  }
 };
 const acknowledge=async()=>{
  const reply=await send({action:'ack'});
  if(reply?.ok)localSfx('button_click');
 };
 const canAcknowledge=canChoose&&!canTargetPlayer&&!selectableMiddle;
 const canSkip=canChoose&&['ROBBER','TROUBLEMAKER'].includes(activeRole);
 const roleName=game.copiedRole?'المقلّد ← '+roleTitle(game.copiedRole):game.roleName;
 const themeTitle=game.phase==='REVEAL'?'تعرّف على دورك':
  game.phase==='NIGHT'?'مرحلة الليل':
  game.phase==='DISCUSSION'?'وقت النقاش':
  game.phase==='VOTING'?'مرحلة التصويت':'النتائج';
 const privateEntries=game.phase==='NIGHT'?game.privateObservation:game.nightMemory;
 const events=game.phase==='NIGHT'&&game.currentRole
  ?'دور '+(NIGHT_LABELS[game.currentRole]||'إحدى الشخصيات'):themeTitle;
 const instruction=game.phase==='REVEAL'?
  game.revealReady?'بانتظار بقية اللاعبين':reveal?'احفظ دورك وخليه سر':'شوف بطاقتك بسرّية':
  game.phase==='NIGHT'?
   !game.isActor?'بانتظار دورك':
   game.acted?'تم تنفيذ قدرتك':
   !canChoose?'استنى انتهاء النداء…':
   currentPhase==='MIMIC'&&!game.copiedRole?'اختار لاعب لتنسخ دوره':
   requiresTwo?'اختار لاعبين':
   selectableMiddle&&activeRole==='DRUNK'?'اختار بطاقة من الوسط':
   activeRole==='SEER'?'اختار لاعب أو بطاقتين من الوسط':
   selectableMiddle&&!canTargetPlayer?'اختار بطاقة من الوسط':
   canTargetPlayer?'اختار لاعب':'شوف معلوماتك وأكّد دورك':
  game.phase==='DISCUSSION'?'وقت النقاش — اقنع أصحابك':
  game.phase==='VOTING'?
   game.voted?'تم تسجيل صوتك':'اختار لاعب للتصويت':'انتهت الليلة';
 const selectedName=players.find(p=>p.id===chosen[0])?.name||'';
 const canEnableVoice=!muted&&!audioUnlocked;
 const enableAudio=async()=>{
  // Keep browser media activation in the tap handler, before any await.
  await unlockScorpionNarration();
  setAudioUnlocked(true);
 };
 const backToLobby=()=>{
  if(!isHost){setLobbyPanel(true);return;}
  setPrompt({title:'العودة للّمة',message:'ترجع كل الشلّة لنفس الغرفة؟',accept:actions.returnToLobby,danger:true});
 };
 const safePadding=viewport.safe,landscape=st.fullScreen,outer=st.fullScreen;
 const confirmation=<ConfirmSheet prompt={prompt} close={()=>setPrompt(null)}/>;
 if(game.phase==='SETUP')return <View style={outer}><View style={landscape}>
  <View style={[st.safeLayer,safePadding]}><View style={[st.safeLayer,st.setupScreen]}>

  <ScorpionAudioLayer/>{confirmation}
  <View style={st.setupHeader}>
   <GameHelp id="WEREWOLF" size={32}/>
   <Pressable accessibilityRole="button" onPress={navigation.goBack} accessibilityLabel="الرئيسية" style={st.roundIcon}>
    <Ionicons name="home-outline" size={19} color={colors.cream}/>
   </Pressable>
   <ArabicText weight="extraBold" style={st.gameTitle}>ليلة العقارب</ArabicText>
   {boardWidth>740&&<ArabicText style={st.room}>الغرفة {s.roomId} • الجولة {game.round}</ArabicText>}
   {!audioUnlocked?<Pressable accessibilityRole="button" onPress={enableAudio} style={st.audioButton}>
    <ArabicText style={st.audioText}>تفعيل الصوت</ArabicText></Pressable>:null}
   {isHost?<Pressable accessibilityRole="button" onPress={backToLobby} style={st.audioButton}>
    <ArabicText style={st.audioText}>العودة للوبي</ArabicText></Pressable>:null}
  </View>
  <WerewolfRoleSetup condensed={layout.compact} viewportWidth={width} compactHeight={Math.min(height,width)<460} game={game} editable={isHost} busy={isBusy}
   onToggle={cardKey=>{
    localSfx(game.selectedCards?.includes(cardKey)?'deselect_card':'select_card');
    actions.gameAction({action:'toggle-card',cardKey});
   }}
   onConfirm={()=>{localSfx('button_click');actions.gameAction({action:'confirm-cards'});}}/>
  </View></View></View></View>;
 return <View style={outer}>
  <ScorpionAudioLayer/>{confirmation}
  <View style={[safePadding,{flex:1,paddingTop:safePadding.paddingTop+55,flexDirection:width>height?'row-reverse':'column',alignItems:'center',gap:8,marginHorizontal:10,paddingBottom:safePadding.paddingBottom+8}]}>
   <View style={{width:width>height?'66%':'100%',aspectRatio:1.78,maxHeight:'100%',overflow:'hidden',borderRadius:23,backgroundColor:'#091628'}}>
   <Tabletop board="village" night={game.phase==='NIGHT'}
    fallback={<Image source={require('../../assets/midnight/table.jpg')} style={StyleSheet.absoluteFill} resizeMode="stretch"/>}/>
   {game.phase==='NIGHT'?<View pointerEvents="none" style={st.nightShade}/>:null}
   <View style={st.safeLayer}>
    <View style={st.safeLayer} onLayout={({nativeEvent:{layout}})=>{
     if(layout.width>0&&layout.height>0)setTableSize(previous=>
      previous?.width===layout.width&&previous?.height===layout.height?previous:
      {width:layout.width,height:layout.height});
    }}>
    {players.map((player,index)=>{
     const faceRole=game.phase==='RESULT'?game.assignments?.[player.id]:
      peek.players[player.id]?.role||
      (player.id===myId&&game.phase==='REVEAL'&&reveal&&!game.revealReady?game.role:null);
     const faceVariant=game.phase==='RESULT'?game.assignmentVariants?.[player.id]:
      peek.players[player.id]?.variant??(player.id===myId?game.roleArtVariant:0);
     const eligible=(canTargetPlayer&&player.id!==myId)||
      (game.phase==='VOTING'&&!game.voted&&player.id!==myId&&serverNow>=(game.voteOpensAt||0));
     return <Seat key={player.id} player={player} index={index} count={players.length}
       size={seatSize} ownSeat={player.id===myId}
       selected={(selection.type==='player'||selection.type==='vote')&&chosen.includes(player.id)}
       eligible={eligible} disabled={!eligible} faceRole={faceRole} faceVariant={faceVariant}
       moving={dealing||Boolean(swap&&[swap.a,swap.b].some(loc=>loc.type==='player'&&loc.id===player.id))}
       eliminated={game.phase==='RESULT'&&game.eliminated?.includes(player.id)}
       onPress={()=>selectAt(game.phase==='VOTING'?'vote':'player',player.id)}/>;
    })}
    <View style={[st.middleCards,{opacity:dealing?0:1,top:boardHeight*.5-centerCardHeight*.5-2,
      left:(boardWidth-(centerCardWidth+10)*3-centerGap*2)/2,gap:centerGap}]}>
     {[0,1,2].map(index=><Pressable key={index} accessibilityRole="button"
       accessibilityLabel={'بطاقة الوسط '+(index+1)}
       accessibilityState={{selected:selection.type==='center'&&chosen.includes(index)}}
       disabled={!selectableMiddle}
       onPress={()=>selectAt('center',index)}
       style={[st.centerCard,{width:centerCardWidth+10,height:centerCardHeight+4},
        selection.type==='center'&&chosen.includes(index)&&st.selectedCenter,
        selectableMiddle&&st.eligibleCenter]}>
       <View style={swap&&[swap.a,swap.b].some(loc=>loc.type==='center'&&loc.index===index)?{opacity:0}:null}><ScorpionPokerCard roleId={game.phase==='RESULT'?game.center?.[index]:peek.center[index]?.role}
        variant={game.phase==='RESULT'?game.centerVariants?.[index]||0:peek.center[index]?.variant||0}
        faceUp={game.phase==='RESULT'||Boolean(peek.center[index])} width={centerCardWidth}/></View>
       {selectableMiddle&&<ArabicText weight="extraBold" style={st.centerIndex}>{index+1}</ArabicText>}
      </Pressable>)}
    </View>
    {swap?<View pointerEvents="none" style={st.swapLayer}>
     {[swap.a,swap.b].map((location,i)=>{
      const from=swapAt(location),to=swapAt(i===0?swap.b:swap.a);
      const motionX=swapProgress.interpolate({inputRange:[0,1],outputRange:[0,to[0]-from[0]]});
      const motionY=swapProgress.interpolate({inputRange:[0,1],outputRange:[0,to[1]-from[1]]});
      const cardWidth=location.type==='center'?centerCardWidth:seatCardWidth(seatSize,players.length);
      return <Animated.View key={i} style={{position:'absolute',left:from[0]-cardWidth/2,
       top:from[1]-cardWidth*SCORPION_CARD_HEIGHT_PER_WIDTH/2,
       transform:[{translateX:motionX},{translateY:motionY}]}}>
       <ScorpionPokerCard width={cardWidth}/>
      </Animated.View>;
     })}
    </View>:null}
    {dealing&&<Deal size={seatSize} count={players.length} position={seatPosition}
      width={seatCardWidth(seatSize,players.length)} center={centerCardWidth} gap={centerGap}/>}
    {game.phase==='REVEAL'&&reveal&&!game.revealReady&&game.role&&
      <View pointerEvents="none" style={{position:'absolute',zIndex:8,top:boardHeight*.21,bottom:boardHeight*.2,left:'32%',right:'32%',
        backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1,borderRadius:18,alignItems:'center',justifyContent:'center',gap:6}}>
       <ScorpionPokerCard width={Math.min(165,boardHeight*.27)} roleId={game.role} variant={game.roleArtVariant||0} faceUp instant/>
       <ArabicText weight="bold" style={{color:colors.cream,textAlign:'center',fontSize:Math.min(21,boardHeight*.043)}}>بطاقتك السرّية</ArabicText>
      </View>}
    </View>
   </View>
   </View>
   <View style={{flex:1,minWidth:0,alignSelf:'stretch'}}>
    {game.phase!=='RESULT'?<ScrollView style={{flex:1}} contentContainerStyle={{gap:10,padding:6,paddingBottom:14}}>
     <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
      <ArabicText weight="bold" style={{color:'#6fe2d2',flexShrink:1}}>{themeTitle}</ArabicText>
      <ArabicText weight="extraBold" style={st.timer}>{timeLabel}</ArabicText>
     </View>
     {game.phase==='REVEAL'&&!game.revealReady&&<View style={{backgroundColor:colors.panel,padding:14,gap:6,borderRadius:23,borderWidth:1,borderColor:colors.line}}>
      <ArabicText weight="extraBold" style={{fontSize:20}}>شوف بطاقتك</ArabicText>
      <ArabicText>خليها إلك قبل ما يبلّش الليل.</ArabicText>
     </View>}
     {(game.phase!=='REVEAL'||game.revealReady)&&<ArabicText weight="extraBold" style={st.helperTitle}>{instruction}</ArabicText>}
     {game.phase==='NIGHT'&&game.isActor&&canChoose&&
       (canTargetPlayer||selectableMiddle)&&!game.acted?<ArabicText style={st.helperHint}>
       {isSoloScorpioness?'العقربة تقارن الفريقين فقط، بدون كشف البطاقات':
        currentPhase==='MIMIC'&&game.copiedRole?'قدرتك المنسوخة: '+roleName:
        selection.type==='center'?'اختر بطاقات الوسط المناسبة':
        getScorpionRole(activeRole)?.ability||'اختار البطاقة المناسبة'}
       {chosen.length?' • '+chosen.length+' / '+desired:''}
      </ArabicText>:null}
     {game.phase==='REVEAL'&&!game.revealReady?<View style={st.helperButtons}>
      {!reveal?<PrimaryButton compact={boardHeight<450} style={{width:'100%'}} accessibilityLabel="شوف بطاقتك" title="اكشف بطاقتك" disabled={dealing} onPress={()=>{
       enableAudio();setReveal(true);setRevealPressedAt(Date.now());
       if(!muted)playScorpionSfx('flip_card');
      }}/>:<SmallAction title="حفظت دوري • جاهز" disabled={serverNow-revealPressedAt<5000||isBusy}
       onPress={async()=>{const reply=await send({action:'ready'});if(reply?.ok){setReveal(false);localSfx('button_click');}}}/>}
     </View>:null}
     {game.phase==='NIGHT'&&game.isActor?<>
      {game.acted?<ArabicText style={st.helperHint}>تم حفظ حركتك بسرية.</ArabicText>:null}
      {canChoose&&(canTargetPlayer||selectableMiddle)?<View style={st.helperButtons}>
       <SmallAction title="تأكيد" onPress={confirmAction} disabled={isBusy||!selectionValid}/>
       <SmallAction title="تغيير الاختيار" secondary onPress={()=>setSelection(EMPTY_SELECTION)}/>
      </View>:null}
      {canAcknowledge?<SmallAction title="تمام، سكّرت عيوني" onPress={acknowledge}/>:null}
      {canSkip?<SmallAction title="تخطي" secondary onPress={async()=>{
       const reply=await send({action:'role',skip:true});if(reply?.ok)localSfx('button_click');
      }}/>:null}
      {privateEntries?.length?<Pressable onPress={()=>setMemoryOpen(x=>!x)}>
       <ArabicText style={st.privateToggle}>{memoryOpen?'إخفاء معلوماتي':'معلوماتي من الليل'}</ArabicText>
      </Pressable>:null}
      {memoryOpen&&privateEntries?.length?<Memory observations={privateEntries} players={players}/>:null}
     </>:null}
     {game.phase==='DISCUSSION'?<View style={st.helperButtons}>
      <SmallAction title={game.readyToVote?'جاهز للتصويت ✓':'جاهز للتصويت'}
       disabled={game.readyToVote||isBusy||serverNow<(game.discussionStartAt||0)}
       onPress={async()=>{const reply=await send({action:'ready-vote'});if(reply?.ok)localSfx('button_click');}}/>
      <SmallAction secondary title={memoryOpen?'إخفاء معلوماتي':'معلوماتي'}
       onPress={()=>setMemoryOpen(x=>!x)}/>
      {memoryOpen?<Memory observations={game.nightMemory} players={players}/>:null}
     </View>:null}
     {game.phase==='VOTING'?<View style={st.helperButtons}>
      {game.voted?<ArabicText style={st.helperHint}>صوتك انحفظ.</ArabicText>:
       <SmallAction title={selection.type==='vote'&&chosen[0]?'تصويت • '+selectedName:'اختار لاعب'}
        disabled={isBusy||selection.type!=='vote'||!chosen[0]||serverNow<(game.voteOpensAt||0)}
        onPress={async()=>{const reply=await send({action:'vote',target:chosen[0]});if(reply?.ok)localSfx('vote_confirm');}}/>}
      <SmallAction secondary title={memoryOpen?'إخفاء معلوماتي':'معلوماتي'}
       onPress={()=>setMemoryOpen(x=>!x)}/>
      {memoryOpen?<Memory observations={game.nightMemory} players={players}/>:null}
     </View>:null}
    </ScrollView>:null}
    {game.phase==='RESULT'?<View style={[st.resultPanel,{position:'relative',left:0,top:0,width:'100%',maxHeight:'100%'}]}>
     <ArabicText weight="extraBold" style={st.winner}>{WINNER_LABELS[game.winner]||'انتهت الليلة'}</ArabicText>
     <ArabicText style={st.resultText}>المقصيّون: {game.eliminated?.map(id=>players.find(p=>p.id===id)?.name).join('، ')||'لا أحد'}</ArabicText>
     <ScrollView contentContainerStyle={st.resultDetails}>
      <ArabicText style={st.resultText}>بطاقات الوسط: {game.center?.map(roleTitle).join(' • ')}</ArabicText>
      {Object.entries(game.votes||{}).map(([from,to])=><ArabicText key={from} style={st.resultText}>
       {players.find(p=>p.id===from)?.name} ← {players.find(p=>p.id===to)?.name||'امتنع'}</ArabicText>)}
      {game.recap?.map((event,i)=><ArabicText key={i} style={st.resultText}>{event.index}. {event.text}</ArabicText>)}
     </ScrollView>
     {isHost?<View style={st.helperButtons}>
      <SmallAction title="جولة جديدة" onPress={actions.restartGame}/>
      <SmallAction title="العودة للوبي" secondary onPress={actions.returnToLobby}/>
     </View>:null}
    </View>:null}
   </View>
  </View>
    <View style={[st.headerLeft,{left:9+safePadding.paddingLeft,top:8+safePadding.paddingTop}]}>
     <GameHelp id="WEREWOLF" size={32}/>
     <Pressable accessibilityRole="button"
      accessibilityLabel={canEnableVoice?'تفعيل الصوت':muted?'إلغاء الكتم':'كتم الصوت'}
      onPress={()=>{
       if(!audioUnlocked){enableAudio();if(muted)toggleMute();}
       else {if(muted)unlockScorpionNarration();toggleMute();}
      }} style={st.roundIcon}>
      <Ionicons name={muted||!audioUnlocked?'volume-mute':'volume-high'} size={19} color={colors.cream}/>
     </Pressable>
    </View>
    <View style={[st.headerCenter,{top:10+safePadding.paddingTop}]} pointerEvents="none">
     <ArabicText weight="extraBold" style={st.heading}>ليلة العقارب</ArabicText>
    </View>
    <View style={[st.headerRight,{right:9+safePadding.paddingRight,top:8+safePadding.paddingTop}]}>
     <Pressable accessibilityRole="button" accessibilityLabel="خيارات الغرفة"
      onPress={()=>setLobbyPanel(true)} style={st.roundIcon}>
      <Ionicons name="menu" size={19} color={colors.cream}/>
     </Pressable>

     <Pressable accessibilityRole="button" accessibilityLabel="أحداث الليل"
      onPress={()=>setEventsOpen(open=>!open)} style={st.eventsButton}>
      <Ionicons name="time-outline" size={18} color={colors.cream}/>

     </Pressable>
     {eventsOpen?<View style={st.eventsPanel}>
      <ArabicText weight="bold" style={st.eventsTitle}>أحداث الليل</ArabicText>
      <ArabicText style={st.eventsLine}>{events}</ArabicText>
      <ArabicText style={st.eventsLine}>الجولة {game.round} • الغرفة {s.roomId}</ArabicText>
      {game.isActor&&privateEntries?.length?<Memory observations={privateEntries} players={players}/>:null}
      <Pressable onPress={()=>setAudioMode(mode=>mode===SCORPION_AUDIO_MODES.SAME_ROOM?
       SCORPION_AUDIO_MODES.REMOTE:SCORPION_AUDIO_MODES.SAME_ROOM)} style={st.modeButton}>
       <ArabicText style={st.eventsLine}>{audioMode===SCORPION_AUDIO_MODES.SAME_ROOM?
        'الصوت: جهاز المضيف':'الصوت: كل جهاز'} • تغيير</ArabicText>
      </Pressable>
     </View>:null}
    </View>
    {lobbyPanel?<View style={st.lobbyOverlay}>
     <ScrollView style={{maxHeight:'100%'}} contentContainerStyle={st.lobbyContent}>
      <ArabicText weight="extraBold" style={st.winner}>غرفة الشلّة • {s.roomId}</ArabicText>
      <ArabicText style={st.eventsLine}>{players.map(p=>p.name).join(' • ')}</ArabicText>
      <ArabicText style={st.eventsLine}>اللعبة لسه شغالة. المضيف بقدر يرجع الكل للّوبي بدون ما حد يطلع من الغرفة.</ArabicText>
      <SmallAction title="الرئيسية وحفظ مقعدي" onPress={navigation.goBack}/>
      {isHost?<SmallAction title="إرجاع الكل للّمة" onPress={backToLobby}/>:null}
      <SmallAction title="العودة للطاولة"  onPress={()=>setLobbyPanel(false)}/>
     </ScrollView>
    </View>:null}
 </View>;

}
function SmallAction({title,onPress,secondary=false,disabled=false}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled}}
  onPress={onPress} disabled={disabled}
  style={[st.smallButton,secondary&&st.smallSecondary,disabled&&{opacity:.45}]}>
  <ArabicText weight="bold" style={[st.smallButtonText,secondary&&{color:colors.plum}]}>{title}</ArabicText>
 </Pressable>;
}

const st=StyleSheet.create({
 fullScreen:{flex:1,width:'100%',overflow:'hidden'},
 backgroundImage:{width:'100%',height:'100%'},
 swapLayer:{...StyleSheet.absoluteFillObject,zIndex:19},
 safeLayer:{flex:1,position:'relative'},
 nightShade:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(20,9,29,0.2)'},
 headerLeft:{position:'absolute',top:8,left:9,zIndex:25,flexDirection:'row',gap:7},
 roundIcon:{height:38,width:38,borderRadius:22,backgroundColor:'#152e46',
  borderWidth:1,borderColor:colors.line,alignItems:'center',justifyContent:'center',
  shadowColor:colors.plum,shadowOffset:{width:2,height:3},shadowOpacity:.75,shadowRadius:1,
  elevation:4},
 headerCenter:{position:'absolute',top:5,left:'33%',width:'34%',
  alignItems:'center',zIndex:12},
 titlePlaque:{paddingHorizontal:18,paddingVertical:3,borderWidth:1,borderColor:colors.gold,
  borderRadius:20,backgroundColor:'#091627ef',shadowColor:colors.plum,
  shadowOffset:{width:2,height:3},shadowOpacity:.8,elevation:3},
 heading:{color:colors.cream,fontSize:21,textAlign:'center'},
 phaseCaption:{color:colors.cream,fontSize:12,textAlign:'center',marginTop:2,
  backgroundColor:'rgba(53,19,38,.88)',borderRadius:7,paddingHorizontal:8},
 timer:{fontSize:23,color:colors.cream,fontVariant:['tabular-nums'],textAlign:'center',
  textShadowColor:colors.plum,textShadowOffset:{width:1,height:2},textShadowRadius:5},
 headerRight:{position:'absolute',top:8,right:9,zIndex:40,
  flexDirection:'row',alignItems:'flex-start',gap:6},
 playersCount:{height:35,flexDirection:'row',alignItems:'center',gap:4,
  backgroundColor:colors.plum,borderWidth:1,borderColor:colors.cream,
  borderRadius:12,paddingHorizontal:8},
 countText:{fontSize:12,color:colors.cream,fontVariant:['tabular-nums']},
 eventsButton:{height:35,paddingHorizontal:9,flexDirection:'row',alignItems:'center',gap:5,
  backgroundColor:'#152e46',borderWidth:1,borderColor:colors.line,borderRadius:22},
 eventsText:{color:colors.cream,fontSize:12},
 eventsPanel:{position:'absolute',top:41,right:0,width:Math.min(275,285),padding:11,
  backgroundColor:colors.panel,borderRadius:23,borderWidth:2,borderColor:colors.line,
  alignItems:'flex-end',gap:6,zIndex:100,elevation:12},
 eventsTitle:{color:colors.mustard,fontSize:16,textAlign:'right'},
 eventsLine:{color:colors.cream,fontSize:11,textAlign:'right'},
 modeButton:{padding:6,backgroundColor:colors.panelRaised,borderRadius:8},
 seat:{position:'absolute',alignItems:'center',gap:1},
 seatName:{color:colors.cream,textAlign:'center',width:'95%',backgroundColor:'#091627ef',borderColor:'#eec17b',borderWidth:1,borderRadius:6},
 localBadge:{position:'absolute',right:-4,top:-4,width:16,height:16,borderRadius:9,
  backgroundColor:colors.mustard,borderWidth:1,borderColor:colors.cream,
  alignItems:'center',justifyContent:'center'},
 eliminated:{position:'absolute',left:-6,top:-4,width:18,height:18,borderRadius:10,
  backgroundColor:colors.coral,alignItems:'center',justifyContent:'center'},
 middleCards:{position:'absolute',flexDirection:'row',alignItems:'center'},
 centerCard:{backgroundColor:'transparent',borderWidth:1.6,
  borderColor:'transparent',borderRadius:8,alignItems:'center',justifyContent:'flex-start',
  paddingTop:2,shadowColor:colors.plum,shadowOffset:{width:2,height:3},shadowOpacity:.65,elevation:3},
 selectedCenter:{borderWidth:3,borderColor:colors.coral,backgroundColor:'rgba(231,90,60,.35)'},
 eligibleCenter:{borderColor:colors.mustard},
 centerIndex:{position:'absolute',bottom:1,backgroundColor:colors.plum,paddingHorizontal:3,fontSize:12,color:colors.cream,textAlign:'center'},
 helper:{position:'absolute',alignSelf:'center',left:'20%',zIndex:10,
  paddingVertical:7,paddingHorizontal:12,backgroundColor:'#091626ef',
  borderWidth:1.5,borderColor:colors.cream,borderRadius:16,
  maxHeight:230,
  shadowColor:colors.plum,shadowOffset:{width:3,height:4},shadowOpacity:.8,elevation:4},
 helperContent:{alignItems:'center',gap:4,paddingBottom:3},
 helperTitle:{fontSize:15,color:colors.mustard,textAlign:'center'},
 helperHint:{fontSize:10,color:colors.cream,textAlign:'center'},
 helperButtons:{flexDirection:'row-reverse',gap:5,flexWrap:'wrap',
  alignItems:'center',justifyContent:'center'},
 smallButton:{minHeight:36,minWidth:62,paddingHorizontal:11,paddingVertical:5,
  borderRadius:23,backgroundColor:'#19bdae',borderWidth:2,borderColor:'#89f1da',
  alignItems:'center',justifyContent:'center'},
 smallSecondary:{backgroundColor:colors.cream,borderColor:colors.mustard},
 smallButtonText:{fontSize:15,color:colors.ink,textAlign:'center'},
 privateToggle:{color:colors.cream,fontSize:11,textDecorationLine:'underline'},
 memory:{maxWidth:410,flexDirection:'row-reverse',flexWrap:'wrap',gap:5,justifyContent:'center'},
 memoryLine:{borderRadius:7,padding:5,backgroundColor:colors.cream,gap:2},
 memoryTitle:{color:colors.plum,fontSize:10},
 memoryValue:{color:colors.plum,fontSize:11},
 infoText:{color:colors.cream,fontSize:12},

 resultPanel:{position:'absolute',left:'24%',top:'26%',width:'52%',borderRadius:14,
  padding:8,gap:4,alignItems:'center',borderWidth:2,borderColor:colors.mustard,
  backgroundColor:colors.panel,zIndex:15},
 resultDetails:{gap:3,alignItems:'center'},
 winner:{color:colors.mustard,fontSize:18,textAlign:'center'},
 resultText:{color:colors.cream,fontSize:11,textAlign:'center'},
 lobbyOverlay:{...StyleSheet.absoluteFillObject,zIndex:150,backgroundColor:colors.overlay,
  justifyContent:'center',alignItems:'center',padding:25},
 lobbyContent:{backgroundColor:colors.panel,borderRadius:27,borderColor:colors.line,
  borderWidth:2,padding:20,maxWidth:450,alignItems:'center',gap:15},
 setupScreen:{paddingHorizontal:12,paddingTop:5,paddingBottom:7},
 setupHeader:{flexDirection:'row-reverse',alignItems:'center',gap:12,
  justifyContent:'space-between',flexWrap:'wrap',marginBottom:7},
 gameTitle:{fontSize:19,color:colors.mustard},
 room:{color:colors.cream,fontSize:11},
 audioButton:{minHeight:40,justifyContent:"center",borderRadius:21,backgroundColor:'#104849',paddingHorizontal:7,paddingVertical:4},
 audioText:{fontSize:12,color:colors.cream},

});
