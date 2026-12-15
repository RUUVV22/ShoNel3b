import {Scene,SoundKey,IconKey,mid,Divider} from '../components/Midnight';
import {LayoutChoice} from '../components/LayoutChoice';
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
const Line = memo(function Line({line}) {
  return <Polyline points={line.points.join(' ')} stroke={ink[line.color]} fill="none"
    strokeWidth={line.size} strokeLinecap="round" strokeLinejoin="round"/>;
});

function Sketchpad({small,lines, editable, stroke, clear, undo, large}) {
  const [color,setColor]=useState(0);
  const [size,setSize]=useState(6);
  const [preview,setPreview]=useState(null);
  const width=useRef(0);
  const pending=useRef([]);
  const begins=useRef(true);
  const last=useRef(0);
  const point=({nativeEvent:{locationX,locationY}})=>[locationX,locationY].map((n,i)=>
    Math.max(0,Math.min(i?400:600,Math.round(n*600/width.current))));
  const append=(e,end)=>{
    if (!editable || !pending.current.length) return;
    const points=[...pending.current,...point(e)];
    const line={points,color,start:begins.current,size:color===6?14:size};
    if (end || points.length>=94 || Date.now()-last.current>65) {
      stroke(line);
      begins.current=false;
      pending.current=end?[]:points.slice(-2);
      last.current=Date.now();
      setPreview(null);
    } else {
      pending.current=points;
      setPreview(line);
    }
  };
  return <>
    <View style={st.frame}>
      <View testID="sketchpad" style={[st.pad,editable && Platform.OS==='web' && {touchAction:'none',cursor:'crosshair'}]}
        onLayout={e=>{width.current=e.nativeEvent.layout.width;}}
        onStartShouldSetResponder={()=>editable}
        onResponderGrant={e=>{begins.current=true;pending.current=point(e);last.current=Date.now();}}
        onResponderMove={e=>append(e,false)} onResponderRelease={e=>append(e,true)}
        onResponderTerminationRequest={()=>false} onResponderTerminate={()=>{pending.current=[];setPreview(null);}}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg viewBox="0 0 600 400" width="100%" height="100%">
            {lines.map((line,i)=><Line key={i} line={line}/>)}
            {preview && <Line line={preview}/>}
          </Svg>
        </View>
      </View>
    </View>
    {editable && <View style={[st.tools,small&&{gap:3},large&&{gap:14,padding:12}]}>
      {ink.map((c,i)=><Pressable key={c} accessibilityRole="button" accessibilityLabel={labels[i]}
        accessibilityState={{selected:color===i}} onPress={()=>setColor(i)}
        style={[st.swatch,small&&{width:26,height:26},large&&{width:54,height:54,borderRadius:30}, {backgroundColor:c},color===i&&st.focus]}>
        {color===i&&i!==6&&<Ionicons name="checkmark" color={i===2?colors.plum:colors.cream} size={20}/>}
        {i===6 && <Ionicons name="bandage-outline" color={colors.plum} size={19}/>}
      </Pressable>)}
      <Pressable accessibilityRole="button" accessibilityLabel={'السماكة '+size} onPress={()=>setSize(size===2?6:size===6?14:2)}
        style={{padding:6,flexDirection:'row',alignItems:'center',gap:5}}>
        {[2,6,14].map(n=><View key={n} style={{width:n+4,height:n+4,borderRadius:20,backgroundColor:colors.cream,borderWidth:size===n?2:0,borderColor:colors.blue}}/>)}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="تراجع" onPress={undo} disabled={!lines.length} style={{padding:5}}>
       <Ionicons name="arrow-undo" size={large?32:20} color={colors.cream}/>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="امسح اللوحة"  disabled={!lines.length} onPress={clear} style={{padding:7}}>
       <Ionicons name="trash-outline" size={21} color={colors.cream}/>
      </Pressable>
    </View>}
  </>;
}

