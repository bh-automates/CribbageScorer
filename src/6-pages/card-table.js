// The card table: each seat with its cards and buttons, the play panel, and the ⋯ menu. Digital cards.
// S.cg is the table. 4-model/card-rules.js says what its short names mean. A button's data-cg says what a tap on it
// does: 7-shell/7-card-taps.js reads it.

const cardName = card => `${RANKS[cardRank(card)]} of ${SUIT_NAMES[cardSuit(card)]}`;
const mugginsOn = () => S.cmug !== false;

// ---- a seat ----
// Each of these is given the same facts: `view`, made once in drawCardTable. table, now (the game), isOver, counter
// (the seat that counts, or -1), count (the hand being counted, or null) and countIsShown.

// the cards in front of a seat: face down in play, face up for the count with the starter beside them
const seatCards = (seat, isCrib, { table }) => {
  const faceUp = table.ph === 'count' || table.ph === 'done';
  const time = Date.now();
  const cards = inReadingOrder(
    isCrib ? table.crib : faceUp ? table.keep[seat] : table.hands[seat],
    faceUp ? table.st : -1
  );
  const buttons = cards.map(card => {
    if (faceUp && card === table.st)
      return `<button class="cd up st" tabindex="-1" aria-label="Starter: ${cardName(card)}">${cardFace(card)}</button>`;
    const key = seat + ':' + card;
    const classes =
      'cd' +
      (faceUp ? ' up' : '') +
      (peekingUntil[key] > time ? ' pk' : '') +
      (table.sel[seat].includes(card) ? ' sel' : '');
    const cornerWords = cardText(card); // the rank and the suit
    return (
      `<button class="${classes}" data-card="${key}" aria-label="${faceUp ? cardName(card) : 'Face-down card'}">` +
      `${cardFace(card)}<i class="ck">${cornerWords}</i></button>`
    );
  });
  return buttons.join('');
};

// the few words beside a seat's name, side by side. Around the table headerWords says more
const seatWords = (seat, isCrib, mustWait, { table, isOver, counter }) => {
  if (isOver) return '';
  if (mustWait) return 'wait';
  if (table.ph === 'crib') return table.sent[seat] ? 'crib filled' : `double tap to pick ${cribCardsEach()}`;
  if (table.ph === 'play') return table.turn === seat ? 'your turn' : '';
  if (table.ph === 'count' && seat === counter) return isCrib ? 'your crib' : 'your count';
  return isCrib ? 'crib' : '';
};

// The seat's buttons. Everything this player can do is here, in every seating: within reach, and it says whose move it is
const seatButtons = (seat, mustWait, short, view) => {
  const { table, isOver } = view;
  const own = ownButtons(seat, view);
  if (isOver || !table) return own.join('');
  const { ph: stage } = table;
  if (stage === 'crib' && !table.sent[seat]) {
    const picked = table.sel[seat].length;
    const words = short ? 'Crib' : 'To the crib';
    const ready = picked === cribCardsEach();
    own.push(
      `<button class="big${ready ? ' lit' : ''}" data-cg="send:${seat}"${ready ? '' : ' disabled'}>${words} ${picked}/${cribCardsEach()}</button>`
    );
  }
  if (stage !== 'crib' && stage !== 'play' && stage !== 'cut') return own.join('');
  const showing = seatShowsCards[seat];
  // With the lock on, this player's cards open on one tap, without the hold. They still turn down when the move is made
  const kept = !!seatKeepsOpen[seat];
  let words = 'Show';
  let label = 'Show my cards: press for small numbers, keep holding to turn them over';
  if (showing) {
    words = 'Hide';
    label = 'Hide my cards';
  } else if (kept) {
    words = 'Open';
    label = 'Open my cards';
  }
  const waits = mustWait ? ' disabled' : '';
  const showButton = `<button class="o${kept && !showing ? ' open1' : ''}" data-hold="${seat}"${waits} aria-label="${label}">${words}</button>`;
  // the lock stands beside Hide once the cards are open, and stays there while it is on
  const lock =
    showing || kept
      ? `<button class="o lk" data-cg="keep:${seat}" aria-pressed="${kept}"${waits} aria-label="Open my cards on one tap, for this game">${kept ? LOCK_ICONS.shut : LOCK_ICONS.open}</button>`
      : '';
  return (lock ? `<span class="hk">${showButton}${lock}</span>` : showButton) + own.join('');
};

