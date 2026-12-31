// Digital cards: what a card is worth, whose turn it is, who counts next.
// A card is a number from 0 to 51 (3-tables/cards.js). S.cg is the card table, and its short names are saved on every
// device, so they stay: n the players, ph the stage of the hand (crib, cut, play, count, done), hands, keep (each
// hand's four cards, kept for the count), crib, deck, st the starter, seq the pile being played, cnt its count, turn,
// pass (who has said go), last (who laid the last card), sent (who has filled the crib), ci (how many hands have been
// counted), chk (a count a player has claimed: x the number, open once the app has shown its own, paid once its points are added,
// mug who called muggins), did (card when the last move was a card) and got (what the last move scored: p the seat, n the
// points, w what for).

const cardRank = card => (card % 13) + 1; // 1 to 13, ace low
const cardSuit = card => (card / 13) | 0; // 0 to 3, in the order of SUIT_NAMES
const cardValue = card => Math.min(10, cardRank(card)); // face cards count 10
const cardText = card => RANKS[cardRank(card)] + '♠♥♣♦'[cardSuit(card)];

// lowest rank first. The list itself is put in order
const sortCards = cards => cards.sort((a, b) => cardRank(a) - cardRank(b) || a - b);
// the cards in the order the players like to read them. The starter comes last, or takes its place among the others
const inReadingOrder = (cards, starter = -1) => {
  const order = cardOrder();
  const withStarter = starter >= 0 && order !== 'last';
  const sorted = sortCards(withStarter ? [...cards, starter] : [...cards]);
  if (order === 'high') sorted.reverse();
  return starter >= 0 && !withStarter ? [...sorted, starter] : sorted;
};

// a seat is always called by its player's name, also in a team
const seatName = seat => playerName(seat);
const sideOrTeamName = side => shortName(side) + (S.n === 4 ? ' team' : '');
const cribCardsEach = () => (S.n === 2 ? 2 : 1);
const gameIsOver = () => gameNow().won >= 0;

// the next seat after `after` that still has cards and has not said go. -1: nobody can play
const nextToPlay = after => {
  const table = S.cg;
  for (let step = 1; step <= table.n; step++) {
    const seat = (after + step) % table.n;
    if (table.hands[seat].length && !table.pass[seat]) return seat;
  }
  return -1;
};

// the seat holds a card that would not take the count past 31
const canPlayACard = seat => S.cg.hands[seat].some(card => S.cg.cnt + cardValue(card) <= 31);

// counting goes from the dealer's left round to the dealer, who then counts the crib
const whoCounts = () => {
  const table = S.cg;
  const dealer = gameNow().dealer;
  return table.ci < table.n ? (dealer + 1 + table.ci) % table.n : dealer;
};

// it is this seat's turn, and none of its cards fits under 31
const mustSayGo = seat => seat >= 0 && S.cg.turn === seat && !S.cg.rs && !canPlayACard(seat);

// the hand or crib being counted. cs: its cards in order. cr: it is the crib. t: every way it scores (hand-points.js).
// n: the total
const handBeingCounted = () => {
  const table = S.cg;
  const isCrib = table.ci >= table.n;
  const cards = sortCards([...(isCrib ? table.crib : table.keep[whoCounts()])]);
  const forCounting = card => ({ r: cardRank(card), u: cardSuit(card) });
  const ways = handPoints([...cards.map(forCounting), forCounting(table.st)], isCrib);
  return { cs: cards, cr: isCrib, t: ways, n: ways.reduce((sum, way) => sum + way[0], 0) };
};

// which of the five parts of a hand this is: a name from PHASES
const phaseNow = table =>
  table.ph === 'count' || table.ph === 'done' ? (table.ci >= table.n ? 'last' : 'hands') : table.ph;

// what the counter takes: all the app found, unless muggins was called. Then only what they claimed
const pointsToTake = found => {
  const claim = S.cg.chk;
  return claim && claim.mug !== undefined ? Math.min(claim.x, found) : found;
};

// Passing the phone (side by side), only the player whose move it is can look at or touch their cards.
// The seat whose move it is, or -1 when everyone may look: around the table, or nothing to do
const seatOnTurn = () => {
  const table = S.cg;
  if (!S.cside || !table) return -1;
  if (table.ph === 'play') return table.turn;
  if (table.ph === 'crib') {
    const dealer = gameNow().dealer;
    for (let step = 1; step <= table.n; step++) {
      const seat = (dealer + step) % table.n;
      if (!table.sent[seat]) return seat;
    }
  }
  return -1;
};
const seatMustWait = seat => {
  const onTurn = seatOnTurn();
  return onTurn >= 0 && onTurn !== seat;
};
