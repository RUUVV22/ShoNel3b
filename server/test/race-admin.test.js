const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {io}=require('socket.io-client');
const {createGameServer}=require('../src/createServer');
const race=require('../src/games/race');
const room={players:['RED','BLUE'].map(team=>({team,connected:true}))};

test('108 picture prompts, server clocks, wrong answer, duplicate, handover and timeout',()=>{
 const s=race.createSession(1,()=>.2,room);
 const answer=()=>({action:'answer',turn:s.turn,round:s.round,index:s.options.indexOf(s.id)});
 const act=(a,now)=>race.act(s,{team:s.team},a,Math.random,now);
 assert.equal(s.team,'RED');
 assert.throws(()=>act(answer(),s.start-1));
 assert.throws(()=>race.act(s,{team:'BLUE'},answer(),Math.random,s.start));
 const stale=answer();
 act({...stale,index:(stale.index+1)%4},s.start+1200);
 assert.equal(s.remaining.RED,40800);
 assert.throws(()=>act(stale,s.start));
 const seen=new Set();
 for(let i=0;i<108;i++){
   const view=race.serialize(s).race;
   assert.equal(view.deck,undefined);
   assert.equal(view.choices.length,4);
   assert.ok(view.choices.every(c=>c.ar&&c.en));
   seen.add(view.id);
   const before=s.team;
   act(answer(),s.start+35);
   assert.notEqual(s.team,before);
   if(i===106)assert.equal(seen.size,107);
 }
 assert.equal(race.tick(s,s.deadline),true);
 assert.deepEqual(s.scores,{RED:0,BLUE:1});
 assert.equal(s.status,'ACTIVE');
 assert.equal(s.heat,2);
 assert.throws(()=>act(stale,s.start));
 race.tick(s,s.deadline);
 assert.deepEqual(s.scores,{RED:1,BLUE:1});
 race.tick(s,s.deadline);
 race.tick(s,s.deadline);
 race.tick(s,s.deadline);
 assert.equal(s.scores.BLUE,3);
 assert.equal(s.winner,'BLUE');
 assert.equal(s.status,'FINISHED');
});

test('owner sessions protect live counts and ratings, resume does not count again',async t=>{
 const server=createGameServer({insights:{memory:true,key:'private-test'}});
 const {port}=await server.start(0,'127.0.0.1');
 const url='http://127.0.0.1:'+port;
 const players=[];
 t.after(async()=>{players.forEach(p=>p.disconnect());await server.stop();});
 const post=(path,key)=>fetch(url+'/admin/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});
 assert.equal((await fetch(url+'/admin/stats')).status,401);
 assert.equal((await post('login','wrong')).status,401);
 const {token}=await (await post('login','private-test')).json();
 const headers={Authorization:'Bearer '+token};
 const stats=async()=> (await fetch(url+'/admin/stats',{headers})).json();
 for(const device of ['installation-0001','installation-0002']){
   const socket=io(url,{auth:{device},transports:['websocket']});
   players.push(socket);await once(socket,'connect');
 }
 const action=(n,event,data={})=>players[n].timeout(3000).emitWithAck(event,data);
 const host=await action(0,'room:create',{name:'Host'});
 await action(1,'room:join',{name:'Guest',roomCode:host.roomCode});
 await action(0,'lobby:select-game',{gameId:'RACE'});
 assert.ok((await action(0,'game:start')).ok);
 const vote={game:'RACE',stars:5,idea:'creative',note:'test'};
 assert.equal((await action(0,'feedback:rate',{...vote,stars:6})).ok,false);
 assert.ok((await action(0,'feedback:rate',vote)).ok);
 assert.equal((await action(0,'feedback:rate',vote)).ok,false);
 const state=await stats();
 assert.equal(state.live.length,2);
 const game=state.games.find(g=>g.id==='RACE');
 assert.equal(game.active,2);assert.equal(game.devices,2);assert.equal(game.rounds,1);
 assert.equal(game.rating,5);assert.equal(state.feedback[0].note,'test');
 assert.ok(!JSON.stringify(state).includes(host.sessionToken));
 server.realtime.emitRoom(host.roomCode);
 assert.equal((await stats()).games.find(g=>g.id==='RACE').rounds,1);
 assert.equal((await fetch(url+'/admin/logout',{method:'POST',headers})).status,204);
 assert.equal((await fetch(url+'/admin/stats',{headers})).status,401);
});

test('offline owner key and one vote per install persist across restarts',async t=>{
 const fs=require('node:fs');
 const path=require('node:path');
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'sho-test-'));
 const keyPath=path.join(dir,'owner-key.txt');
 t.after(()=>{
   for(const f of [keyPath,path.join(dir,'stats.sqlite')])if(fs.existsSync(f))fs.unlinkSync(f);
   fs.rmdirSync(dir);
 });
 let key;
 for(const stars of [3,5]){
   const server=createGameServer({insights:{memory:false,dir}});
   const {port}=await server.start(0,'127.0.0.1');
   const url='http://127.0.0.1:'+port;
   const client=io(url,{auth:{device:'same-installation-01'},transports:['websocket']});
   try{
     await once(client,'connect');
     key??=fs.readFileSync(keyPath,'utf8');
     const login=await fetch(url+'/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});
     assert.equal(login.status,200);
     const headers={Authorization:'Bearer '+(await login.json()).token};
     const votes=async()=> (await (await fetch(url+'/admin/stats',{headers})).json()).feedback.map(v=>v.stars);
     assert.deepEqual(await votes(),stars===3?[]:[3]);
     const result=await client.timeout(3000).emitWithAck('feedback:rate',{game:'RACE',stars,idea:'other',note:''});
     assert.ok(result.ok);
     assert.deepEqual(await votes(),[stars]);
   }finally{client.disconnect();await server.stop();}
 }
});
