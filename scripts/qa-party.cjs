// Private test fixture. Only stdin can create test players. No test endpoints.
const {createGameServer}=require('../server/src/createServer');
const {io}=require('socket.io-client');
const {once}=require('node:events');
const {createInterface}=require('node:readline');
const {suspects}=require('../server/src/games/mystery');
const server=createGameServer({insights:{memory:true,key:'qa-only-fixture'}});
server.app.use(require('express').static(process.env.QA_WEB_DIR||'.qa_tmp/web', {etag:true, lastModified:true, setHeaders(response) { response.setHeader('Cache-Control','no-store'); }}));
const random=server.roomManager.random;
const clients=[];
const port=Number(process.env.QA_PORT||3197);
const ack=(socket,event,payload)=>new Promise((resolve,reject)=>socket.emit(event,payload,
  r=>r.ok?resolve(r):reject(new Error(r.code))));
async function main(){
  await server.start(port,'127.0.0.1');
  console.log('ready');
  for await (const line of createInterface({input:process.stdin})) {
    const [roomCode,howMany]=line.split(' ');
    if(howMany==='return'){
      const room=server.roomManager.requireRoom(roomCode);
      const host=room.players.find(p=>p.isHost);
      await ack(clients.find(c=>c.id===host.socketId),'game:return-lobby',{});
      console.log('returned');
      continue;
    }
    if(howMany==='race'){
      const room=server.roomManager.requireRoom(roomCode);
      const s=room.gameSession;
      console.log(JSON.stringify({team:s.team,correct:s.options.indexOf(s.id)}));
      continue;
    }
    if(howMany==='reset-random'){
      server.roomManager.random=random;
      console.log('ready');
      continue;
    }
    if(howMany==='spy'){
      server.roomManager.random=()=>.23;
      console.log('ready');
      continue;
    }
    if(howMany==='clue'){
      // Play from the guest seats so the browser can verify the agent view.
      const room=server.roomManager.requireRoom(roomCode);
      const {currentTeam,board}=room.gameSession;
      const guest=role=>clients.find(socket=>room.players.some(p=>
        p.socketId===socket.id&&p.team===currentTeam&&p.role===role));
      const word=['سماء','مجرات','كواكب'].find(w=>!board.some(c=>c.word===w));
      await ack(guest('SPYMASTER'),'game:give-clue',{word,count:3});
      for(const card of board.filter(c=>c.type===currentTeam).slice(0,2)){
        await ack(guest('AGENT'),'game:select-card',{cardId:card.id});
      }
      console.log('played');
      continue;
    }
    for(let i=1;i<Number(howMany);i++){
      const socket=io('http://127.0.0.1:'+port,{transports:['websocket']});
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
