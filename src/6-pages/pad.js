// The pad for bigger scores: 10 keys, every number, and the hand counter.
// It has three faces: 'keys', 'all' and 'cards'. The last one used is remembered (padFace in 4-model).

let padSide = 0; // who gets the points
let typedDigits = '';

const openPad = side => {
  if (gameNow().won >= 0) return openWinSheet(false);
  padSide = side;
  $('more').className = 'c' + side;
  typedDigits = '';
  startHandCounter(side);
  $('moreT').textContent = S.n === 4 ? shortName(side) + ' team' : playerName(side);
  drawPad();
  $('more').showModal();
  fitWords();
  const face = { keys: 'keys10', all: 'grid', cards: 'ranks' }[padFace()];
  $(face).querySelector('button').focus();
};

const drawPad = () => {
  const face = padFace();
  $('tenkey').hidden = face !== 'keys';
  $('grid').hidden = face !== 'all';
  $('cards').hidden = face !== 'cards';
  $('faces')
    .querySelectorAll('button')
    .forEach(button => pressed(button, button.dataset.f === face));
  if (face === 'cards') return drawHandCounter();

  const now = gameNow();
  const score = now.score[padSide] || 0;
  const points = +typedDigits;
  $('typedN').textContent = typedDigits || '0';
  if (!typedDigits) $('typedT').textContent = `added to ${score}`;
  else if (points + score >= GOAL && !now.out) $('typedT').textContent = 'makes 121, and wins!';
  else $('typedT').textContent = `makes ${score + points}`;
  // only keys that lead to a possible score, 1 to 29, can be pressed
  $('keys10')
    .querySelectorAll('button')
    .forEach(button => {
      const key = button.dataset.d;
      const wouldBe = +(typedDigits + key);
      button.disabled = key === 'back' || key === 'ok' ? !typedDigits : wouldBe < 1 || wouldBe > 29;
    });
};

const pressPadKey = key => {
  const button = $('keys10').querySelector(`[data-d="${key}"]`);
  if (!button || button.disabled) return;
  if (key === 'ok') {
    const points = +typedDigits;
    $('more').close();
    return addPoints(padSide, points);
  }
  typedDigits = key === 'back' ? typedDigits.slice(0, -1) : typedDigits + key;
  drawPad();
};

// ---- the hand counter ----
// A card here is { r: its rank 1 to 13, u: its suit 0 to 3, or -1 until it is given }, or null for an empty place.
// The fifth is the starter. It is shared by every hand in a deal, so it is kept until the next one
let fiveCards = [];
let slotInUse = 0;
let waitingForSuit = false; // a rank was just tapped: the next rank goes to the next empty place
let handOrCrib = 'hand';
let keptStarter = { h: '', c: null }; // h: the deal it belongs to, c: the card

const firstEmptySlot = () => fiveCards.findIndex(card => !card);
const dealKey = () => S.games.length + ':' + gameNow().hand;
const keepStarter = () => {
  if (fiveCards[4]) keptStarter = { h: dealKey(), c: fiveCards[4] };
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
  drawPad();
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
  drawPad();
};
const enterSuit = suit => {
  const card = fiveCards[slotInUse];
  if (!card) return;
  card.u = suit;
  keepStarter();
  goToEmptySlot();
  waitingForSuit = false;
  drawPad();
};

function drawHandCounter() {
  const toGo = fiveCards.filter(card => !card).length;
  const isFull = !toGo;
  const ways = handPoints(fiveCards, handOrCrib === 'crib');
  const total = ways.reduce((sum, [points]) => sum + points, 0);
  const current = fiveCards[slotInUse];

  // the five places
  $('slots').innerHTML = fiveCards
    .map((card, slot) => {
      const isStarter = slot === 4;
      const place = isStarter ? 'Starter' : 'Card ' + (slot + 1);
      const hasSuit = card && card.u >= 0;
      const classes = [
        card ? 'full' : '',
        card && card.u % 2 === 1 ? 'red' : '',
        slot === slotInUse ? 'cur' : '',
        isStarter ? 'st' : ''
      ].join(' ');
      const spoken = card ? RANKS[card.r] + (hasSuit ? ' of ' + SUIT_NAMES[card.u] : '') : 'empty';
      const shown = card ? RANKS[card.r] + (hasSuit ? SUIT_MARKS[card.u] : '') : place;
      return `<button data-slot="${slot}" class="${classes}" aria-label="${place}, ${spoken}">${shown}</button>`;
    })
    .join('');

  // a rank already used four times, or a card already in the hand, cannot be picked again
  $('ranks')
    .querySelectorAll('button')
    .forEach(button => {
      const beingReplaced = waitingForSuit ? -1 : slotInUse;
      const used = fiveCards.filter(
        (card, slot) => card && card.r === +button.dataset.r && slot !== beingReplaced
      ).length;
      button.disabled = used > 3 || (waitingForSuit && isFull);
    });
  $('suits')
    .querySelectorAll('button')
    .forEach(button => {
      const suit = +button.dataset.u;
      button.disabled =
        !current ||
        fiveCards.some((card, slot) => slot !== slotInUse && card && card.r === current.r && card.u === suit);
      button.className = (suit % 2 ? 'red' : '') + (current && current.u === suit ? ' on' : '');
    });
  $('kind')
    .querySelectorAll('button')
    .forEach(button => pressed(button, button.dataset.h === handOrCrib));

  // what it scores so far, and what is still missing
  const lines = ways.map(([points, what]) => `<span>${what} <b>(${points})</b></span>`);
  if (isFull && !ways.length) lines.push('<span>No points in this one.</span>');
  if (!isFull) {
    const hint =
      toGo === 5
        ? 'Tap a card’s number. Add its suit to check for a flush and the matching Jack.'
        : toGo + ' to go';
    lines.push(`<span>${ways.length ? 'So far. ' : ''}${hint}</span>`);
  } else if (fiveCards.some(card => card.u < 0))
    lines.push('<span>Add suits to check for a flush or matching Jack.</span>');
  $('why').innerHTML = lines.join('');

  $('cadd').disabled = !isFull || !total;
  if (!isFull) $('cadd').textContent = `${5 - toGo} of 5 cards`;
  else $('cadd').textContent = total ? `Add ${total}` : 'Nothing to add';
}
