// The card table: each seat with its cards and buttons, the play panel, and the ⋯ menu. Digital cards.
// S.cg is the table. 4-model/card-rules.js says what its short names mean. A button's data-cg says what a tap on it
// does: 7-shell/7-card-taps.js reads it.

const cardName = card => `${RANKS[cardRank(card)]} of ${SUIT_NAMES[cardSuit(card)]}`;
// a count has been claimed and the app has not shown its own yet, so the others can agree or call muggins
const claimIsOpen = table => table.chk && !table.chk.open;
const mugginsOn = () => S.cmug !== false;

// ---- a seat ----
// Each of these is given the same facts: `view`, made once in drawCardTable. table, now (the game), isOver, counter
// (the seat that counts, or -1), count (the hand being counted, or null) and countIsShown.

// the cards in front of a seat: face down in play, face up for the count with the starter beside them
const seatCards = (seat, isCrib, { table }) => {
  const faceUp = table.ph === 'count' || table.ph === 'done';
  const time = Date.now();
  const cards = isCrib
    ? sortCards([...table.crib])
    : faceUp
      ? sortCards([...table.keep[seat]])
      : table.hands[seat];
  const buttons = cards.map(card => {
    const key = seat + ':' + card;
    const classes =
      'cd' +
      (faceUp ? ' up' : '') +
      (peekingUntil[key] > time ? ' pk' : '') +
      (table.sel[seat].includes(card) ? ' sel' : '');
    const cornerWords = table.ph === 'crib' ? cardText(card) : RANKS[cardRank(card)];
    return (
      `<button class="${classes}" data-card="${key}" aria-label="${faceUp ? cardName(card) : 'Face-down card'}">` +
      `${cardFace(card)}<i class="ck">${cornerWords}</i></button>`
    );
  });
  const starter =
    faceUp && table.st >= 0
      ? `<button class="cd up st" tabindex="-1" aria-label="Starter: ${cardName(table.st)}">${cardFace(table.st)}</button>`
      : '';
  return buttons.join('') + starter;
};

// the few words beside a seat's name
const seatWords = (seat, isCrib, mustWait, { table, isOver, counter }) => {
  if (isOver) return '';
  if (mustWait) return 'wait';
  if (table.ph === 'crib') return table.sent[seat] ? 'crib filled' : `double tap to pick ${cribCardsEach()}`;
  if (table.ph === 'play') return table.turn === seat ? 'your turn' : '';
  if (table.ph === 'count' && seat === counter) return isCrib ? 'your crib' : 'your count';
  return isCrib ? 'crib' : '';
};

// Around the table the middle is upside down or sideways for most players, so each seat carries the shared cards in
// its own header: the count and the last three cards in play, or the hand being counted. '': nothing to carry
const seatSharedCards = (seat, { table, isOver, counter, count }) => {
  if (S.cside || isOver) return '';
  if (table.ph === 'play') {
    const lastCards = table.seq.slice(-3).reverse();
    const cards = lastCards.map(
      (played, index) => `<span class="${index || table.rs ? 'old' : ''}">${smallCard(played.c)}</span>`
    );
    return `<span class="hi"><span class="hn">${table.rs ? 0 : table.cnt}</span>${cards.join('')}${starterBadge(table.st)}</span>`;
  }
  if (table.ph === 'count' && seat !== counter) {
    const claimed = claimIsOpen(table);
    const whose = claimed ? '' : `<small>${safeText(seatName(counter))}${count.cr ? ' crib' : ''}</small>`;
    const muggins =
      mugginsOn() && sideOf(seat) !== sideOf(counter)
        ? `<button class="hm" data-cg="mug:${seat}">Muggins</button>`
        : '';
    const claim = claimed ? `<b class="eq">= ${table.chk.x}?</b>${muggins}` : '';
    const cards = count.cs.map(card => smallCard(card)).join('');
    return `<span class="hi">${whose}${cards}${smallCard(table.st, 1)}${claim}</span>`;
  }
  return '';
};