// What this seat has just scored, beside its score: the points, and under them what they are for. It goes away by itself
const SCORED_STAYS = 3500;
let scoredUntil = 0;
const scoredPill = (seat, { table }) => {
  if (Date.now() > scoredUntil) return '';
  const mine = (table.got || []).filter(({ p }) => p === seat);
  if (!mine.length) return '';
  const points = mine.reduce((sum, { n }) => sum + n, 0);
  return `<span class="got">${points < 0 ? '−' : '+'}${Math.abs(points)}<small>${safeText(mine.map(({ w }) => w).join(' and '))}</small></span>`;
};
// the news along this player's edge
const newsLine = (seat, view) => {
  const [happened, scored] = newsFor(seat, view);
  return `<div class="nws"><span>${happened}</span>${scored ? `<span>${scored}</span>` : ''}</div>`;
};

const seatMarkup = ({ seat, css, asColumn, asBar, isWide }, view) => {
  const { table, now, isOver, counter } = view;
  const mustWait = !isOver && seatMustWait(seat);
  if (mustWait && seatShowsCards[seat]) seatShowsCards[seat] = 0;
  const isDealer = table && seat === now.dealer;
  const around = aroundTheTable();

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
    if (!around) words = seatWords(seat, isCrib, mustWait, view);
  } else if (dealerCut) cards = cardFaceUp(dealerCut.cards[seat], dealerCut.seat === seat ? 'low' : '');
  else if (!isOver && choosingDealer && !around)
    cards = `<button class="dealme" data-cg="deal:${seat}">I deal first</button>`;
  buttons = seatButtons(seat, mustWait, asBar || asColumn || S.n === 4, view);
  const scored = table ? scoredPill(seat, view) : '';
  if (around) {
    const small = headerCards(seat, view);
    // with cards beside the name as well, what was just scored takes the place of the words while it shows
    shared =
      (scored && small ? '' : `<span class="hw"><span>${headerWords(seat, view)}</span></span>`) + small;
  }

  // The cards this player can tap now have an amber edge. All of them, so it does not tell which ones would pass 31
  const picksACard =
    isTurn &&
    ((table.ph === 'crib' && table.sel[seat].length < cribCardsEach()) ||
      (table.ph === 'play' && !mustSayGo(seat)));

  // someone has to act, so the seats that do not are dimmed
  const someoneToAct =
    !isOver && table && (table.ph === 'play' || (table.ph === 'crib' && !table.sent.every(Boolean)));
  const classes =
    'seat' +
    (isTurn ? ' turn' : someoneToAct ? ' idle' : '') +
    (picksACard ? ' pick' : '') +
    (seatShowsCards[seat] ? ' all' : '') +
    (seatShowsNumbers[seat] ? ' nums' : '') +
    (asBar ? ' hbar' : '') +
    (isWide ? ' long' : '') +
    (asColumn && S.n > 2 ? ' nar' : '') +
    (S.n === 4 ? ' n4' : '') +
    (table && table.ph !== 'crib' ? ' rk' : '') +
    (asColumn ? ' col' : '') +
    (mustWait ? ' lock' : '');
  const buttonBox = `<div class="sa">${buttons}</div>`;
  return (
    `<div class="${classes}" id="seat${seat}" style="${css}">` +
    (newsOn() && table && !isOver ? newsLine(seat, view) : '') +
    `<div class="sh"><b>${safeText(playerName(seat))}</b>${isDealer ? CARDS_ICON : ''}<small>${words}</small>${shared}` +
    `${asBar ? buttonBox : ''}${scored}<strong id="ss${seat}">${now.score[sideOf(seat)]}</strong></div>` +
    `<div class="sb"><div class="cds">${cards}</div>${asBar ? '' : buttonBox}</div></div>`
  );
};

// ---- the play panel: what everyone shares ----
// Words and cards first, then the line about what just happened, and the buttons under them: 2-board-panels-…css has
// the order. The button for the next step is amber, and nothing else on the table is
// the five parts of a hand as a row of steps, with the name of this one
const phaseSteps = table => {
  const now = phaseNow(table);
  const steps = Object.keys(PHASES).map(name => `<i${name === now ? ' class="here"' : ''}></i>`);
  const game = gameNow();
  const words = game.out === 1 ? `Counting out: ${wonAt121(game)}` : PHASES[now];
  return `<div class="phase"><span>${steps.join('')}</span>${words}</div>`;
};
const panelWords = (title, words) => `<div><h3>${title}</h3><p>${words}</p></div>`;
const panelButton = (does, words) => `<button class="go" data-cg="${does}">${words}</button>`;

