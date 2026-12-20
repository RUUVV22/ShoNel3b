// Seamless quiet ambience with distinct harmonic fingerprints, no voice or game cues.
const {execFileSync}=require('node:child_process');
for(let k=0;k<10;k++){
 const rate=24000,seconds=12,buf=Buffer.alloc(rate*seconds*2);
 const root=[98,82,110,123,87,73,146,92,131,104][k];
 for(let i=0;i<rate*seconds;i++){
  const t=i/rate;
  const sin=f=>Math.sin(2*Math.PI*f*t);
  const sample=(sin(root)*.15+sin(root*1.5)*.08+sin(root*2+1/6)*.07)*(.7+.24*sin(1/12))
    +.045*sin(root*3)*Math.pow(.5+.5*sin((k%4+1)/6),10)+.023*sin(root*4+1)*sin(1/4);
  buf.writeInt16LE(Math.round(sample*32767),i*2);
 }
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','s16le','-ar',String(rate),'-ac','1','-i','pipe:0','-b:a','56k','server/mafia-audio/room-'+k+'.mp3'],{input:buf});
}
