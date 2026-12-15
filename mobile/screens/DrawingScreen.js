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

const ink = [colors.plum,colors.coral,colors.mustard,'#47725a','#42738e','#865285','#fff9eb'];
const labels = ['برقوقي','برتقالي','ذهبي','أخضر','أزرق','بنفسجي','ممحاة'];
const Line = memo(function Line({line}) {
  return <Polyline points={line.points.join(' ')} stroke={ink[line.color]} fill="none"
    strokeWidth={line.size} strokeLinecap="round" strokeLinejoin="round"/>;
});

function Sketchpad({small,lines, editable, stroke, clear}) {
  const [color,setColor]=useState(0);
  const [size,setSize]=useState(6);
  const [preview,setPreview]=useState(null);
  const width=useRef(0);
  const pending=useRef([]);
  const last=useRef(0);
  const point=({nativeEvent:{locationX,locationY}})=>[locationX,locationY].map((n,i)=>
    Math.max(0,Math.min(i?400:600,Math.round(n*600/width.current))));
  const append=(e,end)=>{
    if (!editable || !pending.current.length) return;
    const points=[...pending.current,...point(e)];
    const line={points,color,size:color===6?14:size};
    if (end || points.length>=94 || Date.now()-last.current>65) {
      stroke(line);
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
        onResponderGrant={e=>{pending.current=point(e);last.current=Date.now();}}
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
    {editable && <View style={[st.tools,small&&{gap:4}]}>
      {ink.map((c,i)=><Pressable key={c} accessibilityRole="button" accessibilityLabel={labels[i]}
        accessibilityState={{selected:color===i}} onPress={()=>setColor(i)}
        style={[st.swatch,small&&{width:29,height:29}, {backgroundColor:c},color===i&&st.focus]}>
        {color===i&&i!==6&&<Ionicons name="checkmark" color={i===2?colors.plum:colors.cream} size={20}/>}
        {i===6 && <Ionicons name="bandage-outline" color={colors.plum} size={19}/>}
      </Pressable>)}
      <PrimaryButton compact variant="ghost" style={small&&{paddingHorizontal:6}} title={'السماكة '+size} onPress={()=>setSize(size===2?6:size===6?14:2)}/>
      <PrimaryButton compact variant="red" style={small&&{paddingHorizontal:6}} title="امسح اللوحة" disabled={!lines.length} onPress={clear}/>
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
  const padWidth=Math.min(viewport.width-(wide?248:10),Math.max(192,(viewport.height-(wide?174:286))*1.48),900);
  return <View style={{flex:1,flexDirection:wide?(layout.compact?'row':'row-reverse'):'column',alignItems:'center',backgroundColor:colors.cream,padding:5}}>
    <View style={[st.panel,{width:padWidth,maxHeight:viewport.height-10,gap:4,padding:5,borderRadius:layout.compact?10:20}]}>
      <View style={[st.row,{gap:6}]}>
       {!layout.compact&&<Ionicons name="brush" color={colors.mustard} size={16}/>}
       <ArabicText weight="extraBold" numberOfLines={1} adjustsFontSizeToFit style={[st.heading,{flexShrink:1}]}>
        {done?'النتيجة النهائية':(drawer?'إنت الرسّام':name(d.drawer)+' يرسم')+'  ·  '+(d.turn+1)+' من '+d.players.length}
      </ArabicText>
       {!done&&<View style={[st.clock,remaining<11&&{backgroundColor:colors.coral}]}>
         <Ionicons name="timer-outline" color={colors.plum} size={15}/>
         <ArabicText weight="extraBold" style={{color:colors.plum}}>{remaining}</ArabicText>
       </View>}
      </View>
      {d.phase==='PICK' && <>
        <ArabicText style={st.center}>{drawer?'اختار كلمة وارسمها بدون حروف':'الرسّام بختار كلمة، جهّز حالك للتخمين'}</ArabicText>
        {d.choices?.map(word=><PrimaryButton key={word} title={word} disabled={!!busyAction} onPress={()=>send('pick',word)}/>)}
      </>}
      {d.answer && <ArabicText weight="bold" style={st.center}>{'الكلمة هي '+d.answer}</ArabicText>}
      {!done && d.phase!=='PICK' && <Sketchpad key={d.round+'-'+d.turn} lines={d.lines}
        small={padWidth<345} editable={drawer && d.phase==='DRAW'} stroke={line=>actions.stroke({...scope,...line})} clear={()=>send('clear')}/>}
      {!drawer && d.phase==='DRAW' && (found?<ArabicText style={st.center}>صح! استنّى باقي الشلّة</ArabicText>:
        <View style={st.row}>
          <TextInput accessibilityLabel="تخمينك" placeholder="شو الرسمة؟" maxLength={30} style={st.input}
            value={guess} onChangeText={setGuess} onSubmitEditing={submit} returnKeyType="send"/>
          <PrimaryButton compact title="خمّن" onPress={submit} disabled={!guess.trim() || !!busyAction}/>
        </View>)}
    </View>
    <ScrollView style={{flex:1,alignSelf:'stretch'}} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:7,padding:6,paddingBottom:38}}>
    <GameHeader layout={layout} title="ارسمها" subtitle={gameState.roomId+' • '+d.round} onBack={navigation.goBack}/>
    <View style={d.messages.length?st.panel:null}>
      {d.messages.slice(0,5).map((m,i)=><ArabicText key={i} style={m.correct?st.heading:st.center}>
        {name(m.id)} {m.correct?'عرف الكلمة': ' • '+m.text}
      </ArabicText>)}
    </View>
    {hostId===me && <View style={st.row}>
      {done && <PrimaryButton title="جولة جديدة" onPress={actions.restartGame}/>}
      <PrimaryButton compact variant="ghost" title="العودة للّمة" onPress={actions.returnToLobby}/>
    </View>}
    <View style={[st.row,{justifyContent:'flex-start'}]}>
      <Ionicons name="trophy-outline" color={colors.plum} size={20}/>
      <ArabicText weight="extraBold" style={st.title}>ترتيب الرسّامين</ArabicText>
    </View>
    {ranking.map((id,index)=><View key={id} style={[st.score,layout.compact&&{padding:5},id===me&&{backgroundColor:'#ffdea2'}]}>
      <View style={st.rank}><ArabicText weight="extraBold" style={{color:colors.cream}}>{index+1}</ArabicText></View>
      <ArabicText weight="bold" numberOfLines={1} style={[st.name,{flex:1,textAlign:'right'}]}>{name(id)}{me===id?' • أنت':''}</ArabicText>
      <ArabicText weight="extraBold" style={st.name}>{d.scores[id]}</ArabicText>
    </View>)}
    </ScrollView></View>;
}
const st=StyleSheet.create({
  root:{width:'100%',maxWidth:780,alignSelf:'center',gap:9},
  clock:{backgroundColor:colors.mustard,flexDirection:'row',alignItems:'center',gap:4,borderRadius:14,paddingHorizontal:8,paddingVertical:2},
  panel:{backgroundColor:colors.plum,borderRadius:20,padding:12,gap:12},
  heading:{color:colors.mustard,textAlign:'center',fontSize:19},
  center:{textAlign:'center',fontSize:16},
  row:{flexDirection:'row-reverse',alignItems:'center',gap:8,justifyContent:'center',flexWrap:'wrap'},
  input:{flex:1,minHeight:46,backgroundColor:colors.cream,borderRadius:12,color:colors.plum,fontSize:17,textAlign:'right',paddingHorizontal:12},
  frame:{borderRadius:12,overflow:'hidden',borderWidth:2,borderColor:colors.mustard},
  pad:{width:'100%',aspectRatio:1.5,backgroundColor:ink[6]},
  tools:{flexDirection:'row-reverse',flexWrap:'wrap',justifyContent:'center',gap:7},
  swatch:{width:38,height:38,borderRadius:12,borderWidth:1,borderColor:colors.cream,alignItems:'center',justifyContent:'center'},
  focus:{borderWidth:4,borderColor:'#fff'},
  title:{fontSize:22,color:colors.plum},name:{fontSize:16,color:colors.plum},
  rank:{width:26,height:26,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:colors.plum},
  score:{gap:9,alignItems:'center',flexDirection:'row-reverse',justifyContent:'space-between',borderWidth:2,borderColor:colors.plum,padding:9,borderRadius:16,backgroundColor:'#fff9ec'},
});
