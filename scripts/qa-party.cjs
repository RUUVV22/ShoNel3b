// Private test fixture. Only stdin can create test players. No test endpoints.
const {createGameServer}=require('../server/src/createServer');
const {io}=require('socket.io-client');
const {once}=require('node:events');
const {createInterface}=require('node:readline');
const {suspects}=require('../server/src/games/mystery');
const server=createGameServer();
server.app.use(require('express').static('.qa_tmp/web', {etag:false, lastModified:false, setHeaders(response) { response.setHeader('Cache-Control','no-store'); }}));
const clients=[];
const ack=(socket,event,payload)=>new Promise((resolve,reject)=>socket.emit(event,payload,
  r=>r.ok?resolve(r):reject(new Error(r.code))));
async function main(){
  await server.start(3197,'127.0.0.1');
  console.log('ready');
  for await (const line of createInterface({input:process.stdin})) {
    const [roomCode,howMany]=line.split(' ');
    for(let i=1;i<Number(howMany);i++){
      const socket=io('http://127.0.0.1:3197',{transports:['websocket']});
      clients.push(socket);
      await once(socket,'connect');
      await ack(socket,'room:join',{roomCode,name:'Guest '+i});
      if(Number(howMany)===3)await ack(socket,'lobby:mystery-character',{characterId:suspects[i].id});
    }
    console.log('joined');
  }
  clients.forEach(c=>c.disconnect());
  await server.stop();
}
main().catch(error=>{console.error(error);process.exit(1);});
