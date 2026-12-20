const {STATUS}=require('../game/constants');
const {shuffle}=require('../game/gameEngine');
const {GameError}=require('../game/errors');

const metadata={id:'RACE',title:'سباق الصور',englishTitle:'Picture Race',
  description:'سمّوا الصورة وانقلوا العدّ للفريق الثاني قبل ما يخلص وقتكم.',
  englishDescription:'Identify the picture to pass the countdown to the other team.',minPlayers:2,maxPlayers:20};
const arabic=[
 'تفاحة موز برتقال بطيخ عنب أناناس فراولة كرز ليمون إجاص خوخ كيوي جزر خيار بندورة بصل ذرة بروكلي بيتزا برغر بطاطا_مقلية هوت_دوغ تاكو سوشي بانكيك دونات كيك آيس_كريم وافل كرواسون بيض جبنة توست فشار شوكولاتة عسل',
 'أسد فيل زرافة حمار_وحشي باندا قرد قطة كلب أرنب هامستر حصان بقرة خروف ماعز جمل أيل وحيد_القرن كنغر نسر ببغاء بطريق فلامنغو بومة بطة دلفين قرش أخطبوط سلطعون سلحفاة قنديل_البحر نحلة فراشة عنكبوت حلزون دعسوقة نملة',
 'سيارة دراجة طائرة قطار قارب_شراعي مروحية صاروخ منطاد شاحنة حافلة دراجة_نارية غواصة غيتار بيانو كمان طبلة بوق ميكروفون كاميرا هاتف تلفاز حاسوب_محمول مصباح سماعات كرة_قدم كرة_سلة مضرب_تنس لوح_تزلج كأس نرد مظلة مفتاح ساعة_يد مقص نظارة_شمسية تاج'
].flatMap(row=>row.split(' '));
const english=["apple","banana","orange fruit","watermelon wedge","grapes","pineapple","strawberry","cherries","lemon","pear","peach","kiwi fruit","carrot","cucumber","tomato","onion","corn cob","broccoli","pizza","hamburger","french fries","hot dog","taco","sushi","pancakes","donut","chocolate cake","ice cream cone","waffle","croissant","fried egg","cheese wedge","toast","popcorn","chocolate bar","honey jar","lion","elephant","giraffe","zebra","panda bear","monkey","cat","dog","rabbit","hamster","horse","cow","sheep","goat","camel","deer","rhinoceros","kangaroo","eagle","parrot","penguin","flamingo","owl","duck","dolphin","shark","octopus","crab","turtle","jellyfish","bee","butterfly","spider","snail","ladybug","ant","car","bicycle","airplane","train","sailboat","helicopter","rocket","hot air balloon","truck","bus","motorcycle","submarine","guitar","piano","violin","drum","trumpet","microphone","camera","phone","television","laptop","light bulb","headphones","soccer ball","basketball","tennis racket","skateboard","trophy","dice","umbrella","key","wristwatch","scissors","sunglasses","crown"];
const ids=arabic.map((_,i)=>i);
const other=team=>team==='RED'?'BLUE':'RED';
const canStart=room=>['RED','BLUE'].every(t=>room.players.some(p=>p.connected&&p.team===t));
function next(s,random){
  if(!s.deck.length)s.deck=shuffle(ids,random);
  const id=s.deck.pop();
  const pool=ids.filter(x=>x!==id&&Math.floor(x/36)===Math.floor(id/36));
  s.options=shuffle([id,...shuffle(pool,random).slice(0,3)],random);
  s.id=id;
  s.turn++;
}
function createSession(round,random,room){
  if(!canStart(room))throw new GameError('NOT_READY');
  const start=Date.now()+3000;
  const s={round,turn:0,status:STATUS.ACTIVE,team:random()<.5?'RED':'BLUE',
    start,deadline:start+45000,remaining:{RED:45000,BLUE:45000},scores:{RED:0,BLUE:0},deck:[],last:null};
  s.target=3;
  s.heat=1;
  s.opener=s.team;
  s.hits={RED:0,BLUE:0};
  next(s,random);
  return s;
}
function tick(s,now){
  if(s.status!==STATUS.ACTIVE||now<s.deadline)return false;
  s.remaining[s.team]=0;
  s.lastWinner=other(s.team);
  if(++s.scores[s.lastWinner]===s.target){
    s.status=STATUS.FINISHED;
    s.winner=s.lastWinner;
    return true;
  }
  s.heat++;
  s.team=s.opener=other(s.opener);
  s.last=null;
  s.remaining={RED:45000,BLUE:45000};
  s.start=now+4000;
  s.deadline=s.start+45000;
  next(s,Math.random);
  return true;
}
function act(s,p,{action,round,turn,index},random=Math.random,now=Date.now()){
  if(s.status!==STATUS.ACTIVE||now<s.start||now>=s.deadline||p.team!==s.team||
    action!=='answer'||s.round!==round||s.turn!==turn||!Number.isInteger(index)||index<0||index>=4)
    throw new GameError('INVALID_GAME_ACTION');
  const correct=s.options[index]===s.id;
  s.last={playerId:p.id,correct};
  s.remaining[p.team]=Math.max(0,s.deadline-now-(correct?0:3000));
  if(correct){s.hits[p.team]++;s.team=other(p.team);}
  s.start=now;
  s.deadline=now+s.remaining[s.team];
  if(!tick(s,now))next(s,random);
}
function serialize(s){
  const {round,turn,team,start,deadline,remaining,scores,last,winner,id}=s;
  return {race:{target:s.target,heat:s.heat,lastWinner:s.lastWinner,hits:s.hits,round,turn,team,start,deadline,remaining,scores,last,winner,id,
    choices:s.options.map(i=>({ar:arabic[i].replaceAll('_',' '),en:english[i]}))}};
}
module.exports={metadata,createSession,canStart,tick,act,serialize};
