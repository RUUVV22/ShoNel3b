import {PartySheet} from '../components/PartySheet';
import {GameMenu} from '../components/GameMenu';
import {soundService} from '../services/sounds';
import {useLanguage} from '../context/LanguageContext';
import {GameHelp} from '../components/GameHelp';
import {SoundKey,IconKey,mid,Divider} from '../components/Midnight';
import {CharacterAvatar} from '../components/CharacterAvatar';
import {useLayoutChoice} from '../components/LayoutChoice';
import React, {memo, useEffect, useRef, useState} from 'react';
import {Platform, ScrollView, Pressable, StyleSheet, TextInput, View} from 'react-native';
import Svg, {Polyline} from 'react-native-svg';
import {Ionicons} from '@expo/vector-icons';
import {ScreenContainer} from '../components/ScreenContainer';
import {GameHeader} from '../components/GameHeader';
import {PrimaryButton} from '../components/PrimaryButton';
import {ArabicText} from '../components/ArabicText';
import {useGame} from '../context/GameContext';
import {colors} from '../theme/colors';

const ink = ['#121528','#ed4431','#ffb325','#239757','#1677e6','#7536cb','#fff9eb'];
const labels = ['أسود','برتقالي','ذهبي','أخضر','أزرق','بنفسجي','ممحاة'];
const tools = [
  ['pen','pencil','رسم حر','Freehand'],
  ['square','square-outline','مربع','Square'],
  ['triangle','triangle-outline','مثلث','Triangle'],
  ['circle','ellipse-outline','دائرة','Circle'],
];

// Keep a shape in one network stroke (at most 48 coordinate pairs).
function shapePoints(tool,x,y,endX,endY){
  const dx=endX-x,dy=endY-y;
  if(Math.max(Math.abs(dx),Math.abs(dy))<3)return [];
  const side=Math.min(Math.max(Math.abs(dx),Math.abs(dy)),
    dx===0?Math.max(x,600-x):dx<0?x:600-x,
    dy===0?Math.max(y,400-y):dy<0?y:400-y);
  const width=tool==='triangle'?Math.abs(dx):side;
  const height=tool==='triangle'?Math.abs(dy):width;
  if(Math.min(width,height)<3)return [];
  const left=dx<0||(dx===0&&x>300)?x-width:x;
  const top=dy<0||(dy===0&&y>200)?y-height:y;
  const right=left+width,bottom=top+height;
  const cx=left+width/2;
  if(tool==='circle'){
    const points=[];
    for(let i=0;i<=44;i++){
      const angle=i*Math.PI/22;
      points.push(Math.round(cx+width/2*Math.cos(angle)),Math.round(top+height/2*(1+Math.sin(angle))));
    }
    return points;
  }
  // Repeating each corner prevents the freehand smoother from cutting across it.
  const corners=tool==='square'
    ?[[left,top],[right,top],[right,bottom],[left,bottom]]
    :[[Math.round(cx),top],[right,bottom],[left,bottom]];
  return corners.flatMap(point=>[...point,...point]).concat(corners[0]);
}
// Cut the corners between samples while keeping the exact first and last points.
function smooth(points){
  if(points.length===4&&points[0]===points[2]&&points[1]===points[3]){
    // Some SVG engines omit the round cap on a zero-length segment.
    return [points[0],points[1],points[0]+.05,points[1]+.05];
  }
  if(points.length<=4)return points;
  const out=points.slice(0,2);
  for(let i=2;i<points.length;i+=2){
    const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y;
    out.push(x+dx*.25,y+dy*.25,x+dx*.75,y+dy*.75);
  }
  return out.concat(points.slice(-2));
}
const Line = memo(function Line({line}) {
  return <Polyline points={smooth(line.points).join(' ')} stroke={ink[line.color]} fill="none"
    strokeWidth={line.size} strokeLinecap="round" strokeLinejoin="round"/>;
});

