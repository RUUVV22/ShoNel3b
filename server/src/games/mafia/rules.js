const {roles}=require('../../../../shared/mafia/roles');
const living=s=>s.ids.filter(id=>!s.dead[id]);
const team=(s,id)=>roles[s.cards[id]].team;
const members=(s,k)=>living(s).filter(id=>s.cards[id]===k);
const pick=(s,k,id)=>s.moves[k]?.[id]||[];
const first=(s,k)=>pick(s,k,members(s,k)[0])[0];
const jailed=s=>first(s,'jail');
const blocked=(s,id)=>jailed(s)===id||first(s,'block')===id;
const spend=(s,id)=>{if(s.remaining[id]!=null)s.remaining[id]--};
function eligible(s,k,id){
 if(!id||s.dead[id]||jailed(s)===id&&k!=='jail')return false;
 if(k==='mob')return team(s,id)==='mob'&&!s.meet;
 return s.cards[id]===k&&(!blocked(s,id)||k==='jail')&&s.remaining[id]!==0;
}
function targets(s,k,id){
 if(!eligible(s,k,id))return [];
 const r=roles[k];
 if(r.target==='self')return [id];
 if(r.target==='dead')return Object.keys(s.dead);
 if(r.target==='meet')return [];
 return living(s).filter(t=>{
  if(t===id&&!(k==='doctor'&&s.rules.self))return false;
  if(r.target==='outside'&&team(s,t)==='mob')return false;
  if((r.noRepeat||k==='doctor'&&!s.rules.repeat)&&s.previous[id]===t)return false;
  return true;
 });
}
function leaders(counts){
 const high=Math.max(0,...Object.values(counts));
 return Object.keys(counts).filter(k=>counts[k]===high);
}
function attack(s){
 const voters=living(s).filter(id=>eligible(s,'mob',id)),counts={};
 for(const id of voters){const t=pick(s,'mob',id)[0];if(t)counts[t]=(counts[t]||0)+1;}
 const top=leaders(counts),boss=pick(s,'mob',members(s,'boss')[0])[0];
 let target=top.length===1?top[0]:s.rules.attack==='boss'&&top.includes(boss)?boss:null;
 if(s.rules.attack==='all'&&counts[target]!==voters.length)target=null;
 return {target,actor:target?voters.find(id=>pick(s,'mob',id)[0]===target):null};
}
function visits(s){
 const list=[],{actor,target}=attack(s);
 if(actor)list.push([actor,target]);
 for(const [k,acts] of Object.entries(s.moves)){
  if(k==='mob'||!roles[k].visit)continue;
  for(const [id,ts] of Object.entries(acts))for(const t of ts)list.push([id,t]);
 }
 return list;
}
function learn(s,k,id){
 const [t,b]=pick(s,k,id);
 if(k==='siblings')return members(s,k).filter(a=>a!==id).map(a=>s.names[a]).join('، ')||'أخوك طلع من اللعب';
 if(!t)return null;
 const same=team(s,t)!=='solo'&&(!b||team(s,t)===team(s,b));
 switch(k){
 case 'spy':return s.cards[t]==='detective'?'محقّق':'مش محقّق';
 case 'detective':return (team(s,t)==='mob'&&s.cards[t]!=='boss'||first(s,'frame')===t)?'مافيا':'مش مافيا';
 case 'witness':return attack(s).target===t?'استهدفته المافيا':'ما استهدفته المافيا';
 case 'press':return same?'نفس الفريق':'فريقين مختلفين';
 case 'expert':return roles[s.cards[t]].name;
 case 'track':case 'watch':{
  const idx=k==='track'?0:1;
  return [...new Set(visits(s).filter(v=>v[idx]===t).map(v=>s.names[v[1-idx]]))].join('، ')||'ما في زيارات';
 }
 }
}
function nightResult(s){
 const safe=new Set([jailed(s),first(s,'survivor'),...Object.values(s.moves.doctor||{}).flat()]);
 const guards=members(s,'guard'),used=new Set(),lost=new Set(),hits=[];
 let clean=null;
 for(const k of ['mob','killer','sniper']){
  const t=k==='mob'?attack(s).target:first(s,k);
  if(!t)continue;
  const event={k,target:t};hits.push(event);
  if(safe.has(t)||lost.has(t)){event.stopped=true;continue;}
  const guard=guards.find(g=>!used.has(g)&&!lost.has(g)&&pick(s,'guard',g)[0]===t);
  if(guard){used.add(guard);event.guard=guard;}
  const victim=guard||t;
  if(safe.has(victim)){event.stopped=true;continue;}
  if(s.cards[victim]==='armor'&&s.remaining[victim]){spend(s,victim);event.armor=true;continue;}
  lost.add(victim);
  if(k==='mob'&&!guard&&first(s,'clean')){clean=t;spend(s,first(s,'clean'));}
 }
 s.previous={};
 for(const k of ['jail','block','doctor'])for(const [id,ts] of Object.entries(s.moves[k]||{}))s.previous[id]=ts[0];
 s.silent=first(s,'mute')||null;
 return {lost:[...lost],clean,hits};
}
function ballot(s){
 let weight=0;const counts={};
 for(const id of living(s)){
  const w=s.mayor===id?2:1;weight+=w;
  const t=s.votes[id];if(t)counts[t]=(counts[t]||0)+w;
 }
 const top=leaders(counts),score=counts[top[0]]||0;
 const legal=!top.includes('skip')&&score>=2;
 const out=legal&&top.length===1&&(s.rules.vote!=='majority'||score>weight/2)?top[0]:null;
 const tie=legal&&s.rules.runoff&&!s.candidates&&top.length>1?top:null;
 return {counts,out,tie};
}
function winner(s){
 const live=living(s),mob=live.filter(i=>team(s,i)==='mob'),town=live.filter(i=>team(s,i)==='town');
 const killer=members(s,'killer'),rev=members(s,'revenge')[0];
 const partners=live.filter(id=>s.cards[id]==='survivor'||s.cards[id]==='revenge'&&s.fallback);
 const result=(key,ids=[])=>({key,ids:[...new Set([...ids,...partners])]});
 if(!live.length)return result('draw');
 if(s.cards[s.voted]==='jester')return result('jester',[s.voted]);
 if(rev&&s.voted&&s.voted===s.target)return result('revenge',[rev]);
 if(killer.length&&live.length===1)return result('killer',killer);
 if(!killer.length){
  if(!mob.length&&town.length)return result('town',s.ids.filter(i=>team(s,i)==='town'));
  if(mob.length*2>=live.length)return result('mob',s.ids.filter(i=>team(s,i)==='mob'));
  if(!mob.length&&!town.length&&(!members(s,'jester').length||live.length<3))return result(partners.length?'survivor':'draw');
 }
 if(s.stale>=3)return {key:'stalemate',ids:[]};
 return null;
}
module.exports={living,team,members,pick,first,jailed,blocked,spend,eligible,targets,attack,visits,learn,nightResult,ballot,winner};

