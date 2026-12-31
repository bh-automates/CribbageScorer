// The pad for a player's own count. They type the whole count, or add it up the way it is said out loud: 15, 15 again, a
// run of three. COUNT_BUTTONS in 3-tables/counting.js says what each button is worth. The app does not say if it is right.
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

// The nine keys and the row under them. While a button asks which one, each key is one of its choices and says so in
// words. The keys keep their places, so the pad does not jump
const drawPadKeys = fits => {
  const asking = COUNT_BUTTONS[claimAsking];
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
    `<button data-k="b" aria-label="Delete">⌫</button>` +
    (asking ? '<i></i>' : `<button data-k="0"${claimParts.length ? ' disabled' : ''}>0</button>`) +
    `<button data-k="ok" class="solid"${asking || (mugginsCaller >= 0 && !claimTotal()) ? ' disabled' : ''}>${mugginsCaller >= 0 ? 'Muggins' : 'Check'}</button>`;
};

// on the wide pad the sum has one line: a long one is set smaller
const fitPadSum = () => {
  const line = $('cgPadS');
  line.querySelectorAll('span').forEach(part => (part.style.fontSize = ''));
  if (!$('cgPad').classList.contains('wide')) return;
  for (let size = 14; size > 8 && line.scrollWidth > line.clientWidth; size -= 0.5)
    line.querySelectorAll('span').forEach(part => (part.style.fontSize = size + 'px'));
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
        .join('') || '<em>Add it up, or type the count</em>';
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
  $('cgPadT').textContent = title;
  drawClaimCards();
  drawClaimPad();
  const pad = $('cgPad');
  pad.showModal();
  padSeat = seat;
  drawCardTable(); // the pad covers the middle, so every header now has the cards
  placePad();
};
const placePad = () => {
  const pad = $('cgPad');
  const seat = padSeat;
  if (!pad.open || !$('seat' + seat)) return;
  pad.style.cssText = `--c:var(--p${sideOf(seat)})`;
  // the page itself is measured: a phone's browser can say its window is larger than what is on the screen
  const { clientWidth: pageWidth, clientHeight: pageHeight } = $('app');
  const turn = seatRotation[seat];
  const onItsSide = Math.abs(turn) === 90;
  const [across, inwards] = onItsSide ? [pageHeight, pageWidth] : [pageWidth, pageHeight];
  // along a long edge there is room beside the keys: 15 to Jack go down the right, under the total
  pad.classList.toggle('wide', across > inwards * 1.15);
  const largest = Math.min(1.35, (across - 12) / pad.offsetWidth, (inwards - 12) / pad.offsetHeight);
  // the player across has the hand beside their name, so the pad stops short of it where it can stay large enough
  const someoneAcross = seatRotation.slice(0, S.n).some(other => Math.abs(other - turn) === 180);
  const nameAndCards = $('seat' + seat).offsetHeight - (newsOn() ? 37 : 0);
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
  mugginsCaller = -1;
  openPadFor(seat, `${playerName(seat)}: count your ${handBeingCounted().cr ? 'crib' : 'hand'}`);
};
// The same pad for the player who calls muggins: how many points did the count miss?
const openMugginsPad = seat => {
  mugginsCaller = seat;
  openPadFor(seat, `${playerName(seat)}: how many did ${seatName(whoCounts())} miss?`);
};
const nameMissedPoints = () => {
  const named = claimTotal();
  $('cgPad').close();
  checkClaim(mugginsCaller, named);
};
$('cgPad').addEventListener('close', () => {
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
  drawClaimPad();
});
// and on a computer, the keyboard
$('cgPad').addEventListener('keydown', event => {
  const key = { Enter: 'ok', Backspace: 'b' }[event.key] || event.key;
  if (!/^(\d|ok|b)$/.test(key)) return;
  event.preventDefault();
  const button = $('cgPadK').querySelector(`[data-k="${key}"]`);
  if (button && !button.disabled) pressClaimKey(key);
});