// the seat's buttons: what this player can do now, with Show or Hide before it while the cards are face down
const seatButtons = (seat, mustWait, short, { table, isOver, counter, count, countIsShown }) => {
  if (isOver) return '';
  const { ph: stage, chk: claim } = table;
  let button = '';
  if (stage === 'crib' && !table.sent[seat]) {
    const picked = table.sel[seat].length;
    const words = short.crib ? 'Crib' : 'To the crib';
    button = `<button class="big" data-cg="send:${seat}"${picked === cribCardsEach() ? '' : ' disabled'}>${words} ${picked}/${cribCardsEach()}</button>`;
  } else if (stage === 'play' && table.turn === seat) {
    button = `<button class="big" data-cg="go:${seat}"${table.rs || canPlayACard(seat) ? ' disabled' : ''}>Say “Go”</button>`;
  } else if (
    stage === 'count' &&
    sideOf(seat) !== sideOf(counter) &&
    S.cside &&
    mugginsOn() &&
    claimIsOpen(table)
  ) {
    button = `<button class="big" data-cg="mug:${seat}">Muggins</button>`;
  } else if (stage === 'count' && seat === counter) {
    if (countIsShown) {
      const points = pointsToTake(count.n);
      button = `<button class="big" data-cg="take">${points ? 'Take ' + points : 'No points'}</button>`;
    } else {
      const words = short.count
        ? claim
          ? 'Change'
          : 'My count'
        : claim
          ? 'Change my count'
          : 'Enter my count';
      button = `<button class="big" data-cg="pad:${seat}">${words}</button>`;
    }
  }
  if (stage !== 'crib' && stage !== 'play' && stage !== 'cut') return button;
  const showing = seatShowsCards[seat];
  const label = showing
    ? 'Hide my cards'
    : 'Show my cards: press for small numbers, keep holding to turn them over';
  return `<button class="o" data-hold="${seat}"${mustWait ? ' disabled' : ''} aria-label="${label}">${showing ? 'Hide' : 'Show'}</button>${button}`;
};

const seatMarkup = ({ seat, css, asColumn, asBar }, view) => {
  const { table, now, isOver, counter } = view;
  const mustWait = !isOver && seatMustWait(seat);
  if (mustWait && seatShowsCards[seat]) seatShowsCards[seat] = 0;
  const isDealer = table && seat === now.dealer;

  let cards = '';
  let words = '';
  let shared = '';
  let buttons = '';
  let isTurn = false;
  if (table) {
    const stage = table.ph;
    // once every hand is counted, the dealer's seat shows the crib instead
    const isCrib = (stage === 'count' || stage === 'done') && table.ci >= table.n && seat === now.dealer;
    if (!isOver && !mustWait) {
      if (stage === 'crib') isTurn = !table.sent[seat];
      else if (stage === 'play') isTurn = table.turn === seat;
      else isTurn = stage === 'count' && seat === counter;
    }
    cards = seatCards(seat, isCrib, view);
    shared = seatSharedCards(seat, view);
    words = shared ? '' : seatWords(seat, isCrib, mustWait, view);
    buttons = seatButtons(seat, mustWait, { crib: asBar || asColumn || S.n === 4, count: asBar }, view);
  } else if (!isOver) cards = `<button class="dealme" data-cg="deal:${seat}">I deal first</button>`;

  // someone has to act, so the seats that do not are dimmed
  const someoneToAct =
    !isOver && table && (table.ph === 'play' || (table.ph === 'crib' && !table.sent.every(Boolean)));
  const classes =
    'seat' +
    (isTurn ? ' turn' : someoneToAct ? ' idle' : '') +
    (seatShowsCards[seat] ? ' all' : '') +
    (seatShowsNumbers[seat] ? ' nums' : '') +
    (asBar ? ' hbar' : '') +
    (asColumn && S.n > 2 ? ' nar' : '') +
    (S.n === 4 ? ' n4' : '') +
    (table && table.ph !== 'crib' ? ' rk' : '') +
    (asColumn ? ' col' : '') +
    (mustWait ? ' lock' : '');
  const buttonBox = `<div class="sa">${buttons}</div>`;
  return (
    `<div class="${classes}" id="seat${seat}" style="${css}">` +
    `<div class="sh"><b>${safeText(playerName(seat))}</b>${isDealer ? CARDS_ICON : ''}<small>${words}</small>${shared}` +
    `${asBar ? buttonBox : ''}<strong id="ss${seat}">${now.score[sideOf(seat)]}</strong></div>` +
    `<div class="sb"><div class="cds">${cards}</div>${asBar ? '' : buttonBox}</div></div>`
  );
};

// ---- the play panel: what everyone shares ----
const panelWords = (title, words) => `<div><h3>${title}</h3><p>${words}</p></div>`;
const panelButton = (does, words) => `<button class="go" data-cg="${does}">${words}</button>`;

