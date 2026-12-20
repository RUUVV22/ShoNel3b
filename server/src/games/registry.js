const codenames = require('./codenames');
const werewolf = require('./werewolf');
const drawing = require('./drawing');
const mystery = require('./mystery');
// Each game owns its rules, serialisation and session state. The shared room
// knows only the selected game identifier and the session object.
const games = new Map([codenames,werewolf,mystery,drawing,require('./race'),require('./mafia')].map(game=>[game.metadata.id,game]));
const getGame = (id) => games.get(id) || null;
const listGames = () => [...games.values()].map(game => ({ ...game.metadata }));
module.exports = { getGame, listGames };