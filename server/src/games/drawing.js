const { STATUS } = require('../game/constants');
const { GameError } = require('../game/errors');
const { normalizeArabic, shuffle } = require('../game/gameEngine');

const metadata = {
  id: 'DRAWING', title: 'أُرسمها', englishTitle: 'Draw It!',
  description: 'ارسم الكلمة وخلي أصحابك يحزروها قبل ما يخلص الوقت.',
  englishDescription: 'Draw the word and race to guess each other’s sketches.',
  minPlayers: 2, maxPlayers: 20,
};
const words = require('../data/pictureWords');
const categories = new Map(require('../data/pictureGroups').flatMap(({ar,en,words}) =>
  words.map(word=>[word,{ar,en}])));
function hintFor(word,index){
  if(index===0)return categories.get(word);
  const letters=Array.from(word);
  return {ar:'أول حرف «'+letters[0]+'» • عدد الحروف '+letters.length,
    en:'Starts with «'+letters[0]+'» • '+letters.length+' letters'};
}
const variants = [
  'طائرة طيارة ايروبلان', 'مروحية هليكوبتر', 'دراجة بسكليت بسكليته عجله',
  'سيارة عربية سياره أوتوموبيل', 'حافلة باص أتوبيس', 'طماطم بندورة', 'قط قطة بسة بس قطوة',
  'هاتف جوال موبايل تلفون تليفون', 'حاسوب كمبيوتر لابتوب', 'بطاطا بطاطس',
  'مظلة شمسية', 'حذاء جزمة كندرة', 'كرة طابة كورة', 'دجاجة فرخة',
  'أريكة كنبة', 'نافذة شباك', 'دراجة دراجةهوائية', 'تلفاز تلفزيون', 'أرنب ارنوب',
].map(row => row.split(' ').map(normalizeArabic));

function isClose(a,b) {
  if (variants.some(group => group.includes(a) && group.includes(b))) return true;
  if (a.length>b.length) return isClose(b,a);
  if (a.length<3 || b.length-a.length>1) return false;
  let i=0;
  while (i<a.length && a[i]===b[i]) i++;
  if (a.length!==b.length) return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}
const canStart = room => {
  const n = room.players.filter(p => p.connected).length;
  return n >= metadata.minPlayers && n <= metadata.maxPlayers;
};
function beginTurn(s, now) {
  s.turn++;
  if (s.winner) {
    s.status = STATUS.FINISHED;
    s.phase = 'RESULT';
    s.deadline = null;
    return;
  }
  s.phase = 'PICK';
  if(s.deck.length<3)s.deck=shuffle(words,Math.random);
  s.choices = s.deck.splice(0, 3);
  s.drawer = s.players[s.turn%s.players.length];
  s.answer = null;
  s.guessed = [];
  s.messages = [];
  s.hints = [];
  s.lines = [];
  s.strokeOffsets = [];
  s.deadline = now + 15000;
}
function createSession(round, random, room) {
  if (!canStart(room)) throw new GameError('NOT_READY');
  const players = room.players.filter(p => p.connected).map(p => p.id);
  const s = {round, players, target:100,winner:null, deck: shuffle(words, random), turn: -1, status: STATUS.ACTIVE,
    scores: Object.fromEntries(players.map(id => [id, 0]))};
  beginTurn(s, Date.now());
  return s;
}
function draw(s, word, now) {
  s.answer = word;
  s.phase = 'DRAW';
  s.deadline = now + 75000;
}
function reveal(s, now) {
  s.phase = 'REVEAL';
  s.deadline = now + 5000;
}
function tick(s, now) {
  if (s.status !== STATUS.ACTIVE || now < s.deadline) return false;
  if (s.phase === 'PICK') draw(s, s.choices[0], now);
  else if (s.phase === 'DRAW') reveal(s, now);
  else beginTurn(s, now);
  return true;
}
function validate(s, player, payload, now) {
  if (s.status !== STATUS.ACTIVE || !s.players.includes(player.id) ||
      payload.round !== s.round || payload.turn !== s.turn || now >= s.deadline)
    throw new GameError('INVALID_GAME_ACTION');
}
function stroke(s, player, payload, now = Date.now()) {
  validate(s, player, payload, now);
  const {color, size, points} = payload;
  if (player.id !== s.drawer || s.phase !== 'DRAW') throw new GameError('NOT_YOUR_TURN');
  if (!Number.isInteger(color) || color < 0 || color > 6 || ![2,6,14].includes(size) ||
      !Array.isArray(points) || points.length < 4 || points.length > 96 || points.length % 2 ||
      points.some((n,i) => !Number.isInteger(n) || n < 0 || n > (i%2 ? 400 : 600)) ||
      s.lines.length >= 1600) throw new GameError('INVALID_GAME_ACTION');
  const line = {color, size, points};
  if(Number.isSafeInteger(payload.seq)&&payload.seq>0)line.seq=payload.seq;
  if(payload.start!==false||!s.lines.length)s.strokeOffsets.push(s.lines.length);
  s.lines.push(line);
  return line;
}
function act(s, player, payload, now = Date.now()) {
  validate(s, player, payload, now);
  const {action, word} = payload;
  if (player.id === s.drawer) {
    if (s.phase === 'PICK' && action === 'pick' && s.choices.includes(word)) return draw(s, word, now);
    if (s.phase==='DRAW' && action==='hint' && s.hints.length<2) {
      s.hints.push(hintFor(s.answer,s.hints.length));
      return;
    }
    if (s.phase === 'DRAW' && action === 'clear') { s.lines = []; s.strokeOffsets=[]; return; }
    if (s.phase === 'DRAW' && action === 'undo' && s.strokeOffsets.length) {
      s.lines.length=s.strokeOffsets.pop();
      return;
    }
  } else if (s.phase === 'DRAW' && action === 'guess' && !s.guessed.includes(player.id)
      && typeof word === 'string' && word.trim() && word.length <= 30) {
    const guess = normalizeArabic(word);
    const answer = normalizeArabic(s.answer);
    const correct = guess === answer;
    const close = !correct && isClose(guess,answer);
    if (correct) {
      // The first accepted guess breaks a simultaneous crossing in favour of the guesser.
      const award=(id,n)=>{
        if(s.winner)return;
        s.scores[id]=Math.min(s.target,s.scores[id]+n);
        if(s.scores[id]===s.target)s.winner=id;
      };
      award(player.id,10+Math.min(5,Math.floor((s.deadline-now)/12500)));
      if(s.guessed.length<3)award(s.drawer,4);
      s.guessed.push(player.id);
      if (s.winner || s.guessed.length === s.players.length - 1) reveal(s, now);
    }
    s.messageId = (s.messageId || 0) + 1;
    s.messages.unshift({seq:s.messageId,id:player.id,correct,close,text:correct ? '' : word.trim()});
    s.messages.length = Math.min(12, s.messages.length);
    return;
  }
  throw new GameError('INVALID_GAME_ACTION');
}
function serialize(s, viewer) {
  const {phase, drawer, turn, round, players, scores, deadline, guessed, lines, messages} = s;
  return {drawing: {target:s.target,winner:s.winner,cycle:1+Math.floor(s.turn/players.length),phase, drawer, turn, round, players, scores, deadline, guessed, lines,
    hints:s.hints.slice(),
    messages: messages.filter(m => !m.close || m.id === viewer.id),
    choices: viewer.id === drawer && phase === 'PICK' ? s.choices : undefined,
    answer: viewer.id === drawer || ['REVEAL','RESULT'].includes(phase) ? s.answer : undefined}};
}
module.exports = {metadata, canStart, createSession, tick, stroke, act, serialize};
