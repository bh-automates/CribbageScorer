// Digital cards around the table: what lies in the middle, and what stands on each player's own side.
//
// One layout, not a choice. Words can only face one player, so the middle holds none: just the cards, printed at both
// ends like a real card, with the count on each reader's side. Words, buttons and the news are on each player's own
// edge. Two opposite players read the middle. Anyone else, and everyone when the board leaves no room in the middle, has
// the cards in their header instead.

// the starter is shown large when it is turned, until the first card is played. The ⋯ menu brings it back
let starterCalledBack = false;
const showsStarter = table =>
  !!table && table.st >= 0 && table.ph === 'play' && (!table.seq.length || starterCalledBack);

// the middle of the board is free, and large enough for cards. seatLayout has set boardPlace
const middleHasCards = () =>
  layoutNow().middle !== 'none' && Math.min(boardPlace[2], boardPlace[3]) >= LAYOUT_SIZES.playedCards;
// the direction the middle reads in: 90 when it is for the players at the left and right ends, 0 for bottom and top
const middleTurn = () => {
  const turns = seatRotation.slice(0, S.n);
  return turns.includes(90) && turns.includes(-90) && !(turns.includes(0) && turns.includes(180)) ? 90 : 0;
};
// on a small board the cards in the middle are too small to rely on
const middleIsSmall = () =>
  layoutNow().middle === 'played' || Math.min(boardPlace[2], boardPlace[3]) < LAYOUT_SIZES.handToCount;
const readsTheMiddle = seat =>
  middleHasCards() && !middleIsSmall() && (Math.abs(seatRotation[seat]) === 90) === (middleTurn() === 90);

// ---- what happened, in words ----
const youOr = (seat, reader) => (seat === reader ? 'You' : safeText(seatName(seat)));
const possessiveFor = (seat, reader) => (seat === reader ? 'Your' : safeText(possessiveName(seat)));

// every way a hand scored, short enough for a line. Many ways are added up by kind
const waysInShort = ways => {
  const short = what => what.replace(' = 15', '');
  if (ways.length <= 4)
    return ways.map(([points, what]) => `${safeText(short(what))}: <b>${points}</b>`).join(', ');
  const kinds = {};
  ways.forEach(([points, what]) => {
    const kind = what.includes('= 15')
      ? 'Fifteens'
      : /^run/i.test(what)
        ? 'Runs'
        : /pair|kind/i.test(what)
          ? 'Pairs'
          : what;
    kinds[kind] = (kinds[kind] || 0) + points;
  });
  return Object.entries(kinds)
    .map(([kind, points]) => `${safeText(kind)}: <b>${points}</b>`)
    .join(', ');
};

// Whether a claimed count was right: a mark, a word and a colour, so it can be told without the colour. The rest of the
// words stay white
const verdict = (claim, found) => {
  if (claim.x === found) return `<span class="vd ok">✓ Correct: ${found}</span>`;
  return `<span class="vd no">✕ ${claim.x < found ? 'Missed ' + (found - claim.x) : 'Too high'}: it is ${found}</span>`;
};

// Two short lines for one reader: what was done, and what it scored. '' where there is nothing to say
const newsFor = (reader, { table, now, counter, count, countIsShown }) => {
  if (!table) return ['', ''];
  const scored = (table.got || []).map(({ p, n, w }) => {
    const total = now.score[sideOf(p)];
    const sign = n < 0 ? '−' : '+';
    return `${safeText(w)}: <b>${sign}${Math.abs(n)}</b> for ${p === reader ? 'you' : safeText(seatName(p))}. Score ${total - n} ${sign} ${Math.abs(n)} = ${total}`;
  });
  const last = table.seq[table.seq.length - 1];
  const justPlayed = last && table.did === 'card' && (table.ph === 'play' || table.ph === 'count');
  if (justPlayed) {
    const value = cardValue(last.c);
    return [
      `${youOr(last.p, reader)} played ${cardText(last.c)}. Count ${table.cnt - value} + ${value} = <b>${table.cnt}</b>`,
      scored.join('. ')
    ];
  }
  if (table.ph === 'count') {
    const whose = `${possessiveFor(counter, reader)} ${count.cr ? 'crib' : 'hand'}`;
    if (countIsShown)
      return [
        table.chk
          ? `${verdict(table.chk, count.n)}. ${scored.join('. ')}`
          : scored.join('. ') || `${whose}: <b>${count.n}</b>`,
        count.t.length ? waysInShort(count.t) : 'No fifteens, pairs or runs'
      ];
    if (table.chk)
      return [`${youOr(counter, reader)} said <b>${table.chk.x}</b>`, safeText(table.chk.how || '')];
    return [`${whose} is next to count`, scored.join('. ')];
  }
  // the play starts: what it is, before anyone has laid a card
  if (table.ph === 'play' && !table.seq.length)
    return [
      `<b>Count cards to 31.</b> Take turns, adding up each card played`,
      scored.join('. ') || `Starter ${cardText(table.st)}: put away until the hands are counted`
    ];
  return [safeText(table.msg), scored.join('. ')];
};

