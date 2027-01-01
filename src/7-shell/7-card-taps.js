// What each tap does on the card table, and the Menu's buttons for how you play.

const redrawTable = () => {
  if (cardsOn()) drawCardTable();
  else if (tableOn()) drawRealCardsTable();
  else drawMainScreenTools(); // the main screen has only the ⋯ of the table
};

// ---- the Menu's buttons for how you play ----
// Some of them stand for a hidden switch: dc digital cards, dcv passing the phone, dcs counting yourselves. Its own
// onchange, in 6-taps.js, does the work
$('menu').addEventListener('click', event => {
  const button = event.target.closest(
    '[data-area],[data-face],[data-mode],[data-seat],[data-cnt],[data-order],[data-cost],[data-way]'
  );
  if (!button || button.disabled) return;
  const { area, face, mode, seat, cnt, order, cost, way } = button.dataset;
  const flip = (id, isOn) => {
    const box = $(id);
    if (box.checked === isOn) return;
    box.checked = isOn;
    box.onchange({ target: box });
  };
  if (area) chooseLayout('area', area);
  else if (face) {
    S.cnight = face === 'night';
    lookChanged();
  } else if (cost) {
    S.mugcost = cost;
    save();
  } else if (way) {
    S.way = way;
    lookChanged();
  } else if (order) {
    S.order = order;
    lookChanged();
  } else if (mode) flip('dc', mode === 'dig');
  else if (seat) {
    if (S.cards) flip('dcv', seat === 'side');
    else chooseLayout('seat', seat);
  } else flip('dcs', cnt === 'self');
  drawMenuChoices();
});
// these change what the Menu says too, once their own handlers are done
['fx', 'pc', 'sk', 'dcm'].forEach(id =>
  $(id).addEventListener('change', () => setTimeout(drawMenuChoices, 0))
);
$('menu').addEventListener('click', event => {
  if (event.target.closest('[data-shape],[data-theme]')) setTimeout(drawMenuChoices, 0);
});

// ---- the table's buttons ----
// data-cg="what:seat" says what a button does. The names here are those words
const tableTaps = {
  // real cards around the table: the same as the main screen's own buttons
  rundo: () => $('undo').click(),
  rnext: (seat, event) => goToNext(event.isTrusted && event.detail === 0), // held, or from a keyboard: 6-taps.js
  rrules: () => $('rulesB').click(),
  race: () => $('raceB').click(),
  // the ⋯ menu, and the buttons after a game
  menu: () => openMenu(),
  quick: () => openQuickBar(),
  // the lock beside Hide: from now on this player's cards open on one tap
  keep: seat => {
    seatKeepsOpen[seat] = !seatKeepsOpen[seat];
    drawCardTable();
  },
  full: () => $('full').click(),
  undo: () => (cardsOn() ? undoCardMove() : takeBackLastTap()),
  starter: () => {
    starterCalledBack = !starterCalledBack;
    drawCardTable();
  },
  card: () => openScorecard(),
  again: () => playAgain(),
  'count-on': () => countOn(),
  cutdeal: () => {
    cutForDealer();
    drawCardTable();
  },
  choose: () => {
    choosingDealer = true;
    drawCardTable();
  },
  deal: seat => {
    S.first = seat;
    S.log = [{ s: 1 }, { s: 1 }];
    dealHand();
    gameChanged();
  }
};
// only while a hand is being played
const handTaps = {
  send: seat => fillCrib(seat),
  go: seat => sayGo(seat),
  cut: () => turnStarter(),
  agree: seat => agreeWithClaim(seat),
  mug: seat => callMuggins(seat),
  take: () => takeCount(),
  next: () => nextCardHand(),
  pad: seat => openClaimPad(seat)
};

const tapOnTable = event => {
  if (event.target.closest('[data-real]')) return; // score buttons for real cards: 6-taps.js has those
  if (event.target.closest('.hpts')) {
    event.stopPropagation(); // or the page's own listener would take the same tap for a second one
    return tapHandShow(); // the points make way for who deals, and a tap on that puts it away
  }
  event.stopPropagation();
  if (event.target.closest('.sh strong') && S.log.length) return openScorecard(null, true); // a seat's score
  const card = event.target.closest('[data-card]');
  if (card) {
    const [seat, number] = card.dataset.card.split(':').map(Number);
    return tapCard(seat, number, card);
  }
  const button = event.target.closest('[data-cg]');
  if (!button || button.disabled) return;
  const [what, seat] = button.dataset.cg.split(':');
  if (what === 'tools') {
    toolsOpen = !toolsOpen;
    return redrawTable();
  }
  if (toolsOpen) {
    toolsOpen = false;
    if (what !== 'undo' && what !== 'starter') redrawTable(); // these two draw the table themselves
  }
  if (tableTaps[what]) tableTaps[what](+seat, event);
  else if (handTaps[what] && S.cg && !gameIsOver()) handTaps[what](+seat);
};
$('tbl').addEventListener('click', tapOnTable);
$('cgMid').addEventListener('click', tapOnTable);
$('cgTools').addEventListener('click', tapOnTable);
// a tap anywhere else closes the ⋯ menu
document.addEventListener(
  'click',
  event => {
    if (!toolsOpen || event.target.closest('#cgTools')) return;
    toolsOpen = false;
    redrawTable();
  },
  true
);

// ---- Show ----
// A press brings up the small numbers. Held for a second, the cards turn over and stay until Show is tapped again. The
// phone buzzes when they turn. Each seat has a press of its own, so two players can hold Show at the same time.
// A player's cards turn back down when their move ends.
const HOLD_TO_TURN = 1000;
const showPresses = {}; // pointerId (one finger) -> the seat whose Show it is on, and the timer that turns the cards

const buzz = length => {
  try {
    navigator.vibrate?.(length);
  } catch (error) {
    // no buzz here
  }
};

// this finger no longer holds Show
const endShowPress = pointerId => {
  const press = showPresses[pointerId];
  if (!press) return;
  clearTimeout(press.timer);
  delete showPresses[pointerId];
  delete seatShowsNumbers[press.seat];
  $('seat' + press.seat)?.classList.remove('nums');
};

$('tbl').addEventListener('pointerdown', event => {
  const button = event.target.closest('[data-hold]');
  if (!button || button.disabled) return;
  event.preventDefault();
  const seat = +button.dataset.hold;
  if (seatShowsCards[seat]) {
    seatShowsCards[seat] = 0;
    return drawCardTable();
  }
  if (seatKeepsOpen[seat]) {
    seatShowsCards[seat] = 1; // the lock is on: one tap, no hold
    return drawCardTable();
  }
  const { pointerId } = event;
  endShowPress(pointerId);
  seatShowsNumbers[seat] = 1;
  $('seat' + seat).classList.add('nums');
  const timer = setTimeout(() => {
    buzz(60);
    endShowPress(pointerId);
    seatShowsCards[seat] = 1;
    drawCardTable();
  }, HOLD_TO_TURN);
  showPresses[pointerId] = { seat, timer };
});
const releaseShow = event => endShowPress(event.pointerId);
addEventListener('pointerup', releaseShow);
addEventListener('pointercancel', releaseShow);
$('tbl').addEventListener('contextmenu', event => event.preventDefault()); // a long press opens no menu

addEventListener('resize', redrawTable);
document.addEventListener('fullscreenchange', redrawTable);
