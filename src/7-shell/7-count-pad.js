// The pad for a player's own count. They type the whole count, or add it up the way it is said out loud: 15, 15 again, a
// run of three. COUNT_BUTTONS in 3-tables/counting.js says what each button is worth. The app does not say if it is right.
//
// With real cards the same pad adds points to a score: 6-pages/pad.js says what it shows then, and realPadOn there says
// it is open that way. This file keeps the keys, the taps and the pad's place for both.
let claimDigits = ''; // the whole count, typed
let claimParts = []; // or what it is made of, in the order it was tapped: [button, how many]
let claimAsking = ''; // the button that still needs a choice, or ''
let padSeat = 0; // whose pad it is
let mugginsCaller = -1; // the seat that names the points a count missed, or -1: the pad is for a count

const partRow = ([id, choice]) => (choice ? COUNT_BUTTONS[id].choices[choice] : COUNT_BUTTONS[id]);
const partPoints = ([id, howMany]) => partRow([id, howMany]).points;
const claimTotal = () =>
  claimParts.length ? claimParts.reduce((sum, part) => sum + partPoints(part), 0) : +claimDigits || 0;

// what was tapped, with the same things together: [['15 ×2', 4], ['Run of 3', 3]]
const claimSum = () => {
  const groups = {};
  claimParts.forEach(part => {
    const { name: words } = partRow(part);
    groups[words] = groups[words] || { times: 0, points: 0 };
    groups[words].times++;
    groups[words].points += partPoints(part);
  });
  return Object.entries(groups).map(([words, { times, points }]) => [
    times > 1 ? `${words} ×${times}` : words,
    points
  ]);
};

// The key at the bottom left. While nothing is entered it reads Close and closes the pad. After that it takes the last
// entry back, and held for HOLD_FOR it closes the pad without taking everything back first (7-shell/7-holds.js)
const padBackKey = nothingEntered =>
  nothingEntered
    ? `<button data-k="x" class="shut">${CLOSE_ICON}Close</button>`
    : `<button data-k="b" class="back holds" aria-label="Delete. Hold to close">⌫<small>hold to close</small></button>`;

// The nine keys and the row under them. While a button asks which one, each key is one of its choices and says so in
// words. The keys keep their places, so the pad does not jump
const drawPadKeys = fits => {
  const asking = COUNT_BUTTONS[claimAsking];
  // with real cards the app takes the player's word and adds the points: there is nothing to check them against
  const needsPoints = mugginsCaller >= 0 || realPadOn;
  const okWords = realPadOn ? `Add ${claimTotal() || ''}`.trim() : mugginsCaller >= 0 ? 'Muggins' : 'Check';
  const small = (words, className) => (words ? `<small class="${className}">${words}</small>` : '');
  const keys = asking
    ? Object.entries(asking.choices).map(
        ([key, { over, big, under, points }]) =>
          `<button data-k="${key}" class="pick${big.length > 1 ? ' long' : ''}"${fits(points) ? '' : ' disabled'}>${small(over, 'ov')}<span>${big}</span>${small(under, 'un')}</button>`
      )
    : [1, 2, 3, 4, 5, 6, 7, 8, 9].map(
        key => `<button data-k="${key}"${claimParts.length ? ' disabled' : ''}>${key}</button>`
      );
  while (keys.length < 9) keys.push('<i></i>');
  $('cgPadK').innerHTML =
    keys.join('') +
    padBackKey(!asking && !claimParts.length && !claimDigits) +
    (asking ? '<i></i>' : `<button data-k="0"${claimParts.length ? ' disabled' : ''}>0</button>`) +
    `<button data-k="ok" class="solid"${asking || (needsPoints && !claimTotal()) ? ' disabled' : ''}>${okWords}</button>`;
};

// The sum has a fixed place, one line on the wide pad and two on the tall one, so the keys never move. A long sum is
// set smaller until it fits
const fitPadSum = () => {
  const line = $('cgPadS');
  const parts = line.querySelectorAll('span, em');
  parts.forEach(part => (part.style.fontSize = ''));
  const spills = () => line.scrollWidth > line.clientWidth || line.scrollHeight > line.clientHeight;
  for (let size = 14; size > 8 && spills(); size -= 0.5)
    parts.forEach(part => (part.style.fontSize = size + 'px'));
};