// ---- what to do now, in a few words beside the player's name ----
const headerWords = (seat, { table, now, isOver, counter, count, countIsShown }) => {
  if (isOver) return winnerWords(now).replace('<br>', ' ');
  if (!table) {
    if (!dealerCut) return `Who deals first?${S.n > 2 ? ` Play goes ${wayRound()}` : ''}`;
    return dealerCut.seat === seat ? 'Lowest card: you deal' : `${safeText(seatName(dealerCut.seat))} deals`;
  }
  const { ph: stage, chk: claim } = table;
  if (stage === 'crib') {
    const whose = seat === now.dealer ? 'your' : safeText(possessiveName(now.dealer));
    return table.sent[seat] ? 'Crib filled' : `Double tap ${cribCardsEach()} for ${whose} crib`;
  }
  if (stage === 'cut') {
    const cuts = (now.dealer + 1) % table.n;
    return cuts === seat ? 'You cut the deck' : `${safeText(seatName(cuts))} cuts the deck`;
  }
  if (stage === 'play') {
    if (table.turn !== seat) return `${safeText(possessiveName(table.turn))} turn`;
    // how to play a card is said until this player has played one
    const isFirst = table.hands[seat].length === table.keep[seat].length;
    return isFirst ? 'Your turn: double tap a card' : 'Your turn';
  }
  if (stage === 'count') {
    const mine = seat === counter;
    const what = count.cr ? 'crib' : 'hand';
    if (countIsShown) {
      // short, for there may be cards beside it. The news has the rest
      if (claim)
        return claim.x === count.n
          ? `${possessiveFor(counter, seat)} ${what}: <span class="vd ok">✓ ${count.n}</span>`
          : `${possessiveFor(counter, seat)} ${what}: <span class="vd no">✕ ${count.n}, not ${claim.x}</span>`;
      return `${possessiveFor(counter, seat)} ${what}: ${count.n}`;
    }
    if (!claim) return mine ? `Count your ${what}` : `${safeText(seatName(counter))} counts the ${what}`;
    if (mine) return `You said ${claim.x}`;
    const says = `${safeText(seatName(counter))} says ${claim.x}`;
    if (claim.ok?.includes(seat)) return `${says}. You agreed`;
    return muggingLeft() ? `${says}. Checks itself in <span class="tick">${muggingLeft()}</span>` : says;
  }
  if (now.out === 1) return wonAt121(now);
  const deals = (now.dealer + 1) % S.n;
  return deals === seat ? 'You deal next' : `${safeText(playerName(deals))} deals next`;
};

// the cards and the count, for a player who cannot read them in the middle
const headerCards = (seat, { table, isOver, counter, count }) => {
  // the count pad covers the middle, so while it is open everyone has the hand beside their name
  const padIsOpen = $('cgPad').open;
  if (isOver || !table || (readsTheMiddle(seat) && !padIsOpen)) return '';
  if (table.ph === 'play') {
    if (starterCalledBack)
      return `<span class="hi"><span class="hn"><small>Count</small>${table.rs ? 0 : table.cnt}</span><small class="stw">Starter</small>${smallCard(table.st, 1)}</span>`;
    const cards = table.seq
      .slice(-3)
      .reverse()
      .map(
        (played, index) => `<span class="${index || table.rs ? 'old' : ''}">${smallCard(played.c)}</span>`
      );
    return `<span class="hi"><span class="hn"><small>Count</small>${table.rs ? 0 : table.cnt}</span>${cards.join('')}</span>`;
  }
  if (table.ph !== 'count' || (seat === counter && !padIsOpen)) return '';
  return `<span class="hi">${inReadingOrder(count.cs, table.st)
    .map(card => smallCard(card, card === table.st))
    .join('')}</span>`;
};

