const assert = require('node:assert/strict');
const {test} = require('node:test');
const {RoomManager} = require('../src/game/RoomManager');
const {STATUS} = require('../src/game/constants');
const {confirmScorpionCards}=require('./scorpion-setup-helper');

function makeRoom(n=4,random=()=>0.999){
  const manager=new RoomManager({random,reconnectWindowMs:10_000});
  const created=manager.createRoom({name:'Player 0',socketId:'s0'});
  for(let i=1;i<n;i++)manager.joinRoom({roomCode:created.roomCode,name:'Player '+i,socketId:'s'+i});
  const room=manager.rooms.get(created.roomCode);
  return {manager,room,code:created.roomCode,ids:room.players.map(p=>p.id)};
}

test('Scorpion Night cannot skip synchronized phases and forbids self-votes',()=>{
 const {manager,room,ids}=makeRoom();
 try{
  manager.selectGame({socketId:'s0',gameId:'WEREWOLF'});
  manager.startGame('s0');
  confirmScorpionCards(manager,['SCORPION','SEER','ROBBER','VILLAGER','SCORPIONESS','VILLAGER','VILLAGER']);
  assert.equal(room.gameSession.phase,'REVEAL');
  assert.throws(()=>manager.gameAction('s0',{action:'advance'}),e=>e.code==='NOT_READY');
  const game=require('../src/games/werewolf');
  for(let i=0;i<20&&room.gameSession.phase!=='VOTING';i++){
   game.tick(room.gameSession,room.gameSession.deadline+1,()=>0.5);
  }
  assert.equal(room.gameSession.phase,'VOTING');
  room.gameSession.voteOpensAt=Date.now()-1;
  assert.throws(()=>manager.gameAction('s0',{action:'vote',target:ids[0]}),e=>e.code==='INVALID_CARD');
  manager.gameAction('s0',{action:'vote',target:ids[1]});
  assert.throws(()=>manager.gameAction('s0',{action:'vote',target:ids[2]}),e=>e.code==='INVALID_GAME_ACTION');
 }finally{manager.clear();}
});

test('Scorpion and scorpioness recognize each other without leaking to villagers',()=>{
 const {manager,room,code,ids}=makeRoom();
 try{
  manager.selectGame({socketId:'s0',gameId:'WEREWOLF'});
  manager.startGame('s0');
  confirmScorpionCards(manager,['SCORPION','SCORPIONESS','VILLAGER','VILLAGER','VILLAGER','SEER','TANNER']);
  const game=require('../src/games/werewolf');
  for(let i=0;i<20&&(room.gameSession.phase!=='NIGHT'||game.currentRole(room.gameSession)!=='SCORPIONS');i++){
   game.tick(room.gameSession,room.gameSession.deadline+1,()=>.5);
  }
  const a=manager.serializeFor(code,ids[0]).werewolf;
  const b=manager.serializeFor(code,ids[1]).werewolf;
  assert.equal(a.isActor,true);assert.equal(b.isActor,true);
  assert.deepEqual(a.partnerIds,[ids[1]]);
  assert.deepEqual(b.partnerIds,[ids[0]]);
  assert.equal(manager.serializeFor(code,ids[2]).werewolf.partnerIds,undefined);
  room.gameSession.phaseOpensAt=Date.now()-1;
  manager.gameAction('s0',{action:'ack'});
  manager.gameAction('s1',{action:'ack'});
  assert.equal(room.gameSession.phase,'NIGHT');
 }finally{manager.clear();}
});

test('Scorpion Night finishes voting when connected players vote; disconnected player abstains',()=>{
 const {manager,room,ids}=makeRoom();
 try{
  manager.selectGame({socketId:'s0',gameId:'WEREWOLF'});
  manager.startGame('s0');
  confirmScorpionCards(manager,['SCORPION','VILLAGER','VILLAGER','VILLAGER','SEER','ROBBER','TANNER']);
  const game=require('../src/games/werewolf');
  for(let i=0;i<20&&room.gameSession.phase!=='VOTING';i++)game.tick(room.gameSession,room.gameSession.deadline+1,()=>.5);
  room.gameSession.voteOpensAt=Date.now()-1;
  manager.disconnect('s3');
  for(let i=0;i<3;i++)manager.gameAction('s'+i,{action:'vote',target:ids[(i+1)%3]});
  assert.equal(room.status,STATUS.FINISHED);
  assert.equal(Object.keys(room.gameSession.votes).length,3);
  assert.equal(room.gameSession.seats.length,4);
 }finally{manager.clear();}
});

test('All game choices derive their playable count from the actual room roster',()=>{
 const m=new RoomManager({random:()=>0.15});
 const session=m.createRoom({name:'المضيف',socketId:'s0'});
 for(let i=1;i<20;i++)m.joinRoom({roomCode:session.roomCode,name:'لاعب '+i,socketId:'s'+i});
 const room=m.rooms.get(session.roomCode);
 assert.equal(room.players.length,20);
 assert.equal(m.serializeFor(session.roomCode,room.players[0].id).maxPlayers,20);
 assert.throws(()=>m.joinRoom({roomCode:session.roomCode,name:'زيادة',socketId:'s20'}),e=>e.code==='ROOM_FULL');
 for(const gameId of ['CODENAMES','WEREWOLF','DRAWING']){
  m.selectGame({socketId:'s0',gameId});
  if(gameId==='WEREWOLF'){
   // Fixed 16-card deck (+3 center cards) supports at most 13 players.
   assert.equal(m.canStart(room),false);
   continue;
  }
  assert.equal(m.canStart(room),true,gameId+' supports current room');
  m.startGame('s0');
  assert.equal(room.status,STATUS.ACTIVE);
  if(gameId==='DRAWING')assert.equal(Object.keys(room.gameSession.scores).length,20);
  room.status=STATUS.FINISHED;
  m.returnToLobby('s0');
 }
 m.clear();
});
