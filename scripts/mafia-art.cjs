// Render the original print plates with the same Arabic shaping as the game.
const fs=require('node:fs'),{roles,teams}=require('../shared/mafia/roles');
const {stories}=require('../server/src/games/mafia/stories');
const folder='assets/mafia/';
const ink='#07132a',gold='#f1c174';
const path=(d,fill='none',stroke=gold,w=3)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
const circle=(x,y,r,fill,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const rect=(x,y,w,h,r,fill,stroke='none',width=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const group=(x,y,s,v,a=0)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+v+'</g>';
const star=(x,y,s)=>group(x,y,s,path('M0-18 Q2-2 12 0Q2 2 0 18Q-2 2-12 0Q-2-2 0-18',gold,'none'));
const symbols=[
'M-28-4H28V18H-28ZM-17-4V-14Q0-29 17-14V-4M-9-5V18M9-5V18',
'M-25 17L-30-16L-12-4L0-26L12-4L30-16L25 17ZM-22 25H22',
'M-24 24L-18 6L14-26L26-14L-6 18ZM-17 6L-6 18M0 25H26',
'M-26-9L-11-24L26 11L11 26ZM-24 9L-10 23M10-22L25-9',
'M-32 0Q0-36 32 0Q0 36-32 0ZM-9 0A9 9 0 1 1 9 0A9 9 0 1 1-9 0',
'M-26-8H-15L0-24V24L-15 8H-26ZM11-10L29 10M29-10L11 10',
'M-8 0L16-26L23-19L-1 6M-9-1Q-25-4-29 19Q-5 31 0 6ZM-16 10L-21 22',
'M-27 0L0-24L27 0M-20-4V24H20V-4M-6 23V5H6V23',
'M-9-26H9V-9H26V9H9V26H-9V9H-26V-9H-9Z',
'M11 10L27 27M12-6A19 19 0 1 1-26-6A19 19 0 1 1 12-6',
'M0-27L24-18Q27 12 0 28Q-27 12-24-18ZM-12-1L-3 8L12-9',
'M-26-19H26V19H-26ZM-10 0A10 10 0 1 1 10 0A10 10 0 1 1-10 0M-13-20V-26H13V-20',
'M-28-21H21V24H-28ZM-18-11H12M-18-2H-3V12H-18ZM4-2H12M4 9H12M21-11H29V20L21 24',
'M-12 17Q-35-11-17-23Q-1-24-5-2L-7 12ZM-16 23L-7 19M11-9Q8-29 22-19Q31-3 15 10L8 5ZM9 13L15 18',
'M-26 12L-18-21H-5L-3 12M4 12L6-21H19L27 12M-5-6H6M-26 12Q-15 35-3 12ZM4 12Q16 35 27 12Z',
'M-25-25H25V25H-25ZM-12-24V24M0-24V24M12-24V24',
'M-31 0H-9M9 0H31M0-31V-9M0 9V31M22 0A22 22 0 1 1-22 0A22 22 0 1 1 22 0',
'M-21-25Q16-1-21 25ZM-28 0H27L18-9M27 0L18 9',
'M-29-11L0-26L29-11ZM-21-4V16M-8-4V16M8-4V16M21-4V16M-27 24H27',
'M-24-20L-12-27Q0-10 12-27L24-20L18-2L23 23H-23L-18-2ZM-14 1H14M-14 12H14',
'M-27-12L-15-24L-3-12L-15 0ZM3-12L15-24L27-12L15 0ZM-30 22Q-15-12 0 22Q15-12 30 22',
'M-20 9L6-20L19-7L-5 20L-25 25ZM9-23L22-10M-9 26H26',
'M-26 11Q-31-18-11-11Q-1-34 9-11Q32-23 24 11ZM-21 20H21M-23 0L-31-9M22 1L31-12',
'M-20 25L-7-5L24-26L11 5L-20 25ZM-14-8L12 14',
'M-20-25H20M-20 25H20M-16-22Q-16-7 0 0Q16 7 16 22H-16Q-16 7 0 0Q16-7 16-22Z',
'M0 26L-25-4Q-29-30 0-15Q29-30 25-4ZM4-15L-6 0L6 3L-3 18'];
const bits=[
'train','ticket','sign','whistle','case','bell','key','book','lift','mail',
'sail','tower','box','buoy','map','balance','shop','ledger','keys','fabric',
'radio','mic','tape','disc','phone','shadow','chair','admit','reel','curtain',
'star','clock','antenna','scope','orbit','news','letter','zero','cup','notice',
'stamp','bucket','door','coat','lamp','bulb','kite','tank','stairs','time'];
const props=[
'M-22 17V-24H22V17ZM-16-18H16V-4H-16ZM-15 8H-11M11 8H15M-10 17L-22 28M10 17L22 28',
'M-32-16H32V-6Q21 0 32 6V16H-32V6Q-21 0-32-6ZM10-13V13M-19 0H0',
'M0-29V29M-27-17H19L30-7L19 3H-27ZM-13-7H11',
'M-6-10L29-20V-6L2 6A15 15 0 1 1-6-10ZM-19 1L-10 6',symbols[0],
'M-24 13Q-22-28 0-21Q22-28 24 13ZM-28 19H28M-5 26H5M0-22V-29',
'M-6-7A11 11 0 1 1-16-18L23 21M14 12L21 5M21 19L28 12',
'M0-18Q-19-29-30-21V19Q-17 12 0 24Q17 12 30 19V-21Q19-29 0-18V24',
'M-23-26H23V26H-23ZM0-25V25M-18 0L-11-9L-5 0M6 0L12 9L18 0',
'M-30-20H30V20H-30ZM-30-19L0 4L30-19',
'M0-29V9M-3-23L-25 5H-3ZM6-14L22 5H6ZM-30 12H30L18 24H-18Z',
'M-12 27L-6-14H6L12 27ZM-10-14V-24H10V-14ZM-31-24L-16-20M31-24L16-20',
'M-24-21H24V22H-24ZM-24-21L24 22M24-21L-24 22',
'M-22 11H22L15 23H-15ZM-9 11L0-27L9 11ZM-30 27H30',
'M-28-20L-9-26L10-18L28-26V18L10 26L-9 18L-28 26ZM-9-26V18M10-18V26',
'M0-27V22M-22-17H22M-20-16L-30 6H-10ZM20-16L10 6H30ZM-14 24H14',
'M-24-7V24H24V-7M-29-7L-22-23H22L29-7ZM-10 24V4H7V24',
symbols[12],symbols[6],'M-22-22Q0 0 22-22V22Q0 0-22 22ZM-16 0H16',
'M-28-12H28V22H-28ZM-20-13L14-29M-18-3V12M-8-3V12M5 6H19',
'M-10-16Q0-34 10-16V4Q0 18-10 4ZM-19 1Q0 34 19 1M0 17V28',
'M-29-20H29V20H-29ZM-19-3H-12M12-3H19M-15 18L-10 9H10L15 18',
'M25 0A25 25 0 1 1-25 0A25 25 0 1 1 25 0M-4 0H4',
'M-30-6Q0-36 30-6L21 3L11-6H-11L-21 3ZM-16 9H16L23 23H-23Z',
symbols[4],'M-18 26V-25H18V26M-25 6H25V14H-25Z',symbols[12],
'M26 0A26 26 0 1 1-26 0A26 26 0 1 1 26 0M0-14V-10M0 10V14M-14 0H-10M10 0H14',
'M-28-23H28V23L16 18Q4 4 0-23Q-4 4-16 18L-28 23Z',
'M0-28L8-8L29-7L12 6L17 25L0 14L-17 25L-12 6L-29-7L-8-8Z',
'M25 0A25 25 0 1 1-25 0A25 25 0 1 1 25 0M0-15V0L-12 7',
'M0-23L-14 25M0-23L14 25M-8-27Q-24-18-9-9M8-27Q24-18 9-9',
'M-25 3L18-21L26-5L-17 17ZM0 6L-11 26M0 6L12 26',
'M-28 16Q-42 2 8-18Q42-24 23-3Q-5 20-28 16ZM0-4V3',
symbols[12],'M-18 6H18V-13H-9M0 6V26','M-14 0Q-14-35 0-28Q14-35 14 0Q14 35 0 28Q-14 35-14 0Z',
'M-22-8H15Q17 14 7 16H-11Q-22 14-22-8ZM15-4Q35-6 16 9M-26 23H22M0-17V-28',
'M-22-25H22V25H-22ZM-9-7Q-6-20 7-14Q16-5 0 4V7M0 16V17',
'M-22 22V10H22V22ZM-8 10L-13-20Q0-33 13-20L8 10',
'M-21-8H21L16 22H-16ZM-18-8Q0-43 18-8',
'M-17 25V-23H17V25ZM6 3H9',symbols[19],
'M-19 22L-10-9H10L19 22ZM-12-14L0-25L12-14ZM-22 25H22',
'M-8 12Q-33-25 0-25Q33-25 8 12ZM-8 19H8M-4 26H4',
'M-22-5L0-27L22-5L0 19ZM0-27V29M-22-5H22',
'M-22-19H22V21H-22ZM-22-10H22M-22 11H22M-10-25H10',
'M-30 24H-15V9H0V-6H15V-21H30',
'M-16 28V-15L0-29L16-15V28ZM-7-5H7M0-13V2M-5 28V13H5V28'];

function art(w,h,c,body){
 const defs='<defs><radialGradient id="light" cx=".5" cy=".38" r=".7"><stop stop-color="'+c+'"/><stop offset=".68" stop-color="#142b45"/><stop offset="1" stop-color="#061223"/></radialGradient><linearGradient id="brass" x2="0.25" y2="1"><stop stop-color="#ffecad"/><stop offset=".5" stop-color="#d69b4a"/><stop offset="1" stop-color="#945225"/></linearGradient></defs>';
 return '<svg width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg">'+defs+body+'</svg>';
}
function skyline(w,h,c){
 let v=rect(0,0,w,h,0,'url(#light)')+circle(w/2,h*.372,Math.min(w,h)*.386,'url(#brass)')+circle(w/2,h*.372,Math.min(w,h)*.37,ink)+circle(w/2,h*.372,Math.min(w,h)*.363,c);
 for(let i=0;i<18;i++){
  const y=h*(.31+.21*Math.abs(Math.sin(i*31)));
  v+=rect(i*w/18,y,w/18+1,h-y,0,i%2?'#11253a':'#0c1c30');
  for(let j=0;j<7;j++)if((i+j*3)%5<3)v+=rect(i*w/18+10,y+15+25*j,7,13,2,j%2?gold:'#ab6741');
 }
 for(let i=0;i<23;i++)v+=star((i*203)%w,(i*47)%Math.floor(h*.36),.15+(i%4)*.09);
 return v;
}
function agent(x,y,s,i){
 const hat=['M-151-84L-107-106L-81-175L-11-163L64-187L102-112L152-91Q42-63-151-84','M-99-62Q-94-194 26-155Q112-132 102-71L140-60L72-53','M-103-62Q-90-160-51-142L-37-185L-21-154L40-181L30-150Q95-175 98-64','M-108-35Q-111-193 9-168Q90-166 108-39L138 45H-127Z'][i%4];
 const silhouette=path('M-256 276L-219 130L-89 69L-122 1L-54 26L-90-113Q0-186 86-94L78-57L102-18L84-13L76 16L49 30L109 16L82 67L218 127L260 276Z',ink,'#f4b66e',4)+path(hat,ink,'#fdce83',4)+path('M-84 81L-27 240L28 96L-4 119Z','#142a42','none')+path('M-91 81L-45 104L-24 188M98 74L66 133L93 144L20 245','none','#b97842',4)+path('M-2 124L20 128L3 155L13 227L-20 261L-32 226L-9 152Z',i%2?'#bd5239':'#1e938e','none');
 return group(x,y,s,'<g transform="scale('+(i%2?-1:1)+' 1)">'+silhouette+'</g>');
}
const text=(v,y,n,c)=>'<text font-family="T" text-anchor="middle" direction="rtl" x="375" y="'+y+'" font-size="'+n+'" fill="'+c+'">'+v+'</text>';
const border=rect(14,14,722,1022,39,'none',gold,6)+rect(27,27,696,996,32,'none','#ad8247',2)+[58,692].flatMap(x=>[62,988].map(y=>star(x,y,1.42))).join('');
const seal=group(375,525,7,rect(-36,-24,72,48,4,'#dcaf72',ink,2)+path('M-36-24L0 3L36-24M-36 24L-9-1M36 24L9-1','none','#714126',2)+circle(0,0,10,'#ad3626',gold,1)+star(0,0,.35),-12);
const svg={cover:art(768,512,'#bb5139',skyline(768,512,'#ee9750')+agent(155,283,.85,1)+agent(637,254,.88,2)+agent(383,223,1.19,0)+group(122,63,.7,seal,10))};
let brocade=rect(0,0,750,1050,0,'url(#light)');
for(let i=-12;i<14;i++)brocade+=path('M0 '+i*88+'l750 750M0 '+i*88+'l750 -750','none','#ffffff14',3);
svg.back=art(750,1050,'#215882',brocade+circle(375,525,298,ink,gold,6)+circle(375,525,281,'none',gold,2)+seal+border);
for(const [i,r] of Object.values(roles).entries()){
 const c=['#d65e45','#2bb9af','#9570c8'][['mob','town','solo'].indexOf(r.team)];
 svg[r.id]=art(750,1050,c,skyline(750,1050,c)+agent(375,405,1.38,i)+rect(0,692,750,358,0,ink)+path('M30 693H720','none',gold,4)+circle(375,690,97,ink,gold,6)+group(375,690,2.15,path(symbols[i],'none',gold,4))+text(r.name,890,r.name.length>11?69:84,'#fff1d7')+text(teams[r.team],969,44,c)+border);
}
stories.forEach(({id,color},i)=>svg['prop'+id]=art(132,132,color,circle(66,66,62,ink,color,4)+circle(66,66,55,'none',gold,1)+group(66,66,1.48,path(props[i],'none',gold,4))));
fs.writeFileSync('.qa_tmp/plates.json',JSON.stringify(svg));
fs.writeFileSync('mobile/mafia/images.js','export const art={\n'+Object.keys(svg).map(k=>"  "+k+":require('../../assets/mafia/"+k+".png'),").join('\n')+'\n};\n');
