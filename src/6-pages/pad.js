// The pad for bigger scores with real cards.
// It is the count pad of digital cards: 7-shell/7-count-pad.js draws its keys, turns it to the player who opened it and
// hears its taps. Here it adds points, where with digital cards it checks a count. It has two faces:
//   'sum'    the calculator. Add it up with 15, Pair, Run, Flush and Jack, or type the number
//   'cards'  tap in the four cards and the starter, and the app counts them

let padSide = 0; // who gets the points
let realPadOn = false; // the pad is open for real cards
let realPadFace = 'sum';

// where the pad opens: at a seat of the table, or -1 at the bottom of the main screen
const openRealPad = (side, seat) => {
  if (gameIsOver()) return;
  padSide = side;
  realPadOn = true;
  realPadFace = 'sum';
  mugginsCaller = -1;
  startHandCounter(side);
  openPadFor(seat, '');
};

// the button beside the pad's title: what it does and says, or no button at all
const setPadHeaderButton = (key, words) => {
  const button = $('cgPadH').querySelector('button');
  button.hidden = !key;
  button.dataset.k = key;
  button.textContent = words;
};

// at a seat the pad is one player's. On the main screen it belongs to the side: a player, or a team of two
const realPadOwner = () => ($('seat' + padSeat) ? playerName(padSeat) : sideName(padSide));

const drawRealPad = () => {
  $('cgPadK').classList.toggle('ranks', realPadFace === 'cards');
  if (realPadFace === 'cards') return drawHandCounter();
  $('cgPadT').textContent = `${realPadOwner()}: add points`;
  setPadHeaderButton('', '');
  // where digital cards show the hand, real cards offer to tap it in
  $('cgPadC').innerHTML = `<button class="enter" data-k="cards">${CARDS_ICON}Enter your cards</button>`;
  drawClaimPad();
};

// the points on the pad go to its side. From the cards, the scorecard is told whether they were a hand or a crib
const addFromRealPad = () => {
  const fromCards = realPadFace === 'cards';
  const isCrib = handOrCrib === 'crib';
  const points = fromCards ? handTotal() : claimTotal();
  if (!points || (fromCards && firstEmptySlot() >= 0)) return;
  $('cgPad').close();
  addPoints(padSide, points, fromCards ? (isCrib ? 'crib' : 'hands') : '');
};

// A tap on the pad while it is open for real cards. Gives back false for a key the calculator shares with digital cards
// (a number, 15 to Jack, delete), which 7-count-pad.js then handles as it always does
const pressRealPadKey = key => {
  if (key === 'ok') {
    addFromRealPad();
    return true;
  }
  if (key === 'cards' || key === 'calc') realPadFace = key === 'cards' ? 'cards' : 'sum';
  else if (realPadFace === 'sum') return false;
  else if (key === 'b') removeLastCard();
  else if (key === 'kind') handOrCrib = handOrCrib === 'crib' ? 'hand' : 'crib';
  else if (key.startsWith('slot:')) chooseSlot(+key.slice(5));
  else if (key.startsWith('r:')) enterRank(+key.slice(2));
  else if (key.startsWith('u:')) enterSuit(+key.slice(2));
  drawRealPad();
  return true;
};

// ---- the cards face: the hand counter ----
// A card here is { r: its rank 1 to 13, u: its suit 0 to 3, or -1 until it is given }, or null for an empty place.
// The fifth is the starter. It is shared by every hand in a deal, so it is kept until the next one
let fiveCards = [];
let slotInUse = 0;
let waitingForSuit = false; // a rank was just tapped: the next rank goes to the next empty place
let handOrCrib = 'hand';
let keptStarter = { h: '', c: null }; // h: the deal it belongs to, c: the card

const firstEmptySlot = () => fiveCards.findIndex(card => !card);
const handTotal = () =>
  handPoints(fiveCards, handOrCrib === 'crib').reduce((sum, [points]) => sum + points, 0);
const dealKey = () => S.games.length + ':' + gameNow().hand;
const keepStarter = () => {
  keptStarter = { h: dealKey(), c: fiveCards[4] };
};

function startHandCounter(side) {
  const now = gameNow();
  fiveCards = [null, null, null, null, keptStarter.h === dealKey() ? keptStarter.c : null];
  slotInUse = 0;
  waitingForSuit = false;
  const countingCrib = guideOn() && now.step === now.end && side === sideOf(now.dealer);
  handOrCrib = countingCrib ? 'crib' : 'hand';
}