const drawClaimPad = () => {
  const asking = COUNT_BUTTONS[claimAsking];
  const total = claimTotal();
  const fits = points => total + points <= 29; // no hand scores more
  $('cgPadN').textContent = total;
  $('cgPadW').hidden = mugginsCaller >= 0;
  drawPadKeys(fits);
  if (mugginsCaller >= 0) {
    $('cgPadS').innerHTML = '<em>Right: you take them. Wrong: you lose as many</em>';
    return;
  }
  $('cgPadS').innerHTML = asking
    ? `<em>${asking.question}</em>`
    : claimSum()
        .map(([words, points]) => `<span>${words} <b>+${points}</b></span>`)
        .join('') || `<em>Add it up, or type the ${realPadOn ? 'points' : 'count'}</em>`;
  fitPadSum();
  $('cgPadW').innerHTML = Object.entries(COUNT_BUTTONS)
    .map(([id, { button, points, choices }]) => {
      const least = points || Math.min(...Object.values(choices).map(choice => choice.points));
      const cannot = (asking && id !== claimAsking) || !fits(least);
      return `<button data-k="${id}" aria-pressed="${id === claimAsking}"${cannot ? ' disabled' : ''}>${button}</button>`;
    })
    .join('');
};
// around the table they are printed at both ends, so the player across can count along
const drawClaimCards = () => {
  const { cs: cards } = handBeingCounted();
  $('cgPadC').innerHTML = aroundTheTable() ? sharedHand(cards) : countingCards(cards);
};

const pressClaimKey = key => {
  if (key === 'x') return $('cgPad').close();
  if (realPadOn && pressRealPadKey(key)) return;
  if (key === 'ok') return mugginsCaller >= 0 ? nameMissedPoints() : enterClaim();
  if (key === 'order') {
    const orders = Object.keys(CARD_ORDERS);
    S.order = orders[(orders.indexOf(cardOrder()) + 1) % orders.length];
    save();
    drawCardTable();
    return drawClaimCards();
  }
  if (key === 'b') {
    if (claimAsking) claimAsking = '';
    else if (claimParts.length) claimParts.pop();
    else claimDigits = claimDigits.slice(0, -1);
  } else if (Object.hasOwn(COUNT_BUTTONS, key)) {
    claimDigits = '';
    if (COUNT_BUTTONS[key].points) claimParts.push([key]);
    else claimAsking = claimAsking === key ? '' : key; // a second tap puts it back
  } else if (claimAsking) {
    claimParts.push([claimAsking, key]);
    claimAsking = '';
  } else {
    claimDigits = (claimDigits + key).slice(0, 2);
    if (+claimDigits > 29) claimDigits = '29';
  }
  drawClaimPad();
};

