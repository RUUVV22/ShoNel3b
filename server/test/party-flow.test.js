const {test}=require('node:test');
const assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');
const {RoomManager}=require('../src/game/RoomManager');
const {listGames}=require('../src/games/registry');
const drawing=require('../src/games/drawing');

function party(t,gameId,n=4) {
  const m=new RoomManager({reconnectWindowMs:30});
  t.after(()=>m.clear());
  const host=m.createRoom({name:'Host',socketId:'s0'});
  const {roomCode}=host;
  const joins=[host];
  for(let i=1;i<n;i++)joins.push(m.joinRoom({name:'Player '+i,roomCode,socketId:'s'+i}));
  const room=m.selectGame({socketId:'s0',gameId});
  m.startGame('s0');
  return {m,room,joins,s:room.gameSession,view:i=>m.serializeFor(roomCode,joins[i].playerId)};
}

test('catalog lists the six playable titles and blocks retired games', t=>{
  assert.deepEqual(listGames().map(g=>g.title),['كود نيمز','ليلة العقارب','مين وراها','أُرسمها','سباق الصور','مافيا']);
  const {m}=party(t,'CODENAMES');
  m.returnToLobby('s0');
  for(const gameId of ['BOMB','KHASERNY'])assert.throws(()=>m.selectGame({socketId:'s0',gameId}),{code:'INVALID_GAME'});
});

test('only the host can stop a live word game, reassign and start the next round', t=>{
  const {m,room,view}=party(t,'CODENAMES');
  const players=view(0).players;
  assert.throws(()=>m.returnToLobby('s1'),{code:'NOT_HOST'});
  m.returnToLobby('s0');
  assert.deepEqual(view(1).players,players);
  assert.equal(view(1).board,undefined);
  assert.equal(view(1).selectedGameId,'CODENAMES');
  m.updatePlayer({socketId:'s0',targetPlayerId:players[2].id,team:'RED',role:'SPYMASTER'});
  m.startGame('s0');
  assert.equal(room.gameSession.round,2);
  assert.equal(view(0).players[0].role,'AGENT');
});

test('offline seats survive in an occupied room and empty rooms expire after the last disconnect',async t=>{
  const {m,joins,room}=party(t,'DRAWING',2);
  m.disconnect('s1');
  await delay(65);
  assert.equal(room.players.length,2);
  m.disconnect('s0');
  const result=m.reconnect({...joins[1],socketId:'new'});
  assert.equal(result.playerId,joins[1].playerId);
  assert.equal(result.state.hostId,result.playerId);
  await delay(65);
  assert.ok(m.rooms.has(room.roomId));
  m.disconnect('new');
  await delay(65);
  assert.equal(m.rooms.size,0);
  assert.equal(m.drawingTimers.size,0);
  assert.throws(()=>m.reconnect({...joins[1],socketId:'late'}),{code:'ROOM_NOT_FOUND'});
});

test('a fresh invitee can host a lobby when all its members are offline', t=>{
  const m=new RoomManager();
  t.after(()=>m.clear());
  const first=m.createRoom({name:'ليلى',socketId:'original'});
  m.disconnect('original');
  const next=m.joinRoom({name:'نور',roomCode:first.roomCode,socketId:'guest'});
  assert.equal(next.state.hostId,next.playerId);
  m.selectGame({socketId:'guest',gameId:'DRAWING'});
  const restored=m.reconnect({...first,socketId:'back'});
  assert.equal(restored.playerId,first.playerId);
  assert.equal(restored.state.hostId,next.playerId);
});

test('explicit departure revokes a live seat and releases it when the group returns',t=>{
  const {m,joins,room}=party(t,'WEREWOLF');
  m.leaveRoom('s1');
  assert.throws(()=>m.reconnect({...joins[1],socketId:'late'}),{code:'INVALID_SESSION'});
  m.returnToLobby('s0');
  assert.equal(room.players.length,3);
});

