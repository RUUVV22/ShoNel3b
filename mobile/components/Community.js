import {usePreferences,setPreference} from '../services/partyPreferences';
import {overlay,sheet} from '../theme/party';
import React,{useState} from 'react';
import {Linking,Modal,Pressable,View,ScrollView,StyleSheet,TextInput} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useGame} from '../context/GameContext';
import {useLanguage} from '../context/LanguageContext';
import {library} from './GameLogo';
import {ArabicText as Text} from './ArabicText';
import {BrandLogo} from './BrandLogo';
import {PrimaryButton} from './PrimaryButton';
import {InstallAppButton} from './InstallAppButton';
import {IconKey,Divider} from './Midnight';
import {soundService} from '../services/sounds';

const credits={instagram:'https://www.instagram.com/shonel3b/',linkedin:null,developer:null};
const ideas=[['mystery','تحقيق','Mystery'],['speed','سرعة','Speed'],['creative','إبداع','Creative'],['trivia','ثقافة','Trivia'],['other','غيرها','Other']];
export function Community({mode,close,picked}){
  const {muted,toggleMute,actions,busyAction}=useGame();
  const {language,t,changeLanguage}=useLanguage();
  const [game,select]=useState(picked);
  const [stars,rate]=useState(0);
  const [idea,vote]=useState('');
  const [note,write]=useState('');
  const [done,finish]=useState(false);
  const [error,fail]=useState('');
  const prefs=usePreferences();
  const [showCredits,setCredits]=useState(false);
  const switchRow=(title,on,press)=><Pressable accessibilityRole="switch" accessibilityLabel={title} accessibilityState={{checked:on}} aria-checked={on}
    onPress={press} style={[s.switchRow,on&&s.selected]}>
   <Text weight="bold">{title}</Text>
   <View style={{width:44,borderRadius:14,padding:3,alignItems:on?'flex-end':'flex-start',backgroundColor:on?'#149f94':'#8193a9'}}>
    <View style={{width:19,height:19,borderRadius:12,backgroundColor:'white'}}/>
   </View>
  </Pressable>;
  const settings=mode==='settings';
  const choices=(list,value,update)=><View style={s.row}>{list.map(([id,ar,en])=>
    <Pressable key={id} accessibilityRole="button" accessibilityState={{selected:id===value}} accessibilityLabel={t(ar,en)}
      onPress={()=>{soundService.play('menuPress');update(id);}} style={[s.chip,id===value&&s.selected]}>
      <Text weight="bold" style={s.label}>{t(ar,en)}</Text>
    </Pressable>)}</View>;
  async function submit(){
    const result=await actions.rate({game,stars,idea,note:note.trim()});
    if(result?.ok){finish(true);}
    else fail(t('ما وصل التصويت، جرّب بعد شوي','Vote not sent. Try again shortly.'));
  }
  return <Modal transparent animationType="fade" visible onRequestClose={close} supportedOrientations={['portrait','landscape']}>
   <View style={s.back}>
    <View style={s.panel}>
     <View style={s.header}><Text weight="extraBold" style={s.title}>{settings?(showCredits?t('فريق العمل','Credits'):t('الإعدادات','Settings')):t('صوّت للّمة','Party picks')}</Text>
      <IconKey icon="close" label={t('إغلاق','Close')} onPress={close} size={36}/></View>
     <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:13,padding:16}}>
     {settings?<>{!showCredits?<>
      {switchRow(t('المؤثرات الصوتية','Sound effects'),!muted,toggleMute)}
      <View style={{flexDirection:'row',alignItems:'center'}}>
       {Array.from({length:11},(_,i)=><Pressable key={i} accessibilityRole="button" accessibilityLabel={t('مستوى الصوت ','Volume ')+i*10+'%'}
          onPress={()=>{setPreference({volume:i/10});soundService.play('menuPress');}}
          style={{flex:1,height:36,justifyContent:'center'}}>
         <View style={{height:6,backgroundColor:i<=Math.round(prefs.volume*10)?'#6fe2d2':'#52657a'}}/>
         {i===Math.round(prefs.volume*10)&&<View style={{position:'absolute',alignSelf:'center',width:17,height:17,borderRadius:10,backgroundColor:'#19bdae'}}/>}
       </Pressable>)}
      </View>
      {switchRow(t('اهتزاز خفيف','Haptics'),prefs.haptics,()=>setPreference({haptics:!prefs.haptics}))}
      {switchRow(t('تقليل الحركة','Reduce motion'),prefs.reducedMotion,()=>setPreference({reducedMotion:!prefs.reducedMotion}))}
      {choices([['ar','العربية','العربية'],['en','English','English']],language,changeLanguage)}
      <InstallAppButton/>
      <PrimaryButton variant="ghost" title={t('فريق العمل','Credits')} onPress={()=>setCredits(true)}/>
      <PrimaryButton title={t('حفظ التغييرات','Done')} onPress={close}/>
     </>:<>
      <BrandLogo size={96} style={{alignSelf:'center'}}/>
      <Text style={s.label}>{credits.developer||t('تطوير فريق شو نلعب؟','Created by Sho Nel3b?')}</Text>
      <PrimaryButton compact icon="logo-instagram" title="@shonel3b" onPress={()=>Linking.openURL(credits.instagram)}/>
      {credits.linkedin&&<PrimaryButton compact icon="logo-linkedin" title="LinkedIn" onPress={()=>Linking.openURL(credits.linkedin)}/>}
      <PrimaryButton variant="ghost" title={t('رجوع للإعدادات','Back to settings')} onPress={()=>setCredits(false)}/>
     </>}</>:done?<><Ionicons name="trophy" size={74} color="#efbe6a" style={{alignSelf:'center'}}/>
       <Text weight="extraBold" style={s.title}>{t('وصل صوتك!','Vote received!')}</Text>
       <PrimaryButton title={t('رجوع للألعاب','Back to games')} onPress={close}/></>:<>
       <Text weight="extraBold" style={s.label}>{t('أي لعبة حاب تقيّمها؟','Pick a game to rate')}</Text>
       {choices(library,game,select)}
       <View style={s.row}>{[1,2,3,4,5].map(i=><Pressable key={i} accessibilityRole="button" accessibilityLabel={i+' / 5'}
          onPress={()=>{rate(i);soundService.play('menuPress');}} style={{padding:3}}>
          <Ionicons name={i<=stars?'star':'star-outline'} color="#f6c572" size={32}/></Pressable>)}</View>
       <Divider/>
       <Text weight="extraBold" style={s.label}>{t('شو نضيف بعدين؟','What should we add next?')}</Text>
       {choices(ideas,idea,vote)}
       <TextInput value={note} onChangeText={write} maxLength={220} placeholderTextColor="#526379" placeholder={t('عندك لعبة ببالك؟ اختياري','Your idea (optional)')}
         style={{backgroundColor:'#fff1d7',color:'#091628',padding:12,borderRadius:13,fontSize:16,textAlign:t('right','left')}}/>
       <Text style={{textAlign:'center',color:'#bfcbd6',fontSize:13}}>{t('تقييم واحد لكل لعبة على جهازك. فيك تعدّله بأي وقت.','One rating per game on this device. You can update it.')}</Text>
       {!!error&&<Text style={s.label}>{error}</Text>}
       <PrimaryButton title={t('ثبّت صوتي','Cast vote')} disabled={!game||!idea||!stars||!!busyAction} onPress={submit}/>
     </>}
     </ScrollView>
    </View>
   </View>
  </Modal>;
}
const s=StyleSheet.create({
 back:{flex:1,justifyContent:'center',alignItems:'center',...overlay},
 switchRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:12,minHeight:49,borderRadius:23,borderColor:'#8bc2df44',borderWidth:1,backgroundColor:'#ffffff0d'},
 panel:{...sheet,width:'92%',maxWidth:490,maxHeight:'86%',overflow:'hidden'},
 header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#122e46',padding:14},
 title:{textAlign:'center',color:'#fff1d7',fontSize:23},
 label:{textAlign:'center',fontSize:16},
 row:{flexDirection:'row',gap:7,flexWrap:'wrap',justifyContent:'center'},
 chip:{padding:10,borderRadius:14,borderWidth:1,borderColor:'#42607b',backgroundColor:'#132840'},
 selected:{borderColor:'#64ecda',backgroundColor:'#19bdae26'},
});
