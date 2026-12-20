import React,{useState,useMemo,useEffect} from 'react';
import {View,ScrollView,Image,AppState,Platform,StyleSheet} from 'react-native';
import {useGame} from '../context/GameContext';
import {useLanguage} from '../context/LanguageContext';
import {GameHelp} from '../components/GameHelp';
import {GameMenu} from '../components/GameMenu';
import {surface} from '../theme/party';
import {roles,teams} from '../../shared/mafia/roles';
import {Board} from './Board';
import {Setup,Key,T,row} from './Setup';
import {activate,useEnabled} from './audio';
import {art} from './images';

const phaseNames={SETUP:'تجهيز الحارة',DEAL:'توزيع الكروت',CARD:'كرْتك السرّي',INTRO:'بداية الحكاية',NIGHT:'حلّ الليل',WAKE:'النداء',ACTION:'الصحوة',READ:'اقرأ بصمت',SLEEP:'وقت النوم',DAWN:'الفجر',TALK:'النقاش',VOTE:'التصويت',DEFENSE:'الدفاع',VERDICT:'النتيجة',SETTLE:'حسم الأحداث',ENDING:'نهاية الحكاية',FINISHED:'النتائج'};
const reason={mob:'المافيا حسمت العدد',town:'الحارة تخلّصت من المافيا والقاتل',survivor:'تحقّق شرط البقاء',revenge:'الهدف خرج بالتصويت',jester:'المهرّج طلع بالتصويت',killer:'القاتل آخر واحد',draw:'تعادل',stalemate:'تعادل بعد ثلاث دورات بدون خروج'};
function Results({g,host,actions,name}){
 const list=ids=>ids.map(name).join('، ');
 return <ScrollView contentContainerStyle={{gap:10,padding:16,paddingBottom:50}}>
  <T size={23} color="#f6c673">{reason[g.win.key]}</T><T>{list(g.win.ids)}</T>
  {host&&<View style={row}><Key active onPress={actions.restartGame}>نلعب كمان مرة</Key><Key onPress={actions.returnToLobby}>نرجع للّمة</Key></View>}
  <View style={row}>{Object.entries(g.cards).map(([id,k])=><View key={id} style={[surface,{padding:10,width:126}]}>
   <Image source={art[k]} style={{width:90,height:126,alignSelf:'center'}}/><T>{name(id)}</T><T color="#f6c673">{roles[k].name}</T></View>)}</View>
  {g.target&&<T>هدف الثأر · {name(g.target)}</T>}
  {g.history.map((entry,i)=><View key={i} style={[surface,{padding:10}]}>
   <T color="#6fe2d2">ليلة {entry.night} · {entry.ballot?'تصويت':entry.shot?'حسم الأحداث':'الأفعال'}</T>
   {Object.entries(entry.moves||{}).map(([role,entries])=>Object.entries(entries).map(([id,targets])=>
    <T key={role+id}>{name(id)} · {roles[role].name} ← {list(targets)||'امتنع'}</T>))}
   {Object.entries(entry.info||{}).map(([id,notes])=>notes.map((n,j)=><T key={id+j}>{name(id)} · {n.answer}</T>))}
   {entry.hits?.map((h,j)=><T key={j}>{roles[h.k].name} ← {name(h.target)} {h.guard?'تحويل إلى '+name(h.guard):''} {h.stopped||h.armor?'صدّ':'خروج'}</T>)}
   {entry.ballot&&<><T>{Object.entries(entry.ballot.counts).map(([id,n])=>name(id)+' '+n).join(' · ')}</T>
    <T>{entry.ballot.tie?'إعادة':entry.ballot.out?name(entry.ballot.out):'بلا خروج'}</T>
    {Object.entries(entry.ballot.votes||{}).map(([id,t])=><T key={id}>{name(id)} ← {name(t)}</T>)}</>}
   {entry.shot&&<T>{name(entry.hunter)} ← {name(entry.shot)}</T>}
  </View>)}
 </ScrollView>;
}
function Timer({deadline,offset}){
 const [now,set]=useState(Date.now);
 useEffect(()=>{const task=setInterval(()=>set(Date.now()),300);return ()=>clearInterval(task);},[]);
 const left=Math.max(0,Math.ceil((deadline-now-offset)/1000));
 return <T size={18}>{String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0')}</T>;
}
function Table({g,players,me,send,viewport,name,busy,host}){
 const [openSeq,setOpen]=useState(null),[selection,setSelection]=useState(null);
 const open=openSeq===g.seq,peek=value=>setOpen(value?g.seq:null);
 const draft=selection?.seq===g.seq?selection.ids:null,choose=ids=>setSelection({seq:g.seq,ids});
 const [hidden,hide]=useState(false);
 const [size,measure]=useState(null);
 const {phase,option,mine}=g;
 const night=['NIGHT','WAKE','ACTION','READ','SLEEP'].includes(phase);
 const chosen=draft||g.choice||[];
 const select=id=>choose(option.count===1?[id]:chosen.includes(id)?chosen.filter(t=>t!==id):[...chosen.slice(-1),id]);
 useEffect(()=>{
  const update=inactive=>{if(inactive){peek(false);choose(null);}hide(inactive);};
  const sub=AppState.addEventListener('change',state=>update(state!=='active'));
  const blur=()=>update(true),focus=()=>update(false),change=()=>update(document.hidden);
  if(Platform.OS==='web'){
   window.addEventListener('blur',blur);window.addEventListener('focus',focus);document.addEventListener('visibilitychange',change);
  }
  return ()=>{sub.remove();if(Platform.OS==='web'){window.removeEventListener('blur',blur);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',change);}};
 },[]);
 const wide=viewport.width>viewport.height;
 const height=size?Math.min(size.height,wide?size.width*.69:size.width*.6):0;
 const showPrivate=!hidden&&mine;
 const tally=g.result;
 return <View style={{flex:1,flexDirection:wide?'row-reverse':'column',padding:6,gap:7}}>
  <View onLayout={({nativeEvent:{layout}})=>measure(layout)} style={{flex:wide?1:undefined,height:wide?undefined:Math.min(viewport.height*.43,viewport.width*.6),justifyContent:'center'}}>
   {size&&height>0&&<Board g={hidden?{...g,option:null}:g} players={players} me={me} width={size.width} height={height} night={night} chosen={hidden?[]:chosen} select={select}/>}
   {open&&showPrivate&&<View style={[StyleSheet.absoluteFill,{alignItems:'center',justifyContent:'center',backgroundColor:'#030b18f7'}]}>
    <Image source={art[mine.role]} style={{height:'77%',aspectRatio:5/7}} resizeMode="contain"/>
    <Key onPress={()=>peek(false)}>خبّي الكرت</Key>
   </View>}
  </View>
  <View style={[surface,{overflow:'hidden',width:wide?Math.min(370,viewport.width*.35):'100%',flex:wide?undefined:1,backgroundColor:night?'#071326':'#102b43'}]}>
  <ScrollView key={g.seq} style={{flex:1}} contentContainerStyle={{padding:10,gap:7,paddingBottom:38}}>
   <T size={16} color="#e9ba72">{g.story.place} · {g.story.title}</T>
   {g.cue&&<T size={16}>{g.cue.text}</T>}
   {g.phase==='CARD'&&<T>شوف دورك قبل ما يخلص الوقت</T>}
   {showPrivate&&!night&&<Key onPress={()=>peek(!open)} active={!open}>{open?'إخفاء':'شوف كرْتك'}</Key>}
   {showPrivate&&phase==='READ'&&mine.notes.filter(n=>n.night===g.night).map((n,i)=><T key={i} color="#ffd481">{n.targets.map(name).join('، ')} · {n.answer}</T>)}
   {showPrivate&&(open||night)&&<>
    <T color="#70e0cf">{roles[mine.role].name} {mine.charges!=null?' · المتبقّي '+mine.charges:''}</T>
    <T>{roles[mine.role].detail}</T>
    {mine.target&&<T>{mine.fallback?'هدفك الآن البقاء':'هدفك '+name(mine.target)}</T>}
    {mine.allies&&<T>فريقك · {mine.allies.map(name).join('، ')}</T>}
    {Object.entries(mine.votes||{}).map(([id,ts])=><T key={id}>{name(id)} ← {ts.map(name).join('، ')||'امتنع'}</T>)}
   </>}
   {showPrivate&&open&&mine.notes.slice().reverse().map((n,i)=><T key={i} color="#ffd481">{n.night} · {n.targets.map(name).join('، ')} {n.answer}</T>)}
   {g.dead[me]&&!option&&<T>متفرّج · تابع بصمت</T>}
   {option&&!hidden&&<>
    <T>{option.kind==='shot'?'قرارك الأخير':option.kind==='vote'?'صوّت بسرّية':option.count===2?'اختار كرسيين':'اختار من الطاولة'}</T>
    <View style={row}>
     <Key active disabled={!!busy||chosen.length!==option.count} onPress={()=>{send({action:option.kind,targets:chosen});choose(null);}}>تأكيد</Key>
     <Key disabled={!!busy} onPress={()=>{send({action:option.kind,targets:[]});choose(null);}}>امتناع</Key>
    </View>
    {g.choice&&<T color="#68d9cc">{g.choice.length?'اختيارك · '+g.choice.map(name).join('، '):'ما في اختيار مسجّل'}</T>}
    <View style={row}>{option.targets.map(id=><Key key={id} active={chosen.includes(id)} onPress={()=>select(id)}>{name(id)}</Key>)}</View>
   </>}
   {phase==='TALK'&&showPrivate&&<>
    {mine.role==='mayor'&&!g.mayor&&<Key onPress={()=>send({action:'mayor'})}>اكشف إني العمدة للكل</Key>}
    <Key disabled={mine.ready} onPress={()=>send({action:'ready'})}>{mine.ready?'بانتظار الإجماع':'جاهز للتصويت'}</Key>
   </>}
   {!night&&<>
    {g.mayor&&<T>العمدة · {name(g.mayor)}</T>}
    {g.silent&&!g.dead[g.silent]&&<T>ممنوع يحكي · {name(g.silent)}، بقدر يصوّت</T>}
    {g.candidates&&<T>المرشّحين · {g.candidates.map(name).join('، ')}</T>}
    {tally&&<T>{Object.entries(tally.counts).map(([k,v])=>name(k)+' '+v).join(' · ')}</T>}
    {Object.entries(tally?.votes||{}).map(([k,v])=><T key={k}>{name(k)} ← {name(v)}</T>)}
    {g.events.slice().reverse().map((event,i)=><T key={i}>{event.night} · {event.out.map(o=>[name(o.id),roles[o.role]?.name||teams[o.team]].filter(Boolean).join(' — ')).join('، ')||'ما طلع حدا'}</T>)}
   </>}
  </ScrollView></View>
 </View>;
}
export function MafiaScreen({navigation,viewport}){
 const {gameState:s,actions,busyAction,serverUrl,muted,toggleMute}=useGame();
 const {t}=useLanguage(),enabled=useEnabled();
 const offset=useMemo(()=>s.serverTime-Date.now(),[s.serverTime]);
 const g=s.mafia,me=s.currentPlayerId,host=s.hostId===me;
 if(!g)return null;
 const send=a=>actions.gameAction({...a,seq:g.seq,round:g.round});
 const name=id=>id==='skip'?'ما نطلّع حدا':g.names?.[id]||s.players.find(p=>p.id===id)?.name||'—';
 return <View style={{flex:1,paddingTop:3}}>
  <View style={[row,{justifyContent:'space-between',paddingHorizontal:9}]}>
   <GameMenu navigation={navigation} size={34}/>
   <T size={16}>{t('مافيا','Mafia')} · {phaseNames[g.phase]}</T>
   {!!g.deadline&&<Timer deadline={g.deadline} offset={offset}/>}
   {host&&!enabled&&!muted&&g.story&&<Key onPress={activate}>فعّل الراوي</Key>}
   <GameHelp id="MAFIA" size={34}/>
  </View>
  {g.phase==='SETUP'?<Setup {...{g,host,send,serverUrl,muted,toggleMute}} width={viewport.width} players={s.players} busy={!!busyAction}/>:
   g.phase==='FINISHED'?<Results {...{g,host,actions,name}}/>:
   <Table key={g.round} {...{g,send,viewport,me,name,host}} busy={busyAction} players={s.players}/>}
 </View>;
}
