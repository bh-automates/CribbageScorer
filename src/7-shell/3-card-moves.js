// Digital cards: the deal, the crib, the cut, playing a card, go, counting, the next hand, and its own undo.
// One device lies on the table, and each hand sits face down at its player's edge. S.cg is the table. What its short
// names mean is at the top of 4-model/card-rules.js. Every move sets table.msg, the line that says what just happened.

// what is not saved: it starts again when the page opens
let cardUndoList = []; // the table before each move, newest last
let peekingUntil = {}; // 'seat:card' -> the time until which a tapped card shows its corner
let lastCardTap = [0, '']; // when, and which card: a second tap on it soon after makes a double tap
let waitingTap = 0; // the timer that waits to see if a tap becomes a double tap
let seatShowsCards = {}; // seat -> 1 while its cards are turned over
let seatShowsNumbers = {}; // seat -> 1 while Show is pressed

const dealHand = () => {
  // a fair shuffle: from the last card down, each swaps with one at or below it
  const deck = [...Array(52).keys()];
  const chances = new Uint32Array(52);
  crypto.getRandomValues(chances);
  for (let last = 51; last > 0; last--) {
    const other = chances[last] % (last + 1);
    [deck[last], deck[other]] = [deck[other], deck[last]];
  }
  const players = S.n;
  const cardsEach = players === 2 ? 6 : 5;
  const hands = [...Array(players)].map(() => sortCards(deck.splice(0, cardsEach)));
  S.cg = {
    n: players,
    ph: 'crib',
    hands,
    keep: [],
    crib: players === 3 ? deck.splice(0, 1) : [], // with three, the crib starts with a card from the deck
    deck,
    st: -1,
    sel: hands.map(() => []),
    sent: hands.map(() => false),
    seq: [],
    cnt: 0,
    turn: -1,
    pass: hands.map(() => false),
    last: -1,
    rs: false,
    ci: 0,
    msg: `Each pick ${cribCardsEach() === 2 ? '2 cards' : '1 card'} for the crib.`
  };
  cardUndoList = [];
  peekingUntil = {};
  lastCardTap = [0, ''];
  seatShowsCards = {};
  save();
};

// ---- undo ----
const rememberForUndo = () => {
  cardUndoList.push(JSON.stringify({ c: S.cg, n: S.log.length }));
  if (cardUndoList.length > 80) cardUndoList.shift();
};
// the cards go back to how they were, and so do the points that move scored
const undoCardMove = () => {
  const last = cardUndoList.pop();
  if (!last) return;
  const before = JSON.parse(last);
  S.cg = before.c;
  S.log.length = Math.min(S.log.length, before.n);
  peekingUntil = {};
  gameChanged();
};

// Points for a seat go to its side. Once the game is won they are held back in pend, in case the players choose to keep
// counting the hand
const scoreForSeat = (seat, points, kind) => {
  const side = sideOf(seat);
  if (gameIsOver()) {
    S.cg.pend = S.cg.pend || [];
    S.cg.pend.push([side, points, kind]);
    return;
  }
  addPoints(side, points, kind, $('ss' + seat));
};

// ---- the crib and the cut ----
const fillCrib = seat => {
  const table = S.cg;
  const picked = table.sel[seat];
  if (table.sent[seat] || picked.length !== cribCardsEach()) return;
  rememberForUndo();
  seatShowsCards[seat] = 0;
  table.hands[seat] = table.hands[seat].filter(card => !picked.includes(card));
  table.crib.push(...picked);
  table.sel[seat] = [];
  table.sent[seat] = true;
  if (table.sent.every(Boolean)) {
    table.ph = 'cut';
    table.keep = table.hands.map(hand => [...hand]);
    table.msg = `${seatName((gameNow().dealer + 1) % table.n)} cuts: tap the deck.`;
    S.log.push({ s: 1 });
  } else table.msg = `${seatName(seat)} has filled the crib.`;
  gameChanged();
};

