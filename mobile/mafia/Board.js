import React from 'react';
import {View,Image,Pressable,StyleSheet} from 'react-native';
import {Chair,Deal} from '../components/ScorpionTable';
import {Tabletop} from '../components/Tabletop';
import {seatPosition} from '../components/tableSeats';
import {CharacterAvatar} from '../components/CharacterAvatar';
import {usePreferences} from '../services/partyPreferences';
import {T} from './Setup';
import {art} from './images';
const felt=['#102d53','#202c42','#103d52','#233549','#242641','#33233e','#172955','#273446','#243046','#162e44'];
export function Board({g,players,me,width:w,height:h,night,chosen,select}){
 const {reducedMotion}=usePreferences();
 const count=players.length;
 const size=Math.min(w*(count>16?.043:count>12?.052:count>8?.063:.08),h*(count>10?.105:.14));
 const dealing=g.phase==='DEAL'&&!reducedMotion;
 const color=g.story.color||'#efbe73';
 return <View testID="mafia-table" style={{width:w,height:h,overflow:'hidden',borderRadius:22,backgroundColor:'#0c172b',direction:'ltr'}}>
  <Tabletop board="village" night={night} fallback={<Image source={require('../../assets/midnight/table.jpg')} resizeMode="stretch" style={StyleSheet.absoluteFill}/>}/>
  <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:color,opacity:(night?.08:.18)*g.story.light}]}/>
  <View pointerEvents="none" style={{position:'absolute',left:w*.12,top:h*.178,width:w*.76,height:h*.644,borderRadius:h*.322,backgroundColor:'#381e19',borderWidth:2,borderColor:'#bb8850',padding:h*.033}}>
   <View style={{flex:1,backgroundColor:felt[g.story.theme],borderRadius:h*.31,borderColor:color,borderWidth:1,alignItems:'center',justifyContent:'center'}}>
    <View style={{flexDirection:'row',gap:5,alignItems:'center'}}>
     <Image source={art['prop'+g.story.id]} style={{width:h*.15,height:h*.15}}/>
     <T size={Math.max(10,h*.04)} color={color}>{g.night?'ليلة '+g.night:'البداية'}</T>
    </View>
   </View>
  </View>
  {players.map((p,i)=>{
   const [x,y,u,v,angle]=seatPosition(i,count);
   const bw=Math.min(w*(Math.abs(angle)===90?.14:count>16?.065:count>12?.095:count>8?.113:.15),155);
   const bh=Math.min(h*.079,Math.max(15,bw*.37),39);
   const alive=!g.dead[p.id],eligible=g.option?.targets.includes(p.id),selected=chosen.includes(p.id);
   const border=selected?'#ff845a':eligible?'#36dfcd':p.id===me?'#ffda74':'#d7b882';
   const tap=()=>select(p.id);
   return <React.Fragment key={p.id}>
    <Chair x={w*u} y={h*v} angle={angle} size={Math.min(h*.174,bw*.95)}/>
    <Pressable testID={'mafia-seat-'+i} accessibilityRole="button" accessibilityLabel={p.name} disabled={!eligible} onPress={tap}
      style={{position:'absolute',top:h*y-size*.7-2,left:w*x-size/2-2,borderRadius:5,borderWidth:2,borderColor:eligible?border:'transparent',opacity:dealing?0:alive?1:.23}}>
     <Image source={art.back} style={{width:size,height:size*1.4,borderRadius:3}}/>
    </Pressable>
    <Pressable disabled={!eligible} onPress={tap} style={{position:'absolute',left:w*u-bw/2,top:h*v-bh/2,width:bw,height:bh,flexDirection:'row',alignItems:'center',backgroundColor:'#091627',borderRadius:bh,borderWidth:1,borderColor:border,opacity:p.connected?1:.6}}>
     <CharacterAvatar name={p.name} index={p.avatar} size={bh-2} accent={border}/>
     <T numberOfLines={1} size={Math.max(9,bh*.47)} style={{flex:1,lineHeight:bh-1,textDecorationLine:alive?'none':'line-through'}}>{p.name}</T>
    </Pressable>
   </React.Fragment>;
  })}
  {dealing&&<Deal size={{width:w,height:h}} count={count} position={seatPosition} width={size} center={size} gap={0} middleCount={0} back={art.back}/>}
  {night&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#02071598'}]}/>}
 </View>;
}
