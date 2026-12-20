export function seatPosition(index,count){
 const ends=count<=4?0:count<=10?1:count<=12?2:3;
 const horizontal=count-2*ends;
 const second=index%2===1;
 if(index>=horizontal){
   const row=Math.floor((index-horizontal)/2);
   const offset=(row-(ends-1)/2)*.167;
   const inset=Math.abs(offset)*.245;
   return [second? .777-inset:.223+inset,.5+offset,second? .886-inset:.114+inset,.5+offset,second?90:-90];
 }
 const n=second?Math.floor(horizontal/2):Math.ceil(horizontal/2);
 const t=n===1?0:Math.floor(index/2)/(n-1)-.5;
 const span=n<=2?.345:count>=11?.316:.42;
 const curve=Math.max(0,Math.abs(t)-.34)*.17;
 return [.5+t*span,second?.686-curve:.314+curve,.5+t*(count>10?.412:span*1.08),second?.817-curve:.183+curve,second?180:0];
}