const ConfirmedLines=memo(function ConfirmedLines({lines}){
  return lines.map((line,i)=><Line key={i} line={line}/>);
});

function Sketchpad({small,lines,editable,stroke,clear,undo,large,padWidth}) {
  const {t}=useLanguage();
  const [tool,setTool]=useState('pen');
  const anchor=useRef(null);
  const [color,setColor]=useState(0);
  const [size,setSize]=useState(6);
  const [preview,setPreview]=useState([]);
  const pad=useRef(null),bounds=useRef(null),live=useRef(null);
  const queued=useRef([]),frame=useRef(null),sequence=useRef(0);
  const send=useRef(stroke);
  send.current=stroke;
  const latest=lines[lines.length-1]?.seq || 0;
  React.useLayoutEffect(()=>{
    if(!editable){queued.current=[];live.current=null;anchor.current=null;setPreview([]);return;}
    sequence.current=Math.max(sequence.current,latest);
    queued.current=queued.current.filter(line=>line.seq>latest);
    setPreview(previous=>previous.filter(line=>!line.seq||line.seq>latest));
  },[latest,editable]);
  function paint(){
    const line=live.current;
    setPreview(line?.points.length>=4?[...queued.current,{...line,points:[...line.points]}]:[...queued.current]);
  }
  function flush(end){
    const line=live.current;
    if(!line)return;
    if(line.points.length>=4){
      const {since,...payload}=line;
      const batch={...payload,seq:++sequence.current};
      queued.current.push(batch);
      send.current(batch);
    }
    live.current=end?null:{...line,start:false,points:line.points.slice(-2),since:Date.now()};
  }
  function start(x,y){
    if(live.current)finish();
    anchor.current=tool==='pen'?null:{x,y,tool};
    live.current={points:anchor.current?[]:[x,y,x,y],color,size:color===6?14:size,start:true,since:Date.now()};
    paint();
  }
  function move(x,y){
    const line=live.current;
    if(!line)return;
    const origin=anchor.current;
    if(origin){
      line.points=shapePoints(origin.tool,origin.x,origin.y,x,y);
    }else{
      const pts=line.points;
      if(x===pts[pts.length-2]&&y===pts[pts.length-1])return;
      pts.push(x,y);
      if(pts.length>=94||Date.now()-line.since>=48)flush(false);
    }
    if(frame.current===null)frame.current=requestAnimationFrame(()=>{frame.current=null;paint();});
  }
  function finish(cancelled=false){
    if(!live.current)return;
    if(cancelled&&anchor.current)live.current=null;
    else flush(true);
    anchor.current=null;
    paint();
  }
  useEffect(()=>()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);},[]);
  // clientX/Y and the SVG screen matrix share a coordinate system, even when
  // the game stage is rotated or the in-app browser changes its toolbar height.
  useEffect(()=>{
    if(Platform.OS!=='web'||!editable)return;
    const node=pad.current,svg=node.querySelector('svg');
    let active=null;
    function sample(e,fn){
      const matrix=svg.getScreenCTM();
      if(!matrix)return;
      const inv=matrix.inverse();
      const events=fn===start?[]:e.getCoalescedEvents?.()||[];
      for(const pt of events.length?events:[e]){
        const x=inv.a*pt.clientX+inv.c*pt.clientY+inv.e;
        const y=inv.b*pt.clientX+inv.d*pt.clientY+inv.f;
        fn(clamp(x,600),clamp(y,400));
      }
    }
    function down(e){
      if(active!==null||e.button!==0)return;
      e.preventDefault();
      active=e.pointerId;
      node.setPointerCapture?.(active);
      sample(e,start);
    }
    function drag(e){if(e.pointerId===active)sample(e,move);}
    function up(e){
      if(e.pointerId!==active)return;
      if(e.type==='pointerup')sample(e,move);
      active=null;
      finish(e.type!=='pointerup');
    }
    const listeners={pointerdown:down,pointermove:drag,pointerup:up,pointercancel:up,lostpointercapture:up};
    for(const [name,fn] of Object.entries(listeners))node.addEventListener(name,fn);
    return ()=>{
      for(const [name,fn] of Object.entries(listeners))node.removeEventListener(name,fn);
    };
  },[editable,color,size,tool]);
  function clamp(n,max){return Math.max(0,Math.min(max,Math.round(n)));}
  function nativePoint(e,fn){
    const box=bounds.current;
    if(!box?.width||!box.height)return;
    const {locationX,locationY}=e.nativeEvent;
    fn(clamp(locationX*600/box.width,600),clamp(locationY*400/box.height,400));
  }
  const responders=Platform.OS==='web'?{}:{
    onStartShouldSetResponder:()=>editable,
    onResponderGrant:e=>nativePoint(e,start),
    onResponderMove:e=>nativePoint(e,move),
    onResponderRelease:e=>{nativePoint(e,move);finish();},
    onResponderTerminationRequest:()=>false,onResponderTerminate:()=>finish(true),
  };
  return <>
    <View style={[st.frame,{width:padWidth,alignSelf:'center'}]}>
      <View ref={pad} testID="sketchpad" style={[st.pad,editable && Platform.OS==='web' && {touchAction:'none',cursor:'crosshair',userSelect:'none'}]}
        onLayout={e=>{bounds.current=e.nativeEvent.layout;}} {...responders}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg viewBox="0 0 600 400" preserveAspectRatio="none" width="100%" height="100%">
            <ConfirmedLines lines={lines}/>
            {editable&&preview.filter(line=>!line.seq||line.seq>latest).map(line=><Line key={'pending'+(line.seq||0)} line={line}/>)}
          </Svg>
        </View>
      </View>
    </View>
    {editable && <View style={[st.tools,small&&{gap:3}]}>
      <View style={[st.toolGroup,small&&{gap:3}]}>
      {ink.map((c,i)=><Pressable key={c} accessibilityRole="button" accessibilityLabel={labels[i]}
        accessibilityState={{selected:color===i}} onPress={()=>{soundService.play('tap');setColor(i);if(i===6)setTool('pen');}}
        style={[st.swatch,small&&{width:30,height:30}, {backgroundColor:c},color===i&&st.focus]}>
        {color===i&&i!==6&&<Ionicons name="checkmark" color={i===2?colors.plum:colors.cream} size={20}/>}
        {i===6 && <Ionicons name="bandage-outline" color={colors.plum} size={19}/>}
      </Pressable>)}
      </View>
      <View style={[st.toolGroup,small&&{gap:2}]}>
      {tools.map(([id,icon,ar,en])=><Pressable key={id} accessibilityRole="button"
        accessibilityLabel={t(ar,en)} accessibilityState={{selected:tool===id}}
        onPress={()=>{soundService.play('tap');setTool(id);if(color===6)setColor(0);}}
        style={[st.tool,small&&{width:38,height:38},tool===id&&st.activeTool]}>
        <Ionicons name={icon} size={small?20:23} color={tool===id?'#091628':'#FFF1D7'}/>
      </Pressable>)}
      </View>
      <View style={[st.toolGroup,small&&{gap:1}]}>
      <Pressable accessibilityRole="button" accessibilityLabel={'السماكة '+size} onPress={()=>{soundService.play('tap');setSize(size===2?6:size===6?14:2);}}
        style={{padding:6,flexDirection:'row',alignItems:'center',gap:5}}>
        {[2,6,14].map(n=><View key={n} style={{width:n+4,height:n+4,borderRadius:20,backgroundColor:colors.cream,borderWidth:size===n?2:0,borderColor:colors.blue}}/>)}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="تراجع" onPress={undo} disabled={!lines.length} style={{padding:5}}>
       <Ionicons name="arrow-undo" size={large?32:20} color={colors.cream}/>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="امسح اللوحة"  disabled={!lines.length} onPress={clear} style={{padding:7}}>
       <Ionicons name="trash-outline" size={21} color={colors.cream}/>
      </Pressable>
      </View>
    </View>}
  </>;
}

