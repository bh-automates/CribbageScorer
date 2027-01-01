// Real cards around the table: the same seats, with score buttons where the cards would be.
// The guide's words, Undo and Next are copied from the main screen's own, which drawScreen has just filled in.
//
// With the guide off, the panel would face one player and be upside down for the others. LAYOUTS (3-tables) says how the
// few words left reach every seat: mirrored inside the loop for two players, or on every player's news line.

const drawRealCardsTable = () => {
  const now = gameNow();
  if (endingIsShown()) {
    drawToolsMenu([`<button data-cg="undo">${UNDO_ICON}Undo</button>`, fullScreenChoice()]);
    return drawEnding(seatLayout(), now);
  }
  const isDone = now.won >= 0;
  const pickingDealer = !S.log.length;
  const guideIsOff = !guideOn() && !pickingDealer;
  const three = S.n === 3;
  const quickPoints = three ? [1, 2, 3] : [1, 2, 3, 4, 5];
  const teamsAround = S.n === 4 && !sideBySide(); // four seats, each scoring for its team
  const teamsInRow = S.n === 4 && sideBySide(); // two seats, one per team
  // with the guide off: who leads, then whose crib it is and who plays first. Before a dealer is picked: the question
  const leadWords = safeText($('stepT').textContent);
  const cribWords = `${safeText(possessiveName(now.dealer))} crib · ${safeText(playerName((now.dealer + 1) % S.n))} plays first`;
  const onNews = !guideOn() && !isDone && wordsOnNews();
  const mirrored = !guideOn() && !isDone && wordsMirrored();
  // a news line has room for a short sentence
  const secondLine = pickingDealer ? 'Cut a card each. Lowest deals, ace is low.' : cribWords;
  const newsLine = onNews ? `<div class="nws"><span>${leadWords}</span><span>${secondLine}</span></div>` : '';
  const onlyOneMayScore =
    !isDone &&
    !pickingDealer &&
    guideOn() &&
    sideNumbers().filter(side => !scoringLock(side, now)).length === 1;

  const dealerButtons = seat =>
    (teamsInRow ? [seat, seat + 2] : [seat])
      .map(player => {
        const words = teamsInRow ? safeText(playerName(player)) + ' deals' : 'I deal first';
        return `<button class="dealme" data-real data-deal="${player}">${words}</button>`;
      })
      .join('');
  const scoreButtons = side => {
    const disabled = isDone ? ' disabled' : '';
    return (
      quickPoints
        .map(points => `<button data-real data-p="${side}" data-n="${points}"${disabled}>+${points}</button>`)
        .join('') +
      `<button class="pad" data-real data-p="${side}" data-more${disabled}>${PAD_ICON}${three ? 4 : 6}+</button>`
    );
  };

  $('tbl').innerHTML = seatLayout()
    .map(({ seat, css, asColumn, asBar }) => {
      const side = teamsAround ? sideOf(seat) : seat;
      const mustWait = !!scoringLock(side, now);
      const isDealer = !pickingDealer && (teamsAround ? seat === now.dealer : seat === sideOf(now.dealer));
      const toGo = ($('s' + side)?.textContent || '').split('\n')[0]; // the first line under the name on the panel
      const classes =
        'seat rs' +
        (onlyOneMayScore && !mustWait ? ' turn' : '') +
        (mustWait && !pickingDealer && !isDone ? ' idle' : '') +
        (asColumn ? ' col' : '') +
        (asBar ? ' hbar' : '') +
        (teamsAround ? ' n4' : '');
      // with the guide off nothing else at the seat says whose crib it is: the dealer's name stands in an amber pill
      const inPill = isDealer && !guideOn();
      const seatName = safeText(teamsInRow ? sideName(seat) : playerName(seat));
      const header =
        `<div class="sh">${inPill ? `<b class="crb">${CARDS_ICON}<span>${seatName}</span></b>` : `<b>${seatName}</b>`}` +
        (isDealer && !inPill ? CARDS_ICON : '') +
        `<small>${pickingDealer ? '' : safeText(toGo)}</small><strong id="ss${seat}">${now.score[side]}</strong></div>`;
      const buttons = pickingDealer ? dealerButtons(seat) : scoreButtons(side);
      return (
        `<div class="${classes}" id="seat${seat}" style="${css}">${newsLine}${header}<div class="sb">` +
        `<div class="rkeys${pickingDealer ? ' pk' : ''}" style="--q:${quickPoints.length + 1}">${buttons}</div></div></div>`
      );
    })
    .join('');

  // the play panel: the steps of the hand, what to do now, and Undo, the rules and Next
  const words = id => safeText($(id).textContent);
  const stepClass = step => (step < now.step ? 'on' : step === now.step ? 'cur' : '');
  const steps =
    guideIsOff || pickingDealer || isDone
      ? ''
      : `<div class="rsteps">${Array.from(
          { length: now.end },
          (_, index) => `<span class="${stepClass(index + 1)}">${stepName(index + 1, now.end)}</span>`
        ).join('')}</div>`;
  const handNumber = pickingDealer ? '' : 'Hand ' + now.hand + ' · ';
  const whatNow =
    `<div><small class="rnow"${$('nowL').hidden ? ' hidden' : ''}>${handNumber}${words('nowL')}</small>` +
    `<h3>${words('stepT')}</h3><p>${words('stepP')}</p></div>`;
  let buttons = '';
  if (!pickingDealer) {
    const undoLabel = safeText($('undo').getAttribute('aria-label') || 'Back');
    const rules = guideIsOff
      ? ''
      : `<button data-cg="rrules" aria-label="Rules for this step" class="q">?</button>`;
    buttons =
      `<div class="rtb"><button data-cg="rundo" aria-label="${undoLabel}">${UNDO_ICON}${words('undoT')}</button>${rules}` +
      `<button class="rn${nextNeedsHold() ? ' holds' : ''}" data-cg="rnext">${words('next')}</button></div>` +
      ($('then').hidden ? '' : `<p class="rthen">${words('then')}</p>`);
  }
  $('cgMid').classList.remove('faces');
  const forEachPlayer = `<div class="rmir"><h3>${leadWords}</h3><p>${pickingDealer ? words('stepP') : cribWords}</p></div>`;
  if (mirrored) $('cgMid').innerHTML = `<div class="rt">${forEachPlayer}${buttons}${forEachPlayer}</div>`;
  else if (onNews)
    $('cgMid').innerHTML = `<div class="rt only">${pickingDealer ? `<h3>${leadWords}</h3>` : buttons}</div>`;
  else $('cgMid').innerHTML = `<div class="rt">${steps}${whatNow}${buttons}</div>`;

  const raceButton = `<button data-cg="race">${$('raceB').querySelector('svg').outerHTML}Race view</button>`;
  drawToolsMenu([fullScreenChoice(), raceButton]);
  fitPlayPanel();
};
