const assert=require('node:assert/strict');
const {test}=require('node:test');
const wolf=require('../src/games/werewolf');
const players=Array.from({length:4},(_,i)=>({id:'p'+i,connected:true}));
test('Werewolf hides secrets and resolves votes',()=>{
 const s=wolf.createSession(1,()=>0.999,{players,
  werewolfRoleDeck:['SCORPION','SCORPIONESS','VILLAGER','VILLAGER','SEER','TANNER','VILLAGER']});
 const view=wolf.serialize(s,players[0]).werewolf;
 assert.equal(view.assignments,undefined);
 assert.equal(view.phase,'REVEAL');
 for(let i=0;i<20&&s.phase!=='VOTING';i++)wolf.tick(s,s.deadline+1,()=>0.3);
 assert.equal(s.phase,'VOTING');
 for(let i=0;i<4;i++)wolf.vote(s,players[i],players[(i+1)%4].id,undefined,s.voteOpensAt+1);
 assert.equal(s.status,'FINISHED');
});
