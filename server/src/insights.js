const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const {getGame,listGames}=require('./games/registry');
const {GameError}=require('./game/errors');
const hash=value=>crypto.createHash('sha256').update(value).digest();

function insights(app,io,rooms,options={}){
  const memory=options.memory??Boolean(process.env.NODE_TEST_CONTEXT);
  const dir=options.dir||process.env.SHO_DATA_DIR||path.join(os.homedir(),'.shonel3b');
  if(!memory)fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const keyFile=path.join(dir,'owner-key.txt');
  if(!memory&&!fs.existsSync(keyFile))fs.writeFileSync(keyFile,crypto.randomBytes(32).toString('base64url'),{flag:'wx',mode:0o600});
  const key=memory?(options.key||crypto.randomUUID()):fs.readFileSync(keyFile,'utf8').trim();
  if(!memory&&key.length<32)throw new Error('Invalid owner key file');
  const secret=hash(key);
  const db=new DatabaseSync(memory?':memory:':path.join(dir,'stats.sqlite'));
  db.exec(`CREATE TABLE IF NOT EXISTS rounds(id TEXT PRIMARY KEY,game TEXT,started INTEGER,finished INTEGER);
    CREATE TABLE IF NOT EXISTS players(round TEXT,device TEXT,PRIMARY KEY(round,device));
    CREATE TABLE IF NOT EXISTS feedback(device TEXT,game TEXT,stars INTEGER,idea TEXT,note TEXT,created INTEGER,PRIMARY KEY(device,game));
    CREATE INDEX IF NOT EXISTS by_game ON rounds(game);`);
  const sessions=new WeakMap();
  function observe(room){
    const s=room.gameSession;
    if(!s||s.phase==='SETUP')return;
    let record=sessions.get(s);
    if(!record){
      const id=crypto.randomUUID();
      db.exec('BEGIN');
      try{
        db.prepare('INSERT INTO rounds VALUES(?,?,?,NULL)').run(id,room.selectedGameId,Date.now());
        const add=db.prepare('INSERT OR IGNORE INTO players VALUES(?,?)');
        for(const p of room.players.filter(p=>p.connected)){
          add.run(id,io.sockets.sockets.get(p.socketId)?.data.device||p.id);
        }
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      record={id};sessions.set(s,record);
    }
    if(room.status==='FINISHED'&&!record.finished){
      db.prepare('UPDATE rounds SET finished=? WHERE id=?').run(Date.now(),record.id);
      record.finished=true;
    }
  }
  function connect(socket){
    const id=socket.handshake.auth?.device;
    socket.data.device=hash(typeof id==='string'&&/^[a-z0-9_-]{16,80}$/i.test(id)?id:socket.id).toString('hex');
  }
  function rate(socket,{game,stars,idea,note}){
    if(!getGame(game)||!Number.isInteger(stars)||stars<1||stars>5||
       !['mystery','speed','creative','trivia','other'].includes(idea)||
       typeof note!=='string'||note.length>220||Date.now()-socket.data.lastVote<1500)
      throw new GameError('INVALID_GAME_ACTION');
    db.prepare('INSERT OR REPLACE INTO feedback VALUES(?,?,?,?,?,?)')
      .run(socket.data.device,game,stars,idea,note.trim(),Date.now());
    socket.data.lastVote=Date.now();
    return {};
  }
  function snapshot(){
    const live=[...rooms.values()].flatMap(room=>room.players.filter(p=>p.connected).map(p=>({
      name:p.name,game:room.selectedGameId,status:room.status
    })));
    const games=listGames().map(({id,title})=>({
      id,title,active:live.filter(p=>p.game===id&&p.status==='ACTIVE').length,
      ...db.prepare('SELECT count(*) rounds,count(finished) finished,count(CASE WHEN started>=? THEN 1 END) recent FROM rounds WHERE game=?').get(Date.now()-86400000,id),
      ...db.prepare('SELECT count(*) seats,count(DISTINCT device) devices FROM players JOIN rounds ON rounds.id=players.round WHERE game=?').get(id),
      ...db.prepare('SELECT count(*) votes,round(avg(stars),2) rating FROM feedback WHERE game=?').get(id)
    }));
    return {connections:io.sockets.sockets.size,rooms:rooms.size,live,games,
      ideas:db.prepare('SELECT idea,count(*) n FROM feedback GROUP BY idea ORDER BY n DESC').all(),
      feedback:db.prepare('SELECT game,stars,idea,note,created FROM feedback ORDER BY created DESC LIMIT 100').all()};
  }

  // The dashboard is served on the owner's machine, outside Expo and its offline cache.
  let token,expires=0,attempts=[];
  app.use('/admin',(req,res,next)=>{
    res.removeHeader('Access-Control-Allow-Origin');
    res.set({'Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"});
    const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    if(!local||!['127.0.0.1','localhost','[::1]'].includes(req.hostname)||req.headers.forwarded||req.headers['x-forwarded-for']||
      (req.headers.origin&&req.headers.origin!=='http://'+req.headers.host))return res.sendStatus(403);
    next();
  });
  app.get('/admin',(_,res)=>res.sendFile(path.join(__dirname,'admin.html')));
  app.get('/admin/client.js',(_,res)=>res.sendFile(path.join(__dirname,'admin.js')));
  app.post('/admin/login',(req,res)=>{
    attempts=attempts.filter(t=>Date.now()-t<60000);
    if(attempts.length>=8)return res.sendStatus(429);
    if(typeof req.body?.key!=='string'||!crypto.timingSafeEqual(hash(req.body.key),secret)){
      attempts.push(Date.now());return res.sendStatus(401);
    }
    attempts=[];token=crypto.randomBytes(32).toString('hex');expires=Date.now()+1800000;
    res.json({token});
  });
  app.use('/admin',(req,res,next)=>{
    if(!token||Date.now()>=expires||req.headers.authorization!=='Bearer '+token)return res.sendStatus(401);
    next();
  });
  app.get('/admin/stats',(_,res)=>res.json(snapshot()));
  app.post('/admin/logout',(_,res)=>{token=null;res.sendStatus(204);});
  return {observe,rate,connect,close:()=>db.close()};
}
module.exports={insights};