const scope={round:1,turn:0};
const line={...scope,color:0,size:6,points:[0,0,600,400]};
test('only the artist sees choices and the word, drawing is restored without disclosure', t=>{
  const {m,s,view,joins}=party(t,'DRAWING');
  assert.equal(view(0).drawing.choices.length,3);
  assert.equal(view(1).drawing.choices,undefined);
  assert.throws(()=>m.gameAction('s1',{...scope,action:'pick',word:s.choices[1]}));
  m.gameAction('s0',{...scope,action:'pick',word:s.choices[1]});
  assert.equal(view(0).drawing.answer,s.answer);
  assert.equal(view(1).drawing.answer,undefined);
  assert.throws(()=>m.drawingStroke('s1',line));
  for(const points of [[0,0,601,1],[0,-1,40,4],[0,0,NaN,1],[10,20,30],Array(98).fill(1)])
    assert.throws(()=>m.drawingStroke('s0',{...line,points}));
  m.drawingStroke('s0',line);
  m.disconnect('s2');
  const restored=m.reconnect({...joins[2],socketId:'returned'}).state.drawing;
  assert.equal(restored.answer,undefined);
  assert.deepEqual(restored.lines[0].points,line.points);
  m.gameAction('s0',{...scope,action:'clear'});
  assert.equal(view(1).drawing.lines.length,0);
});

test('guesses are scored once, diacritics accepted and the reveal is synchronized', t=>{
  const {m,s,view}=party(t,'DRAWING',3);
  m.gameAction('s0',{...scope,action:'pick',word:s.choices[0]});
  const guess={...scope,action:'guess',word:s.answer+'ُ'};
  assert.throws(()=>m.gameAction('s0',guess));
  m.gameAction('s1',guess);
  assert.throws(()=>m.gameAction('s1',guess));
  assert.equal(view(2).drawing.messages[0].text,'');
  assert.equal(view(2).drawing.answer,undefined);
  m.gameAction('s2',guess);
  assert.equal(view(2).drawing.answer,s.answer);
  assert.equal(s.phase,'REVEAL');
  assert.equal(s.scores[s.drawer],8);
  drawing.tick(s,s.deadline);
  assert.equal(s.drawer,s.players[1]);
  assert.throws(()=>m.gameAction('s1',{...scope,action:'pick',word:s.choices[0]}));
});
test('drawing deadlines cover every player once, including missed picks and disconnected artists',t=>{
  const {m,s,room}=party(t,'DRAWING',20);
  const seen=new Set();
  for(let i=0;i<20;i++){
    assert.equal(s.phase,'PICK');
    assert.ok(s.choices.every(w=>!seen.has(w)));
    s.choices.forEach(w=>seen.add(w));
    assert.equal(drawing.tick(s,s.deadline-1),false);
    drawing.tick(s,s.deadline);
    assert.equal(s.phase,'DRAW');
    drawing.tick(s,s.deadline);
    assert.equal(s.phase,'REVEAL');
    drawing.tick(s,s.deadline);
  }
  assert.equal(s.status,'ACTIVE');
  assert.equal(s.turn,20);
  assert.equal(s.drawer,s.players[0]);
  assert.equal(seen.size,60);
  s.scores[s.players[1]]=95;
  drawing.tick(s,s.deadline);
  drawing.act(s,{id:s.players[1]},{round:s.round,turn:s.turn,action:'guess',word:s.answer});
  assert.equal(s.winner,s.players[1]);
  assert.equal(s.phase,'REVEAL');
  drawing.tick(s,s.deadline);
  assert.equal(s.status,'FINISHED');
  room.status=s.status;
  m.restartGame('s0');
  assert.equal(room.gameSession.round,2);
  m.returnToLobby('s0');
  assert.equal(m.drawingTimers.size,0);
});

test('drawer undo removes a complete streamed gesture and clear resets history',t=>{
  const {m,s,view}=party(t,'DRAWING');
  m.gameAction('s0',{...scope,action:'pick',word:s.choices[0]});
  for(const start of [true,true,false,false]) m.drawingStroke('s0',{...line,start});
  const undo={...scope,action:'undo'};
  assert.throws(()=>m.gameAction('s1',undo));
  assert.throws(()=>m.gameAction('s0',{...undo,turn:1}));
  m.gameAction('s0',undo);
  assert.equal(view(1).drawing.lines.length,1);
  m.gameAction('s0',{...scope,action:'clear'});
  assert.throws(()=>m.gameAction('s0',undo));
  assert.equal(view(1).drawing.lines.length,0);
});