const turnStarter = () => {
  const table = S.cg;
  if (table.ph !== 'cut') return;
  const dealer = gameNow().dealer;
  rememberForUndo();
  table.st = table.deck.pop();
  table.ph = 'play';
  table.turn = (dealer + 1) % table.n;
  table.seq = [];
  table.cnt = 0;
  table.rs = false;
  table.last = -1;
  const isJack = cardRank(table.st) === 11;
  const forJack = isJack ? `: 2 for ${seatName(dealer)}` : '';
  table.msg = `Starter is ${cardText(table.st)}${forJack}. ${seatName(table.turn)} plays first.`;
  if (isJack) scoreForSeat(dealer, 2);
  S.log.push({ s: 1 });
  gameChanged();
};

// ---- the play ----
// Nobody can add to the pile. The last to play gets 1, unless the pile made 31, which has scored already. Then the next
// player who has cards starts a new pile, or the hands are counted. why: 'Go' or 'Last card'
const endPile = why => {
  const table = S.cg;
  if (table.cnt < 31 && table.last >= 0) {
    table.msg += ` ${why}: 1 for ${seatName(table.last)}.`;
    scoreForSeat(table.last, 1, 'play');
  }
  table.rs = true; // the pile stays in view until the next card is played
  table.pass = table.pass.map(() => false);
  table.turn = nextToPlay(table.last);
  if (table.turn < 0) {
    table.ph = 'count';
    table.ci = 0;
    table.msg += ' Now count the hands.';
    S.log.push({ s: 1 });
  }
};

// gives back false when the card would take the count past 31
const playCard = (seat, card) => {
  const table = S.cg;
  if (table.rs) {
    table.seq = [];
    table.cnt = 0;
    table.rs = false;
  }
  if (table.cnt + cardValue(card) > 31) return false;
  rememberForUndo();
  if (S.cside) seatShowsCards[seat] = 0;
  table.hands[seat] = table.hands[seat].filter(held => held !== card);
  table.seq.push({ p: seat, c: card });
  table.cnt += cardValue(card);
  table.last = seat;

  const ways = peggingPoints(table.seq, table.cnt);
  const points = ways.reduce((sum, [each]) => sum + each, 0);
  table.msg = `${seatName(seat)} played ${cardText(card)} for ${table.cnt}.`;
  if (points) {
    const what = ways.map(([, name]) => name).join(' and ');
    table.msg += ` ${what[0].toUpperCase() + what.slice(1)}: ${points} for ${seatName(seat)}.`;
    scoreForSeat(seat, points, 'play');
  }

  if (table.cnt === 31) endPile();
  else {
    table.turn = nextToPlay(seat);
    if (table.turn < 0) endPile(table.hands.some(hand => hand.length) ? 'Go' : 'Last card');
  }
  gameChanged();
  return true;
};

const sayGo = seat => {
  const table = S.cg;
  if (table.turn !== seat || table.rs || canPlayACard(seat)) return;
  rememberForUndo();
  if (S.cside) seatShowsCards[seat] = 0;
  table.pass[seat] = true;
  table.msg = `${seatName(seat)} says go.`;
  table.turn = nextToPlay(seat);
  if (table.turn < 0) endPile('Go');
  gameChanged();
};

// ---- the count ----
// The app shows its own count beside the one that was claimed. caller: the seat that called muggins, if one did. Then
// that side gets the points that were missed
const checkClaim = caller => {
  const table = S.cg;
  const claim = table.chk;
  if (table.ph !== 'count' || !claim || claim.open) return;
  const counter = seatName(whoCounts());
  const found = handBeingCounted().n;
  const missed = found - claim.x;
  rememberForUndo();
  claim.open = true;
  const tooHigh = `${counter} said ${claim.x}, but the app only finds ${found}.`;
  if (caller === undefined) {
    if (missed === 0) table.msg = `Right: ${found}.`;
    else if (missed > 0)
      table.msg = `${counter} said ${claim.x}. The app finds ${found}, so ${counter} takes ${found}.`;
    else table.msg = tooHigh;
  } else {
    claim.mug = caller;
    if (missed > 0) {
      table.msg = `Muggins! ${counter} missed ${missed}, so ${seatName(caller)} takes ${missed}.`;
      scoreForSeat(caller, missed);
    } else table.msg = `No muggins: ${missed === 0 ? `${found} is right.` : tooHigh}`;
  }
  gameChanged();
};