// It opens at the player's own edge, turned to them, as large as there is room for. It covers their cards, so it shows
// them itself
const openPadFor = (seat, title) => {
  claimDigits = claimAsking = '';
  claimParts = [];
  padSeat = seat;
  if (realPadOn) drawRealPad();
  else {
    $('cgPadT').textContent = title;
    setPadHeaderButton('order', 'Reorder');
    $('cgPadK').classList.remove('ranks');
    drawClaimCards();
    drawClaimPad();
  }
  $('cgPad').showModal();
  if (!realPadOn) drawCardTable(); // the pad covers the middle, so every header now has the cards
  placePad();
};
const placePad = () => {
  const pad = $('cgPad');
  const seat = padSeat;
  // with real cards side by side there are no seats: the pad opens upright, at the bottom of the screen
  const atASeat = !!$('seat' + seat);
  if (!pad.open || (!atASeat && !realPadOn)) return;
  pad.style.cssText = `--c:var(--p${realPadOn ? padSide : sideOf(seat)})`;
  // the page itself is measured: a phone's browser can say its window is larger than what is on the screen
  const { clientWidth: pageWidth, clientHeight: pageHeight } = $('app');
  const turn = atASeat ? seatRotation[seat] : 0;
  const onItsSide = Math.abs(turn) === 90;
  const [across, inwards] = onItsSide ? [pageHeight, pageWidth] : [pageWidth, pageHeight];
  // along a long edge there is room beside the keys: 15 to Jack go down the right, under the total
  pad.classList.toggle('wide', across > inwards * 1.15);
  const largest = Math.min(1.35, (across - 12) / pad.offsetWidth, (inwards - 12) / pad.offsetHeight);
  // the player across has the hand beside their name, so the pad stops short of it where it can stay large enough
  const someoneAcross = seatRotation.slice(0, S.n).some(other => Math.abs(other - turn) === 180);
  const nameAndCards = atASeat ? $('seat' + seat).offsetHeight - (newsOn() ? 37 : 0) : 0;
  const shorter = (inwards - 12 - nameAndCards) / pad.offsetHeight;
  const scale = aroundTheTable() && someoneAcross && shorter >= 0.9 ? Math.min(largest, shorter) : largest;
  const depth = (pad.offsetHeight * scale) / 2 + 6; // from the player's edge to the pad's middle
  const [x, y] = {
    0: [pageWidth / 2, pageHeight - depth],
    180: [pageWidth / 2, depth],
    90: [depth, pageHeight / 2],
    '-90': [pageWidth - depth, pageHeight / 2]
  }[turn];
  pad.style.cssText += `;left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${turn}deg) scale(${scale.toFixed(3)})`;
};
const openClaimPad = seat => {
  realPadOn = false;
  mugginsCaller = -1;
  openPadFor(seat, `${playerName(seat)}: count your ${handBeingCounted().cr ? 'crib' : 'hand'}`);
};
// The same pad for the player who calls muggins: how many points did the count miss?
const openMugginsPad = seat => {
  realPadOn = false;
  mugginsCaller = seat;
  openPadFor(seat, `${playerName(seat)}: how many did ${seatName(whoCounts())} miss?`);
};
const nameMissedPoints = () => {
  const named = claimTotal();
  $('cgPad').close();
  checkClaim(mugginsCaller, named);
};
$('cgPad').addEventListener('close', () => {
  realPadOn = false;
  if (cardsOn() && S.cg) drawCardTable();
});

// The count is said out loud to everyone, and the app keeps its own back until the others have agreed. With muggins off
// there is nothing to wait for, so it is checked at once
const enterClaim = () => {
  const table = S.cg;
  $('cgPad').close();
  if (!table || table.ph !== 'count') return;
  rememberForUndo();
  table.chk = { x: claimTotal() };
  const how = claimSum().map(([words, points]) => `${words} for ${points}`);
  if (how.length) table.chk.how = how.join(', ');
  table.msg = `${seatName(whoCounts())} says ${table.chk.x}.`;
  if (S.cmug === false) {
    cardUndoList.pop(); // checkClaim remembers the table itself
    return checkClaim();
  }
  startClaimWait(CLAIM_WAIT);
  save();
  drawCardTable();
};
$('cgPad').addEventListener('click', event => {
  event.stopPropagation();
  if (event.target === $('cgPad')) return $('cgPad').close(); // a tap beside it
  const button = event.target.closest('button[data-k]');
  if (button) return button.disabled || pressClaimKey(button.dataset.k);
  // between the buttons: only a Run, Pair or Flush that waits for its number is put back
  claimAsking = '';
  if (realPadOn) drawRealPad();
  else drawClaimPad();
});
// and on a computer, the keyboard
$('cgPad').addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  let key = { Enter: 'ok', Backspace: 'b' }[event.key] || event.key.toLowerCase();
  // entering cards: a for the ace, 2 to 9, 0 or t for the ten, j q k, and the suit by its first letter
  if (realPadOn && realPadFace === 'cards') {
    const rank = { a: 1, 1: 1, 0: 10, t: 10, j: 11, q: 12, k: 13 }[key] || (/^[2-9]$/.test(key) ? +key : 0);
    const suit = 'shcd'.indexOf(key);
    if (rank) key = 'r:' + rank;
    else if (key.length === 1 && suit >= 0) key = 'u:' + suit;
  }
  if (!/^(\d|ok|b|r:\d+|u:\d)$/.test(key)) return;
  event.preventDefault();
  const button = $('cgPad').querySelector(`[data-k="${key}"]`);
  if (button && !button.disabled) pressClaimKey(key);
});
