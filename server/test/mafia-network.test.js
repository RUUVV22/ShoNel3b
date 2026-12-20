const {test}=require('node:test');
const assert=require('node:assert/strict');
const {io}=require('socket.io-client');
const {createGameServer}=require('../src/createServer');
const M=require('../src/games/mafia');
const {roles}=require('../../shared/mafia/roles');
const {once}=require('node:events');
const {setTimeout:wait}=require('node:timers/promises');

for(const host of ['detective','boss','citizen','spectator']){
 test('Mafia sockets through final reveal, host as '+host,{timeout:12000},async t=>{
  const app=createGameServer({insights:{memory:true,key:require('node:crypto').randomUUID()}});
  await app.start(0,'127.0.0.1');
  const url='http://127.0.0.1:'+app.httpServer.address().port;
  const clients=[],states=[],counts=[0,0,0,0,0];
  t.after(async()=>{clients.forEach(c=>c.disconnect());await app.stop()});
  async function connect(i){
   const c=clients[i]=io(url,{transports:['websocket'],forceNew:true,reconnection:false});
   c.on('state:update',v=>{states[i]=v;counts[i]++});
   await once(c,'connect');
  }
  async function send(i,event,data={}){
   const res=await clients[i].timeout(1500).emitWithAck(event,data);
   assert.equal(res.ok,true,event+' '+JSON.stringify(res.message));return res;
  }
  await connect(0);
  const first=await send(0,'room:create',{name:'Player 0'});
  const {roomCode}=first;
  for(let i=1;i<5;i++){await connect(i);await send(i,'room:join',{roomCode,name:'Player '+i})}
  await send(0,'lobby:select-game',{gameId:'MAFIA'});
  await send(0,'game:start');
  const rm=app.roomManager,room=rm.rooms.get(roomCode),s=room.gameSession;
  const act=(i,action,payload={})=>send(i,'game:action',{round:s.round,seq:s.seq,action,...payload});
  await act(0,'setting',{key:'start',value:'full'});
  await act(0,'setting',{key:'story',value:1});
  await act(0,'deal');
  const rolesAt=['boss','doctor','detective','citizen','citizen'];
  const pos=rolesAt.indexOf(host==='spectator'?'citizen':host);
  [rolesAt[0],rolesAt[pos]]=[rolesAt[pos],rolesAt[0]];
  s.ids.forEach((id,i)=>{s.cards[id]=rolesAt[i];s.remaining[id]=roles[rolesAt[i]].charges});
  const mob=rolesAt.indexOf('boss'),det=rolesAt.indexOf('detective'),victim=host==='spectator'?0:4;
  async function advance(phase,call){
   for(let i=0;i<50&&(s.phase!==phase||call&&s.role!==call);i++){
    assert.ok(s.deadline,s.phase);M.tick(s,s.deadline);
   }
   assert.equal(s.phase,phase);room.status=s.status;rm.touch(room);rm.armMafiaTimeout(room);
   const updates=clients.map(c=>once(c,'state:update'));
   rm.onAsyncChange(roomCode);await Promise.all(updates);
   for(const v of states){
    assert.equal(v.mafia.phase,phase);
    if(phase!=='FINISHED')for(const k of ['cards','moves','history','notes','votes'])assert.ok(!(k in v.mafia),k);
   }
  }
  await advance('CARD');
  assert.deepEqual(states.map(st=>st.mafia.mine.role),rolesAt);
  if(host==='detective'){
   const cue=states[0].mafia.cue;
   const handoff=once(clients[1],'state:update');
   clients[0].disconnect();await handoff;
   assert.notEqual(room.hostId,s.ids[0]);
   await connect(0);await send(0,'room:reconnect',{roomCode,sessionToken:first.sessionToken});
   assert.deepEqual(states[0].mafia.cue,cue);assert.equal(states[0].mafia.mine.role,'detective');
   assert.notEqual(states[0].hostId,s.ids[0]);
  }
  await advance('ACTION','mob');
  const before=counts.slice();
  await act(mob,'choose',{targets:[s.ids[victim]]});
  await wait(25);
  counts.forEach((n,i)=>assert.equal(n,before[i]+Number(i===mob)));
  await advance('ACTION','detective');
  await act(det,'choose',{targets:[s.ids[mob]]});
  await advance('READ','detective');
  states.forEach((v,i)=>assert.equal(!!v.mafia.mine,i===det));
  assert.ok(states[det].mafia.mine.notes.length);
  await advance('TALK');
  assert.ok(s.dead[s.ids[victim]]);
  assert.equal(states[victim].mafia.mine,undefined);
  await advance('VOTE');
  for(let i=0;i<5;i++)if(i!==mob&&i!==victim)await act(i,'vote',{targets:[s.ids[mob]]});
  assert.deepEqual(states[mob].mafia.choice,[]);
  await advance('FINISHED');
  states.forEach(v=>{assert.equal(v.mafia.win.key,'town');assert.deepEqual(v.mafia.cards,s.cards)});
 });
}
