import {Platform} from 'react-native';

// Party Night · shared surfaces and interaction states
export const party = {
  ink:'#091628', panel:'#122e46', raised:'#193951', text:'#fff1d7',
  muted:'#bfcbd8', accent:'#6fe2d2', line:'#8bc2df44', shade:'#041322',
  blue:'#113a67', orange:'#632f24', radius:23,
};
export const surface = {
  backgroundColor:party.panel, borderColor:party.line, borderWidth:1,
  borderRadius:party.radius, boxShadow:'0 4px 0 #041322',
};
export const sheet = {...surface, borderRadius:27, borderWidth:2, borderColor:'#8ccedb55'};
export const overlay = {backgroundColor:'#010a19b8',...(Platform.OS==='web'?{backdropFilter:'blur(5px)'}:{})};