// the player takes the points, and the next hand is counted. After the crib the hand is done
const takeCount = () => {
  const table = S.cg;
  if (table.ph !== 'count') return;
  const counter = whoCounts();
  const { cr: isCrib, n: found } = handBeingCounted();
  const points = pointsToTake(found);
  const what = isCrib ? 'crib' : 'hand';
  rememberForUndo();
  delete table.chk;
  table.msg = points
    ? `${seatName(counter)} takes ${points} for the ${what}.`
    : `Nothing in ${possessiveName(counter)} ${what}.`;
  if (points) scoreForSeat(counter, points, isCrib ? 'crib' : 'hands');
  table.ci++;
  if (table.ci > table.n) table.ph = 'done';
  S.log.push({ s: 1 });
  gameChanged();
};

// ---- the next hand ----
const nextCardHand = () => {
  const table = S.cg;
  if (!table || table.ph !== 'done' || gameIsOver()) return;
  const now = gameNow();
  if (now.out === 1) {
    // someone had won and this hand was counted out: now that is finished too
    rememberForUndo();
    S.log.push({ o: 2 });
    return gameChanged();
  }
  const nextHand = { h: 1 };
  if (pacerOn()) nextHand.z = pacerMove(now);
  S.log.push(nextHand);
  if (gameIsOver()) {
    table.msg = `${pacerName()} got there first.`;
    gameChanged();
    return;
  }
  S.log.push({ s: 1 });
  dealHand();
  gameChanged();
  if (nextHand.z) showBanner(2, `${pacerName()} moves ${nextHand.z}`, `Now on ${gameNow().pace}`);
  warnOfSkunk();
};

// ---- a tap on a card ----
// One tap shows its corner for a second. A double tap picks it for the crib, or plays it
const tapCard = (seat, card, button) => {
  const table = S.cg;
  if (!table || gameIsOver() || seatMustWait(seat)) return;
  const key = seat + ':' + card;
  const time = Date.now();
  const [lastTime, lastKey] = lastCardTap;
  const isDouble = lastKey === key && time - lastTime < 450;
  lastCardTap = isDouble ? [0, ''] : [time, key];
  clearTimeout(waitingTap);
  const showCorner = () => {
    peekingUntil[key] = Date.now() + 1000;
    setTimeout(() => {
      if (S.cg && cardsOn()) drawCardTable();
    }, 1050);
  };

  const isPicking = table.ph === 'crib' && !table.sent[seat];
  const isPlaying = table.ph === 'play' && table.turn === seat;
  if (isDouble && isPicking) {
    const picked = table.sel[seat];
    const place = picked.indexOf(card);
    if (place >= 0) {
      picked.splice(place, 1);
      delete peekingUntil[key];
    } else {
      if (picked.length >= cribCardsEach()) picked.shift(); // one too many: the first one picked goes back
      picked.push(card);
      showCorner();
    }
    save();
    drawCardTable();
    return;
  }
  if (isDouble && isPlaying) {
    if (playCard(seat, card)) return;
    S.cg.msg = `${cardText(card)} would pass 31.`;
    drawCardTable();
    document.querySelector(`[data-card="${key}"]`)?.classList.add('no');
    return;
  }
  if (table.ph === 'count' || table.ph === 'done') return;
  if (table.ph === 'crib' && table.sel[seat].includes(card)) {
    // a picked card: wait to see if this is the first half of a double tap that puts it back
    waitingTap = setTimeout(() => {
      if (S.cg && cardsOn()) {
        showCorner();
        drawCardTable();
      }
    }, 330);
    return;
  }
  showCorner();
  button.classList.add('pk');
};
