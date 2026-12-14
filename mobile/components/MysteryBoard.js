import React,{useState,useEffect} from 'react';
import {Image,Pressable,StyleSheet,View} from 'react-native';
import {Tabletop} from './Tabletop';
import {PORTRAITS} from './MysteryLobbyPicker';
import {ArabicText} from './ArabicText';
import {PrimaryButton} from './PrimaryButton';
import {colors} from '../theme/colors';
import {useLanguage} from '../context/LanguageContext';
export const PLACE_ART={
 HAMMAM:require('../../assets/mystery/place_hammam.jpg'),
 DUKKAN:require('../../assets/mystery/place_dukkan.jpg'),
 CAFE:require('../../assets/mystery/place_cafe.jpg'),
 SQUARE:require('../../assets/mystery/place_square.jpg'),
 MUKHTAR:require('../../assets/mystery/place_mukhtar.jpg'),
 BAKERY:require('../../assets/mystery/place_bakery.jpg'),
 BARBER:require('../../assets/mystery/place_barber.jpg'),
 CARPENTER:require('../../assets/mystery/place_carpenter.jpg'),
 ROOFTOP:require('../../assets/mystery/place_rooftop.jpg'),
};
export const DICE_IMAGES=[
 null,require('../../assets/mystery/die_1.png'),require('../../assets/mystery/die_2.png'),
 require('../../assets/mystery/die_3.png'),require('../../assets/mystery/die_4.png'),
 require('../../assets/mystery/die_5.png'),require('../../assets/mystery/die_6.png'),
];
// Same orthographic projection as the Blender overview (eye at 0,-15,20).
const scaleX = 1.12;
const world=tile=>{
 const [x,y]=tile.split(',').map(Number);
 return {x:(x-7.25)*scaleX,y:5.48-y};
};
export function MysteryBoard({game,viewerId,onPreview,disabled}){
 const {t}=useLanguage();
 const [focus,setFocus]=useState(null);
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
 const ratio=16/11, height=width/ratio;
 const zoom=focus?2.55:1;
 const focusX=focus?.x||0,focusY=focus?.y||0;
 const unit=width/16.6*zoom;
 const at=({x,y},w,h)=>({position:'absolute',left:width/2+(x-focusX)*unit-w/2,
   top:height/2-(y-focusY)*unit*.8-h/2,width:w,height:h});
 const roomPoint=l=>world((l.x+1)+','+(l.y-1.13));
 const tokens=game.players.map(id=>{
   const tile=id===game.activePlayerId&&pieceTile?pieceTile:game.positions[id];
   const others=game.players.filter(p=>game.positions[p]===tile);
   const spot=world(tile);
   if(others.length>1 && others.includes(id))spot.x+=(others.indexOf(id)-(others.length-1)/2)*.41;
   const suspect=game.suspects.find(s=>s.id===game.characters[id]);
   return {...spot,id,color:suspect.color,active:id===game.activePlayerId};
 });
 const route=game.preview?.path||[];
 const destination=game.preview?.target;
 const goal=game.entrances.find(e=>e.tile===destination)?.id;
 const room=game.locations.find(l=>l.id===focus?.id);
 const current=game.positions[game.activePlayerId];
 const choose=l=>{
   if(!disabled && current!==l.x+','+l.y)onPreview(l.x+','+l.y);
   setFocus({...roomPoint(l),id:l.id});
 };
 const edges=game.streets.filter(k=>game.reachable.includes(k));
 const preview=game.preview;
 return <View style={{gap:8}}>
   <View style={st.header}>
     <ArabicText weight="extraBold" style={st.title}>{room?t(room.name,room.englishName):t('قصر المختار','The manor')}</ArabicText>
     <PrimaryButton compact icon={focus?'map-outline':'search-outline'} title={focus?t('الخريطة','Map'):t('موقعي','My position')}
       onPress={()=>setFocus(focus?null:world(game.positions[viewerId]||current))}/>
   </View>
   <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} testID="manor-board"
     style={{width:'100%',aspectRatio:ratio,overflow:'hidden',borderRadius:14,backgroundColor:colors.plum}}>
     <Tabletop board="manor" zoom={zoom} focusX={focusX} focusY={focusY} tokens={tokens}
       fallback={<Image source={require('../../assets/tabletops/manor.jpg')} resizeMode="stretch"
        style={at({x:0,y:0},width*zoom,height*zoom)}/>}/>
     {width>0&&game.locations.map(l=>{
       const tile=l.x+','+l.y;
       const selected=goal===l.id||focus?.id===l.id;
       return <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={t(l.name,l.englishName)}
         onPress={()=>choose(l)} style={[at(roomPoint(l),unit*3.75,unit*2.34),st.room,
           selected&&st.highlight,game.reachable.includes(tile)&&!selected&&{borderColor:colors.cream}]}>
         <ArabicText numberOfLines={1} weight="bold" style={[st.pin,{fontSize:width<420&&!focus?10:13}]}>{t(l.name,l.englishName)}</ArabicText>
       </Pressable>;
     })}
     {width>0&&game.streets.map(k=>{
       const next=edges.includes(k);
       return <Pressable key={k} accessibilityRole="button" accessibilityLabel={'مربع '+k}
        disabled={disabled||current===k} onPress={()=>onPreview(k)}
        style={[at(world(k),unit*.975,unit*.78),st.square]}>
         {(next||route.includes(k))&&<View style={[st.dot,{backgroundColor:route.includes(k)?colors.coral:colors.mustard}]}/>}
       </Pressable>;
     })}
     {width>0&&tokens.map(token=>{
       const size=Math.min(34,Math.max(16,unit*.52));
       return <Image key={token.id} pointerEvents="none" source={PORTRAITS[game.characters[token.id]]}
        style={[at({...token,y:token.y+.65},size,size),{borderWidth:2,borderRadius:size/2,borderColor:token.active?colors.mustard:token.color}]}/>;
     })}
   </View>
   {room && [...Object.values(game.itemRooms||{}),...Object.values(game.suspectRooms||{})].includes(room.id) && <ArabicText style={st.hint}>{[
     ...Object.keys(game.itemRooms||{}), ...Object.keys(game.suspectRooms||{})
   ].filter(k=>(game.itemRooms[k]||game.suspectRooms[k])===room.id).map(k=>{
     const card=game.cards.find(c=>c.id===k);return t(card.name,card.englishName);
   }).join(' • ')}</ArabicText>}
   {preview && <View style={st.preview}>
     <ArabicText style={st.previewText}>{preview.cost} {t('من','of')} {game.allowance} {t('خطوات','steps')}</ArabicText>
     {preview.reachable?<PrimaryButton compact title={t('تأكيد الحركة','Confirm move')} disabled={disabled} onPress={()=>onPreview(null,true)}/>:
       <PrimaryButton compact title={t('قرّبني ضمن الرمية','Preview closest step')} disabled={disabled} onPress={()=>{setFocus(null);onPreview(route[game.allowance]);}}/>}
   </View>}
   {game.phase==='MOVE'&&viewerId===game.activePlayerId&&!preview&&<ArabicText style={st.hint}>
     {t('اختار غرفة أو مربع ذهبي لمعاينة المسار.','Tap a room or gold square to preview your route.')}
   </ArabicText>}
 </View>;
}
export function MysteryNotebook({game,send,busy=false}){
 const {t}=useLanguage();
 const known=new Set([...game.hand,...game.revealedTo.map(r=>r.card)]);
 const [category,setCategory]=useState('suspect');
 return <View style={st.book}>
  <View style={st.bookTitle}><ArabicText weight="extraBold" style={st.title}>{t('دفتر المحقق السري','Private Detective Notebook')}</ArabicText>
  </View>
  <ArabicText style={st.bookHint}>{t('علاماتك محفوظة عند السيرفر ومش ظاهرة لأي لاعب غيرك. انقر لتغيير العلامة.','Your private markings are saved on the server. Tap a card to change its mark.')}</ArabicText>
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
 highlight:{borderWidth:3,borderColor:colors.mustard,backgroundColor:'rgba(242,181,41,.12)'},
 pin:{backgroundColor:'#351326ec',color:colors.cream,borderRadius:5,paddingHorizontal:4,textAlign:'center'},
 square:{alignItems:'center',justifyContent:'center'},
 dot:{width:'67%',height:'82%',borderRadius:24,borderWidth:2,borderColor:colors.plum},
 preview:{backgroundColor:colors.plum,padding:10,borderRadius:13,gap:7,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'},
 previewText:{color:colors.cream,fontSize:14},
 book:{padding:15,borderWidth:3,borderColor:colors.plum,backgroundColor:'#FFF1CF',borderRadius:17,gap:8},
 bookTitle:{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'},bookHint:{fontSize:12,color:'#654B42'},
 bookGroup:{gap:4,paddingTop:7,borderTopWidth:1,borderTopColor:'#CCAE88'},
 bookGroupTitle:{fontSize:16,color:colors.coral},
 bookEntry:{minHeight:44,alignItems:'center',flexDirection:'row-reverse',justifyContent:'space-between',gap:5,borderRadius:6,padding:5},
 bookLabel:{fontSize:13,color:colors.plum},bookMark:{fontSize:12,color:colors.inkMuted},
});
