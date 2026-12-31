// The game and settings kept on the device: a new game, reading a saved one safely, saving.
//
// Everything is one object, S. Its names are short and stay as they are, because saves with them are on people's
// devices: n the players, log the taps of the game in play (4-model/score.js says what one is), games the finished
// games, cg the card table, first the seat that deals first, names. The rest are settings.
// Seats go round clockwise. With 4 players, seats 0 and 2 are one team and seats 1 and 3 the other.

const SAVE_KEY = 'cribbage-board-v1'; // never change it: every saved game is under this name

const newGame = () => ({
  n: 2,
  v: 6,
  pal: 'theme',
  theme: 'game',
  shape: 'loop',
  scene: true,
  cself: true,
  bg: '#14171d',
  names: ['Player 1', 'Player 2', 'Player 3', 'Player 4'],
  games: [],
  log: [],
  first: 0
});
let S = newGame();

const save = () => {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
  } catch (error) {
    // a full or blocked store: the game goes on, it is just not kept
  }
};

// ---- reading a saved game ----
// Each part is checked on its own. What is sound is kept. What is not goes back to its default, and `repairs` says what
// was put right, so the page can tell the player. A game is never thrown away because one part of it cannot be read.
let repairs = [];

const isObject = thing => !!thing && typeof thing === 'object';
const tracksFor = players => (players === 3 ? 3 : 2);

// enough of a save to be worth reading
const looksLikeASave = saved =>
  isObject(saved) &&
  Array.isArray(saved.names) &&
  saved.names.length >= 2 &&
  Array.isArray(saved.log) &&
  Array.isArray(saved.games);

// one entry in the list of taps: the next step, the next hand, counting out, or points for a side
const tapIsSound = (tap, tracks) => {
  if (!isObject(tap)) return false;
  if (tap.s === 1 || tap.h === 1 || tap.o === 1 || tap.o === 2) return true;
  const isASide = Number.isInteger(tap.p) && tap.p >= 0 && tap.p < tracks;
  const hasPoints = Number.isFinite(tap.n) && (tap.n >= 0 || (tap.m === 1 && tap.n >= -29));
  return isASide && hasPoints && (tap.x === undefined || Number.isFinite(tap.x));
};
const tapsAreSound = (log, tracks) => Array.isArray(log) && log.every(tap => tapIsSound(tap, tracks));

// a finished game: who won, the players, the loser's score. Its own taps are looked at separately
const finishedGameIsSound = game =>
  isObject(game) &&
  [0, 1, 2].includes(game.w) &&
  [undefined, 2, 3, 4].includes(game.n) &&
  [].concat(game.s).every(Number.isFinite);

// the card table: the right number of hands, every card a card, and the parts each stage of a hand needs
const cardTableIsSound = (table, players) => {
  const isCardList = list =>
    Array.isArray(list) && list.every(card => Number.isInteger(card) && card >= 0 && card < 52);
  const onePerSeat = list => Array.isArray(list) && list.length === players;
  const stages = ['crib', 'cut', 'play', 'count', 'done'];
  if (!isObject(table) || table.n !== players || !stages.includes(table.ph)) return false;
  if (!onePerSeat(table.hands) || !table.hands.every(isCardList)) return false;
  if (!onePerSeat(table.sel) || !table.sel.every(isCardList)) return false;
  if (!Array.isArray(table.keep) || !table.keep.every(isCardList)) return false;
  if (!isCardList(table.crib) || !isCardList(table.deck)) return false;
  if (!onePerSeat(table.sent) || !onePerSeat(table.pass)) return false;
  const isPlayed = played => !!played && Number.isInteger(played.p) && Number.isInteger(played.c);
  if (!Array.isArray(table.seq) || !table.seq.every(isPlayed)) return false;
  if (![table.st, table.turn, table.last, table.ci].every(Number.isInteger)) return false;
  if (!Number.isFinite(table.cnt) || typeof table.msg !== 'string') return false;
  // once the crib is filled, every hand's four cards are kept for the count
  if (table.ph !== 'crib' && !onePerSeat(table.keep)) return false;
  // and once the deck is cut there is a starter
  if (table.ph !== 'crib' && table.ph !== 'cut' && table.st < 0) return false;
  return true;
};

const repairSettings = () => {
  // what older versions did not save yet
  if (S.cself === undefined) S.cself = true;
  if (!S.v) {
    S.v = 5;
    if (S.bg === '#12503a') S.bg = '#14171d'; // the old default colour becomes the new one, a colour someone picked stays
  }
  if (S.v < 6) {
    S.v = 6;
    if (S.theme === 'classic' && S.scene) S.theme = 'stars'; // the starry night became a theme of its own
  }
  if (S.theme && !Object.hasOwn(THEMES, S.theme)) S.theme = 'classic'; // a theme that is no longer there, like the railway
  if (typeof S.pal !== 'string') S.pal = 'classic'; // from before colour sets: keep the classic pegs it had

  if (Array.isArray(S.own)) S.own = S.own.map(colour => (colour === '#f5b915' ? '#f6ef9a' : colour)); // gold became lemon

  if (![2, 3, 4].includes(S.n)) S.n = 2;
  for (let seat = 0; seat < 4; seat++)
    if (typeof S.names[seat] !== 'string') S.names[seat] = 'Player ' + (seat + 1);
  S.first = (((S.first | 0) % S.n) + S.n) % S.n; // a whole number, brought back to a seat at the table
};

const repairTaps = () => {
  const firstBad = S.log.findIndex(tap => !tapIsSound(tap, tracksFor(S.n)));
  if (firstBad < 0) return;
  S.log = S.log.slice(0, firstBad);
  repairs.push('The game went back to the last tap that could be read.');
};

const repairFinishedGames = () => {
  const sound = S.games.filter(finishedGameIsSound);
  if (sound.length < S.games.length) {
    S.games = sound;
    repairs.push('A finished game that could not be read was left out.');
  }
  // the result stays in the list even when the game's own taps cannot be read. It just has no scorecard
  for (const game of S.games)
    if (game.log !== undefined && !tapsAreSound(game.log, tracksFor(game.n))) delete game.log;
};

const repairCardTable = () => {
  if (!S.cg) return;
  // what the last move scored is only news: anything odd in it is dropped
  const isScored = item => isObject(item) && [0, 1, 2, 3].includes(item.p) && Number.isFinite(item.n);
  if (S.cg.got !== undefined && !(Array.isArray(S.cg.got) && S.cg.got.every(isScored))) S.cg.got = [];
  if (!S.cards) {
    S.cg = null;
    return;
  }
  if (cardTableIsSound(S.cg, S.n)) {
    if (S.cg.chk && typeof S.cg.chk.how !== 'string') delete S.cg.chk.how;
    if (S.cg.chk) delete S.cg.chk.ok; // the wait for a muggins call ended with the page, so everyone is asked again
    return;
  }
  // the cards cannot be trusted: go back to the start of this hand, and it is dealt again
  const lastHand = S.log.map(tap => !!tap.h).lastIndexOf(true);
  S.log = lastHand < 0 ? [{ s: 1 }, { s: 1 }] : [...S.log.slice(0, lastHand + 1), { s: 1 }];
  S.cg = null;
  repairs.push('The cards could not be read, so this hand is dealt again.');
};

// make a saved game the game in play, putting right what cannot be read. The players come first: the taps and the cards
// are checked against them
const useSavedGame = saved => {
  S = saved;
  repairs = [];
  repairSettings();
  repairTaps();
  repairFinishedGames();
  repairCardTable();
};