export function DrawingScreen({navigation,viewport}) {
  const layout=useLayoutChoice('Drawing');
  const {gameState,actions,busyAction}=useGame();
  const {drawing:d,currentPlayerId:me,players,serverTime,hostId}=gameState;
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
  const padWidth=Math.min(viewport.width-(wide?Math.max(210,viewport.width*.32):16),Math.max(186,(viewport.height-(wide?short?126:159:276))*1.48),1200);
  const clock=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
  return <View style={{flex:1,padding:6,backgroundColor:colors.plum}}>
    <Scene id="draw"/>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:5,height:short?39:56}}>
      <IconKey size={short?35:42} label="العودة" onPress={navigation.goBack} icon="arrow-forward"/>
      <View style={[st.clock,remaining<11&&{backgroundColor:'#ab412d'}]}>
        <ArabicText weight="extraBold" style={{fontSize:short?20:29,textAlign:'center'}}>{done?'النتيجة النهائية':clock}</ArabicText>
      </View>
      <SoundKey size={short?35:42}/>
    </View>
    <View style={{flex:1,flexDirection:wide?(layout.compact?'row':'row-reverse'):'column',alignItems:'center',justifyContent:'center',gap:7,paddingVertical:3}}>
    <View style={[{width:padWidth,gap:5},d.phase==='PICK'&&st.panel]}>
      {d.phase==='PICK' && <>
        <ArabicText style={st.center}>{drawer?'اختار كلمة وارسمها بدون حروف':'الرسّام بختار كلمة، جهّز حالك للتخمين'}</ArabicText>
        {d.choices?.map(word=><PrimaryButton key={word} title={word} disabled={!!busyAction} onPress={()=>send('pick',word)}/>)}
      </>}

      {!done && d.phase!=='PICK' && <Sketchpad key={d.round+'-'+d.turn} lines={d.lines}
        small={padWidth<490} editable={drawer && d.phase==='DRAW'} stroke={line=>actions.stroke({...scope,...line})} clear={()=>send('clear')} undo={()=>send('undo')} large={padWidth>640}/>}
      {!drawer && d.phase==='DRAW' && (found?<ArabicText style={st.center}>صح! استنّى باقي الشلّة</ArabicText>:
        <View style={st.row}>
          <TextInput accessibilityLabel="تخمينك" placeholder="شو الرسمة؟" maxLength={30} style={st.input}
            value={guess} onChangeText={setGuess} onSubmitEditing={submit} returnKeyType="send"/>
          <PrimaryButton compact title="خمّن" onPress={submit} disabled={!guess.trim() || !!busyAction}/>
        </View>)}
    </View>
    <ScrollView style={[mid.panel,{padding:0,flex:1,alignSelf:'stretch',backgroundColor:'#081528f5',maxWidth:wide?viewport.width*.4:undefined}]}
     keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,justifyContent:'space-evenly',gap:short?6:11,padding:short?8:14,paddingBottom:36}}>
      <View style={st.row}>
       <ArabicText weight="extraBold" style={[mid.title,{flex:1,fontSize:short?24:wide?42:31}]}>ارسمها</ArabicText>
       <LayoutChoice layout={layout}/>
      </View>
      <ArabicText weight="bold" style={st.center}>{d.answer?(drawer?'كلمتك':'الكلمة'):(drawer?'إنت الرسّام':name(d.drawer)+' يرسم')}</ArabicText>
      {d.answer&&<ArabicText weight="extraBold" style={{color:colors.plum,backgroundColor:colors.cream,fontSize:short?23:31,padding:7,borderRadius:13,textAlign:'center'}}>{d.answer}</ArabicText>}
    <View style={d.messages.length?st.panel:null}>
      {d.messages.slice(0,5).map((m,i)=><ArabicText key={i} style={m.correct?st.heading:st.center}>
        {name(m.id)} {m.correct?'عرف الكلمة': ' • '+m.text}
      </ArabicText>)}
    </View>
    <Divider/>
    <ArabicText weight="extraBold" style={[mid.title,{fontSize:short?17:22}]}>النقاط</ArabicText>
    {ranking.map((id,index)=><View key={id} style={[st.score,layout.compact&&{padding:3}]}>
      <CharacterAvatar name={name(id)} index={d.players.indexOf(id)} size={short?30:wide?66:40}/>
      <ArabicText numberOfLines={1} weight="bold" style={[st.name,{flex:1,textAlign:'center'}]}>{name(id)}</ArabicText>
      <ArabicText weight="extraBold" style={[st.name,{paddingHorizontal:10,paddingVertical:3,backgroundColor:'#086668',borderWidth:1,borderColor:colors.gold,borderRadius:11}]}>{d.scores[id]}</ArabicText>
    </View>)}
    {hostId===me && <View style={st.row}>
      {done && <PrimaryButton title="جولة جديدة" onPress={actions.restartGame}/>}
      <PrimaryButton compact variant="ghost" title="العودة للّمة" onPress={actions.returnToLobby}/>
    </View>}
    </ScrollView></View></View>;
}
const st=StyleSheet.create({
  root:{width:'100%',maxWidth:780,alignSelf:'center',gap:9},
  clock:{minWidth:175,justifyContent:'center',borderWidth:1.5,borderColor:colors.gold,backgroundColor:'#07575c',flexDirection:'row',alignItems:'center',gap:4,borderRadius:14,paddingHorizontal:8,paddingVertical:2},
  panel:{backgroundColor:colors.plum,borderRadius:20,padding:12,gap:12},
  heading:{color:colors.mustard,textAlign:'center',fontSize:19},
  center:{textAlign:'center',fontSize:16},
  row:{flexDirection:'row-reverse',alignItems:'center',gap:8,justifyContent:'center',flexWrap:'wrap'},
  input:{flex:1,minHeight:46,backgroundColor:colors.cream,borderRadius:12,color:colors.plum,fontSize:17,textAlign:'right',paddingHorizontal:12},
  frame:{borderRadius:12,overflow:'hidden',borderWidth:2,borderColor:colors.mustard},
  pad:{width:'100%',aspectRatio:1.5,backgroundColor:ink[6]},
  tools:{padding:5,alignSelf:'center',backgroundColor:'#09152af7',borderWidth:1,borderColor:'#b6a077',borderRadius:18,flexDirection:'row-reverse',flexWrap:'wrap',justifyContent:'center',gap:7},
  swatch:{width:36,height:36,borderRadius:20,borderWidth:1,borderColor:colors.cream,alignItems:'center',justifyContent:'center'},
  focus:{borderWidth:4,borderColor:'#fff'},
  title:{fontSize:22,color:colors.plum},name:{fontSize:18,color:colors.cream},
  rank:{width:26,height:26,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:colors.plum},
  score:{gap:9,alignItems:'center',flexDirection:'row-reverse',justifyContent:'space-between',borderWidth:1,borderColor:'#496173',padding:5,borderRadius:26,backgroundColor:'#0d1b2f'},
});
