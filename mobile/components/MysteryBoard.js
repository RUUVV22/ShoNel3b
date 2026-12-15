import React,{useState,useEffect} from 'react';
import {Image,Pressable,StyleSheet,View} from 'react-native';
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
const plan={...original,origin:[208,199],pitch:[31,26.8],rooms:original.rooms.map(r=>({...r,rect:bounds[r.id]}))};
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
 return point(plan.origin[0]+(x-1)*plan.pitch[0],plan.origin[1]+(y-plan.firstRow)*plan.pitch[1],ratio);
};
export function MysteryBoard({game,viewerId,onPreview,disabled,ratio=1,focus,setFocus}){
 const {t}=useLanguage();

 const [width,setWidth]=useState(0);
 const [pieceTile,setPieceTile]=useState(null);
 const pathKey=game.lastMove?.join('|');
 useEffect(()=>{
   setFocus(null);
   const path=game.lastMove;
   if(!path?.length){setPieceTile(null);return;}
   let index=0;
   setPieceTile(path[0]);
   const timer=setInterval(()=>{
     setPieceTile(path[++index]);
     if(index>=path.length-1)clearInterval(timer);
   },110);
   return ()=>clearInterval(timer);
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
   const tile=id===game.activePlayerId&&pieceTile?pieceTile:game.positions[id];
   const others=game.players.filter(p=>game.positions[p]===tile);
   const spot=world(tile,ratio);
   if(others.length>1 && others.includes(id))spot.x+=(others.indexOf(id)-(others.length-1)/2)*.41;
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
 const edges=game.streets.filter(k=>game.reachable.includes(k));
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
         {(selected||focus)&&<ArabicText numberOfLines={1} weight="bold" style={[st.pin,{fontSize:width<500&&!focus?8:12}]}>{t(l.name,l.englishName)}</ArabicText>}
       </Pressable>;
     })}
     {width>0&&game.streets.map(k=>{
       const next=edges.includes(k);
       return <Pressable key={k} accessibilityRole="button" accessibilityLabel={'مربع '+k}
        disabled={disabled||current===k} onPress={()=>onPreview(k)}
        style={[at(world(k,ratio),plan.pitch[0]*px,plan.pitch[1]*px/ratio),st.square]}>
         {(next||route.includes(k))&&<View style={[st.dot,{backgroundColor:route.includes(k)?'#14fff0':'#1cdac8'}]}/>}
       </Pressable>;
     })}
     {width>0&&tokens.map(token=>{
       const size=Math.min(44,Math.max(18,unit*(token.active?.67:.54)));
       return <Image key={token.id} pointerEvents="none" source={PORTRAITS[game.characters[token.id]]}
        style={[at({...token,y:token.y+.65},size,size),{borderWidth:token.active?3:2,borderRadius:size/2,shadowColor:colors.plum,shadowOpacity:.85,shadowRadius:3,shadowOffset:{width:0,height:2},borderColor:token.active?colors.mustard:token.color}]}/>;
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
 square:{borderWidth:.55,borderColor:'#5c351c95',alignItems:'center',justifyContent:'center'},
 dot:{width:'93%',height:'93%',opacity:.65,borderRadius:4,borderWidth:1.8,borderColor:'#cdfffd'},
 book:{padding:15,borderWidth:3,borderColor:colors.plum,backgroundColor:'#FFF1CF',borderRadius:17,gap:8},
 bookTitle:{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'},bookHint:{fontSize:12,color:'#654B42'},
 bookGroup:{gap:4,paddingTop:7,borderTopWidth:1,borderTopColor:'#CCAE88'},
 bookGroupTitle:{fontSize:16,color:colors.coral},
 bookEntry:{minHeight:44,alignItems:'center',flexDirection:'row-reverse',justifyContent:'space-between',gap:5,borderRadius:6,padding:5},
 bookLabel:{fontSize:13,color:colors.plum},bookMark:{fontSize:12,color:colors.inkMuted},
});
