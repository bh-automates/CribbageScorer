// Digital cards: the deal, the crib, the cut, playing a card, go, counting, the next hand, and its own undo.
// One device lies on the table, and each hand sits face down at its player's edge. S.cg is the table. What its short
// names mean is at the top of 4-model/card-rules.js. Every move sets table.msg, the line that says what just happened.

// what is not saved: it starts again when the page opens
let cardUndoList = []; // the table before each move, newest last
let peekingUntil = {}; // 'seat:card' -> the time until which a tapped card shows its corner
let lastCardTap = {}; // seat -> [when, which card]: a second tap on it soon after makes a double tap
const waitingTap = {}; // seat -> the timer that waits to see if a tap becomes a double tap
let seatShowsCards = {}; // seat -> 1 while its cards are turned over
let seatKeepsOpen = {}; // seat -> true while its lock is on: one tap opens the cards. For this game, and not saved
const seatShowsNumbers = {}; // seat -> 1 while Show is pressed

// a fair shuffle: from the last card down, each swaps with one at or below it
const shuffledDeck = () => {
  const deck = [...Array(52).keys()];
  const chances = new Uint32Array(52);
  crypto.getRandomValues(chances);
  for (let last = 51; last > 0; last--) {
    const other = chances[last] % (last + 1);
    [deck[last], deck[other]] = [deck[other], deck[last]];
  }
  return deck;
};

// Who deals first: chosen, or cut for. Not saved: it takes one tap to do again
let choosingDealer = false;
let dealerCut = null; // each seat's card, and the seat that cut the lowest
const cutForDealer = () => {
  const deck = shuffledDeck();
  // a tie for the lowest card is cut again
  for (let from = 0; from + S.n <= 52; from += S.n) {
    const cards = deck.slice(from, from + S.n);
    const ranks = cards.map(cardRank);
    const lowest = Math.min(...ranks);
    if (ranks.filter(rank => rank === lowest).length > 1) continue;
    dealerCut = { cards, seat: ranks.indexOf(lowest) };
    return;
  }
};

const dealHand = () => {
  const deck = shuffledDeck();
  choosingDealer = false;
  dealerCut = null;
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
  lastCardTap = {};
  seatShowsCards = {};
  save();
};

// ---- undo ----
const rememberForUndo = () => {
  cardUndoList.push(JSON.stringify({ c: S.cg, n: S.log.length }));
  if (cardUndoList.length > 80) cardUndoList.shift();
  // the news starts again with every move: what it was, and what it scored
  S.cg.did = '';
  S.cg.got = [];
  starterCalledBack = false;
};
// the cards go back to how they were, and so do the points that move scored
const undoCardMove = () => {
  const last = cardUndoList.pop();
  if (!last) return;
  const before = JSON.parse(last);
  S.cg = before.c;
  S.log.length = Math.min(S.log.length, before.n);
  peekingUntil = {};
  startClaimWait(CLAIM_WAIT); // back at a count that was said: its clock starts again, before the table is drawn with it
  gameChanged();
};

let playPointsToShow = []; // points of the play that are still to be shown large: { p seat, n points, w why }
// what was just scored shows beside the score for a moment
const showScored = () => {
  scoredUntil = Date.now() + SCORED_STAYS;
  setTimeout(() => {
    if (Date.now() >= scoredUntil) document.querySelectorAll('.got').forEach(pill => pill.remove());
  }, SCORED_STAYS + 20);
};

