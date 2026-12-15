import React from 'react';
import {Image,View} from 'react-native';
export const profiles=[
 require('../../assets/midnight/profile0.jpg'),require('../../assets/midnight/profile1.jpg'),
 require('../../assets/midnight/profile2.jpg'),require('../../assets/midnight/profile3.jpg'),
 require('../../assets/midnight/profile4.jpg'),require('../../assets/midnight/profile5.jpg'),
];
export function CharacterAvatar({name='',size=58,accent,index}){
 const hash=[...name].reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,7);
 return <View style={{width:size,height:size,borderRadius:size/2,borderWidth:2,borderColor:accent||'#efc17c',overflow:'hidden',backgroundColor:'#04101c'}}>
  <Image source={profiles[(index??hash)%6]} style={{width:'100%',height:'100%'}}/>
 </View>
}