const playPile = table => {
  const lastCards = table.seq.slice(-4).reverse();
  const pile = lastCards.length
    ? lastCards
        .map((played, index) => cardFaceUp(played.c, index || table.rs ? 'dim' : '', index ? 28 : 46))
        .join('')
    : '<span class="cd" style="--cw:46px;opacity:.25"></span>';
  return (
    `<div><div class="clab">Count</div><div class="cnt">${table.rs ? 0 : table.cnt}</div></div>` +
    `<div><div class="clab">${table.rs && lastCards.length ? 'Last pile' : 'Just played'}</div><div class="pile">${pile}</div></div>` +
    `<div class="stc"><small>Starter</small>${starterBadge(table.st)}</div>`
  );
};

// the hand being counted. Three things in turn: count it, the claim for the others to check, then what the app found.
// With "App counts for you" it goes straight to the last
const countPanel = ({ table, counter, count, countIsShown }) => {
  const claim = table.chk;
  let found;
  if (countIsShown) {
    const ways = count.t.map(([points, what]) => `<li><b>${points}</b> ${safeText(what)}</li>`).join('');
    const said = claim && claim.x !== count.n ? ` (you said ${claim.x})` : '';
    found = `<ul class="cgl">${ways || '<li>No fifteens, pairs or runs</li>'}<li class="tot">Total ${count.n}${said}</li></ul>`;
  } else if (claim) {
    const ask = !mugginsOn()
      ? 'Agree? Check it.'
      : S.n === 4
        ? 'Other team: check it, or call muggins by your name.'
        : 'Agree? Check it, or call muggins by your name.';
    found = `<p class="cl">${safeText(seatName(counter))} says <b>${claim.x}</b></p><p>${ask}</p>`;
  } else found = '<p>Count it out loud, then enter your total.</p>';
  return (
    `<div><h3>${safeText(possessiveName(counter))} ${count.cr ? 'crib' : 'hand'}</h3>${found}</div>` +
    (claimIsOpen(table) ? `<div class="mg">${panelButton('chk', 'Check it')}</div>` : '')
  );
};

const playPanel = view => {
  const { table, now, isOver } = view;
  if (isOver) {
    const winner = now.won === 2 && pacerOn() ? pacerName() + ' wins' : sideOrTeamName(now.won) + ' wins!';
    return (
      `<div><h3>${safeText(winner)}</h3></div>` +
      panelButton('card', 'Scorecard') +
      panelButton('again', 'Play again')
    );
  }
  if (!table) return panelWords('Who deals first?', 'Lowest cut deals. Tap “I deal first” by your name.');
  if (table.ph === 'crib')
    return panelWords('Fill the crib', `It is ${safeText(possessiveName(now.dealer))} crib.`);
  if (table.ph === 'cut')
    return (
      panelWords('Cut the deck', 'Tap the deck to turn the starter.') +
      `<div><div class="clab">Deck</div><button class="cd" style="--cw:46px" data-cg="cut" aria-label="Turn the starter"></button></div>`
    );
  if (table.ph === 'play') return playPile(table);
  if (table.ph === 'count') return countPanel(view);
  if (now.out === 1)
    return (
      panelWords(
        'Counted out',
        `${safeText(sideOrTeamName(now.champ))} won at 121. See who had the higher total.`
      ) + panelButton('next', 'Final totals')
    );
  return (
    panelWords('Hand finished', `${safeText(playerName((now.dealer + 1) % S.n))} deals next.`) +
    panelButton('next', 'Deal next hand')
  );
};

// the line under it: what just happened, and a hint
const panelMessage = ({ table, now, isOver }) => {
  if (isOver) return '';
  const message = table
    ? table.msg
    : S.cside
      ? 'Digital cards: pass the phone on your turn.'
      : 'Digital cards: the phone lies flat between you.';
  let hint = '';
  if (now.out === 1) hint = `<em>Counting out: ${safeText(sideOrTeamName(now.champ))} won at 121.</em>`;
  else if (table && (table.ph === 'crib' || table.ph === 'play'))
    hint = `<em>Double tap a card to ${table.ph === 'crib' ? 'pick it for the crib' : 'play it'}.</em>`;
  return safeText(message) + hint;
};