const chooseSlot = slot => {
  slotInUse = slot;
  waitingForSuit = false;
};
const goToEmptySlot = () => {
  const empty = firstEmptySlot();
  if (empty >= 0) slotInUse = empty;
};
const enterRank = rank => {
  if (waitingForSuit) goToEmptySlot();
  if (slotInUse < 0) return;
  fiveCards[slotInUse] = { r: rank, u: -1 };
  waitingForSuit = true;
  keepStarter();
};
const enterSuit = suit => {
  const card = fiveCards[slotInUse];
  if (!card) return;
  card.u = suit;
  keepStarter();
  goToEmptySlot();
  waitingForSuit = false;
};
// delete: the card in the place in use, or the last one that was given
const removeLastCard = () => {
  if (!fiveCards[slotInUse]) {
    const filled = fiveCards.map((card, slot) => (card ? slot : -1)).filter(slot => slot >= 0);
    if (!filled.length) return;
    slotInUse = filled.pop();
  }
  fiveCards[slotInUse] = null;
  waitingForSuit = false;
  keepStarter();
};

// what the cards score, for the pad's one line: the fifteens together, then everything else by name
const handWays = () => {
  const ways = handPoints(fiveCards, handOrCrib === 'crib');
  const fifteens = ways.filter(([, what]) => what.endsWith('= 15'));
  const others = ways.filter(([, what]) => !what.endsWith('= 15'));
  const together = fifteens.length > 1 ? [[2 * fifteens.length, `15 ×${fifteens.length}`]] : fifteens;
  return [...together, ...others];
};

function drawHandCounter() {
  const toGo = fiveCards.filter(card => !card).length;
  const isFull = !toGo;
  const isCrib = handOrCrib === 'crib';
  const ways = handWays();
  const total = handTotal();
  const current = fiveCards[slotInUse];

  $('cgPadT').textContent = `${realPadOwner()}: enter your ${isCrib ? 'crib' : 'hand'}`;
  setPadHeaderButton('calc', 'Calculator');

  // the five places, where digital cards show the hand
  $('cgPadC').innerHTML = fiveCards
    .map((card, slot) => {
      const isStarter = slot === 4;
      const place = isStarter ? 'Starter' : 'Card ' + (slot + 1);
      const hasSuit = card && card.u >= 0;
      const classes = [
        'slot',
        card ? 'full' : '',
        card && card.u % 2 === 1 ? 'red' : '',
        slot === slotInUse ? 'cur' : '',
        isStarter ? 'st' : ''
      ].join(' ');
      const spoken = card ? RANKS[card.r] + (hasSuit ? ' of ' + SUIT_NAMES[card.u] : '') : 'empty';
      const shown = card ? `${RANKS[card.r]}<span>${hasSuit ? SUIT_MARKS[card.u] : ''}</span>` : place;
      return `<button data-k="slot:${slot}" class="${classes}" aria-label="${place}, ${spoken}">${shown}</button>`;
    })
    .join('');

  // what it scores so far, and what is still missing
  const lines = ways.map(([points, what]) => `<span>${what} <b>+${points}</b></span>`);
  if (isFull && !ways.length) lines.push('<em>No points in this one</em>');
  else if (toGo === 5) lines.push('<em>Tap a card’s number, then its suit</em>');
  else if (!isFull) lines.push(`<em>${ways.length ? 'so far, ' : ''}${toGo} to go</em>`);
  else if (fiveCards.some(card => card.u < 0)) lines.push('<em>Add suits for a flush or the Jack</em>');
  $('cgPadS').innerHTML = lines.join('');
  $('cgPadN').textContent = total;

  // the four suits, and whether this is a crib: in a crib a flush needs the starter too
  const suits = SUIT_MARKS.map((mark, suit) => {
    const taken =
      !current ||
      fiveCards.some((card, slot) => slot !== slotInUse && card && card.r === current.r && card.u === suit);
    const isOn = !!current && current.u === suit;
    return `<button data-k="u:${suit}" class="suit${suit % 2 ? ' red' : ''}" aria-label="${SUIT_NAMES[suit]}" aria-pressed="${isOn}"${taken ? ' disabled' : ''}>${mark}</button>`;
  });
  $('cgPadW').hidden = false;
  $('cgPadW').innerHTML =
    suits.join('') + `<button data-k="kind" class="kind" aria-pressed="${isCrib}">Crib</button>`;

  // a rank already used four times cannot be picked again
  const beingReplaced = waitingForSuit ? -1 : slotInUse;
  const ranks = RANKS.slice(1).map((name, index) => {
    const rank = index + 1;
    const used = fiveCards.filter((card, slot) => card && card.r === rank && slot !== beingReplaced).length;
    const cannot = used > 3 || (waitingForSuit && isFull);
    return `<button data-k="r:${rank}"${cannot ? ' disabled' : ''}>${name}</button>`;
  });
  const addWords = !isFull ? `${5 - toGo} of 5` : `Add ${total}`;
  $('cgPadK').innerHTML =
    ranks.join('') +
    `<button data-k="b" aria-label="Delete"${toGo === 5 ? ' disabled' : ''}>⌫</button>` +
    `<button data-k="ok" class="solid"${!isFull || !total ? ' disabled' : ''}>${addWords}</button>`;
  fitPadSum();
}
