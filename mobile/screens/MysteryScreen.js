import {IconKey,DockButton,SoundKey,Divider,mid} from '../components/Midnight';
import {useLayoutChoice} from '../components/LayoutChoice';
import React,{useState,useEffect} from 'react';
import Svg,{Defs,RadialGradient,Rect,Stop} from 'react-native-svg';
import {Animated,Alert,Platform,Image,Modal,Pressable,ScrollView,StyleSheet,View,useWindowDimensions} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {ScreenContainer} from '../components/ScreenContainer';
import {GameHeader} from '../components/GameHeader';
import {PrimaryButton} from '../components/PrimaryButton';
import {ArabicText} from '../components/ArabicText';
import {MysteryBoard,MysteryNotebook,DICE_IMAGES,PLACE_ART} from '../components/MysteryBoard';
import {PORTRAITS} from '../components/MysteryLobbyPicker';
import {useRoundInputs} from '../hooks/useRoundInputs';
import {useGame} from '../context/GameContext';
import {soundService} from '../services/sounds';
import {colors} from '../theme/colors';
import {useLanguage} from '../context/LanguageContext';
const ITEM_ART={
 'I:LANTERN':require('../../assets/mystery/item_lantern.png'),
 'I:KEY':require('../../assets/mystery/item_key.png'),
 'I:HAMMER':require('../../assets/mystery/item_hammer.png'),
 'I:ROPE':require('../../assets/mystery/item_rope.png'),
 'I:JUG':require('../../assets/mystery/item_jug.png'),
 'I:SCISSORS':require('../../assets/mystery/item_scissors.png'),
};
const LESSONS=[
 ['القضية','اختفى صندوق أمانة الحارة ليلة مهرجان الفوانيس! بتحاول تكشف مين أخذه، بأي مكان، وبأي غرض. السر محفوظ في ثلاث بطاقات مخفية لدى السيرفر.'],
 ['النردين','بدورك ارمي نردين، كل واحد من ١ إلى ٦. مجموعهم ٢ إلى ١٢ خطوة. ما في إعادة رمي بالدور نفسه.'],
 ['التنقل','اضغط على مربع أو مكان لمعاينة مساره عبر الأزقة. كل خطوة أفقية أو عمودية تحسب حركة، والقطري ممنوع. الفيروزي ضمن الرمية واللون الفاتح للمسار. قبل ما تتحرك لازم تضغط تأكيد.'],
 ['إذا الهدف بعيد','إذا المقهى ١٠ خطوات ورميتك ٧، شوف الطريق وحدد مربّع ذهبي قريب. تقدر تتابع للمقهى بالدور القادم. الحركات اللي ما تستعملها بتنتهي.'],
 ['الأماكن والأدوار','الأماكن إلها مداخل محددة. دخول مكان بيستهلك خطوة وبينهي الحركة. الممرات بتتسكر بوجود محقق، والغرف بتسع الكل. غرف الزوايا بينها ممرات سرية بدل الرمية.'],
 ['الدليل','بداخل المكان اقترح شخص وغرض، والمكان بيتحدد من موقعك. أول لاعب حسب ترتيب الأدوار معه بطاقة من الاقتراح لازم يكشفها إلك بالسر. الشخص المقترَح بينتقل للغرفة وبيقدر يقترح بدوره بدون رمية.'],
 ['دفتر المحقق','الدفتر إلك وحدك؛ سجل احتمالاتك واستبعاداتك. بطاقاتك والأدلة اللي شفتها ما بتنرسل للاعبين التانيين.'],
 ['الاتهام والفوز','اتهام نهائي صحيح بيفوز فوراً. الغلط بيخليك تخسر حق الاتهام، لكن بتضل تكشف بطاقات لمن يطلب منك. وإذا الكل أخطأ، بينكشف الحل من دون فائز.'],
 ['الانقطاع','التحديث أو إعادة الاتصال بيرجعوا مكانك والنرد والدفتر. إذا دور لاعب انقطع، المضيف بقدر يساعد في استكمال الجولة، وفي مهلة ١٥٠ ثانية لخمول الدور.'],
];
const LESSONS_EN=[
 ['The case','The neighborhood trust chest vanished during Lantern Festival! Discover who took it, where, and which item was involved. The server alone holds the three hidden solution cards.'],
 ['Two dice','Roll two six-sided dice on your turn. The total, 2–12, is your movement allowance. You cannot reroll.'],
 ['Movement','Tap a square or an entrance to preview a valid route. Only four-direction moves are allowed; each step costs one. Gold squares are within reach. Confirm your destination before moving.'],
 ['Too far?','If the café is 10 steps away but you roll 7, choose a reachable intermediate square on the previewed route. Resume moving next turn. Unused moves expire.'],
 ['Entrances','Enter a venue through its marked entrance. Entry costs one move and ends movement. Only rooms can be shared. Corner rooms have secret passages instead of rolling.'],
 ['Evidence','Inside a venue, suggest a suspect and item; the venue is determined by your current position. The first player in order with a matching evidence card privately shows one. If nobody can disprove, investigate further.'],
 ['Your notebook','Track which cards you own, which have been revealed to you, and your private exclusions or possibilities. Other players never see your notebook.'],
 ['Final accusation','A correct accusation wins. An incorrect one permanently removes your right to accuse, but you still reveal cards when required. If everyone is wrong, the solution is shown without a winner.'],
 ['Reconnect','Refreshing restores your position, dice, hand and notebook. The host can recover a disconnected player’s action; inactive turns also timeout after 150 seconds.'],
];
const labels={ROLL:'ارمِ النردين',MOVE:'وين بدك تروح؟',SUGGEST:'مين وراها؟',DISPROVE:'كشف الدليل',POST_SUGGEST:'راجع المعلومات',TURN_END:'خلّص دورك',RESULT:'انكشفت الحقيقة'};
const labelsEn={ROLL:'Roll two dice',MOVE:'Choose a destination',SUGGEST:'Make a suggestion',DISPROVE:'Disprove the suggestion',POST_SUGGEST:'Review the evidence',TURN_END:'Finish your turn',RESULT:'Mystery solved'};
const MYSTERY_INPUT_DEFAULTS=Object.freeze({suspect:null,item:null,accSuspect:null,accLocation:null,accItem:null});
const artFor=(game,id)=>{
 if(id?.startsWith('I:'))return ITEM_ART[id];
 if(id?.startsWith('S:'))return PORTRAITS[id.slice(2)];
 if(id?.startsWith('L:'))return PLACE_ART[id.slice(2)];
 return null;
};
const cardName=(game,id,language='ar')=>{const c=game.cards.find(c=>c.id===id);return (language==='en'?c?.englishName:c?.name)||'—';};
function Options({title,values,value,onChange}){
 return <View style={st.optionsWrap}>
  <ArabicText weight="bold" style={st.caption}>{title}</ArabicText>
  <View style={st.optionGrid}>{values.map(o=><Pressable key={o.id} onPress={()=>onChange(o.id)}
     accessibilityRole="radio" accessibilityState={{selected:value===o.id}}
     style={[st.option,value===o.id&&st.optionSelected]}>
     <ArabicText style={st.optionText}>{o.name}</ArabicText>
   </Pressable>)}</View>
 </View>;
}
function EvidenceCard({game,id}){
 const {language}=useLanguage();
 const image=artFor(game,id);
 return <View style={st.evidenceCard}>
  <Ionicons name={id.startsWith('S:')?'person':id.startsWith('L:')?'home':'key'} size={14} color="#ffce77"/>
  {image?<Image source={image} resizeMode="contain" style={st.evidenceImage}/>:null}
  <ArabicText weight="bold" style={st.evidenceName}>{cardName(game,id,language)}</ArabicText>
 </View>;
}
function PanelModal({visible,close,children}){
 return visible?<View style={[StyleSheet.absoluteFill,{zIndex:100}]}>
  <View style={st.modalBackground}><ScrollView contentContainerStyle={st.modalScroll}>
    <View style={st.modalPanel}><Pressable accessibilityRole="button" accessibilityLabel="إغلاق" onPress={close} style={st.close}>
     <Ionicons name="close-circle" size={29} color={'#dfb974'}/>
    </Pressable>{children}</View>
  </ScrollView></View>
 </View>:null;
}
function InvestigationCue({active}){
 const opacity=React.useRef(new Animated.Value(0)).current;
 useEffect(()=>{
   // The server announces SUGGEST before the local piece finishes walking.
   // Yield to the movement effect so a single cue follows the landing.
   const timer=setTimeout(()=>{
     if(active)soundService.play('investigation');
     Animated.timing(opacity,{
       toValue:active?1:0,duration:active?520:320,useNativeDriver:Platform.OS!=='web',
     }).start();
   },active?100:0);
   return ()=>{clearTimeout(timer);opacity.stopAnimation();};
 },[active,opacity]);
 return <Animated.View testID="investigation-edges" pointerEvents="none"
   style={[StyleSheet.absoluteFill,{opacity}]}>
   <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
     <Defs>
       <RadialGradient id="caseEdges" cx="50%" cy="50%" r="70%">
         <Stop offset="0.52" stopColor="#000" stopOpacity={0}/>
         <Stop offset="0.73" stopColor="#000" stopOpacity={.20}/>
         <Stop offset="0.9" stopColor="#000" stopOpacity={.50}/>
         <Stop offset="1" stopColor="#000" stopOpacity={.9}/>
       </RadialGradient>
     </Defs>
     <Rect width="100" height="100" fill="url(#caseEdges)"/>
   </Svg>
 </Animated.View>;
}