// ---- the ⋯ menu in the corner of the board, for digital and real cards ----
const fullScreenChoice = () => {
  const isFull = document.fullscreenElement;
  return (
    `<button data-cg="full"${document.fullscreenEnabled ? '' : ' hidden'}>` +
    `${isFull ? FULL_SCREEN_ICONS.exit : FULL_SCREEN_ICONS.full}${isFull ? 'Leave full screen' : 'Full screen'}</button>`
  );
};
let toolsOpen = false;
// firstChoices: the buttons above Scorecard and Menu, which are always there
const drawToolsMenu = firstChoices => {
  const choices = [
    ...firstChoices,
    `<button data-cg="card">${SCORECARD_ICON}Scorecard</button>`,
    `<button data-cg="menu">${$('open').querySelector('svg').outerHTML}Menu</button>`
  ];
  $('cgTools').innerHTML =
    `<button class="tg" data-cg="tools" aria-label="Game tools" aria-expanded="${toolsOpen}">${MORE_ICON}</button>` +
    (toolsOpen ? `<div class="tp">${choices.join('')}</div>` : '');
  $('cgTools').style.cssText = `left:${boardPlace[0] + 3}px;top:${boardPlace[1] + 3}px`;
};

// ---- the whole table ----
// side by side on a tall screen: how many more pixels the fullest seat needs, for its cards, buttons and header
const missingSeatHeight = () => {
  let missing = 0;
  document.querySelectorAll('.seat.col').forEach(seat => {
    const body = seat.querySelector('.sb');
    const cards = [...seat.querySelectorAll('.cd')];
    if (!cards.length) return;
    const cardsTop = Math.min(...cards.map(card => card.offsetTop));
    const cardsBottom = Math.max(...cards.map(card => card.offsetTop + card.offsetHeight));
    missing = Math.max(
      missing,
      cardsBottom - (body.offsetTop + body.clientHeight),
      body.offsetTop + 38 - cardsTop,
      seat.scrollHeight - seat.clientHeight
    );
  });
  return missing;
};

let redrawingTaller = false; // true while the table is drawn a second time, so it is not measured again

const drawCardTable = () => {
  const table = S.cg;
  const now = gameNow();
  const isCounting = table && table.ph === 'count';
  const count = isCounting ? handBeingCounted() : null;
  const countIsShown = count && (!S.cself || (table.chk && table.chk.open));
  const view = {
    table,
    now,
    isOver: now.won >= 0,
    counter: isCounting ? whoCounts() : -1,
    count,
    countIsShown
  };
  $('tbl').innerHTML = seatLayout()
    .map(place => seatMarkup(place, view))
    .join('');

  // a seat that is too short gets the height it needs, and the table is drawn once more
  if (S.cside && !redrawingTaller) {
    const missing = missingSeatHeight();
    if (missing > 0) {
      extraSeatHeight += Math.ceil(missing) + 4;
      redrawingTaller = true;
      drawCardTable();
      redrawingTaller = false;
      return;
    }
  }

  $('cgMid').innerHTML =
    `<div class="cm">${playPanel(view)}</div><div class="cmf"><span>${panelMessage(view)}</span></div>`;
  const undoButton = `<button data-cg="undo"${cardUndoList.length ? '' : ' disabled'}>${UNDO_ICON}Undo</button>`;
  drawToolsMenu([undoButton, fullScreenChoice()]);
  fitPlayPanel();
};

// Turn the card table on or off to match the settings. drawScreen starts with this, because the board's place follows
// from it. With real cards the seats and the panel are filled in at the end of drawScreen
const showCardTable = () => {
  const isOn = tableOn();
  const digital = cardsOn();
  document.body.classList.toggle('cards', isOn);
  document.body.classList.toggle('ncards', digital && !!S.cnight);
  $('tbl').hidden = $('cgMid').hidden = $('cgTools').hidden = !isOn;
  if (!isOn) $('cgPan').hidden = true;
  $('cgMid').classList.toggle('real', isOn && !digital);
  if (!isOn) {
    const board = $('board');
    if (board.style.cssText) board.style.cssText = '';
    return;
  }
  if (!digital) {
    seatLayout();
    return;
  }
  // a table left from another number of players, or from a game that was started again, is cleared away
  if (S.cg && (S.cg.n !== S.n || !S.log.length)) {
    S.cg = null;
    cardUndoList = [];
    save();
  }
  if (!S.cg && S.log.length && gameNow().won < 0) dealHand();
  drawCardTable();
};
