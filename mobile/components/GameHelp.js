import React,{useState} from 'react';
import {Modal,ScrollView,View} from 'react-native';
import {IconKey,mid} from './Midnight';
import {ArabicText} from './ArabicText';
import {PrimaryButton} from './PrimaryButton';
import {useLanguage} from '../context/LanguageContext';

const guides={
  CODENAMES:[
    ['كود نيمز','Codenames'],
    ['اختاروا قائد لكل فريق. القائد وحده بشوف ألوان البطاقات.','Pick a spymaster for each team. Only spymasters see the card colors.'],
    ['القائد يعطي كلمة عربية أو إنجليزية مش موجودة على اللوحة، وعدد من ١ إلى ٩ يربطها ببطاقات فريقه.','Give one Arabic or English word outside the board and a number from 1 to 9.'],
    ['خمّنوا بعدد التلميح مع محاولة إضافية. الخطأ ينهي الدور. اكشفوا كل بطاقاتكم أولاً وتجنبوا بطاقة الاغتيال لأنها بتخسّركم فوراً.','Guess up to the number plus one. A miss ends your turn. Reveal your cards first and avoid the assassin or lose instantly.'],
  ],
  RACE:[
    ['سباق الصور','Picture Race'],
    ['لكل فريق ٤٥ ثانية. ساعة الفريق اللي عليه الدور بس هي اللي بتنقص.','Each team has 45 seconds. Only the active clock runs.'],
    ['اختاروا اسم الصورة. أول جواب من فريقكم بينحسب. الصح بينقل الدور والخطأ بخصم ٣ ثواني وبتضلوا تلعبوا.','Pick the image name. The first team answer counts. Correct passes the turn. A miss costs three seconds and you keep playing.'],
    ['الفريق اللي بخلص وقته أول بخسر.','The first team to run out of time loses.'],
  ],
  DRAWING:[
    ['أُرسمها','Draw It!'],
    ['لما يجي دورك اختار كلمة وارسمها بدون حروف. بتقدر ترسل تلميحين جاهزين بكل دور.','Draw one of three words without letters. You can share two automatic hints each turn.'],
    ['اكتب تخمينك قبل ما يخلص الوقت. إذا ظهرت «قرّبت!» جرّب كتابة ثانية.','Guess before time runs out. If you see “So close!” try another spelling.'],
    ['كل إجابة صحيحة بتعطي الرسّام ٢٥ نقطة. كل ما تحزر أسرع بتاخد نقاط أكثر. أعلى مجموع بيفوز.','Each correct guess gives the artist 25 points. Faster guesses earn more. Highest total wins.'],
  ],
  WEREWOLF:[
    ['ليلة العقارب','Scorpion Night'],
    ['شوف بطاقتك بسرّية. في ثلاث بطاقات إضافية بوسط الطاولة.','Check your card in secret. Three extra cards stay in the center.'],
    ['بالليل اتبع تعليمات دورك. البطاقات ممكن تتبدّل، وفريقك بتحدده بطاقتك النهائية.','Follow your night instructions. Cards can move and your final card determines your team.'],
    ['بالنهار ناقشوا وصوّتوا. القرية بتحاول تكشف العقارب، والعقارب بتحاول تنجو. الإقصاء يحتاج صوتين على الأقل.','Discuss and vote. The village hunts scorpions, who want to survive. Elimination requires at least two votes.'],
  ],
  MEN_WARAHA:[
    ['مين وراها','Who did it?'],
    ['شوف بطاقاتك وسجّل الأدلة بدفترك. الحل فيه شخصية وغرفة وغرض.','Check your hand and mark your notes. Find the suspect, room and item.'],
    ['ارمِ النرد وتحرك لغرفة وقدّم اقتراح. أول لاعب معه دليل مطابق بفرجيك بطاقة بسرّية.','Roll, enter a room and suggest. The first player with matching evidence shows you one card privately.'],
    ['لما تتأكد اتهم. الاتهام الصحيح بفوز، والخاطئ بمنعك من الاتهام مرة ثانية.','Accuse when sure. A correct accusation wins. A wrong one costs you future accusations.'],
  ],
};
export function GameHelp({id,size=36}){
  const {t}=useLanguage();
  const [open,setOpen]=useState(false);
  const [title,...steps]=guides[id];
  const label=t('كيف نلعب '+title[0]+'؟','How to play '+title[1]);
  return <>
    <IconKey label={label} icon="help-circle-outline" size={size} onPress={()=>setOpen(true)}/>
    <Modal visible={open} transparent animationType="fade" supportedOrientations={['portrait','landscape']} onRequestClose={()=>setOpen(false)}>
      <View style={{flex:1,backgroundColor:'#010a19b8',alignItems:'center',justifyContent:'center'}}>
        <View style={[mid.panel,{width:'90%',maxWidth:480,maxHeight:'84%',gap:12,padding:16,backgroundColor:'#122e46',borderRadius:27,borderWidth:2,borderColor:'#8ccedb55'}]}>
          <ArabicText dir={t('rtl','ltr')} weight="extraBold" style={[mid.title,{fontSize:22}]}>{label}</ArabicText>
          <ScrollView style={{flexShrink:1}} contentContainerStyle={{gap:12}}>
            {steps.map(([ar,en],i)=><ArabicText dir={t('rtl','ltr')} key={i} weight="bold" style={{fontSize:17,lineHeight:26,textAlign:t('right','left'),writingDirection:t('rtl','ltr')}}>{i+1}. {t(ar,en)}</ArabicText>)}
          </ScrollView>
          <PrimaryButton compact title={t('فهمت','Got it')} onPress={()=>setOpen(false)}/>
        </View>
      </View>
    </Modal>
  </>;
}
