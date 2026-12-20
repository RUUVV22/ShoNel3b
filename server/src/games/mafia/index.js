const {GameError}=require('../../game/errors');
const {STATUS}=require('../../game/constants');
const {randomInt}=require('node:crypto');
const {roles,settings,defaults,order,info,preset,check}=require('../../../../shared/mafia/roles');
const {stories,lines,late}=require('./stories');
const audio=require('../../../mafia-audio/index.json');
const R=require('./rules');
const metadata={id:'MAFIA',title:'مافيا',englishTitle:'Mafia',subtitle:'حارة الأسرار',englishDescription:'Hidden roles and a shared storyteller',description:'كل واحد بتلفونه، والراوي عند المضيف',minPlayers:5,maxPlayers:20};
const canStart=r=>r.players.length>=5&&r.players.length<=20&&r.players.every(p=>p.connected&&!p.left);
function requireValid(ok,code='INVALID_GAME_ACTION'){if(!ok)throw new GameError(code);}
function shuffle(list){
 const a=list.slice();
 for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}
 return a;
}
function storyFor(room,wanted){
 if(!room.mafiaBag?.length){
  room.mafiaBag=shuffle(stories.map(st=>st.id));
  if(room.mafiaBag[0]===room.lastMafiaStory)room.mafiaBag.reverse();
 }
 const id=wanted||room.mafiaBag[0];
 room.mafiaBag=room.mafiaBag.filter(i=>i!==id);room.lastMafiaStory=id;
 return stories[id-1];
}
function createSession(round,random,room){
 const ids=room.players.map(p=>p.id);
 const setup=room.mafiaSetup||{deck:preset(ids.length),rules:defaults};
 return {round,ids,names:Object.fromEntries(room.players.map(p=>[p.id,p.name])),status:STATUS.ACTIVE,
  phase:'SETUP',seq:0,night:0,stale:0,dead:{},remaining:{},previous:{},notes:{},history:[],events:[],moves:{},votes:{},ready:[],
  deck:{...setup.deck},rules:{...setup.rules}};
}
function phase(s,name,now,seconds=0,key=null){
 s.phase=name;s.seq++;s.at=now;s.cue=null;
 const text=key&&lines[key];
 let ms=seconds*1000;
 if(key){
  if(!text)throw Error('Missing narration '+key);
  const take=audio[key]?.text===text?audio[key]:null;
  ms+=take?take.duration+550:Math.max(2300,Math.ceil(text.split(' ').length*410));
  s.cue={key,text,at:now,sequence:s.round+'-'+s.seq,file:take?.file||null,duration:take?.duration||0};
 }
 s.deadline=now+ms;
}
function start(s,room,now){
 requireValid(canStart(room)&&!check(s.deck,s.rules,s.ids.length).errors.length,'NOT_READY');
 const deck=shuffle(Object.entries(s.deck).flatMap(([k,n])=>Array(n).fill(k)));
 s.cards={};
 s.ids.forEach((id,i)=>{s.cards[id]=deck[i];s.notes[id]=[];s.remaining[id]=roles[deck[i]].charges;});
 if(s.deck.revenge){const villagers=R.members(s,'citizen');s.target=villagers[randomInt(villagers.length)];}
 s.story=storyFor(room,s.rules.story);
 room.mafiaSetup={deck:{...s.deck},rules:{...s.rules,story:0}};
 phase(s,'DEAL',now,2); 
}
function configure(s,p,a,room,now){
 requireValid(p.isHost&&p.id===room.hostId,'NOT_HOST');
 if(a.action==='deal'){start(s,room,now);return;}
 if(a.action==='preset'){
  requireValid(['classic','advanced','chaos','custom'].includes(a.value));
  s.deck=preset(s.ids.length,a.value);
 }else if(a.action==='fill'){
  const left=s.ids.length-check(s.deck,s.rules,s.ids.length).total;
  requireValid(left>0);s.deck.citizen=(s.deck.citizen||0)+left;
 }else if(a.action==='count'){
  requireValid(typeof a.key==='string'&&Object.hasOwn(roles,a.key)&&[1,-1].includes(a.value));
  const delta=a.value*(a.key==='siblings'?2:1),next=(s.deck[a.key]||0)+delta;
  requireValid(next>=0&&next<=roles[a.key].max);
  s.deck[a.key]=next;
 }else if(a.action==='setting'){
  requireValid(typeof a.key==='string'&&Object.hasOwn(settings,a.key)&&settings[a.key].slice(1).includes(a.value));
  s.rules[a.key]=a.value;
 }else requireValid(false);
 room.mafiaSetup={rules:{...s.rules},deck:{...s.deck}};s.seq++;
}
function nightOrder(s){
 const first=s.night===1,mode=first?s.rules.start:'full';
 if(mode==='meet')return ['mob'];
 return order.filter(k=>k==='mob'||s.deck[k]&&(mode!=='info'||info.includes(k))&&(k!=='siblings'||!s.met));
}
function night(s,now){
 s.night++;s.moves={};s.silent=null;s.voted=null;s.result=null;s.candidates=null;s.votes={};s.ready=[];
 s.queue=nightOrder(s);s.meet=s.night===1&&['meet','info'].includes(s.rules.start);
 phase(s,'NIGHT',now,0,s.night===1?'night':s.night<=4?s.story.id+'.n'+(s.night-1):'late.'+((s.night-5)%late.length));
}
function nextRole(s,now){
 s.role=s.queue.shift()||null;
 if(!s.role){
  const outcome=R.nightResult(s);
  s.history.push({night:s.night,moves:s.moves,hits:outcome.hits,info:Object.fromEntries(s.ids.map(id=>[id,s.notes[id].filter(n=>n.night===s.night)]))});
  eliminate(s,outcome.lost,'night',outcome.clean);
  return phase(s,'DAWN',now,3,s.story.id+'.d'+Math.min(2,outcome.lost.length));
 }
 const k=s.role;
 s.moves[k]={};
 const call=k==='mob'?(s.meet?'meet':s.night===1?'introMob':'mob'):k;
 phase(s,'WAKE',now,0,'open.'+call+(s.deck[k]>1&&k!=='mob'&&k!=='siblings'?'.many':''));
}
function closeAction(s,now){
 const k=s.role;
 for(const id of R.living(s)){
  const choice=R.pick(s,k,id);
  if(!R.eligible(s,k,id))continue;
  if(roles[k].info){
   const answer=R.learn(s,k,id);
   if(answer)s.notes[id].push({night:s.night,role:k,targets:choice,answer});
  }
  if(choice.length&&k!=='clean'&&k!=='mob')R.spend(s,id);
 }
 if(k==='siblings')s.met=true;
 if(roles[k].info)return phase(s,'READ',now,6);
 sleep(s,now);
}
function sleep(s,now){
 phase(s,'SLEEP',now,0,'close.'+s.role+(s.deck[s.role]>1&&s.role!=='mob'&&s.role!=='siblings'?'.many':''));
}
function eliminate(s,ids,cause,clean){
 s.batch=ids;s.cause=cause;
 if(ids.length)s.stale=0;
 const publicOut=ids.map(id=>{
  const exit={id,night:s.night};
  if(clean!==id&&s.rules.reveal!=='hidden'){
   exit.team=R.team(s,id);if(s.rules.reveal==='role')exit.role=s.cards[id];
  }
  s.dead[id]=exit;
  if(id===s.target&&cause!=='vote')s.fallback=true;
  return exit;
 });
 s.events.push({night:s.night,cause,out:publicOut});
 s.hunter=ids.find(id=>s.cards[id]==='hunter'&&s.remaining[id])||null;s.shot=[];
}
function after(s,now){
 if(s.batch.length)return phase(s,'SETTLE',now,10,'settle');
 resolve(s,now);
}
function resolve(s,now){
 if(s.afterVote){
  if(s.ids.length-Object.keys(s.dead).length===s.lastCount)s.stale++;
  s.lastCount=R.living(s).length;
 }
 const win=R.winner(s);
 if(win){
  s.win=win;return phase(s,'ENDING',now,2,s.story.id+'.'+win.key);
 }
 if(s.afterVote)return night(s,now);
 talk(s,now);
}
function talk(s,now){
 s.ready=[];s.afterVote=false;s.voted=null;
 phase(s,'TALK',now,s.rules.talk,s.story.id+'.talk');
}
function vote(s,now){
 s.votes={};phase(s,'VOTE',now,s.candidates?20:s.rules.ballot,s.story.id+'.vote');
}
function transition(s,now){
 switch(s.phase){
 case 'DEAL':return phase(s,'CARD',now,15,'cards');
 case 'CARD':return phase(s,'INTRO',now,0,s.story.id+'.intro');
 case 'INTRO':s.lastCount=s.ids.length;return s.rules.start==='day'?talk(s,now):night(s,now);
 case 'NIGHT':s.afterVote=false;return nextRole(s,now);
 case 'WAKE':return phase(s,'ACTION',now,s.meet||s.role==='siblings'?7:s.rules['time_'+s.role]||s.rules.wake);
 case 'ACTION':return closeAction(s,now);
 case 'READ':return sleep(s,now);
 case 'SLEEP':return nextRole(s,now);
 case 'DAWN':case 'VERDICT':return after(s,now);
 case 'SETTLE':{
  if(s.hunter&&s.shot.length){
   R.spend(s,s.hunter);s.history.push({night:s.night,hunter:s.hunter,shot:s.shot[0]});
   eliminate(s,s.shot,'reaction',null);return phase(s,'VERDICT',now,2,'change');
  }
  return resolve(s,now);
 }
 case 'TALK':case 'DEFENSE':return vote(s,now);
 case 'VOTE':{
  const result=R.ballot(s);
  s.result={...result,...(s.rules.publicVotes?{votes:s.votes}:{})};
  s.history.push({night:s.night,ballot:s.result});
  if(result.tie){s.candidates=result.tie;return phase(s,'DEFENSE',now,s.rules.defense,'defense');}
  s.afterVote=true;s.voted=result.out;
  eliminate(s,result.out?[result.out]:[],'vote',null);
  return phase(s,'VERDICT',now,3,result.out?'out':'noOut');
 }
 case 'ENDING':s.status=STATUS.FINISHED;s.phase='FINISHED';s.seq++;s.deadline=null;s.cue=null;return;
 default:throw Error('Unexpected phase '+s.phase);
 }
}
function tick(s,now=Date.now()){
 let changed=false;
 while(s.deadline&&now>=s.deadline&&s.status===STATUS.ACTIVE){
  transition(s,s.deadline);changed=true;
 }
 return changed;
}
function permission(s,id){
 if(s.phase==='SETTLE'&&s.hunter===id)return {kind:'shot',targets:R.living(s),count:1};
 if(s.dead[id])return null;
 if(s.phase==='VOTE')return {kind:'vote',targets:(s.candidates||R.living(s)).filter(t=>t!==id).concat(s.rules.skip?['skip']:[]),count:1};
 if(s.phase==='ACTION'&&R.eligible(s,s.role,id)&&s.role!=='siblings'){
  const targets=R.targets(s,s.role,id);
  if(targets.length)return {kind:'choose',targets,count:s.role==='press'?2:1};
 }
 return null;
}
function act(s,p,a,room,now=Date.now()){
 requireValid(p.connected&&s.status===STATUS.ACTIVE&&a&&a.seq===s.seq&&a.round===s.round&&(!s.deadline||now<s.deadline));
 const id=p.id;
 const allowed=['round','seq','action',...(['setting','count'].includes(a.action)?['key','value']:a.action==='preset'?['value']:['choose','vote','shot'].includes(a.action)?['targets']:[])];
 requireValid(Object.keys(a).every(k=>allowed.includes(k)));
 if(s.phase==='SETUP')return configure(s,p,a,room,now);
 if(s.phase==='TALK'&&!s.dead[id]){
  if(a.action==='mayor'&&s.cards[id]==='mayor'&&!s.mayor){s.mayor=id;R.spend(s,id);return;}
  requireValid(a.action==='ready'&&!s.ready.includes(id));
  s.ready.push(id);if(s.ready.length===R.living(s).length)vote(s,now);return;
 }
 const option=permission(s,id),ts=a.targets;
 requireValid(option&&a.action===option.kind&&Array.isArray(ts)&&(ts.length===0||ts.length===option.count)&&
  new Set(ts).size===ts.length&&ts.every(t=>option.targets.includes(t)),'INVALID_TARGET');
 if(a.action==='choose')s.moves[s.role][id]=ts;
 if(a.action==='shot')s.shot=ts;
 if(a.action==='vote'){if(ts.length)s.votes[id]=ts[0];else delete s.votes[id];}
}
function serialize(s,p,room){
 const id=p.id;
 const pub={phase:s.phase,round:s.round,seq:s.seq,deck:s.deck,rules:s.rules,dead:s.dead,events:s.events,
  night:s.night,stale:s.stale,at:s.at,deadline:s.deadline,cue:s.cue,call:s.role,meet:s.meet,mayor:s.mayor,
  story:s.story&&{id:s.story.id,title:s.story.title,place:s.story.place,prop:s.story.prop,light:s.story.light,theme:s.story.theme,color:s.story.color},
  result:s.result,candidates:s.candidates,silent:['DAWN','TALK','VOTE','DEFENSE','SETTLE','VERDICT'].includes(s.phase)?s.silent:null};
 if(s.phase==='SETUP'){
  pub.sample=audio.preview?.file||null;
  pub.completeVoice=Object.keys(lines).every(key=>audio[key]?.text===lines[key]);
 }
 if(s.phase==='SETUP')pub.preview=stories.map(({id,title,place,intro})=>({id,title,place,spoken:audio[id+'.intro']?.text===intro,...(id===(s.rules.story||1)?{intro}:{})}));
 if(s.phase==='FINISHED')Object.assign(pub,{win:s.win,cards:s.cards,history:s.history,names:s.names,target:s.target});
 const option=permission(s,id);
 if(option)pub.option=option;
 if(s.phase==='SETTLE'&&option)pub.choice=s.shot;
 const awake=['ACTION','READ'].includes(s.phase);
 const day=['CARD','TALK','VOTE','DEFENSE','DAWN','VERDICT'].includes(s.phase);
 if(s.cards&&!s.dead[id]&&(day||awake&&(s.role==='mob'?R.team(s,id)==='mob'&&!R.blocked(s,id):s.cards[id]===s.role&&!R.blocked(s,id)))){
  pub.mine={role:s.cards[id],charges:s.remaining[id],notes:s.notes[id],ready:s.ready.includes(id)};
  if(s.cards[id]==='revenge')Object.assign(pub.mine,{target:s.target,fallback:s.fallback});
  if(s.role==='mob'&&awake){pub.mine.allies=R.living(s).filter(i=>R.team(s,i)==='mob');pub.mine.votes=s.moves.mob;}
  if(s.phase==='ACTION')pub.choice=R.pick(s,s.role,id);
  if(s.phase==='VOTE')pub.choice=s.votes[id]?[s.votes[id]]:[];
 }
 return {mafia:pub};
}
module.exports={metadata,canStart,createSession,storyFor,nightOrder,permission,act,tick,serialize};
