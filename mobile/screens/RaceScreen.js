import {GameMenu} from '../components/GameMenu';
import React,{useEffect,useRef,useState} from 'react';
import {View,Image,ScrollView,StyleSheet,Pressable} from 'react-native';
import {ArabicText as Text} from '../components/ArabicText';
import {GameHelp} from '../components/GameHelp';
import {IconKey,SoundKey,mid} from '../components/Midnight';
import {PrimaryButton} from '../components/PrimaryButton';
import {useGame} from '../context/GameContext';
import {useLanguage} from '../context/LanguageContext';
import {soundService} from '../services/sounds';

const sheets=[require('../../assets/midnight/race0.jpg'),require('../../assets/midnight/race1.jpg'),require('../../assets/midnight/race2.jpg')];
// Actual row boundaries vary a little on the three illustrated sheets.
const rows=[[0,218,431,643,837,1038,1254],[0,237,455,682,900,1090,1254],[0,208,420,638,853,1046,1248]];
function Picture({id,size}){
 const sheet=Math.floor(id/36),row=Math.floor(id%36/6),col=id%6;
 const edges=rows[sheet],height=edges[row+1]-edges[row],scale=size/Math.max(height,edges[6]/6);
 const width=edges[6]*scale;
 return <View testID="race-picture" style={{direction:'ltr',width:size,height:size,overflow:'hidden',borderRadius:22,backgroundColor:'#fff9ef'}}>
   <View style={{direction:'ltr',position:'absolute',overflow:'hidden',width:width/6,height:height*scale,left:(size-width/6)/2,top:(size-height*scale)/2}}>
     <Image source={sheets[sheet]} resizeMode="stretch" style={{position:'absolute',width,height:width,left:-col*width/6,top:-edges[row]*scale}}/>
   </View>
 </View>;
}
export function RaceScreen({navigation,viewport:{width,height}}){
 const {gameState:g,actions,busyAction}=useGame();
 const {t}=useLanguage();
 const s=g.race;
 const me=g.players.find(p=>p.id===g.currentPlayerId);
 const [now,setNow]=useState(g.serverTime);
 const last=useRef(s.turn);
 useEffect(()=>{
   const delta=g.serverTime-Date.now();
   setNow(g.serverTime);
   if(s.winner){soundService.play(s.winner===me.team?'victory':'defeat');return;}
   if(s.last&&last.current!==s.turn) soundService.play(s.last?.correct?'correct':'wrong');
   last.current=s.turn;
   const timer=setInterval(()=>setNow(Date.now()+delta),75);
   return ()=>clearInterval(timer);
 },[s.turn,s.winner,g.serverTime]);
 const wide=width>height;
 const size=Math.max(112,Math.min(340,width*(wide?.39:.67),height*(wide?.64:.34)));
 const waiting=now<s.start;
 const mine=s.team===me.team;
 const ready=mine&&!waiting&&!busyAction&&now<s.deadline;
 const teamName=id=>id==='RED'?t('البرتقالي','Orange'):t('الأزرق','Blue');
 const activeColor=s.team==='RED'?'#ff8d58':'#7fc6ff';
 const clocks=<View style={st.row}>{['RED','BLUE'].map(id=>{
   const on=s.team===id;
   const left=on?Math.max(0,s.deadline-Math.max(now,s.start)):s.remaining[id];
   return <View key={id} style={[st.clock,{backgroundColor:id==='RED'?'#632f24':'#113a67',borderColor:on?'#ffcf80':'transparent'}]}>
     <Text weight="bold" style={st.center}>{teamName(id)} · {s.scores[id]}/{s.target}</Text>
     <Text weight="extraBold" style={[st.center,{fontSize:wide?25:30,color:left<6000?'#ffe475':'white'}]}>{(left/1000).toFixed(1)}</Text>
   </View>;
 })}</View>;
 return <ScrollView contentContainerStyle={{flexGrow:1,padding:10,gap:8}}>
   <View style={st.row}>
    <GameMenu navigation={navigation}/>
    <Text weight="extraBold" style={[mid.title,{flex:1,fontSize:22}]}>{t('سباق الصور · جولة ','Picture Race · Round ')}{s.heat}</Text>
    <GameHelp id="RACE"/>
   </View>
   <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:14,flexDirection:wide?'row':'column'}}>
    <View style={{alignItems:'center',gap:7}}>

     <View style={{padding:5,borderRadius:23,backgroundColor:'#fff1d7',transform:[{rotate:'-3deg'}]}}>
       {waiting||s.winner?<Image source={require('../../assets/midnight/race3.jpg')} style={{width:size,height:size,borderRadius:22}}/>:<Picture id={s.id} size={size}/>}
     </View>
    </View>
    <View style={[{gap:9,width:wide?'51%':'100%',maxWidth:560,padding:10,backgroundColor:'transparent'}]}>
     {clocks}
     <Text weight="extraBold" style={[st.center,{color:activeColor,fontSize:19}]}>{s.winner?t('فاز الفريق ','Winner • ')+teamName(s.winner):waiting?(s.lastWinner?teamName(s.lastWinner)+t(' كسب الجولة · ',' won the round · '):t('استعدوا ','Ready '))+Math.ceil((s.start-now)/1000):mine?t('دوركم، شو بالصورة؟','Your turn! What is it?'):t('دور الفريق ','Playing • ')+teamName(s.team)}</Text>
     {!s.winner&&<View style={[st.row,{flexWrap:'wrap'}]}>{s.choices.map((c,index)=>
       <Pressable accessibilityRole="button" key={index} disabled={!ready} testID={'answer-'+index}
        onPress={()=>actions.gameAction({action:'answer',turn:s.turn,round:s.round,index})}
        style={({pressed})=>[st.answer,{backgroundColor:ready?(pressed?'#146f70':'#19344b'):'#20334c'}]}>
        <Text weight="extraBold" style={[st.center,{color:ready?'#fff1d7':'#c1d0e4',fontSize:17}]}>{waiting?'…':t(c.ar,c.en)}</Text>
       </Pressable>)}</View>}
     {s.last&&<Text style={st.center}>{g.players.find(p=>p.id===s.last.playerId)?.name} · {s.last.correct?t('إجابة صحيحة','Correct'):t('خطأ، خصم ٣ ثواني','Miss, 3 seconds lost')}</Text>}
     {me.isHost&&s.winner&&<PrimaryButton compact title={t('العب من جديد','Rematch')} onPress={actions.restartGame}/>}
     {me.isHost&&<PrimaryButton compact variant="ghost" title={t('العودة للّمة','Back to room')} onPress={actions.returnToLobby}/>}
    </View>
   </View>
 </ScrollView>;
}
const st=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,alignSelf:'stretch'},
 center:{textAlign:'center',color:'#fff1d7',fontSize:15},
 clock:{flex:1,minWidth:100,padding:5,borderRadius:23,borderWidth:1},
 answer:{width:'47%',minHeight:47,justifyContent:'center',borderRadius:23,borderColor:'#ffffff2e',borderWidth:2,boxShadow:'0 4px 0 #041121',padding:5},
});