export function MysteryScreen({navigation,viewport}){
  const layout=useLayoutChoice('Mystery');
 const {language,t}=useLanguage();
 const {gameState,actions,busyAction}=useGame();
 const {width,height}=viewport;
 const [walking,setWalking]=useState(false);
 const [focus,setFocus]=useState(null);
 const [eventsOpen,setEvents]=useState(false);
 const narrow=width<height;
 const compact=height<590;
 const bar=compact?42:58;
 const side=narrow?0:Math.max(192,width*.292,width-14-(height-bar-6));
 const boardWidth=Math.min(width-side-14,narrow?height-bar-175:(height-bar-6));

 const [cardsOpen,setCardsOpen]=useState(false);
 const [notesOpen,setNotesOpen]=useState(false);
 const [helpOpen,setHelpOpen]=useState(false);
 const [lesson,setLesson]=useState(0);
 const [accOpen,setAccOpen]=useState(false);
 const game=gameState?.mystery;
 const previous=React.useRef(game);
 useEffect(()=>{
   const prior=previous.current;
   if(prior && game && prior.phase!=='RESULT' && game.phase==='RESULT'){
     soundService.play(game.winnerId===gameState.currentPlayerId?'victory':'defeat');
   }else if(prior && game && prior.activePlayerId!==game.activePlayerId && game.activePlayerId===gameState.currentPlayerId){
     soundService.play('turn');
   }
   previous.current=game;
 },[game,gameState?.currentPlayerId]);
 useEffect(()=>{
   setFocus(null);
   setAccOpen(false);
   setNotesOpen(false);
   setCardsOpen(false);
   setHelpOpen(false);
 },[game?.round,game?.phase==='RESULT']);
 useEffect(()=>setAccOpen(false),[game?.turnsTaken]);
 const {values,setField,reset,submitAndReset}=useRoundInputs(
   MYSTERY_INPUT_DEFAULTS,`${gameState?.roomId}:${game?.round}:${game?.turn}:${game?.phase}`
 );
 const {suspect,item,accSuspect,accLocation,accItem}=values;
 const lessonText=language==='en'?LESSONS_EN:LESSONS;
 if(!game)return null;
 const me=gameState.players.find(p=>p.id===gameState.currentPlayerId);
 const active=game.activePlayerId===me?.id;
 const isHost=Boolean(me?.isHost);
 const wide=width>960,phone=width<650,busy=busyAction==='game:action';
 const current=gameState.players.find(p=>p.id===game.activePlayerId);
 const playerName=id=>gameState.players.find(p=>p.id===id)?.name||t('لاعب','Player');
 const nameOf=id=>cardName(game,id,language);
 const canAccuse=active&&game.mayAccuse&&['ROLL','MOVE','SUGGEST','POST_SUGGEST','TURN_END'].includes(game.phase);
 const liveLocation=game.entrances.find(e=>e.tile===game.positions[me?.id]);
 const currentLocation=game.locations.find(l=>l.id===liveLocation?.id);
 const suspectOptions=game.suspects.map(s=>({id:'S:'+s.id,name:t(s.name,s.englishName)}));
 const placeOptions=game.locations.map(l=>({id:'L:'+l.id,name:t(l.name,l.englishName)}));
 const itemOptions=game.items.map(i=>({id:'I:'+i.id,name:t(i.name,i.englishName),}));
 const send=async payload=>{
   if(walking&&payload.action!=='note')return;
   const result=await actions.gameAction(payload);
   const cue={roll:'dice','show-evidence':'clue',suggest:'caseOpen',accuse:'turn'}[payload.action];
   if(result?.ok && cue) soundService.play(cue);
   return result;
 };
 const closeCase=()=>{
   const message=t('تنهي التحقيق وترجع كل اللاعبين للّمة؟','End this case for everyone?');
   if(Platform.OS==='web'){
     if(window.confirm(message)) actions.closeCase();
   } else Alert.alert(t('إنهاء التحقيق','End case'),message,[
     {text:t('إلغاء','Cancel'),style:'cancel'},{text:t('تأكيد','Confirm'),onPress:actions.closeCase}
   ]);
 };
 const roster=<View style={st.roster}>
  {game.players.map(id=>{
    const member=gameState.players.find(p=>p.id===id);
    const playing=game.activePlayerId===id;
    const diameter=compact?34:narrow?38:Math.min(78,(side-44)/game.players.length-5);
    return <View key={id} style={[st.rosterItem,playing&&{borderRadius:8},!member?.connected&&{opacity:.5}]}>
      <Image source={PORTRAITS[game.characters[id]]} style={[st.portrait,{width:diameter,height:diameter},narrow&&{width:38},playing&&st.rosterActive]}/>
      <ArabicText weight="bold" numberOfLines={1} style={[st.rosterName,playing&&{color:'#dfb974'}]}>{id===me.id?t('أنت','You'):member?.name}</ArabicText>
    </View>;
  })}
 </View>;
 const board=<View style={st.boardArea}>
  <MysteryBoard setWalking={setWalking} focus={focus} game={game} disabled={!active||game.phase!=='MOVE'||busy}
    onPreview={(tile,confirm)=>send(confirm?{action:'move'}:{action:'preview',destination:tile})}/>
 </View>;
 const turnPanel=walking?<View style={st.turnPanel}><ArabicText style={st.turnHelp}>{t('القطعة تتحرّك…','Moving…')}</ArabicText></View>:<View style={st.turnPanel}>
  <ArabicText weight="extraBold" style={st.turnTitle}>{active?t('دورك يا ','Your turn, ')+me.name:t('دور ','Playing: ')+current?.name}</ArabicText>
  {(!active||game.phase!=='ROLL')&&<ArabicText style={st.turnHelp}>{t(labels[game.phase],labelsEn[game.phase])}</ArabicText>}
  {game.phase==='ROLL'&&<View style={st.dice}>{[5,3].map(n=><Image key={n} source={DICE_IMAGES[n]} style={{width:compact?39:74,height:compact?39:74}}/>)}</View>}
  {game.phase==='ROLL'&&active?<PrimaryButton compact={compact} accessibilityLabel={t('ارمِ النردين','Roll two dice')} title={t('ارمِ النرد','Roll dice')} disabled={busy} onPress={()=>send({action:'roll'})}/>:null}
  {active&&game.phase==='MOVE'&&game.preview&&<>
    <ArabicText style={st.turnHelp}>{game.preview.cost} {t('من','of')} {game.allowance} {t('خطوات','steps')}</ArabicText>
    {game.preview.reachable?<PrimaryButton title={t('تأكيد الحركة','Confirm move')} disabled={busy} onPress={()=>send({action:'move'})}/>:
      <PrimaryButton title={t('قرّبني ضمن الرمية','Preview closest step')} disabled={busy} onPress={()=>send({action:'preview',destination:game.preview.path[game.allowance]})}/>}
  </>}
  {active&&game.phase==='MOVE'?<PrimaryButton compact variant="ghost" disabled={busy} title={t('إنهاء الدور بدون حركة','Skip movement')} onPress={()=>send({action:'end'})}/>:null}
  {game.passage && <PrimaryButton variant="ghost" title={t('ممر سرّي إلى ','Secret passage to ')+nameOf('L:'+game.passage)}
    onPress={()=>send({action:'passage'})} disabled={busy}/>}
  {game.mayStay && <PrimaryButton variant="ghost" title={t('اقتراح من الغرفة الحالية','Suggest here')}
    onPress={()=>send({action:'stay'})} disabled={busy}/>}
  {game.phase==='POST_SUGGEST'&&active&&<ArabicText style={st.turnHelp}>
    {game.revealedTo.at(-1)?.turn===game.turnsTaken+1?t('الدليل الخاص: ','Private evidence: ')+nameOf(game.revealedTo.at(-1).card):t('ما حد معه دليل مطابق','No matching evidence')}
  </ArabicText>}
  {game.dice?<View style={st.dice}>{game.dice.map((n,i)=><Image key={i} source={DICE_IMAGES[n]} style={st.die}/>)}
   <ArabicText weight="extraBold" style={st.diceText}>{game.allowance} {t('خطوة','steps')}</ArabicText></View>:null}
  {game.phase==='SUGGEST'&&active?<View style={st.form}>
    <ArabicText weight="extraBold" style={st.locationTag}>{t('المكان الحالي: ','Current location: ')}{t(currentLocation?.name,currentLocation?.englishName)}</ArabicText>
    <Options title={t('مين المشتبه فيه؟','Who is the suspect?')} values={suspectOptions} value={suspect} onChange={value=>setField('suspect',value)}/>
    <Options title={t('بأي غرض؟','Which item?')} values={itemOptions} value={item} onChange={value=>setField('item',value)}/>
    <PrimaryButton title={t('قدّم الاقتراح','Make suggestion')} disabled={!suspect||!item||busy} onPress={()=>submitAndReset(()=>send({action:'suggest',suspect,item}))}/>
    <PrimaryButton compact variant="ghost" disabled={busy} title={t('تجاوز الاقتراح وإنهاء دوري','Skip suggestion and end turn')} onPress={()=>send({action:'end'})}/>
  </View>:null}
  {game.phase==='DISPROVE'?<View style={st.form}>
     <ArabicText style={st.turnHelp}>{t('الاقتراح: ','Suggestion: ')}{nameOf(game.suggestion?.suspect)} / {nameOf(game.suggestion?.location)} / {nameOf(game.suggestion?.item)}</ArabicText>
     {me?.id===game.pendingResponderId?<><ArabicText weight="bold" style={st.warning}>{t('عندك دليل مطابق! اختر بطاقة واحدة لإظهارها فقط لصاحب الاقتراح.','You have matching evidence! Reveal one card privately to the investigator.')}</ArabicText>
       <View style={st.choices}>{game.eligibleEvidence.map(id=><Pressable key={id} disabled={busy} accessibilityRole="button"
         accessibilityLabel={t('اكشف الدليل: ','Reveal evidence: ')+nameOf(id)} onPress={()=>send({action:'show-evidence',card:id})}><EvidenceCard game={game} id={id}/></Pressable>)}</View></>
      :<ArabicText style={st.turnHelp}>{t('بنستنى ','Waiting for ')}{playerName(game.pendingResponderId)}{t(' يعرض الدليل بسرية.',' to reveal evidence privately.')}</ArabicText>}
    </View>:null}
  {active&&['POST_SUGGEST','TURN_END'].includes(game.phase)?<PrimaryButton title={t('أنهِ دوري','End turn')} disabled={busy} onPress={()=>send({action:'end'})}/>:null}
  {canAccuse?<PrimaryButton compact variant="gold" title={t('اتهام نهائي','Final accusation')} onPress={()=>setAccOpen(true)}/>:null}
  {me&&!game.mayAccuse?<ArabicText style={st.warning}>{t('فقدت حق الاتهام، بس بتقدر تكشف الأدلة.','You can no longer accuse, but you must still disprove suggestions.')}</ArabicText>:null}
  {isHost&&game.canRecover?<PrimaryButton compact variant="ghost" title={t('تجاوز إجراء لاعب منقطع','Recover disconnected player action')} disabled={busy} onPress={()=>send({action:'recover'})}/>:null}
 </View>;
 const events=<View style={st.events}><ArabicText weight="extraBold" style={st.title}>{t('آخر أحداث الحارة','Public Event Log')}</ArabicText>
  {game.log.slice(-10).reverse().map((entry,i)=><ArabicText key={i} style={st.eventText}>• {language==='en'?entry.en:entry.text}</ArabicText>)}
 </View>;
 const result=<View style={st.result}>
  <Image source={require('../../assets/tabletops/palace.jpg')} style={st.resultArt} resizeMode="cover"/>
  <ArabicText weight="extraBold" style={st.resultTitle}>{game.winnerId?t('انكشفت الحقيقة!','Mystery Solved!'):t('خلصت القضية من دون فائز','Nobody solved the case')}</ArabicText>
  {game.winnerId?<ArabicText style={st.resultText}>{playerName(game.winnerId)} {t('حل القضية!','solved the case!')}</ArabicText>:null}
  <ArabicText style={st.resultText}>{t('مين؟ ','Who? ')}{nameOf(game.solution?.[0])}</ArabicText>
  <ArabicText style={st.resultText}>{t('وين؟ ','Where? ')}{nameOf(game.solution?.[1])}</ArabicText>
  <ArabicText style={st.resultText}>{t('بأي غرض؟ ','With what item? ')}{nameOf(game.solution?.[2])}</ArabicText>
  {isHost?<><PrimaryButton title={t('جولة جديدة','Play again')} onPress={actions.restartGame}/><PrimaryButton title={t('نرجع للّمة','Return to room')} variant="ghost" onPress={actions.returnToLobby}/></>:null}
 </View>;
 const tools=[
   ['arrow-forward','العودة',navigation.goBack],
   ['albums-outline',t('بطاقاتي','Cards'),()=>setCardsOpen(true)],
   ['book-outline',t('دفتري','Notes'),()=>setNotesOpen(true)],
   ['list-outline','أحداث الحارة',()=>setEvents(true)],
   ['help-circle-outline','كيف نلعب؟',()=>setHelpOpen(true)]
 ];
 return <View style={{flex:1,overflow:'hidden'}}>
   <View style={{height:bar,paddingHorizontal:7,alignItems:'center',flexDirection:'row',gap:6}}>
     <IconKey label="العودة" icon="arrow-forward" onPress={navigation.goBack} size={compact?36:44}/>
     <View style={{flex:1}}/>
     {tools.slice(3).map(([icon,title,action])=><IconKey key={icon} label={title} icon={icon} onPress={action} size={compact?36:42}/>)}
     <SoundKey size={compact?36:42}/>
   </View>
   {game.phase==='RESULT'?<ScrollView contentContainerStyle={{padding:14}}>{result}</ScrollView>:<>
     <View style={{flex:1,flexDirection:narrow?'column':layout.compact?'row':'row-reverse',alignItems:'center',justifyContent:'center',gap:6}}>
       <View style={{width:boardWidth}}>{board}</View>
       <ScrollView key={game.phase+game.turnsTaken+Boolean(game.preview)} style={[mid.panel,{padding:0,backgroundColor:'#091525f5',flexGrow:0,flexShrink:1,width:narrow?'98%':side,height:narrow?height-bar-boardWidth-8:height-bar-6}]}
        contentContainerStyle={{flexGrow:1,justifyContent:'space-evenly',gap:compact?3:9,padding:compact?6:14,paddingBottom:22}}>
         <ArabicText weight="extraBold" style={[mid.title,{fontSize:compact?23:Math.min(side*.14,49)}]}>مين وراها</ArabicText>
         <Divider/>
         {roster}
         {focus&&<PrimaryButton compact title={t('الخريطة','Map')} icon="map-outline" onPress={()=>setFocus(null)}/>}
         {turnPanel}
         <View style={{flexDirection:'row-reverse',gap:8}}>
          {tools.slice(1,3).map(([icon,title,action])=><DockButton key={icon} title={title} icon={icon} onPress={action}/>)}
         </View>
         {!focus&&<PrimaryButton compact variant="ghost" icon="locate-outline" title={t('موقعي','My position')} onPress={()=>setFocus(game.positions[me?.id]||game.positions[game.activePlayerId])}/>}
       </ScrollView>
     </View>
     <InvestigationCue active={active&&game.phase==='SUGGEST'&&!walking}/>
     <PanelModal visible={eventsOpen} close={()=>setEvents(false)}>
       {events}
       {isHost&&<PrimaryButton compact title="إنهاء التحقيق والعودة للّمة" onPress={closeCase}/>}
     </PanelModal>
     <PanelModal visible={cardsOpen} close={()=>setCardsOpen(false)}>
     <View style={st.handPanel}>
      <ArabicText weight="extraBold" style={st.title}>{t('أوراقك السرية','Your private cards')} ({game.hand.length})</ArabicText>
      <ArabicText style={st.handHint}>{t('أنت فقط بتشوف أوراقك. الأدلة اللي وصلت إلك بتكون بالدفتر.','Only you can see these cards. Previously revealed evidence is saved in your notebook.')}</ArabicText>
      <View style={st.choices}>
       {game.hand.map(id=><EvidenceCard key={id} game={game} id={id}/>)}
      </View>
     </View>
     </PanelModal>
   </>}
   <PanelModal visible={notesOpen} close={()=>setNotesOpen(false)}><MysteryNotebook game={game} busy={busy} send={send}/></PanelModal>
   <PanelModal visible={accOpen&&canAccuse} close={()=>{setAccOpen(false);reset();}}>
    <ArabicText weight="extraBold" style={st.turnTitle}>{t('اتهام نهائي','Final accusation')}</ArabicText>
    <ArabicText style={st.warning}>{t('إذا أخطأت، بتفقد حق الاتهام؛ فكّر منيح قبل التأكيد!','Wrong accusations permanently remove your right to accuse. Choose carefully!')}</ArabicText>
    <Options title={t('مين؟','Who?')} values={suspectOptions} value={accSuspect} onChange={value=>setField('accSuspect',value)}/>
    <Options title={t('وين؟','Where?')} values={placeOptions} value={accLocation} onChange={value=>setField('accLocation',value)}/>
    <Options title={t('بأي غرض؟','Which item?')} values={itemOptions} value={accItem} onChange={value=>setField('accItem',value)}/>
    <PrimaryButton title={t('أكيد، قدّم اتهامي','Confirm final accusation')} disabled={!accSuspect||!accLocation||!accItem||busy}
      onPress={async()=>{const r=await submitAndReset(()=>send({action:'accuse',suspect:accSuspect,location:accLocation,item:accItem}));if(r?.ok)setAccOpen(false);}}/>
   </PanelModal>
   <PanelModal visible={helpOpen} close={()=>setHelpOpen(false)}>
    <Image source={require('../../assets/tabletops/palace.jpg')} style={st.tutorialArt}/>
    <ArabicText weight="extraBold" style={st.turnTitle}>{lessonText[lesson][0]} ({lesson+1}/{LESSONS.length})</ArabicText>
    <ArabicText style={st.lessonText}>{lessonText[lesson][1]}</ArabicText>
    <View style={st.actions}><PrimaryButton compact variant="ghost" title={t('السابق','Previous')} disabled={lesson===0} onPress={()=>setLesson(v=>v-1)}/>
     <PrimaryButton compact title={lesson===LESSONS.length-1?t('خلصنا','Done'):t('التالي','Next')} onPress={()=>lesson===LESSONS.length-1?(setHelpOpen(false),setLesson(0)):setLesson(v=>v+1)}/>
    </View>
   </PanelModal>
 </View>;
}
const st=StyleSheet.create({
 root:{width:'100%',maxWidth:1220,alignSelf:'center',gap:13,paddingBottom:50},
 wide:{flexDirection:'row',gap:14,alignItems:'flex-start'},boardColumn:{flex:2.2,gap:13,minWidth:0},sidebar:{flex:1,gap:13,minWidth:300},
 roster:{backgroundColor:'transparent',borderColor:'#966b44',borderWidth:0,padding:0,borderRadius:9,gap:4,flexDirection:'row-reverse',marginTop:0},
 title:{color:'#091628f5',fontSize:18},
 rosterItem:{flex:1,alignItems:'center',gap:3,minWidth:0},
 rosterActive:{borderColor:'#f8c544',borderWidth:3,shadowColor:'#ffd650',shadowRadius:7,shadowOpacity:1,shadowOffset:{width:0,height:0}},
 portrait:{width:27,height:27,maxWidth:'100%',borderRadius:40,borderColor:'#78475C',borderWidth:2},
 rosterName:{maxWidth:'100%',fontSize:13,color:colors.cream},
 boardArea:{gap:9},
 turnPanel:{backgroundColor:'transparent',borderWidth:0,borderColor:'#dfb974',borderRadius:18,padding:9,gap:7},
 turnTitle:{textAlign:'center',fontSize:21,color:'#ffdd98',borderBottomWidth:1,borderColor:'#855731',paddingBottom:6},turnHelp:{fontSize:13,color:colors.cream,lineHeight:21},
 warning:{fontSize:14,color:'#FFC38A',lineHeight:22},
 dice:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:9,flexWrap:'wrap'},
 die:{width:44,height:44},diceText:{fontSize:22,color:'#dfb974'},
 form:{gap:11},locationTag:{backgroundColor:'#dfb974',padding:10,borderRadius:10,fontSize:15,color:'#091628f5'},
 optionsWrap:{gap:7},caption:{fontSize:16,color:colors.cream},
 optionGrid:{flexDirection:'row-reverse',flexWrap:'wrap',gap:7},
 option:{minHeight:44,justifyContent:"center",borderColor:'#dfb974',borderWidth:2,backgroundColor:colors.cream,borderRadius:11,padding:9,minWidth:70,flexShrink:1},
 optionSelected:{backgroundColor:'#dfb974',borderColor:colors.coral},
 optionText:{fontSize:13,color:'#091628f5',textAlign:'center'},
 choices:{flexDirection:'row-reverse',justifyContent:'center',gap:7,flexWrap:'wrap'},
 evidenceCard:{width:105,backgroundColor:'#112738',padding:5,borderRadius:12,borderWidth:2,borderColor:'#dfb974',alignItems:'center',gap:5},
 evidenceImage:{height:84,width:84,borderRadius:8},evidenceName:{fontSize:13,color:colors.cream,textAlign:'center'},
 actions:{flexDirection:'row-reverse',flexWrap:'wrap',alignItems:'center',justifyContent:'space-evenly',gap:7},
 menu:{flex:1,justifyContent:'center',minHeight:46,flexDirection:'row-reverse',gap:5,padding:4,backgroundColor:'#091628f5',borderRadius:10,alignItems:'center'},
 menuText:{fontSize:13,color:colors.cream},
 handPanel:{padding:12,backgroundColor:colors.cream,borderRadius:15,borderWidth:2,borderColor:'#091628f5',gap:8},
 handHint:{fontSize:12,color:colors.inkMuted},
 events:{padding:14,borderRadius:15,borderWidth:2,borderColor:'#091628f5',backgroundColor:colors.cream,gap:7},
 eventText:{fontSize:13,color:'#091628f5',textAlign:'right'},
 result:{backgroundColor:'#091628f5',borderRadius:18,padding:20,gap:11},
 resultArt:{width:'100%',height:170,borderRadius:14},
 resultTitle:{color:'#dfb974',fontSize:27,textAlign:'center'},
 resultText:{color:colors.cream,fontSize:17,textAlign:'center'},
 modalBackground:{flex:1,justifyContent:'center',backgroundColor:'#21131ECC',padding:10},
 modalScroll:{flexGrow:1,justifyContent:'center',alignItems:'center',paddingVertical:22},
 modalPanel:{width:'100%',maxWidth:650,borderColor:'#f8c544',borderWidth:3,shadowColor:'#ffd650',shadowRadius:7,shadowOpacity:1,shadowOffset:{width:0,height:0},backgroundColor:'#091628f5',padding:16,borderRadius:18,gap:12},
 close:{alignSelf:'flex-start'},lessonText:{color:colors.cream,fontSize:18,lineHeight:29,textAlign:'right'},
 tutorialArt:{height:120,width:'100%',borderRadius:10},
});