const playPile = table => {
  const lastCards = table.seq.slice(showsStarter(table) ? -2 : -4).reverse();
  const pile = lastCards.length
    ? lastCards
        .map((played, index) => cardFaceUp(played.c, index || table.rs ? 'dim' : '', index ? 28 : 46))
        .join('')
    : '<span class="slot"></span>';
  // it takes no part in this, so it lies apart, under its own name
  const starter = showsStarter(table)
    ? `<div class="aside"><div class="clab">Starter</div>${cardFaceUp(table.st, 'st', 38)}</div>`
    : '';
  return (
    `<div><div class="clab">Count</div><div class="cnt">${table.rs ? 0 : table.cnt}</div><div class="clab">of 31</div></div>` +
    `<div><div class="clab">${table.rs && lastCards.length ? 'Last pile' : lastCards.length ? 'Just played' : 'First card'}</div><div class="pile">${pile}</div></div>` +
    starter
  );
};

// the cards of a hand with the starter, in the order they are read
const countingCards = (cards, width) =>
  inReadingOrder(cards, S.cg.st)
    .map(card => cardFaceUp(card, card === S.cg.st ? 'st' : '', width))
    .join('');

// the hand being counted. Three things in turn: count it, the claim for the others to agree with, then what the app
// found. With "App counts for you" it goes straight to the last. The buttons are by the players
const countPanel = ({ table, counter, count, countIsShown }) => {
  const claim = table.chk;
  const title = `<h3>${safeText(possessiveName(counter))} ${count.cr ? 'crib' : 'hand'}`;
  if (countIsShown) {
    const ways = count.t.map(([points, what]) => `<li><b>${points}</b> ${safeText(what)}</li>`).join('');
    return `<div>${title}: ${count.n}</h3>${claim ? `<p>${verdict(claim, count.n)}</p>` : ''}<ul class="cgl">${ways || '<li>No fifteens, pairs or runs</li>'}</ul></div>`;
  }
  const hand = `<div class="pile">${countingCards(count.cs, 32)}</div>${claim?.how ? `<p class="how">${safeText(claim.how)}</p>` : ''}`;
  if (!claim) return `<div>${title}</h3>${hand}</div>`;
  return `<div><p class="cl">${safeText(seatName(counter))} says <b>${claim.x}</b></p>${hand}</div>`;
};

const playPanel = view => {
  const { table, now, isOver } = view;
  // only until the pegs have arrived: then ending.js draws the trophy
  if (isOver) return `<div><h3>${winnerWords(now)}</h3></div>`;
  if (!table) {
    if (dealerCut)
      return (
        panelWords(
          `${safeText(seatName(dealerCut.seat))} deals first`,
          `${cardText(dealerCut.cards[dealerCut.seat])} is the lowest card.`
        ) + panelButton(`deal:${dealerCut.seat}`, 'Deal')
      );
    if (choosingDealer)
      return (
        panelWords('Who deals first?', 'Tap “I deal first” by a name.') +
        `<button class="go line" data-cg="cutdeal">Cut instead</button>`
      );
    return (
      `<div><h3>Who deals first?</h3></div>` +
      `<div class="mg">${panelButton('cutdeal', 'Cut for dealer')}<button class="go line" data-cg="choose">Choose dealer</button></div>`
    );
  }
  if (table.ph === 'crib') return `<div><h3>It is ${safeText(possessiveName(now.dealer))} crib</h3></div>`;
  if (table.ph === 'cut')
    return (
      panelWords('Tap the deck', 'It turns the starter.') +
      `<div><button class="cd" style="--cw:46px" data-cg="cut" aria-label="Turn the starter"></button></div>`
    );
  if (table.ph === 'play') {
    return `<div class="row${showsStarter(table) ? ' flat' : ''}">${playPile(table)}</div>`;
  }
  if (table.ph === 'count') return countPanel(view);
  if (now.out === 1) return `<div><h3>Counted out</h3></div>`;
  return `<div><h3>Hand finished</h3></div>`;
};