// ---- the player's buttons ----
const tableButton = (does, words, extraClass = '') =>
  `<button class="big ${extraClass}" data-cg="${does}">${words}</button>`;
// Who taps on after a count: the player whose hand or crib is next, or who deals next
const tapsNext = ({ table, now }) => {
  if (table.ph === 'done' || table.ci >= table.n) return (now.dealer + 1) % table.n;
  return table.ci + 1 >= table.n ? now.dealer : (now.dealer + 2 + table.ci) % table.n;
};
// [the buttons for this moment], at most two. Show and the crib's button are made in card-table.js. Side by side everyone
// sees the same screen, so a step has one button, by the player it belongs to, and the panel has those that are nobody's
const ownButtons = (seat, { table, now, isOver, counter, count, countIsShown }) => {
  const side = sideBySide();
  if (isOver || (side && !table)) return [];
  if (!table)
    return dealerCut
      ? [tableButton(`deal:${dealerCut.seat}`, 'Deal', 'lit')]
      : [tableButton('cutdeal', 'Cut for dealer', 'lit'), tableButton(`deal:${seat}`, 'I deal first')];
  const { ph: stage, chk: claim } = table;
  if (stage === 'cut')
    return seat === (now.dealer + 1) % table.n
      ? [tableButton('cut', side ? 'Cut deck' : 'Cut the deck', 'lit')]
      : [];
  if (stage === 'play') {
    if (table.turn !== seat) return [];
    const cannot = !mustSayGo(seat) && ' disabled';
    if (cannot && side) return [];
    return [
      `<button class="big${cannot ? '' : ' lit'}" data-cg="go:${seat}"${cannot || ''}>Say “Go”</button>`
    ];
  }
  if (stage === 'count') {
    const mine = seat === counter;
    if (countIsShown) {
      if (claim && claim.paid)
        return side && (now.out === 1 && table.ci >= table.n ? true : seat !== tapsNext({ table, now }))
          ? []
          : [tableButton('take', nextCountWords(seat), 'lit')];
      return mine ? [tableButton('take', count.n ? 'Take ' + count.n : 'No points', 'lit')] : [];
    }
    if (mine)
      return [
        claim
          ? tableButton(`pad:${seat}`, side ? 'Change' : 'Change my count')
          : tableButton(`pad:${seat}`, side ? 'Enter count' : 'Enter my count', 'lit')
      ];
    if (!claim || sideOf(seat) === sideOf(counter) || claim.ok?.includes(seat)) return [];
    // the Agree button carries the clock, and drains with it
    const left = muggingLeft();
    const agree = left
      ? `<button class="big lit clock" data-cg="agree:${seat}" style="--left:${left / mugginsWait.of}">Agree <span class="tick">${left}</span></button>`
      : tableButton(`agree:${seat}`, 'Agree', 'lit');
    return [agree, tableButton(`mug:${seat}`, 'Muggins')];
  }
  // after the last count of a game that is won, side by side has its one button in the middle: finalTotalsButton
  if (stage === 'done' && !(side && (now.out === 1 || seat !== tapsNext({ table, now }))))
    return [tableButton('next', now.out === 1 ? 'Final totals' : 'Deal next hand', 'lit')];
  return [];
};
// what the button after a count says: whose hand is next, for this reader. undefined: for everyone
const nextCountWords = reader => {
  const table = S.cg;
  if (table.ci >= table.n) return gameNow().out === 1 ? 'Final totals' : 'Deal next hand';
  const isCrib = table.ci + 1 >= table.n;
  const seat = tapsNext({ table, now: gameNow() });
  return `Next: ${seat === reader ? 'my' : safeText(possessiveName(seat))} ${isCrib ? 'crib' : 'hand'}`;
};

// ---- the cards in the middle ----
// printed at both ends, so they read from both sides
const sharedCard = (card, extraClass = '') => {
  const print = `<i>${RANKS[cardRank(card)]}${SUIT_MARKS[cardSuit(card)]}</i>`;
  return (
    `<span class="shc ${cardSuit(card) % 2 ? 'red ' : ''}${extraClass}" role="img" aria-label="${cardName(card)}">` +
    `<span class="ew">${print}</span><span class="ew far">${print}</span></span>`
  );
};
// a hand with the starter, in the order it is read
const sharedHand = cards =>
  inReadingOrder(cards, S.cg.st)
    .map(card => sharedCard(card, card === S.cg.st ? 'start' : ''))
    .join('');