export function DrawingScreen({navigation,viewport}) {
  const layout=useLayoutChoice('Drawing');
  const {gameState,actions,busyAction}=useGame();
  const {drawing:d,currentPlayerId:me,players,serverTime,hostId}=gameState;
  const {t}=useLanguage();
  const [hintOpen,setHintOpen]=useState(false);
  useEffect(()=>{setHintOpen(false);},[d.phase,d.round,d.turn]);
  const hints=d.hints||[];
  const previousHints=useRef(hints.length);
  useEffect(()=>{
    if(hints.length>previousHints.current)soundService.play('clue');
    previousHints.current=hints.length;
  },[hints.length]);
  const last=d.messages.find(m=>m.id===me);
  const seen=useRef(last?.seq);
  const phase=useRef(d.phase);
  useEffect(()=>{
    if(last && last.seq!==seen.current){
      soundService.play(last.correct?'correct':last.close?'close':'send');
    }else if(phase.current!==d.phase){
      soundService.play(d.phase==='RESULT'?'victory':d.phase==='REVEAL'?'clue':'turn');
    }
    phase.current=d.phase;
    seen.current=last?.seq;
  },[last?.seq,d.phase]);
  const [guess,setGuess]=useState('');
  const [remaining,setRemaining]=useState(0);
  const offset=useRef(0);
  useEffect(()=>{offset.current=serverTime-Date.now();},[serverTime]);
  useEffect(()=>{
    setGuess('');
    const tick=()=>setRemaining(Math.max(0,Math.ceil((d.deadline-Date.now()-offset.current)/1000)));
    tick();
    if (!d.deadline) return;
    const timer=setInterval(tick,500);
    return ()=>clearInterval(timer);
  },[d.deadline]);
  const scope={turn:d.turn,round:d.round};
  const send=(action,word)=>actions.gameAction({...scope,action,word});
  const name=id=>players.find(p=>p.id===id)?.name || 'لاعب';
  const drawer=d.drawer===me;
  const done=d.phase==='RESULT';
  const found=d.guessed.includes(me);
  const submit=async()=>{
    if (!guess.trim() || busyAction) return;
    if ((await send('guess',guess.trim())).ok) setGuess('');
  };
  const ranking=[...d.players].sort((a,b)=>d.scores[b]-d.scores[a]);
  const wide=viewport.width>viewport.height;
  const short=viewport.height<480;
  const columnWidth=Math.min(1200,viewport.width-(wide?Math.max(210,viewport.width*.32):16));
  const drawing=drawer&&d.phase==='DRAW';
  const reserve=wide?(drawing&&columnWidth<480?short?151:185:short?126:159):276;
  const padWidth=Math.min(columnWidth,Math.max(150,(viewport.height-reserve-(hints.length?30:0))*1.48));
  const clock=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
  return <View style={{flex:1,padding:6}}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:5,height:short?39:56}}>
      <GameMenu navigation={navigation}/>
      <ArabicText weight="extraBold" style={{fontSize:22,textAlign:'center'}}>{t('أُرسمها · جولة ','Draw It! · Round ')}{d.cycle}</ArabicText>
      <GameHelp id="DRAWING" size={short?35:42}/>
    </View>
    {hints.length>0&&d.phase==='DRAW'&&<ArabicText testID="hints" accessibilityLiveRegion="polite" weight="bold"
      style={{color:'#ffdc99',textAlign:'center',fontSize:short?13:16,backgroundColor:colors.panel,borderRadius:15,padding:3}}>
      {hints.map(h=>t(h.ar,h.en)).join('  /  ')}
    </ArabicText>}
    <View style={{flex:1,flexDirection:wide?(layout.compact?'row':'row-reverse'):'column',alignItems:'center',justifyContent:'center',gap:7,paddingVertical:3}}>
    <View style={[{width:drawing?Math.max(padWidth,Math.min(columnWidth,640)):padWidth,gap:5},d.phase==='PICK'&&st.panel]}>
      {d.phase==='PICK' && <>
        <ArabicText style={st.center}>{drawer?'اختار كلمة وارسمها بدون حروف':'الرسّام بختار كلمة، جهّز حالك للتخمين'}</ArabicText>
        {d.choices?.map(word=><PrimaryButton key={word} title={word} disabled={!!busyAction} onPress={()=>send('pick',word)}/>)}
      </>}

      {!done && d.phase!=='PICK' && <Sketchpad key={d.round+'-'+d.turn} lines={d.lines}
        padWidth={padWidth} small={columnWidth<640} editable={drawing} stroke={line=>actions.stroke({...scope,...line})} clear={()=>{soundService.play('leave');send('clear');}} undo={()=>{soundService.play('tap');send('undo');}} large={padWidth>640}/>}
      {!drawer && d.phase==='DRAW' && (found?<ArabicText style={st.center}>صح! استنّى باقي الشلّة</ArabicText>:
        <View>
          {last?.close&&<ArabicText dir={t('rtl','ltr')} accessibilityLiveRegion="polite" weight="extraBold" style={{textAlign:'center',color:'#ffd589',fontSize:17,backgroundColor:colors.panel,borderRadius:15,padding:3}}>{t('قرّبت! جرّب كمان مرة','So close! Try again')}</ArabicText>}
          <View style={st.row}>
          <TextInput accessibilityLabel="تخمينك" placeholder="شو الرسمة؟" maxLength={30} style={st.input}
            value={guess} onChangeText={setGuess} onSubmitEditing={submit} returnKeyType="send"/>
          <PrimaryButton compact title="خمّن" onPress={submit} disabled={!guess.trim() || !!busyAction}/>
        </View></View>)}
    </View>
    <ScrollView style={[{padding:0,flex:1,alignSelf:'stretch',backgroundColor:'transparent',maxWidth:wide?viewport.width*.4:undefined}]}
     keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,justifyContent:'flex-start',gap:short?6:11,padding:short?8:14,paddingBottom:36}}>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:7}}>
       <ArabicText weight="bold" numberOfLines={2} style={{color:'#6fe2d2',backgroundColor:'#ffffff0d',borderRadius:18,padding:8,flexShrink:1,fontSize:16}}>
        {done?t('الفائز · ','Winner · ')+name(d.winner):d.answer?(drawer?'كلمتك · ':'الكلمة · ')+d.answer:(drawer?'إنت الرسّام':name(d.drawer)+' يرسم')}
       </ArabicText>
       <ArabicText weight="extraBold" style={{fontSize:short?20:25,color:remaining<11?'#ff906f':colors.cream}}>{clock}</ArabicText>
      </View>
      {drawer&&d.phase==='DRAW'&&<PrimaryButton compact icon="bulb-outline"
        title={hints.length===2?t('استخدمت التلميحين','Both hints used'):t('أعطِ تلميح','Give a hint')+' ('+(2-hints.length)+'/2)'}
        disabled={hints.length>=2||!!busyAction} onPress={()=>setHintOpen(true)}/>}
      {hintOpen&&drawer&&d.phase==='DRAW'&&<PartySheet title={t('نعطيهم تلميح؟','Give a hint?')} close={()=>setHintOpen(false)}>
        <ArabicText>{hints.length?t('راح يظهر عدد الحروف للكل.','Everyone will see the word length.'):t('راح يظهر تصنيف الكلمة وأول حرف للكل.','Everyone will see the category and first letter.')}</ArabicText>
        <PrimaryButton title={t('شارك التلميح','Share hint')} disabled={!!busyAction} onPress={()=>{setHintOpen(false);send('hint');}}/>
      </PartySheet>}
    <View style={d.messages.length?st.panel:null}>
      {d.messages.slice(0,5).map((m,i)=><ArabicText key={i} style={m.correct?st.heading:st.center}>
        {name(m.id)} {m.correct?t('عرف الكلمة','guessed correctly'): ' • '+m.text}
      </ArabicText>)}
    </View>
    <Divider/>
    <ArabicText weight="extraBold" style={[mid.title,{fontSize:short?17:22}]}>{t('النقاط · الهدف ','Score · Goal ')}{d.target}</ArabicText>
    {ranking.map((id,index)=><View key={id} style={[st.score,layout.compact&&{padding:3}]}>
      <CharacterAvatar name={name(id)} index={players.find(p=>p.id===id)?.avatar??d.players.indexOf(id)} size={short?30:wide?66:40}/>
      <ArabicText numberOfLines={1} weight="bold" style={[st.name,{flex:1,textAlign:'center'}]}>{name(id)}</ArabicText>
      <ArabicText weight="extraBold" style={[st.name,{paddingHorizontal:10,paddingVertical:3,backgroundColor:'#086668',borderWidth:1,borderColor:colors.gold,borderRadius:11}]}>{d.scores[id]}</ArabicText>
    </View>)}
    {hostId===me && <View style={st.row}>
      {done && <PrimaryButton title={t('مباراة جديدة','Play again')} onPress={actions.restartGame}/>}
      <PrimaryButton compact variant="ghost" title="العودة للّمة" onPress={actions.returnToLobby}/>
    </View>}
    </ScrollView></View></View>;
}
const st=StyleSheet.create({
  root:{width:'100%',maxWidth:780,alignSelf:'center',gap:9},
  clock:{minWidth:145,justifyContent:'center',borderWidth:1.5,borderColor:colors.gold,backgroundColor:'#07575c',flexDirection:'row',alignItems:'center',gap:4,borderRadius:14,paddingHorizontal:8,paddingVertical:2},
  panel:{backgroundColor:colors.panel,borderRadius:20,padding:12,gap:12},
  heading:{color:colors.mustard,textAlign:'center',fontSize:19},
  center:{textAlign:'center',fontSize:16},
  row:{flexDirection:'row-reverse',alignItems:'center',gap:8,justifyContent:'center',flexWrap:'wrap'},
  input:{flex:1,minHeight:46,backgroundColor:colors.cream,borderRadius:12,color:colors.plum,fontSize:17,textAlign:'right',paddingHorizontal:12},
  frame:{borderRadius:23,overflow:'hidden',borderWidth:2,borderColor:colors.mustard},
  pad:{width:'100%',aspectRatio:1.5,backgroundColor:ink[6]},
  tools:{padding:5,alignSelf:'center',backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line,borderRadius:23,boxShadow:'0 4px 0 #041322',flexDirection:'row-reverse',flexWrap:'wrap',justifyContent:'center',gap:7},
  toolGroup:{flexDirection:'row-reverse',alignItems:'center',gap:5},
  tool:{width:40,height:40,borderRadius:20,alignItems:'center',justifyContent:'center'},
  activeTool:{backgroundColor:'#19BDAE',borderWidth:1,borderColor:'#fff1d7'},
  swatch:{width:36,height:36,borderRadius:20,borderWidth:1,borderColor:colors.cream,alignItems:'center',justifyContent:'center'},
  focus:{borderWidth:4,borderColor:'#fff'},
  title:{fontSize:22,color:colors.plum},name:{fontSize:18,color:colors.cream},
  rank:{width:30,height:30,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:colors.plum},
  score:{gap:9,alignItems:'center',flexDirection:'row-reverse',justifyContent:'space-between',borderWidth:1,borderColor:'#496173',padding:5,borderRadius:26,backgroundColor:'#0d1b2f'},
});