// Points for a seat go to its side, and into the news. why: in a word or two, what they are for. Once the game is won they are held back in pend, in case the players choose to keep
// counting the hand
const scoreForSeat = (seat, points, kind, why) => {
  const side = sideOf(seat);
  S.cg.got = [...(S.cg.got || []), { p: seat, n: points, w: why }];
  showScored();
  // the points of the play, and the Jack that is turned, also show large for a moment: the hands have their own screen
  if (kind === 'play' || why === 'Jack') {
    playPointsToShow.push({ p: seat, n: points, w: why });
    setTimeout(showPlayPoints, 0); // once the move is done and the table is drawn
  }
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
  if (isJack) scoreForSeat(dealer, 2, undefined, 'Jack');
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
    scoreForSeat(table.last, 1, 'play', why);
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

// Whose turn it is after this seat. When it comes back to the player who laid the last card, everyone else has said go or
// has no cards. If they cannot play either, the pile is over: nobody has to say go to themselves
const passTurn = seat => {
  const table = S.cg;
  table.turn = nextToPlay(seat);
  if (table.turn < 0) return endPile(table.hands.some(hand => hand.length) ? 'Go' : 'Last card');
  if (table.turn !== table.last || canPlayACard(table.turn)) return;
  table.msg += ' Nobody else can play.';
  endPile('Go');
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
  seatShowsCards[seat] = 0; // the cards turn back down when a move is made
  table.hands[seat] = table.hands[seat].filter(held => held !== card);
  table.seq.push({ p: seat, c: card });
  table.cnt += cardValue(card);
  table.last = seat;
  table.did = 'card';

  const ways = peggingPoints(table.seq, table.cnt);
  const points = ways.reduce((sum, [each]) => sum + each, 0);
  table.msg = `${seatName(seat)} played ${cardText(card)} for ${table.cnt}.`;
  if (points) {
    const what = ways.map(([, name]) => name).join(' and ');
    table.msg += ` ${what[0].toUpperCase() + what.slice(1)}: ${points} for ${seatName(seat)}.`;
    scoreForSeat(seat, points, 'play', what[0].toUpperCase() + what.slice(1));
  }

  if (table.cnt === 31) endPile();
  else passTurn(seat);
  gameChanged();
  return true;
};

const sayGo = seat => {
  const table = S.cg;
  if (table.turn !== seat || table.rs || canPlayACard(seat)) return;
  rememberForUndo();
  seatShowsCards[seat] = 0; // the cards turn back down when a move is made
  table.pass[seat] = true;
  table.msg = `${seatName(seat)} says go.`;
  passTurn(seat);
  gameChanged();
};

// ---- the count ----
// The counter's side gets what this hand is worth, once
const payCount = () => {
  const { cr: isCrib, n: found } = handBeingCounted();
  const points = pointsToTake(found);
  if (points) scoreForSeat(whoCounts(), points, isCrib ? 'crib' : 'hands', isCrib ? 'Crib' : 'Hand');
  return points;
};

// ---- agreeing with a claim ----
// A count that is said waits for the others, but not for long: a clock runs from the moment it is said, and at nought
// the app checks the count as if everyone had agreed. Nobody has to act, and nobody is kept waiting by a player who
// does not. With three or four players two of them can call muggins, partners too, so the first "Agree" must not take
// the other's chance: it only shortens the clock. While the pad is open the clock stands still: someone is naming the
// points of a muggins, or changing the count.
let mugginsWait = null; // the claim it is for, the seconds left, how many there were, and the timer
const muggingLeft = () => (mugginsWait && mugginsWait.claim === S.cg?.chk ? mugginsWait.left : 0);
const stopMugginsWait = () => {
  clearInterval(mugginsWait?.timer);
  mugginsWait = null;
};
// the clock shows on every Agree button, which drains with it, and wherever the count is said in words
const drawClaimClock = () => {
  const { left, of } = mugginsWait;
  document.querySelectorAll('.tick').forEach(tick => (tick.textContent = left));
  document.querySelectorAll('.clock').forEach(button => button.style.setProperty('--left', left / of));
};
const startClaimWait = seconds => {
  stopMugginsWait();
  const claim = S.cg?.chk;
  if (!claim || claim.open || S.cg.ph !== 'count' || S.cmug === false) return;
  mugginsWait = { claim, left: seconds, of: seconds };
  mugginsWait.timer = setInterval(() => {
    if (!muggingLeft()) return stopMugginsWait(); // undone, or changed meanwhile
    if ($('cgPad').open) return; // someone is naming the points: they get the time for it
    if (--mugginsWait.left > 0) return drawClaimClock();
    checkClaim();
  }, 1000);
};
const agreeWithClaim = seat => {
  const table = S.cg;
  const claim = table.chk;
  if (table.ph !== 'count' || !claim || claim.open) return;
  const others = [...Array(table.n).keys()].filter(other => sideOf(other) !== sideOf(whoCounts()));
  claim.ok = [...new Set([...(claim.ok || []), seat])];
  if (others.every(other => claim.ok.includes(other))) return checkClaim();
  startClaimWait(MUGGINS_WAIT);
  save();
  drawCardTable();
};

// The app shows its own count beside the one that was claimed, and the points go up by themselves: nobody has to look
// for a button on their own side. caller: the seat that called muggins, if one did. named: how many points they say were
// missed, when the players have chosen that. A good call takes the points that were missed, a wrong one can cost some
const checkClaim = (caller, named) => {
  const table = S.cg;
  const claim = table.chk;
  if (table.ph !== 'count' || !claim || claim.open) return;
  stopMugginsWait();
  const counter = seatName(whoCounts());
  const found = handBeingCounted().n;
  const missed = found - claim.x;
  const isNamed = named !== undefined;
  stopMugginsWait();
  delete claim.ok; // so that Undo asks everyone again
  rememberForUndo();
  claim.open = true;
  claim.paid = true;
  const isRight = missed === 0;
  const correction =
    missed > 0
      ? `${counter} said ${claim.x}. The app finds ${found}`
      : `${counter} said ${claim.x}, but the app only finds ${found}`;
  if (caller === undefined) {
    table.msg = isRight
      ? `Right: ${found} for ${counter}.`
      : `${correction}${missed > 0 ? `, so ${counter} takes ${found}` : ''}.`;
  } else if (missed > 0 && (!isNamed || named === missed)) {
    claim.mug = caller;
    const takes = mugginsPoints(caller, missed);
    const says = `Muggins! ${counter} missed ${missed}`;
    if (takes === missed) table.msg = `${says}, so ${seatName(caller)} takes ${missed}.`;
    else
      table.msg = `${says}. ${seatName(caller)} ${takes ? 'goes to' : 'stays on'} ${GOAL - 1}: muggins cannot win the game.`;
    if (takes) scoreForSeat(caller, takes, undefined, 'Muggins');
  } else {
    table.msg = `No muggins: ${isRight ? `${found} is right` : correction}.`;
    const cost = isNamed ? named : isRight ? +mugginsCost() : 0;
    const lost = gameIsOver() ? 0 : losePoints(sideOf(caller), cost);
    if (isNamed) table.msg += ` ${seatName(caller)} named ${named}.`;
    if (lost) {
      table.msg += ` ${seatName(caller)} loses ${lost}.`;
      table.got.push({ p: caller, n: -lost, w: 'Wrong call' });
      showScored();
    }
  }
  payCount();
  gameChanged();
};
// how many of the missed points the caller gets: all, unless they would win the game and the players do not want that
const mugginsPoints = (caller, missed) => {
  const now = gameNow();
  if (mugginsCanWin() || now.out) return missed;
  return Math.max(0, Math.min(missed, GOAL - 1 - now.score[sideOf(caller)]));
};
// Muggins is tapped: at once, or after saying how many points were missed
const callMuggins = seat => (mugginsCost() === 'name' ? openMugginsPad(seat) : checkClaim(seat));

// On to the next hand to count. With "App counts for you" the points are added here. After the crib the hand is done
const takeCount = () => {
  const table = S.cg;
  if (table.ph !== 'count') return;
  const counter = whoCounts();
  const what = handBeingCounted().cr ? 'crib' : 'hand';
  const isPaid = !!(table.chk && table.chk.paid);
  rememberForUndo();
  if (!isPaid) {
    const points = payCount();
    table.msg = points
      ? `${seatName(counter)} takes ${points} for the ${what}.`
      : `Nothing in ${possessiveName(counter)} ${what}.`;
  } else table.msg = '';
  delete table.chk;
  table.ci++;
  if (table.ci > table.n) table.ph = 'done';
  S.log.push({ s: 1 });
  // the button under a checked crib said it deals the next hand
  if (isPaid && table.ph === 'done') return nextCardHand();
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
  const madeThisHand = pointsThisHand();
  S.log.push(nextHand);
  if (gameIsOver()) {
    table.msg = `${pacerName()} got there first.`;
    gameChanged();
    return;
  }
  S.log.push({ s: 1 });
  dealHand();
  gameChanged();
  showHandPoints(madeThisHand);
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
  const [lastTime, lastKey] = lastCardTap[seat] || [0, ''];
  const isDouble = lastKey === key && time - lastTime < 450;
  lastCardTap[seat] = isDouble ? [0, ''] : [time, key];
  clearTimeout(waitingTap[seat]);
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
    waitingTap[seat] = setTimeout(() => {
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