// what to do next, and who does it, in amber under the rest. The button for it is in that player's own seat
const nextStepHint = ({ table, now, counter, count, countIsShown }) => {
  const { ph: stage, chk: claim, turn } = table;
  const hint = words => `<em>${words}</em>`;
  if (stage === 'crib') return hint('Double tap a card to pick it for the crib.');
  if (stage === 'cut') return hint(`${safeText(seatName((now.dealer + 1) % table.n))} cuts the deck.`);
  if (stage === 'play') {
    if (turn < 0) return '';
    const how = table.seq.length ? 'play a card' : 'double tap a card to play it';
    return hint(`${safeText(seatName(turn))}: ${mustSayGo(turn) ? 'say “Go”' : how}`);
  }
  if (stage === 'count') {
    if (countIsShown)
      return hint(claim?.paid ? nextCountWords() : `${safeText(seatName(counter))} takes ${count.n}`);
    if (claim)
      return hint(
        muggingLeft()
          ? `Agree, or call muggins.<br>Checks itself in <span class="tick">${muggingLeft()}</span>`
          : 'Agree, or call muggins'
      );
    // the little calculator opens the count pad too
    return `<button class="ask" data-cg="pad:${counter}">Counting: ${safeText(seatName(counter))}${COUNT_PAD_ICON}</button>`;
  }
  return hint(`${safeText(playerName((now.dealer + 1) % S.n))} deals next`);
};

// someone won, and the last hand of the game has been counted. Side by side the one button for that is in the middle
const allCountedOut = ({ table, now, countIsShown }) =>
  now.out === 1 && table?.ci >= table?.n && (table.ph === 'done' || !!(countIsShown && table.chk?.paid));
const finalTotalsButton = view =>
  allCountedOut(view) ? panelButton(view.table.ph === 'done' ? 'next' : 'take', 'Final totals') : '';

// the line under it: what just happened, and what to do next
const panelMessage = view => {
  const { table, now, isOver, countIsShown } = view;
  if (isOver) return '';
  if (allCountedOut(view)) return ''; // the line on top says who won, and the button what is next
  if (!table) return dealerCut || choosingDealer ? '' : 'Lowest card deals.';
  const hint = nextStepHint(view);
  // while a claim is open the panel has said the rest, and at the cut there is nothing more to say
  if (table.ph === 'cut' || (table.ph === 'count' && table.chk && !countIsShown)) return hint;
  if (table.ph === 'play' && !table.seq.length)
    return `${table.got?.length ? safeText(table.msg) + ' ' : ''}Take turns, adding up each card played.${hint}`;
  return safeText(table.msg) + hint;
};

// ---- the ⋯ menu in the corner of the board, for digital and real cards ----
const fullScreenChoice = () => {
  const isFull = document.fullscreenElement;
  return (
    `<button data-cg="full"${document.fullscreenEnabled ? '' : ' hidden'}>` +
    `${isFull ? FULL_SCREEN_ICONS.exit : FULL_SCREEN_ICONS.full}${isFull ? 'Leave full screen' : 'Full screen'}</button>`
  );
};
const raceViewChoice = () =>
  `<button data-cg="race">${$('raceB').querySelector('svg').outerHTML}${$('race').hidden ? 'Race view' : 'Board view'}</button>`;
let toolsOpen = false;
// The same list on every screen, for digital and for real cards. firstChoices: the buttons above Scorecard, Quick set-up
// and Menu, which are always there. corner: where the ⋯ stands, [left, top]: the corner of the board on the card table
const drawToolsMenu = (firstChoices, corner = [boardPlace[0] + 3, boardPlace[1] + 3]) => {
  const choices = [
    ...firstChoices,
    `<button data-cg="card">${SCORECARD_ICON}Scorecard</button>`,
    `<button data-cg="quick">${QUICK_ICON}Quick set-up</button>`,
    `<button data-cg="menu">${$('open').querySelector('svg').outerHTML}Menu</button>`
  ];
  $('cgTools').innerHTML =
    `<button class="tg" data-cg="tools" aria-label="Game tools" aria-expanded="${toolsOpen}">${MORE_ICON}</button>` +
    (toolsOpen ? `<div class="tp">${choices.join('')}</div>` : '');
  $('cgTools').style.cssText = `left:${corner[0]}px;top:${corner[1]}px`;
};
// On the main screen, with real cards side by side, the ⋯ stands at the start of the header. A phone held sideways has
// no header: there it is on the corner of the board, as on the card table
const drawMainScreenTools = () => {
  const header = $('hd');
  const box = (header.offsetParent ? header : $('board')).getBoundingClientRect();
  const corner = header.offsetParent
    ? [Math.round(box.left) + 10, Math.round(box.top + (box.height - 30) / 2) + 1]
    : [Math.round(box.left) + 3, Math.round(box.top) + 3];
  drawToolsMenu([fullScreenChoice(), raceViewChoice()], corner);
};

