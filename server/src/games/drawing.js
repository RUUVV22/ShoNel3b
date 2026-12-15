const { STATUS } = require('../game/constants');
const { GameError } = require('../game/errors');
const { normalizeArabic, shuffle } = require('../game/gameEngine');

const metadata = {
  id: 'DRAWING', title: 'ارسمها', englishTitle: 'Draw It!',
  description: 'ارسم الكلمة وخلي أصحابك يحزروها قبل ما يخلص الوقت.',
  englishDescription: 'Draw the word and race to guess each other’s sketches.',
  minPlayers: 2, maxPlayers: 20,
};
const words = ('قمر شمس نجمة قطة كلب فيل جمل أسد زرافة دب أرنب سمكة عصفور سلحفاة دجاجة حصان فراشة بطة بطريق نحلة ' +
  'بيت باب شجرة زهرة جزيرة بحر جبل بركان سحابة مطر مظلة ثلج خيمة سفينة سيارة دراجة طائرة قطار صاروخ حافلة ' +
  'كتاب قلم كرسي نظارة ساعة تاج هاتف مفتاح حذاء قميص قبعة خاتم شمعة فانوس مصباح سرير كاميرا كرة حقيبة مقص ' +
  'تفاحة موزة عنب بطيخ برتقالة جزرة بيتزا كعكة خبز بيضة فنجان ملعقة إبريق بالون هدية قصر جسر سلم نافورة نخلة').split(' ');
const canStart = room => {
  const n = room.players.filter(p => p.connected).length;
  return n >= metadata.minPlayers && n <= metadata.maxPlayers;
};
function beginTurn(s, now) {
  s.turn++;
  if (s.turn >= s.players.length) {
    s.status = STATUS.FINISHED;
    s.phase = 'RESULT';
    s.deadline = null;
    return;
  }
  s.phase = 'PICK';
  s.choices = s.deck.splice(0, 3);
  s.drawer = s.players[s.turn];
  s.answer = null;
  s.guessed = [];
  s.messages = [];
  s.lines = [];
  s.strokeOffsets = [];
  s.deadline = now + 15000;
}
function createSession(round, random, room) {
  if (!canStart(room)) throw new GameError('NOT_READY');
  const players = room.players.filter(p => p.connected).map(p => p.id);
  const s = {round, players, deck: shuffle(words, random), turn: -1, status: STATUS.ACTIVE,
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
  if(payload.start!==false||!s.lines.length)s.strokeOffsets.push(s.lines.length);
  s.lines.push(line);
  return line;
}
function act(s, player, payload, now = Date.now()) {
  validate(s, player, payload, now);
  const {action, word} = payload;
  if (player.id === s.drawer) {
    if (s.phase === 'PICK' && action === 'pick' && s.choices.includes(word)) return draw(s, word, now);
    if (s.phase === 'DRAW' && action === 'clear') { s.lines = []; s.strokeOffsets=[]; return; }
    if (s.phase === 'DRAW' && action === 'undo' && s.strokeOffsets.length) {
      s.lines.length=s.strokeOffsets.pop();
      return;
    }
  } else if (s.phase === 'DRAW' && action === 'guess' && !s.guessed.includes(player.id)
      && typeof word === 'string' && word.trim() && word.length <= 30) {
    const correct = normalizeArabic(word) === normalizeArabic(s.answer);
    if (correct) {
      s.scores[player.id] += 50 + Math.ceil((s.deadline-now)/1500);
      s.scores[s.drawer] += 25;
      s.guessed.push(player.id);
      if (s.guessed.length === s.players.length - 1) reveal(s, now);
    }
    s.messages.unshift({id: player.id, correct, text: correct ? '' : word.trim()});
    s.messages.length = Math.min(12, s.messages.length);
    return;
  }
  throw new GameError('INVALID_GAME_ACTION');
}
function serialize(s, viewer) {
  const {phase, drawer, turn, round, players, scores, deadline, guessed, lines, messages} = s;
  return {drawing: {phase, drawer, turn, round, players, scores, deadline, guessed, lines, messages,
    choices: viewer.id === drawer && phase === 'PICK' ? s.choices : undefined,
    answer: viewer.id === drawer || ['REVEAL','RESULT'].includes(phase) ? s.answer : undefined}};
}
module.exports = {metadata, canStart, createSession, tick, stroke, act, serialize};