test('both games shuffle over 1000 unique prompts',()=>{
  for(const words of [require('../src/data/pictureWords'),require('../src/data/arabicWords').ARABIC_WORDS]){
    assert.ok(words.length>1000);
    assert.equal(new Set(words).size,words.length);
    assert.ok(words.every(word=>/^[ء-ي]+$/.test(word)));
  }
});
test('English and Arabic clues accept all three digit sets',()=>{
  const game=require('../src/games/codenames');
  for(const [word,count] of [['Space','٢'],['مجرات','۲'],['Space','2']]){
    const s=game.createSession(1);
    game.giveClue(s,{team:s.currentTeam,role:'SPYMASTER'},word,count);
    assert.equal(s.clue.count,2);
    assert.equal(s.clue.word,word);
  }
});
test('near guesses stay private and unscored, then the exact answer scores',t=>{
  const {m,s,view}=party(t,'DRAWING',3);
  s.choices[0]='طائرة';
  m.gameAction('s0',{...scope,action:'pick',word:'طائرة'});
  for(const word of ['طيارة','طائرةا','طائرهه','طائرة'.slice(0,-1)]){
    m.gameAction('s1',{...scope,action:'guess',word});
    assert.equal(view(1).drawing.messages[0].close,true);
    assert.equal(view(2).drawing.messages.length,0);
    assert.equal(s.scores[s.players[1]],0);
  }
  m.gameAction('s1',{...scope,action:'guess',word:'طائرة'});
  assert.ok(s.scores[s.players[1]]>0);
});

test('two server-written hints per drawing turn are private until requested',t=>{
  const {m,s,view}=party(t,'DRAWING',3);
  const hint={...scope,action:'hint'};
  assert.throws(()=>m.gameAction('s0',hint));
  s.choices[0]='طائرة';
  m.gameAction('s0',{...scope,action:'pick',word:'طائرة'});
  assert.throws(()=>m.gameAction('s1',hint));
  assert.deepEqual(view(1).drawing.hints,[]);
  m.gameAction('s0',{...hint,word:'طائرة'});
  assert.equal(view(1).drawing.hints[0].ar,'المواصلات والسفر');
  m.gameAction('s0',hint);
  assert.equal(view(2).drawing.hints[1].en,'Starts with «ط» • 5 letters');
  assert.equal(view(2).drawing.answer,undefined);
  assert.throws(()=>m.gameAction('s0',hint));
  drawing.tick(s,s.deadline);
  drawing.tick(s,s.deadline);
  assert.deepEqual(view(1).drawing.hints,[]);
  assert.throws(()=>m.gameAction('s0',hint));
});

test('selected portraits are public and survive reconnect, invalid indexes are ignored', t=>{
  const manager=new RoomManager();
  t.after(()=>manager.clear());
  const host=manager.createRoom({name:'Host',avatar:5,socketId:'a'});
  const {roomCode}=host;
  const guest=manager.joinRoom({roomCode,name:'Guest',avatar:2,socketId:'b'});
  manager.joinRoom({roomCode,name:'Other',avatar:12,socketId:'c'});
  const view=manager.serializeFor(roomCode,host.playerId);
  assert.deepEqual(view.players.map(p=>p.avatar),[5,2,undefined]);
  const restored=manager.reconnect({roomCode,sessionToken:guest.sessionToken,socketId:'d'});
  assert.equal(restored.state.players.find(p=>p.id===guest.playerId).avatar,2);
});

test('same lobby fresh name retains seat and rejects duplicates',t=>{
 const {m,joins,room}=party(t,'DRAWING',2);
 m.returnToLobby('s0');
 const enter=name=>m.joinRoom({name,roomCode:room.roomId,socketId:'s1'});
 assert.throws(()=>enter('Host'),{code:'DUPLICATE_NAME'});
 assert.equal(enter('New guest').playerId,joins[1].playerId);
 assert.equal(room.players.length,2);
 assert.equal(room.players[1].name,'New guest');
});

test('drawing caps artist points and awards the first finisher',t=>{
 const {s,view}=party(t,'DRAWING',6);
 drawing.tick(s,s.deadline);
 s.scores[s.players[4]]=99;
 const guess=id=>drawing.act(s,{id},{round:s.round,turn:s.turn,action:'guess',word:s.answer},s.deadline-75000);
 for(const id of s.players.slice(1,5))guess(id);
 assert.equal(s.scores[s.drawer],12);
 assert.equal(s.scores[s.players[1]],15);
 assert.equal(s.scores[s.players[4]],100);
 assert.equal(view(0).drawing.winner,s.players[4]);
 assert.throws(()=>guess(s.players[5]));
});

test('artist can win, and cards refill on long sessions',t=>{
 const {s}=party(t,'DRAWING',2);
 s.deck=[];
 for(let i=0;i<3;i++)drawing.tick(s,s.deadline);
 assert.equal(s.choices.length,3);
 drawing.tick(s,s.deadline);
 s.scores[s.drawer]=98;
 drawing.act(s,{id:s.players[0]},{round:s.round,turn:s.turn,action:'guess',word:s.answer},s.deadline-1);
 assert.equal(s.winner,s.drawer);
 assert.equal(s.scores[s.players[0]],10);
});
