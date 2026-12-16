const $=id=>document.getElementById(id);
let token,timer;
function element(tag,text,cls=''){
  const el=document.createElement(tag);
  el.textContent=text;el.className=cls;
  return el;
}
const labels={mystery:'تحقيق',speed:'سرعة',creative:'إبداع',trivia:'ثقافة',other:'فكرة ثانية'};
function metric([name,n]){
  const card=element('div',name,'metric');
  card.append(element('b',n));return card;
}
function clear(){
  clearTimeout(timer);token=null;
  $('login').hidden=false;$('dash').hidden=$('exit').hidden=true;
  for(const id of ['metrics','games','live','ideas','votes','sync'])$(id).replaceChildren();
}
async function refresh(){
  const current=token;
  try{
    const response=await fetch('/admin/stats',{headers:{Authorization:'Bearer '+current},cache:'no-store'});
    if(token!==current)return;
    if(response.status===401)return clear();
    const data=await response.json();
    if(token!==current)return;
    const title=id=>data.games.find(g=>g.id===id)?.title||'بانتظار الاختيار';
    const sum=k=>data.games.reduce((n,g)=>n+g[k],0);
    $('metrics').replaceChildren(...[['اتصالات الآن',data.connections],['داخل الغرف',data.live.length],['الغرف',data.rooms],['جولات',sum('rounds')],['تقييمات',sum('votes')]].map(metric));
    $('games').replaceChildren(...data.games.map(g=>{
      const row=document.createElement('tr');
      for(const v of [g.title,g.active,g.devices,g.seats,g.rounds,g.finished,g.recent,g.votes?g.rating+' ('+g.votes+')':'—'])row.append(element('td',v));
      return row;
    }));
    $('live').replaceChildren(...data.live.map(p=>element('p',p.name+' • '+title(p.game)+' • '+({LOBBY:'انتظار',ACTIVE:'يلعب',FINISHED:'نتائج'}[p.status]||''))));
    $('ideas').replaceChildren(...data.ideas.map(v=>metric([labels[v.idea],v.n])));
    $('votes').replaceChildren(...data.feedback.map(v=>{
      const card=document.createElement('article');
      card.append(element('strong',title(v.game)+' • '+v.stars+'/5 • '+labels[v.idea]),element('p',v.note),element('small',new Date(v.created).toLocaleString('ar')));
      return card;
    }));
    for(const id of ['live','ideas','votes'])if(!$(id).childElementCount)$(id).textContent='ما في بيانات حالياً';
    $('sync').textContent='آخر تحديث '+new Date().toLocaleTimeString('ar')+' • يتجدد كل ٥ ثوانٍ';
  }catch{ $('sync').textContent='انقطع الاتصال. عم نحاول من جديد'; }
  if(token===current)timer=setTimeout(refresh,5000);
}
$('login').onsubmit=async event=>{
  event.preventDefault();
  const key=$('key').value.trim();$('key').value='';
  try{
    const r=await fetch('/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});
    if(!r.ok){$('error').textContent=r.status===429?'جرّب بعد دقيقة':'تعذر الدخول. تحقق من المفتاح';return;}
    token=(await r.json()).token;
    $('error').textContent='';$('login').hidden=true;$('dash').hidden=$('exit').hidden=false;
    refresh();
  }catch{$('error').textContent='تعذر الاتصال';}
};
$('exit').onclick=()=>{
  fetch('/admin/logout',{method:'POST',headers:{Authorization:'Bearer '+token}}).catch(()=>{});
  clear();
};
window.addEventListener('pagehide',clear);
