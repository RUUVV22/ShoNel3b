// Public catalog. No player identifiers or assignments live here.
const teams={mob:'المافيا',town:'أهل الحارة',solo:'المستقلون'};
const rows=[
['mob','المافيا','Mafia','صوّتوا على شخص واحد من برا المافيا. التصويت لحاله مش زيارة.'],
['boss','الزعيم','Boss','بتظهر بريء للمحقّق. صوتك بركّح التعادل إذا كان هدفك من المتعادلين والقانون مفعّل.'],
['frame','المزوّر','Forger','لفّق التهمة لشخص من برا الفريق. بيظهر مافيا للمحقّق هالليلة بس.'],
['block','المعطّل','Blocker','عطّل قدرة شخص من برا الفريق. ممنوع نفس الشخص ليلتين ورا بعض.'],
['spy','المخبر','Informant','اختار شخص من برا المافيا لتعرف إذا هو المحقّق. جوابك سرّي.'],
['mute','كاتم الصوت','Silencer','مرّة واحدة اسكت شخص بالنقاش الجاي. الالتزام وجاهي وبضلّ يصوّت.'],
['clean','المنظّف','Cleaner','فعّل التنظيف مرة لإخفاء هوية ضحية المافيا. ما بتنصرف إلا لو طلع الهدف الأصلي بهجومكم.'],
['citizen','المواطن','Citizen','ما بتصحى بالليل. ركّز بالحكي وصوّت مع الحارة.'],
['doctor','الدكتور','Doctor','احمِ شخص من كل هجمات الليلة. حماية حالك والتكرار حسب الإعدادات.'],
['detective','المحقّق','Detective','افحص غيرك. الزعيم بريء عندك والمزوّر بقدر يورّط بريء.'],
['guard','الحارس الشخصي','Bodyguard','تلقّى أول هجوم غير مصدود بدل شخص ثاني. الحارس ما بحوّل الهجوم لحارس آخر.'],
['witness','الشاهد','Witness','اعرف إذا المافيا استهدفت شخص حتى لو نجا.'],
['press','الصحفي','Reporter','قارن فريق شخصين غيرك. كل مستقل فريق لحاله.'],
['track','المتعقّب','Tracker','اعرف مين زار هدفك بفعله. بس منفّذ هجوم المافيا بزور.'],
['watch','المراقب','Lookout','اعرف زوّار شخص بدون أدوارهم. التتبّع والمراقبة ما بنحسبوا زيارات.'],
['jail','السجّان','Jailer','احمِ غيرك وعطّل كل نشاطه حتى صوت المافيا. ممنوع تكرار الهدف ليلتين.'],
['sniper','القنّاص','Sniper','السوبر هيرو معك طلقة اختيارية واحدة، بتتأثر بالحماية.'],
['hunter','الصيّاد','Hunter','لو طلعت اختار حي يطلع معك أو امتنع في حسم الأحداث. ما في حماية من قرارك.'],
['mayor','العمدة','Mayor','اكشف حالك بإرادتك بالنقاش ولو الكشف مخفي. بعدها صوتك بصوتين.'],
['armor','المدرّع','Armored','بتصدّ أول هجوم مش محمي تلقائيًا مرة. ما بتحميك من التصويت.'],
['siblings','الأخوان','Siblings','كرتين سوا. بتتعرّفوا بأول ليلة معلومات أو كاملة، وخروج واحد ما بطلّع الثاني.'],
['expert','خبير الأدلة','Examiner','مرّة واحدة اعرف دور شخص خرج قبل هالليلة ولو كان مخفي.'],
['jester','المهرّج','Jester','بتفوز فورًا إذا طلّعوك بتصويت النهار فقط.'],
['killer','القاتل المتسلسل','Serial killer','اهجم لحالك كل ليلة كاملة. لازم تضلّ الوحيد. وجودك بأجّل فوز الفريقين.'],
['survivor','الناجي','Survivor','فعّل درعك ليلتين باختيارك. شارك الفوز لو ضلّيت حي.'],
['revenge','صاحب الثأر','Avenger','طلّع هدفك المواطن بالتصويت وإنت حي. لو طلع بطريقة ثانية، ضلّ حي للنهاية بلا درع.']
];
const order='jail block frame mob mute clean killer sniper doctor guard survivor spy detective witness press expert track watch siblings'.split(' ');
const info='spy detective witness press expert track watch siblings'.split(' ');
const roles=Object.fromEntries(rows.map(([id,name,en,detail],i)=>{
 const team=i<7?'mob':i<22?'town':'solo';
 const target=['survivor','clean'].includes(id)?'self':id==='expert'?'dead':id==='press'?'pair':
 id==='siblings'?'meet':team==='mob'?'outside':id==='doctor'?'protect':order.includes(id)||id==='hunter'?'other':'none';
 return [id,{id,name,en,detail,team,target,info:info.includes(id),wake:order.includes(id),
 max:['mob','citizen','doctor','detective','guard'].includes(id)?20:id==='siblings'?2:1,
 charges:id==='survivor'?2:['mute','clean','sniper','hunter','mayor','armor','expert'].includes(id)?1:null,
 noRepeat:['jail','block'].includes(id),visit:!['track','watch','clean','survivor','siblings','expert'].includes(id)}];
}));
const settings={
 start:['البداية','meet','full','info','day'],reveal:['عند الخروج','team','role','hidden'],
 attack:['حسم المافيا','plurality','boss','all'],vote:['التصويت','plurality','majority'],
 skip:['ما نطلّع حدا',true,false],publicVotes:['أسماء المصوّتين بعد الإغلاق',false,true],
 runoff:['دفاع وإعادة عند التعادل',true,false],self:['الدكتور يحمي نفسه',true,false],repeat:['تكرار حماية الدكتور',false,true],
 wake:['الصحوة بالثواني',15,20,30,45,60,10],talk:['النقاش بالثواني',180,240,300,60,90,120],
 defense:['الدفاع بالثواني',30,45,60,15],ballot:['التصويت بالثواني',30,45,60,15],story:['الحكاية',0,...Array.from({length:50},(_,i)=>i+1)]
};
for(const key of order)settings['time_'+key]=[roles[key].name,0,...settings.wake.slice(1)];
const defaults=Object.fromEntries(Object.entries(settings).map(([k,v])=>[k,v[1]]));
const labels={meet:'تعارف المافيا فقط',full:'ليلة كاملة من البداية',info:'تعارف ومعلومات بلا هجوم',day:'نقاش وتصويت أولًا',team:'الفريق فقط',role:'الدور كامل',hidden:'إخفاء كامل',plurality:'الأعلى منفردًا',boss:'ترجيح الزعيم',all:'إجماع المافيا',majority:'أغلبية مطلقة',true:'نعم',false:'لا'};
function preset(n,mode='classic'){
 if(mode==='custom')return {};
 const m=Math.max(1,Math.floor(n/4)),cards=mode==='classic'?['boss',...Array(m-1).fill('mob')]:['boss','frame','block','spy','mob'].slice(0,m);
 cards.push('doctor','detective');
 if(n>=8)cards.push('guard');
 if(mode!=='classic')cards.push(...(mode==='chaos'?['jester','sniper','killer','armor','hunter','survivor','watch','mayor']:['witness','mayor','armor','jail','press','hunter']).slice(0,Math.max(0,n-cards.length-1)));
 while(cards.length<n)cards.push('citizen');
 return cards.reduce((d,k)=>({...d,[k]:(d[k]||0)+1}),{});
}
function check(deck,rules,n){
 const counts={mob:0,town:0,solo:0};let total=0;
 const errors=[],warnings=[];
 for(const [k,v] of Object.entries(deck)){
  if(!Object.hasOwn(roles,k)||!Number.isInteger(v)||v<0||v>roles[k].max||k==='siblings'&&v===1){errors.push('عدد نسخ غير مسموح');continue;}
  total+=v;counts[roles[k].team]+=v;
 }
 if(total!==n)errors.push('لازم كرت واحد لكل لاعب');
 if(!counts.mob||!counts.town||counts.mob*2>=n&&!deck.killer)errors.push('لازم فريقين بدون فوز محسوم');
 if(deck.clean&&rules.reveal==='hidden')errors.push('المنظّف بلا فائدة مع الإخفاء الكامل');
 if(deck.revenge&&!deck.citizen)errors.push('الثأر بده مواطن عادي');
 if(counts.mob*3>n||counts.mob*6<n)warnings.push('عدد المافيا بعيد عن ربع اللاعبين');
 if(deck.spy&&!deck.detective)warnings.push('المخبر ما رح يلاقي محقّق');
 if(!deck.doctor&&!deck.guard)warnings.push('ما في طبيب ولا حارس');
 return {counts,total,errors,warnings};
}
module.exports={teams,roles,settings,defaults,order,info,labels,preset,check};
