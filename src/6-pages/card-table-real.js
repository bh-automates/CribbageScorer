// Real cards around the table: the same seats, with score buttons where the cards would be.
// The guide's words, Undo and Next are copied from the main screen's own, which drawScreen has just filled in.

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
      const header =
        `<div class="sh"><b>${safeText(teamsInRow ? sideName(seat) : playerName(seat))}</b>${isDealer ? CARDS_ICON : ''}` +
        `<small>${pickingDealer ? '' : safeText(toGo)}</small><strong id="ss${seat}">${now.score[side]}</strong></div>`;
      const buttons = pickingDealer ? dealerButtons(seat) : scoreButtons(side);
      return (
        `<div class="${classes}" id="seat${seat}" style="${css}">${header}<div class="sb">` +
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
      `<button class="rn" data-cg="rnext">${words('next')}</button></div>` +
      ($('then').hidden ? '' : `<p class="rthen">${words('then')}</p>`);
  }
  $('cgMid').classList.remove('faces');
  $('cgMid').innerHTML = `<div class="rt">${steps}${whatNow}${buttons}</div>`;

  const raceButton = `<button data-cg="race">${$('raceB').querySelector('svg').outerHTML}Race view</button>`;
  drawToolsMenu([fullScreenChoice(), raceButton]);
  fitPlayPanel();
};
