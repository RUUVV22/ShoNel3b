import React,{useState} from 'react';
import {Modal,ScrollView,View} from 'react-native';
import {IconKey,mid} from './Midnight';
import {ArabicText} from './ArabicText';
import {PrimaryButton} from './PrimaryButton';
import {useLanguage} from '../context/LanguageContext';

const guides={
  MAFIA:[
    ['مافيا','Mafia'],
    ['من ٥ إلى ٢٠ بنفس المكان. المضيف لاعب ومكبّر الراوي. جهّزوا كرت لكل شخص. شوف كرْتك لحالك وبعدها غمّض عيونك.','5–20 in one room. Only the host plays narration. Each player gets one private card.'],
    ['افتح عيونك بس عند ندائك. اختار وأكّد قبل نهاية الوقت. آخر اختيار هو المعتمد. الانتظار ثابت حتى لو صاحب الدور طلع.','Only open your eyes on your call. Confirm before time expires. Every call keeps its length.'],
    ['تعارف فقط يعني مافيا بلا هجوم. ليلة معلومات للتعارف والفحص. الكاملة تشمل الهجوم. نهار أول يبدأ بالتصويت بعد النقاش.','Meet, information only, full night, or discuss and vote first.'],
    ['السجن قبل التعطيل والتزوير. الهجمات بالترتيب مافيا، قاتل وقنّاص. السجن والطبيب ودرع الناجي يصدّوا الكل، ثم الحارس لأول ضربة، ثم المدرّع. ما في تحويل مرتين.','Jail precedes blocking and forgery. Mafia, killer, sniper attack in order. Protection precedes interception and armor.'],
    ['التحقيق بتأثر بالزعيم والتزوير، والصحفي بشوف الحقيقة. كل مستقل لحاله. المنفّذ أول كرسي صوّت للهدف الفائز. ما بنحسب المراقبة والتتبع كزيارة.','Boss and forgery affect detectives only. The first winning voter visits. Tracking and watching are not visits.'],
    ['الإجماع بقدّم التصويت. ما بتصوّت لحالك. بدك صوتين على الأقل وتتفوّق على خيار ما نطلّع حدا. الأغلبية فوق نص الوزن. دفاع وإعادة واحدة ٢٠ ثانية إذا مفعّلة.','Unanimous readiness ends discussion. No self-votes. Minimum two votes and more than skip. Majority requires over half. One optional runoff.'],
    ['العمدة بكشف حاله وصوته بصوتين. الصمت وجاهي. المنظف بخفي ضحية هجوم المافيا الناجح. بحسم الأحداث انتظروا قرار الصيّاد الخاص حتى لو هويته مخفيّة.','Mayor reveals voluntarily for double weight. Silence is face-to-face. Cleaner conceals a successful hit. Wait for private last actions.'],
    ['الأولوية للمهرّج ثم الثأر بالتصويت، ثم القاتل إذا بقي لحاله. بغياب القاتل المافيا بتفوز بنص الأحياء أو أكثر والحارة إذا بقيت بلا مافيا. الناجي وصاحب الثأر المتحوّل بيشاركوا إذا عاشوا. الفناء أو ثلاث دورات بلا خروج تعادل.','Jester then avenger win by vote. Killer needs sole survival. Otherwise Mafia wins at parity, town by eliminating Mafia. Eligible survivors share. Three empty cycles or extinction draw.'],
  ],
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
    ['اللي بخلص وقته بخسر الجولة. نقطة للفائز والساعتين برجعوا من جديد. أول فريق يوصل ٣ بفوز.','When a clock expires the other team gets a point. Both clocks reset. First to 3 wins.'],
  ],
  DRAWING:[
    ['أُرسمها','Draw It!'],
    ['لما يجي دورك اختار كلمة وارسمها بدون حروف. بتقدر ترسل تلميحين جاهزين بكل دور.','Draw one of three words without letters. You can share two automatic hints each turn.'],
    ['اكتب تخمينك قبل ما يخلص الوقت. إذا ظهرت «قرّبت!» جرّب كتابة ثانية.','Guess before time runs out. If you see “So close!” try another spelling.'],
    ['التخمين الصح إله ١٠–١٥ نقطة حسب السرعة. الرسّام بياخد ٤ لكل واحد من أول ثلاثة بحزروا. بنكرّر الأدوار لحد ما حدا يوصل ١٠٠ ويفوز.','A correct guess earns 10–15 for speed. The artist gets 4 per correct guess for the first three. Keep rotating until someone reaches 100.'],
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
