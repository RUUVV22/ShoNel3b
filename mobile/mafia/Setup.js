import React,{useState} from 'react';
import {Pressable,View,Image,ScrollView} from 'react-native';
import {ArabicText} from '../components/ArabicText';
import {PartySheet} from '../components/PartySheet';
import {useLanguage} from '../context/LanguageContext';
import {surface} from '../theme/party';
import {roles,settings,teams,labels,check} from '../../shared/mafia/roles';
import {art} from './images';
import {activate,previewVoice} from './audio';

export const row={flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:6};
export function T({children,style,size=15,color='#fff1d7',...rest}){
 return <ArabicText {...rest} weight="bold" style={[{fontSize:size,color,textAlign:'center',lineHeight:size+7},style]}>{children}</ArabicText>;
}
// Night actions never call the global button audio or haptics.
export function Key({children,onPress,active,disabled,style,id}){
 return <Pressable accessibilityRole="button" accessibilityLabel={String(children)} testID={id} disabled={disabled}
  accessibilityState={{disabled:!!disabled,selected:!!active}} onPress={onPress}
  style={({pressed})=>[{borderRadius:18,minHeight:36,minWidth:36,justifyContent:'center',paddingHorizontal:10,paddingVertical:5,
    borderWidth:1,borderColor:active?'#90f9ec':'#47718a',backgroundColor:active?'#38d7c4':'#17354e',opacity:disabled?.5:pressed?.8:1},style]}>
   <T size={14} color={active?'#051b27':'#fff1d7'}>{children}</T>
 </Pressable>;
}
export function Details({role,onClose}){
 const r=roles[role];
 if(!r)return null;
 return <PartySheet title={r.name} close={onClose}>
  <Image source={art[role]} style={{width:116,height:162,alignSelf:'center'}}/>
  <T color="#ffcd81">{teams[r.team]} · {r.max===1?'نسخة واحدة لتفادي تضارب القدرة':r.max===2?'كرتان معًا':'يُسمح بالتكرار'}</T>
  <T>{r.detail}</T>
  <T>{r.team==='mob'?'بتصوّت كمان مع كل المافيا. بتفوزوا عند التعادل العددي أو التفوّق بعد خروج القاتل.':r.team==='town'?'بتفوزوا إذا ضلّ حدا من الحارة بعد خروج المافيا والقاتل.':''}</T>
  <T>{r.wake?'انتظر نداءك. السجن يمنع الفعل، والتعطيل يمنع القدرة الفردية.':'ما إلك صحوة فردية.'}</T>
 </PartySheet>;
}
export function Setup({g,players,host,send,busy,serverUrl,muted,toggleMute,width}){
 const {t}=useLanguage();
 const [tab,open]=useState('mob'),[detail,explain]=useState(null),[enabled,set]=useState(false);
 const {counts,total,errors,warnings}=check(g.deck,g.rules,players.length);
 if(players.some(p=>!p.connected))errors.push('لازم الكل يكون متصل');
 const selected=g.preview.find(v=>v.intro);
 const adjust=(action,value,key)=>send({action,value,...(key?{key}:{})});
 const columns=Math.max(2,Math.floor((width-26)/157)),w=Math.floor((width-28-8*columns)/columns);
 const [times,setTimes]=useState(false);
 return <>
 <View style={{gap:5,paddingHorizontal:8}}>
  <T color={errors.length?'#ffb185':'#67e9d6'}>{t('اخترت','Selected')} {total} / {players.length}    ·    {Object.entries(counts).map(([k,n])=>teams[k]+' '+n).join('   ')}</T>
  <View style={row}>{Object.entries({...teams,settings:'القوانين',story:'الحكاية'}).map(([k,v])=><Key key={k} active={tab===k} onPress={()=>open(k)}>{v}</Key>)}</View>
 </View>
 <ScrollView key={tab} contentContainerStyle={{padding:10,gap:9}} style={{flex:1,minHeight:0}}>
 {errors.concat(warnings).map(v=><T key={v} color="#ffc799">{v}</T>)}
 {teams[tab]&&<>
 {host&&<View style={row}>{Object.entries({classic:'كلاسيكي',advanced:'متقدّم',chaos:'فوضى',custom:'مخصّص'}).map(([k,v])=>
  <Key key={k} disabled={busy} onPress={()=>adjust('preset',k)}>{v}</Key>)}
 <Key disabled={busy||total>=players.length} onPress={()=>send({action:'fill'})}>عبّي بمواطنين</Key></View>}
 <View style={[row,{gap:8}]}>{Object.values(roles).filter(r=>r.team===tab).map(r=>{
  const n=g.deck[r.id]||0;
  return <View key={r.id} style={[surface,{width:w,gap:4,alignItems:'center',padding:7,borderColor:n?'#66dbcf':'#385972'}]}>
   <Pressable accessibilityRole="button" accessibilityLabel={'شرح '+r.name} onPress={()=>explain(r.id)}>
    <Image source={art[r.id]} style={{width:70,height:98,borderRadius:8,alignSelf:'center'}}/>
    <T size={14}>{t(r.name,r.en)}</T><T size={12} color="#f1c481">{teams[r.team]} · شرح</T>
   </Pressable>
   <View style={row}>
    <Key disabled={!host||busy||!n} onPress={()=>adjust('count',-1,r.id)}>−</Key>
    <T size={17}>{n}</T>
    <Key disabled={!host||busy||n>=r.max} onPress={()=>adjust('count',1,r.id)}>+</Key>
   </View>
   <T size={11}>{r.max===2?'ثنائي متلازم':r.max===1?'قدرة فريدة · نسخة واحدة':'قابل للتكرار'}</T>
  </View>;
 })}</View></>}
 {tab==='settings'&&<>
 <T>التعارف ما فيه قدرات. المعلومات تسمح بالفحص فقط. الليلة الكاملة فيها هجوم وحماية من البداية. النهار الأول يبدأ بالنقاش والتصويت.</T>
 <T color="#f4c37c">المنظّف يخفي ضحية المافيا عند نجاح الهجوم الأصلي فقط. العمدة يعلن نفسه طوعًا. ثلاث دورات بدون خروج تنهي اللعب بالتعادل.</T>
 {Object.entries(settings).filter(([k])=>k!=='story'&&(!k.startsWith('time_')||times&&(k==='time_mob'||g.deck[k.slice(5)]))).map(([k,[title,...options]])=>
  <View key={k} style={[surface,{padding:10,gap:6}]}><T>{title}</T>
   <View style={row}>{options.map(v=><Key key={String(v)} active={g.rules[k]===v} disabled={!host||busy} onPress={()=>adjust('setting',v,k)}>{labels[v]||String(v||'الافتراضي')}</Key>)}</View>
  </View>)}
 <Key onPress={()=>setTimes(!times)}>وقت كل دور على حدة</Key></>}
 {tab==='story'&&<>
  <T color="#f4c47b">{g.rules.story?'الحكاية المختارة':'عشوائي بلا تكرار · مثال'} · {selected.title}</T>
  <T>{selected.intro}</T>
  <T size={13} color="#83e7da">{selected.spoken?'الافتتاحية مسجّلة بصوت الراوي':'الافتتاحية متاحة كنص'}</T>
  <View style={row}>{[{id:0,title:'عشوائي',place:'٥٠ حكاية'},...g.preview].map(v=>
   <Key key={v.id} active={v.id===g.rules.story} disabled={!host||busy} onPress={()=>adjust('setting',v.id,'story')}>{v.place+' · '+v.title}</Key>)}</View>
 </>}
 <T>{Object.entries(g.deck).filter(([,v])=>v).map(([k,v])=>roles[k].name+' × '+v).join('  ·  ')}</T>
 </ScrollView>
 <View style={[row,{paddingBottom:5,paddingHorizontal:34}]}>
 {host?<><Key onPress={()=>{if(muted)toggleMute();activate();set(true);previewVoice(serverUrl,g.sample);}}>{enabled?'جرّب الصوت مجددًا':'فعّل صوت الراوي'}</Key>
 <Key id="mafia-deal" active disabled={busy||!!errors.length||!enabled} onPress={()=>send({action:'deal'})}>{t('وزّع الكروت','Deal cards')}</Key>
 {g.sample&&!g.completeVoice&&<T size={12}>تسجيل جزئي · باقي النداءات نصّية</T>}
 {!g.sample&&<T size={12}>النص المتزامن متاح · التجربة نغمة فقط</T>}</>:<T>المضيف بجهّز الجولة · راجع القوانين</T>}
 </View>
 <Details role={detail} onClose={()=>explain(null)}/>
 </>;
}
