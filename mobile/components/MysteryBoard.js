import React,{useState,useEffect} from 'react';
import {Image,Pressable,StyleSheet,View} from 'react-native';
import {soundService} from '../services/sounds';
import {Tabletop} from './Tabletop';
import {PORTRAITS} from './MysteryLobbyPicker';
import {ArabicText} from './ArabicText';

import {colors} from '../theme/colors';
import {useLanguage} from '../context/LanguageContext';
import original from '../../server/src/games/floorplan.json';
// Map the existing street IDs onto the illustrated courtyard without changing server routes.
const bounds={
 SUITE:[4,9,191,180],HAMMAM:[198,8,270,161],DUKKAN:[278,9,416,176],CAFE:[423,9,624,177],
 BILLIARDS:[5,188,172,374],DINING:[452,190,621,379],COACH:[6,389,179,537],LIBRARY:[445,390,623,540]
};
const plan={...original,origin:[315,193],pitch:25,rooms:original.rooms.map(r=>({...r,rect:bounds[r.id]}))};
export const PLACE_ART={
 SUITE:require('../../assets/tabletops/suite.jpg'),
 HAMMAM:require('../../assets/tabletops/hammam.jpg'),
 DUKKAN:require('../../assets/tabletops/dukkan.jpg'),
 CAFE:require('../../assets/tabletops/cafe.jpg'),
 BILLIARDS:require('../../assets/tabletops/billiards.jpg'),
 DINING:require('../../assets/tabletops/dining.jpg'),
 COACH:require('../../assets/tabletops/coach.jpg'),
 LIBRARY:require('../../assets/tabletops/library.jpg'),
};
export const DICE_IMAGES=[
 null,require('../../assets/mystery/die_1.png'),require('../../assets/mystery/die_2.png'),
 require('../../assets/mystery/die_3.png'),require('../../assets/mystery/die_4.png'),
 require('../../assets/mystery/die_5.png'),require('../../assets/mystery/die_6.png'),
];
// Same orthographic projection as the Blender overview (eye at 0,-15,20).
const point=(u,v,ratio)=>({x:(u/plan.size-.5)*16.6,y:(.5-v/plan.size)*16.6/(ratio*.8)});
const world=(tile,ratio)=>{
 const [x,y]=tile.split(',').map(Number);
 const room=plan.rooms.find(r=>r.x===x&&r.y===y);
 if(room){
   const [a,b,c,d]=room.rect;
   return point((a+c)/2,(b+d)/2,ratio);
 }
 return point(plan.origin[0]+(x-4.5)*plan.pitch/ratio,plan.origin[1]+(y-plan.firstRow)*plan.pitch,ratio);
};
export function MysteryBoard({game,setWalking,viewerId,onPreview,disabled,ratio=1,focus,setFocus}){
 const {t}=useLanguage();

 const [width,setWidth]=useState(0);
 const [motion,animate]=useState(null);
 const pathKey=game.lastMove?.join('|');
 const prior=React.useRef(pathKey);
 useEffect(()=>{
   setFocus(null);
   const fresh=prior.current!==pathKey;
   prior.current=pathKey;
   animate(null);
   setWalking(false);
   if(!fresh||!pathKey)return;
   const path=pathKey.split('|');
   const end=path.length-1;
   if(!end)return;
   const passage=end===1&&path.every(tile=>game.entrances.some(e=>e.tile===tile));
   let frame,started,last=-1,landed=0;
   setWalking(true);
   const loop=now=>{
     started??=now;
     if(now-last<30&&last>=0){frame=requestAnimationFrame(loop);return;}
     last=now;
     const progress=(now-started)/(passage?540:210);
     const step=Math.min(end,Math.floor(progress));
     if(step>landed){
       soundService.play(step===end?'woodLand':step%2?'woodA':'woodB');
       landed=step;
     }
     if(progress>end+1.3){animate(null);setWalking(false);return;}
     const f=Math.min(1,(progress-step)*1.23);
     const lift=step===end?0:Math.sin(Math.PI*f);
     animate({path,step,lift,blend:passage?Number(f>.5):f*f*(3-2*f),passage,
       shake:step===end?Math.sin((progress-end)*16)*Math.exp(-4*(progress-end)):0,
       fade:Math.min(1,1-(progress-end)/1.3)});
     frame=requestAnimationFrame(loop);
   };
   frame=requestAnimationFrame(loop);
   return ()=>cancelAnimationFrame(frame);
 },[pathKey,game.turnsTaken]);
 const height=width/ratio;
 const zoom=focus?2.55:1;
  const clamp=(n,max)=>Math.max(-max,Math.min(n,max));
 const targetFocus=focus?world(focus,ratio):null;
 const focusX=clamp(targetFocus?.x||0,8.3*(1-1/zoom));
 const focusY=clamp(targetFocus?.y||0,8.3/(.8*ratio)*(1-1/zoom));
 const unit=width/16.6*zoom;
 const at=({x,y},w,h)=>({position:'absolute',left:width/2+(x-focusX)*unit-w/2,
   top:height/2-(y-focusY)*unit*.8-h/2,width:w,height:h});
 const roomPoint=l=>world(l.x+','+l.y,ratio);
 const px=width*zoom/plan.size;
 const tokens=game.players.map(id=>{
   const m=game.activePlayerId===id?motion:null;
   const tile=m?m.path[m.step]:game.positions[id];
   const others=game.players.filter(p=>game.positions[p]===tile);
   const spot=world(tile,ratio);
   if(others.length>1 && others.includes(id))spot.x+=(others.indexOf(id)-(others.length-1)/2)*.41;
   if(m){
     const next=m.path[m.step+1];
     if(next){
       const target=world(next,ratio);
       spot.x+=(target.x-spot.x)*m.blend;
       spot.y+=(target.y-spot.y)*m.blend;
     }
     spot.x+=m.shake*.066;
     spot.lift=m.lift*.46;
   }
   const suspect=game.suspects.find(s=>s.id===game.characters[id]);
   return {...spot,id,color:suspect.color,active:id===game.activePlayerId};
 });
 const route=game.preview?.path||[];
 const destination=game.preview?.target;
 const goal=game.entrances.find(e=>e.tile===destination)?.id;

 const current=game.positions[game.activePlayerId];
 const choose=l=>{
   if(!disabled && current!==l.x+','+l.y)onPreview(l.x+','+l.y);
   setFocus(l.x+','+l.y);
 };
 const leaving=motion?.path[motion.step];
 const arriving=motion?.path[motion.step+1];
 const grid=React.useMemo(()=>game.streets.map(k=>{
   const [x,y]=k.split(',').map(Number);
   const next=game.reachable.includes(k);
   const marked=route.includes(k);
   const tint=marked?'#0d786f':next?(x+y)%2?'#419d91':'#8dd8bf':(x+y)%2?'#965f3be8':'#ffe4bce8';
   return <Pressable key={k} accessibilityRole="button" accessibilityLabel={'مربع '+k}
     disabled={disabled||current===k} onPress={()=>onPreview(k)}
     style={[at(world(k,ratio),plan.pitch*px/ratio,plan.pitch*px/ratio),st.square,
       {backgroundColor:leaving===k||arriving===k||tokens.some(piece=>!piece.active||!motion?game.positions[piece.id]===k:false)?'transparent':tint},
       destination===k&&st.highlight]}>
       {marked&&<View style={st.dot}/>}
   </Pressable>;
 }),[game,width,ratio,focus,disabled,onPreview,leaving,arriving]);
 return <View style={{width:'100%'}}>
   <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} testID="manor-board"
     style={{width:'100%',aspectRatio:ratio,overflow:'hidden',borderRadius:7,backgroundColor:'#1b100c'}}>
     <Tabletop board="manor" zoom={zoom} focusX={focusX} focusY={focusY} tokens={tokens}
       fallback={<Image source={require('../../assets/midnight/palace.jpg')} resizeMode="stretch"
        style={at({x:0,y:0},width*zoom,height*zoom)}/>}/>
     {width>0&&game.locations.map(l=>{
       const tile=l.x+','+l.y;
       const selected=goal===l.id||focus===tile;
       return <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={t(l.name,l.englishName)}
         onPress={()=>choose(l)} style={[at(roomPoint(l),(bounds[l.id][2]-bounds[l.id][0])*px,(bounds[l.id][3]-bounds[l.id][1])*px/ratio),st.room,
           selected&&st.highlight,game.reachable.includes(tile)&&!selected&&{borderColor:colors.cream}]}>
         <ArabicText numberOfLines={1} adjustsFontSizeToFit weight="bold" style={[st.pin,{maxWidth:'100%',fontSize:Math.min(15,Math.max(8,px*15))}]}>{t(l.name,l.englishName)}</ArabicText>
       </Pressable>;
     })}
     {width>0&&grid}
     {motion&&motion.path.slice(Math.max(0,motion.step-3),motion.step+1).reverse().map((tile,i)=>{
       const diameter=unit*(.48-i*.08);
       return <View testID={'piece-trail-'+i} key={tile} pointerEvents="none"
         style={[at(world(tile,ratio),diameter,diameter),{borderRadius:diameter/2,
           backgroundColor:'#ffc248',borderWidth:1.4,borderColor:'#fff1bc',opacity:(1-i*.22)*motion.fade}]}/>;
     })}
     {width>0&&tokens.map(token=>{
       const size=Math.min(44,Math.max(14,unit*(token.active?.59:.51)));
       return <Image testID={token.active?'active-piece':undefined} key={token.id} pointerEvents="none" source={PORTRAITS[game.characters[token.id]]}
        style={[at({...token,y:token.y+.56+(token.lift||0)*.75},size,size),{transform:[{scale:motion?.passage&&token.active?1-motion.lift*.95:1}],borderWidth:token.active?3:2,borderRadius:size/2,shadowColor:colors.plum,shadowOpacity:.85,shadowRadius:3,shadowOffset:{width:0,height:2},borderColor:token.active?colors.mustard:token.color}]}/>;
     })}
   </View>
 </View>;
}
export function MysteryNotebook({game,send,busy=false}){
 const {t}=useLanguage();
 const known=new Set([...game.hand,...game.revealedTo.map(r=>r.card)]);
 const [category,setCategory]=useState('suspect');
 return <View style={st.book}>
  <View style={st.bookTitle}><ArabicText weight="extraBold" style={st.title}>{t('دفتر المحقق السري','Private Detective Notebook')}</ArabicText>
  </View>
  <ArabicText style={st.bookHint}>{t('دفترك إلك وحدك. اضغط على الدليل لتغيير علامته.','Your private markings are saved on the server. Tap a card to change its mark.')}</ArabicText>
  <View style={st.header}>{[['suspect',t('الأشخاص','People')],['location',t('الأماكن','Rooms')],['item',t('الأغراض','Items')]].map(([id,name])=>
    <Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:category===id}}
      style={{flex:1,paddingVertical:12,borderRadius:8,backgroundColor:category===id?colors.mustard:'#efd8ae'}} onPress={()=>setCategory(id)}>
      <ArabicText weight="bold" style={{textAlign:'center',color:colors.plum}}>{name}</ArabicText>
    </Pressable>)}</View>
  {[[t('الأشخاص','Suspects'),'suspect'],[t('الأماكن','Locations'),'location'],[t('الأغراض','Items'),'item']].filter(([,id])=>id===category).map(([title,kind])=>
   <View key={kind} style={st.bookGroup}><ArabicText weight="extraBold" style={st.bookGroupTitle}>{title}</ArabicText>
    {game.cards.filter(c=>c.kind===kind).map(c=>{
     const mark=game.notebook[c.id],locked=known.has(c.id);
     const value=game.hand.includes(c.id)?t('معي','In hand'):game.revealedTo.some(r=>r.card===c.id)?t('شفته','Shown to me'):mark==='excluded'?t('✕ مستبعد','✕ Excluded'):mark==='possible'?t('؟ محتمل','? Possible'):'—';
     const next=!mark?'excluded':mark==='excluded'?'possible':'unknown';
     return <Pressable key={c.id} disabled={locked||busy} onPress={()=>send({action:'note',card:c.id,mark:next})}
      accessibilityRole="button" style={[st.bookEntry,locked&&{backgroundColor:'#F6DFB0'}]}>
       <ArabicText style={st.bookLabel}>{t(c.name,c.englishName)}</ArabicText><ArabicText style={st.bookMark}>{value}</ArabicText>
     </Pressable>;
    })}
   </View>
  )}
 </View>;
}
const st=StyleSheet.create({
 header:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:6},
 title:{fontSize:19,color:colors.plum},hint:{fontSize:14,color:colors.inkMuted},
 room:{alignItems:'center',justifyContent:'flex-end',borderWidth:2,borderRadius:6,borderColor:'transparent'},
 highlight:{borderWidth:3,borderColor:'#ffdb68',shadowColor:'#ffc340',shadowRadius:8,shadowOpacity:1,backgroundColor:'rgba(242,181,41,.12)'},
 pin:{backgroundColor:'#24140deb',color:colors.cream,borderRadius:5,paddingHorizontal:4,textAlign:'center'},
 square:{borderWidth:.85,borderColor:'#392117',alignItems:'center',justifyContent:'center'},
 dot:{width:'35%',aspectRatio:1,borderRadius:20,backgroundColor:'#fff2bd'},
 book:{padding:15,borderWidth:3,borderColor:colors.plum,backgroundColor:'#FFF1CF',borderRadius:17,gap:8},
 bookTitle:{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'},bookHint:{fontSize:12,color:'#654B42'},
 bookGroup:{gap:4,paddingTop:7,borderTopWidth:1,borderTopColor:'#CCAE88'},
 bookGroupTitle:{fontSize:16,color:colors.coral},
 bookEntry:{minHeight:44,alignItems:'center',flexDirection:'row-reverse',justifyContent:'space-between',gap:5,borderRadius:6,padding:5},
 bookLabel:{fontSize:13,color:colors.plum},bookMark:{fontSize:12,color:colors.inkMuted},
});