const middleCards = ({ table, count, countIsShown, isOver }) => {
  if (isOver || !table) return '';
  const { ph: stage } = table;
  // the words stand above and below the cards, the right way up for each reader
  const line = (words, extraClass = '') => (words ? `<span class="shn ${extraClass}">${words}</span>` : '');
  const pane = (words, cards = '', extraClass = '') =>
    line(words, 'far ' + extraClass) +
    (cards && `<span class="shr">${cards}</span>`) +
    line(words, extraClass);
  if (stage === 'crib') return pane(PHASES.crib);
  if (stage === 'cut')
    return pane(
      PHASES.cut,
      `<button class="cd deck" style="--cw:56px" data-cg="cut" aria-label="Turn the starter"></button>`
    );
  if (stage === 'play') {
    // The starter lies beside the pile, with its name down both sides: it takes no part in this. An empty place shows where
    // the first card goes
    const pile = table.seq
      .slice(showsStarter(table) ? -2 : -4)
      .reverse()
      .map((played, index) => sharedCard(played.c, index || table.rs ? 'old' : 'big'))
      .join('');
    const name = '<span class="stl">Starter</span>';
    const starter = showsStarter(table)
      ? `<span class="aside">${name}${sharedCard(table.st, 'start')}${name}</span>`
      : '';
    return pane(
      `Count <b>${table.rs ? 0 : table.cnt}</b> of 31`,
      (pile || '<span class="slot"></span>') + starter
    );
  }
  if (stage !== 'count' || middleIsSmall()) return '';
  let words = `${safeText(possessiveName(whoCounts()))} ${count.cr ? 'crib' : 'hand'}`;
  let mark = '';
  if (countIsShown) {
    const claim = table.chk;
    mark = claim ? (claim.x === count.n ? 'ok' : 'no') : '';
    words = `${mark === 'ok' ? '✓ ' : mark === 'no' ? '✕ ' : ''}Total <b>${count.n}</b>${mark === 'no' ? `, not ${claim.x}` : ''}`;
  } else if (table.chk)
    words =
      `${safeText(seatName(whoCounts()))} says <b>${table.chk.x}</b>` +
      (muggingLeft() ? `<span class="tick pale">${muggingLeft()}</span>` : ''); // the clock, in the middle too
  return pane(words, sharedHand(count.cs), mark);
};

const drawMiddle = view => {
  const middle = $('cgMid');
  middle.className = 'faces';
  const cards = middleHasCards() ? middleCards(view) : '';
  middle.innerHTML = cards && `<div class="fm"><div class="fi">${cards}</div></div>`;
  $('cgPan').hidden = true;
  placeMiddle();
};

// inside the loop once the board is drawn at this size; a fair guess until then
const middleSpace = () => {
  const board = $('board');
  const { offsetLeft: left, offsetTop: top, clientWidth: width, clientHeight: height } = board;
  const inner = drawnBoard && drawnBoard.inner;
  if (!inner || Math.abs(drawnBoard.width - width) > 1)
    return [left + width * 0.14, top + height * 0.16, width * 0.72, height * 0.68];
  // the numbers beside the track keep a little room of their own
  return [left + inner.x0 + 16, top + inner.y0 + 12, inner.x1 - inner.x0 - 32, inner.y1 - inner.y0 - 26];
};

// as large as it fits, turned to its readers
const placeMiddle = () => {
  if ($('cgMid').querySelector('.wonBox')) return placeTrophy();
  const [left, top, width, height] = middleSpace();
  const middle = $('cgMid');
  middle.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;transform:none;max-width:none`;
  const shared = middle.querySelector('.fm');
  if (!shared) return;
  const turn = middleTurn();
  const wide = turn ? height : width;
  const high = turn ? width : height;
  shared.style.cssText = `width:${wide}px;height:${high}px;left:${width / 2}px;top:${height / 2}px;transform:translate(-50%,-50%) rotate(${turn}deg)`;
  const inside = shared.querySelector('.fi');
  inside.style.transform = 'translate(-50%,-50%)';
  // one or two cards alone would cover the whole picture, so a small board has a smaller limit
  const largest = Math.min(2.1, Math.min(boardPlace[2], boardPlace[3]) / 300);
  const scale = Math.min(largest, wide / inside.offsetWidth, high / inside.offsetHeight);
  inside.style.transform = `translate(-50%,-50%) scale(${scale.toFixed(3)})`;
};
