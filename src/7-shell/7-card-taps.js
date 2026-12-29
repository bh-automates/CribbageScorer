// What each tap does on the card table, and the Menu's buttons for how you play.

const redrawTable = () => {
  if (cardsOn()) drawCardTable();
  else if (tableOn()) drawRealCardsTable();
};

// ---- the Menu's buttons for how you play ----
// Some of them stand for a hidden switch: dc digital cards, dcv passing the phone, dcs counting yourselves. Its own
// onchange, in 6-taps.js, does the work
$('menu').addEventListener('click', event => {
  const button = event.target.closest('[data-area],[data-face],[data-mode],[data-seat],[data-cnt]');
  if (!button || button.disabled) return;
  const { area, face, mode, seat, cnt } = button.dataset;
  const flip = (id, isOn) => {
    const box = $(id);
    if (box.checked === isOn) return;
    box.checked = isOn;
    box.onchange({ target: box });
  };
  const saveAndDraw = () => {
    save();
    drawScreen();
  };
  if (area) {
    S[S.cards ? 'cin' : 'rin'] = area === 'in'; // digital and real cards each remember their own
    saveAndDraw();
  } else if (face) {
    S.cnight = face === 'night';
    saveAndDraw();
  } else if (mode) flip('dc', mode === 'dig');
  else if (seat) {
    if (S.cards) flip('dcv', seat === 'side');
    else {
      S.rside = seat === 'side';
      saveAndDraw();
    }
  } else flip('dcs', cnt === 'self');
  drawMenuChoices();
});
// these change what the Menu says too, once their own handlers are done
['fx', 'pc', 'sk'].forEach(id => $(id).addEventListener('change', () => setTimeout(drawMenuChoices, 0)));
$('menu').addEventListener('click', event => {
  if (event.target.closest('[data-shape],[data-theme]')) setTimeout(drawMenuChoices, 0);
});

// ---- the table's buttons ----
// data-cg="what:seat" says what a button does. The names here are those words
const tableTaps = {
  // real cards around the table: the same as the main screen's own buttons
  rundo: () => $('undo').click(),
  rnext: () => $('next').click(),
  rrules: () => $('rulesB').click(),
  race: () => $('raceB').click(),
  // the ⋯ menu, and the panel after a game
  menu: () => openMenu(),
  full: () => $('full').click(),
  undo: () => undoCardMove(),
  card: () => openScorecard(),
  again: () => playAgain(),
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
  chk: () => checkClaim(),
  mug: seat => checkClaim(seat),
  take: () => takeCount(),
  next: () => nextCardHand(),
  pad: seat => openClaimPad(seat)
};

const tapOnTable = event => {
  if (event.target.closest('[data-real]')) return; // score buttons for real cards: 6-taps.js has those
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
    if (what !== 'undo') redrawTable(); // Undo draws the table itself
  }
  if (tableTaps[what]) tableTaps[what](+seat);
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
// A press brings up the small numbers. Held on, the cards turn over and stay until Show is tapped again: after one second
// while the crib is filled, after three later on. The phone buzzes every second, and longer when they turn.
// Passing the phone (side by side), a player's cards turn back down when their move ends.
let showPress = null; // while Show is held down: the timer of the next second

const buzz = length => {
  try {
    navigator.vibrate?.(length);
  } catch (error) {
    // no buzz here
  }
};

$('tbl').addEventListener('pointerdown', event => {
  const button = event.target.closest('[data-hold]');
  if (!button || button.disabled) return;
  event.preventDefault();
  const seat = +button.dataset.hold;
  clearTimeout(showPress?.timer);
  if (seatShowsCards[seat]) {
    seatShowsCards[seat] = 0;
    return drawCardTable();
  }
  seatShowsNumbers = { [seat]: 1 };
  $('seat' + seat).classList.add('nums');
  const secondsNeeded = S.cg && S.cg.ph === 'crib' ? 1 : 3;
  const waitASecond = second =>
    setTimeout(() => {
      if (second < secondsNeeded) {
        buzz(20);
        showPress.timer = waitASecond(second + 1);
        return;
      }
      buzz(60);
      seatShowsCards[seat] = 1;
      seatShowsNumbers = {};
      showPress = null;
      drawCardTable();
    }, 1000);
  showPress = { timer: waitASecond(1) };
});
const releaseShow = () => {
  if (!showPress && !Object.keys(seatShowsNumbers).length) return;
  clearTimeout(showPress?.timer);
  showPress = null;
  seatShowsNumbers = {};
  document.querySelectorAll('.seat.nums').forEach(seat => seat.classList.remove('nums'));
};
addEventListener('pointerup', releaseShow);
addEventListener('pointercancel', releaseShow);
$('tbl').addEventListener('contextmenu', event => event.preventDefault()); // a long press opens no menu

addEventListener('resize', redrawTable);
document.addEventListener('fullscreenchange', redrawTable);

// ---- the pad for a player's own count ----
let claimDigits = '';

// it is turned to face the player
const openClaimPad = seat => {
  claimDigits = '';
  $('cgPadT').textContent = `${playerName(seat)}: your count`;
  $('cgPadN').textContent = '0';
  $('cgPad').style.transform = `rotate(${seatRotation[seat]}deg)`;
  $('cgPad').showModal();
};
// The count is said out loud to everyone, and the app keeps its own back until someone taps "Check it". With muggins off
// there is nothing to wait for, so it is checked at once
const enterClaim = () => {
  const table = S.cg;
  $('cgPad').close();
  if (!table || table.ph !== 'count') return;
  rememberForUndo();
  table.chk = { x: +claimDigits || 0 };
  table.msg = `${shortName(whoCounts())} says ${table.chk.x}.`;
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
  const key = event.target.closest('[data-k]')?.dataset.k;
  if (!key) return;
  if (key === 'ok') return enterClaim();
  claimDigits = key === 'b' ? claimDigits.slice(0, -1) : (claimDigits + key).slice(0, 2);
  if (+claimDigits > 29) claimDigits = '29'; // no hand scores more
  $('cgPadN').textContent = claimDigits || '0';
});
