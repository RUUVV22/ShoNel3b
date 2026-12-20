const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../src/games/mafia');
const R=require('../src/games/mafia/rules');
const {roles,preset,check,defaults}=require('../../shared/mafia/roles');
const {stories,lines}=require('../src/games/mafia/stories');
const {RoomManager}=require('../src/game/RoomManager');
const fs=require('node:fs'),path=require('node:path');
const step=s=>M.tick(s,s.deadline);
function until(s,phase,role){
 for(let i=0;i<180;i++){
  if(s.phase===phase&&(!role||s.role===role))return;
  if(!s.deadline)break;
  step(s);
 }
 assert.fail('Missing '+phase+' '+role+' at '+s.phase);
}
function game(keys,start='full',opts={}){
 const players=keys.map((k,i)=>({id:'p'+i,name:'test'+i,connected:true,isHost:!i}));
 const deck=keys.reduce((d,k)=>({...d,[k]:(d[k]||0)+1}),{});
 const room={players,hostId:'p0',mafiaSetup:{deck,rules:{...defaults,start,...opts}}};
 const s=M.createSession(1,null,room);
 const send=(i,action,targets)=>M.act(s,players[i],{action,round:1,seq:s.seq,...(targets?{targets:targets.map(v=>typeof v==='number'?'p'+v:v)}:{})},room,s.at||1);
 send(0,'deal');
 // Fixed identities only in this test fixture.
 for(let i=0;i<keys.length;i++){
  const id=players[i].id;s.cards[id]=keys[i];s.remaining[id]=roles[keys[i]].charges;
  if(keys[i]==='citizen'&&deck.revenge)s.target=id;
 }
 return {s,room,send,view:i=>M.serialize(s,players[i],room).mafia,
  choose:(k,i,...ts)=>{until(s,'ACTION',k);send(i,'choose',ts);}};
}
test('26 roles, printed assets, 10 rooms, 50 stories and no repeats',()=>{
 assert.equal(Object.keys(roles).length,26);
 const room={};
 assert.equal(new Set(Array.from({length:50},()=>M.storyFor(room,0).id)).size,50);
 assert.equal(new Set(stories.map(a=>a.intro)).size,50);
 assert.equal(new Set(stories.map(a=>a.theme)).size,10);
 for(const st of stories){
  assert(st.intro.split(' ').length>=25);
  assert(fs.existsSync(path.join(__dirname,'../../assets/mafia/prop'+st.id+'.png')));
  for(const k of ['intro','n1','n2','n3','d0','d1','d2','vote','talk','mob','town','killer','draw'])assert(lines[st.id+'.'+k]);
 }
 for(const k of [...Object.keys(roles),'back']){
  const png=fs.readFileSync(path.join(__dirname,'../../assets/mafia/'+k+'.png'));
  assert.equal(png.readUInt32BE(16),750);assert.equal(png.readUInt32BE(20),1050);
 }
});
test('narration has measured files, matching transcripts and safe timing',()=>{
 const dir=path.join(__dirname,'../mafia-audio'),index=require('../mafia-audio/index.json');
 assert.ok(index.preview && index.cards);
 for(const [key,v] of Object.entries(index)){
  assert.equal(v.text,lines[key]);
  assert.match(v.file,/^voice-[a-f0-9]{24}\.mp3$/);
  assert.equal(v.file,'voice-'+v.fingerprint.slice(0,24)+'.mp3');
  assert.ok(v.duration>0&&fs.statSync(path.join(dir,v.file)).size>1000);
 }
 for(const st of stories){
  assert.equal(M.storyFor({},st.id).prop,st.prop);
  assert.ok(fs.statSync(path.join(dir,'room-'+st.theme+'.mp3')).size>1024);
 }
});
test('private random deal, no manual assignments, setup and reconnect checks',()=>{
 const rm=new RoomManager();
 const {roomCode,playerId,sessionToken}=rm.createRoom({name:'Host',socketId:'a'});
 for(let i=1;i<8;i++)rm.joinRoom({roomCode,name:'Player '+i,socketId:'s'+i});
 rm.selectGame({socketId:'a',gameId:'MAFIA'});
 assert.throws(()=>rm.startGame('a',{cards:{}}));
 const room=rm.startGame('a'),s=room.gameSession;
 assert.deepEqual(s.deck,{boss:1,mob:1,doctor:1,detective:1,guard:1,citizen:3});
 const doIt=(payload,id='a')=>rm.gameAction(id,{round:1,seq:s.seq,...payload});
 assert.throws(()=>doIt({action:'deal',assignments:{}}));
 assert.throws(()=>doIt({action:'deal'},'s1'));
 assert.throws(()=>doIt({action:'count',key:'boss',value:1}));
 doIt({action:'preset',value:'custom'});
 doIt({action:'count',key:'mob',value:1});doIt({action:'count',key:'siblings',value:1});
 doIt({action:'fill'});assert.equal(s.deck.citizen,5);
 rm.disconnect('s1');assert.throws(()=>doIt({action:'deal'}));
 const p=room.players[1];rm.reconnect({roomCode,sessionToken:p.sessionToken,socketId:'r'});
 doIt({action:'deal'});assert.equal(Object.keys(s.cards).length,8);
 assert(!rm.serializeFor(roomCode,playerId).mafia.mine);
 rm.disconnect('a');assert.notEqual(room.hostId,playerId);
 const restored=rm.reconnect({roomCode,sessionToken,socketId:'b'}).state;
 assert.equal(restored.mafia.deadline,s.deadline);assert.equal(restored.mafia.story.id,s.story.id);
 rm.clear();
});
for(const mode of ['classic','advanced','chaos'])test(mode+' decks valid from 5 through 20',()=>{
 for(let n=5;n<=20;n++)assert.deepEqual(check(preset(n,mode),defaults,n).errors,[]);
 assert(check({boss:1,clean:1,revenge:1,doctor:2},{reveal:'hidden'},5).errors.length>=2);
});
for(const start of ['meet','full','day','info'])test(start+' schedule and timeout draw',()=>{
 const {s,send}=game(['mob','doctor','detective','siblings','siblings','citizen'],start);
 until(s,'INTRO');step(s);
 assert.equal(s.phase,start==='day'?'TALK':'NIGHT');
 until(s,'ACTION','mob');assert.equal(s.meet,['info','meet'].includes(start));
 assert.deepEqual(s.queue,start==='meet'?[]:start==='info'?['detective','siblings']:['doctor','detective','siblings']);
 if(s.meet)assert.throws(()=>send(0,'choose',[1]));
 until(s,'FINISHED');assert.equal(s.win.key,'stalemate');
});
test('jailer outranks blocker, prevents mob vote and repeating, doctor saves all',()=>{
 const {s,choose,send}=game(['jail','block','doctor','mob','citizen','killer','sniper','doctor']);
 choose('jail',0,1);until(s,'ACTION','block');assert.throws(()=>send(1,'choose',[2]));
 choose('mob',3,4);assert.throws(()=>send(1,'choose',[4]));
 choose('killer',5,4);choose('sniper',6,4);choose('doctor',2,4);choose('doctor',7,7);
 until(s,'DAWN');assert.deepEqual(s.dead,{});assert.equal(s.remaining.p6,0);
 until(s,'ACTION','jail');assert.throws(()=>send(0,'choose',[1]));
 until(s,'ACTION','doctor');assert.throws(()=>send(2,'choose',[4]));
});
test('private investigation, forged town, boss, press, spy, witness, trace and watch',()=>{
 const {s,send,choose,view}=game(['boss','frame','spy','detective','detective','citizen','witness','track','watch','press','doctor','jester','survivor']);
 choose('frame',1,5);choose('mob',0,5);send(1,'choose',[5]);send(2,'choose',[5]);
 assert(view(0).mine.votes.p1);assert(!view(3).mine);
 choose('doctor',10,5);choose('spy',2,3);choose('detective',3,0);choose('detective',4,5);
 step(s);assert.equal(view(3).mine.notes[0].answer,'مش مافيا');assert.equal(view(4).mine.notes[0].answer,'مافيا');
 assert(!view(0).mine);assert(!view(3).cards);
 choose('witness',6,5);until(s,'ACTION','press');assert.throws(()=>send(9,'choose',[5,5]));send(9,'choose',[11,12]);
 choose('track',7,0);choose('watch',8,5);until(s,'DAWN');
 assert.equal(s.notes.p2[0].answer,'محقّق');assert.equal(s.notes.p6[0].answer,'استهدفته المافيا');
 assert.equal(s.notes.p9[0].answer,'فريقين مختلفين');assert.equal(s.notes.p7[0].answer,'test5');
 const visitors=s.notes.p8[0].answer;assert.match(visitors,/test0/);assert(!visitors.includes('test7'));
 assert(!s.dead.p5);
});
test('single attack tie, boss preference, unanimity and stable executor',()=>{
 const {s,send}=game(['boss','mob','citizen','doctor','citizen']);
 until(s,'ACTION','mob');assert.throws(()=>send(0,'choose',[1]));
 send(0,'choose',[2]);send(1,'choose',[3]);assert(!R.attack(s).target);
 s.rules.attack='boss';assert.equal(R.attack(s).target,'p2');
 s.rules.attack='all';assert(!R.attack(s).target);
 send(1,'choose',[2]);assert.equal(R.attack(s).actor,'p0');
});
test('guard redirects once, cleaner held, simultaneous hits and armor',()=>{
 const {s,choose}=game(['clean','guard','guard','armor','killer','sniper','citizen']);
 choose('mob',0,3);choose('clean',0,0);choose('killer',4,3);choose('sniper',5,4);
 choose('guard',1,3);choose('guard',2,1);until(s,'DAWN');
 assert.deepEqual(Object.keys(s.dead),['p1','p4']);assert.equal(s.remaining.p3,0);assert.equal(s.remaining.p0,1);
});
test('secret cleaner, dead expert target, spectator and hunter chain',()=>{
 const {s,choose,send,view}=game(['clean','hunter','citizen','expert','citizen','citizen']);
 choose('mob',0,1);choose('clean',0,0);until(s,'DAWN');
 assert.equal(s.remaining.p0,0);assert(!s.dead.p1.team);assert(!view(1).mine);
 until(s,'SETTLE');assert(!view(0).option);send(1,'shot',[2]);until(s,'VOTE');
 assert.throws(()=>send(1,'vote',[0]));assert(!view(1).mine);
 choose('expert',3,1);step(s);assert.equal(view(3).mine.notes[0].answer,'الصيّاد');
});
test('survivor protects twice, mute is day only, mayor doubles vote and skip ties',()=>{
 const {s,choose,send,view}=game(['mute','survivor','mayor','citizen','citizen']);
 choose('mob',0,1);choose('mute',0,2);choose('survivor',1,1);
 assert(!view(0).silent);until(s,'TALK');assert.equal(view(1).silent,'p2');
 send(2,'mayor');for(let i=0;i<5;i++)send(i,'ready');assert.equal(s.phase,'VOTE');
 send(2,'vote',[0]);send(1,'vote',['skip']);send(0,'vote',['skip']);
 assert(!R.ballot(s).out);send(1,'vote',[]);assert.equal(R.ballot(s).out,'p0');
 s.rules.vote='majority';assert(!R.ballot(s).out);
});
test('tied defense and one private runoff, dead selected roles stay on schedule',()=>{
 const {s,send,view}=game(['mob','doctor','citizen','citizen','citizen'],'day');
 until(s,'VOTE');assert.throws(()=>send(1,'vote',[1]));
 for(const i of [0,2,3,4])send(i,'vote',[i<3?1:2]);
 step(s);assert.equal(s.phase,'DEFENSE');assert(!view(0).result.votes);step(s);
 assert.equal(s.deadline-s.at>20000,true);assert.throws(()=>send(0,'vote',[4]));
 send(0,'vote',[1]);send(2,'vote',[1]);step(s);assert(s.dead.p1);
 until(s,'ACTION','doctor');assert(!view(1).option);assert.equal(s.deadline-s.at,15000);
});
test('jester, revenge, fallback, killer, parity, shared survivor and draw',()=>{
 const {s}=game(['mob','revenge','jester','survivor','killer','citizen']);
 s.voted='p2';assert.equal(R.winner(s).key,'jester');
 s.voted='p5';assert.equal(R.winner(s).key,'revenge');
 s.voted=null;s.fallback=true;s.dead={p5:{},p2:{},p4:{},p0:{}};
 assert.deepEqual(R.winner(s).ids.sort(),['p1','p3']);
 s.dead={p1:{},p2:{},p3:{},p5:{}};assert(!R.winner(s));
 s.dead.p4={};assert.equal(R.winner(s).key,'mob');delete s.dead.p4;s.dead.p0={};
 assert.equal(R.winner(s).key,'killer');s.dead.p4={};assert.equal(R.winner(s).key,'draw');
});