// ---- the whole table ----
// News that is too long for its line is set a little smaller. The words beside a name first wrap onto a second line
const fitNews = () => {
  // a long name in a narrow seat gets smaller before it is cut off
  document.querySelectorAll('.seat.col .sh>b,.seat.hbar .sh>b').forEach(name => {
    const words = document.createRange();
    words.selectNodeContents(name);
    // both as fractions of a pixel: a name that fits exactly must not count as too long
    const widthOf = thing => thing.getBoundingClientRect().width;
    const { paddingLeft, paddingRight } = getComputedStyle(name);
    const padding = parseFloat(paddingLeft) + parseFloat(paddingRight);
    const tooLong = () =>
      name.scrollWidth > name.clientWidth || widthOf(words) > widthOf(name) - padding + 0.05;
    for (let size = 16; size >= 11 && tooLong(); size -= 0.5) name.style.fontSize = size + 'px';
  });
  document.querySelectorAll('.nws>span').forEach(line => {
    const room = line.parentNode.clientWidth - 18;
    line.style.fontSize = line.scrollWidth > room ? `${Math.max(9, (15 * room) / line.scrollWidth)}px` : '';
  });
  // a header with a hand beside the name can be fuller than it is long: its small cards get narrower
  document.querySelectorAll('.sh').forEach(header => {
    const name = header.querySelector('b');
    const isFull = header.scrollWidth > header.clientWidth || name.scrollWidth > name.clientWidth;
    header.classList.toggle('tight', isFull && !!header.querySelector('.mc'));
  });
  document.querySelectorAll('.hw>span').forEach(words => {
    const box = words.parentNode;
    if (words.offsetWidth <= box.clientWidth) return;
    box.classList.add('wraps');
    const tooLarge = () => words.offsetHeight > 36 || words.scrollWidth > box.clientWidth;
    for (let size = 16; size >= 9 && (size === 16 || tooLarge()); size -= 0.5)
      words.style.fontSize = size + 'px';
  });
};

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
  const places = seatLayout();
  $('tbl').className = 'for' + S.n;
  if (!endingIsShown()) $('tbl').innerHTML = places.map(place => seatMarkup(place, view)).join('');

  const undoButton = `<button data-cg="undo"${cardUndoList.length ? '' : ' disabled'}>${UNDO_ICON}Undo</button>`;
  const starterButton =
    table && table.ph === 'play' && table.seq.length
      ? `<button data-cg="starter">${CARDS_ICON}${starterCalledBack ? 'Put the starter away' : 'See the starter'}</button>`
      : '';
  drawToolsMenu([undoButton, starterButton, fullScreenChoice()]);
  if (endingIsShown()) return drawEnding(places, now);
  fitNews();
  if (aroundTheTable()) return drawMiddle(view);
  $('cgMid').classList.remove('faces');
  const message = panelMessage(view);
  $('cgMid').innerHTML =
    `<div class="cm">${table && !view.isOver ? phaseSteps(table) : ''}${playPanel(view)}${message && `<div class="cmf"><span>${message}</span></div>`}${finalTotalsButton(view)}</div>`;
  fitPlayPanel();
};

// Turn the card table on or off to match the settings. drawScreen starts with this, because the board's place follows
// from it. With real cards the seats and the panel are filled in at the end of drawScreen
const showCardTable = () => {
  const isOn = tableOn();
  const digital = cardsOn();
  document.body.classList.toggle('cards', isOn);
  document.body.classList.toggle('ncards', digital && !!S.cnight);
  $('tbl').hidden = $('cgMid').hidden = !isOn;
  $('cgTools').hidden = false; // the ⋯ is on every screen
  if (!isOn) $('cgPan').hidden = true;
  $('cgMid').classList.toggle('real', isOn && !digital);
  if (!isOn) {
    $('tbl').innerHTML = $('cgMid').innerHTML = ''; // the ending of the last game may still be in them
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
    seatKeepsOpen = {}; // a new game starts with nobody's lock on
    cardUndoList = [];
    save();
  }
  if (!S.cg && S.log.length && gameNow().won < 0) dealHand();
  drawCardTable();
};
