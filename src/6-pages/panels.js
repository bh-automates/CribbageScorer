// The main screen: each player's panel, the top line, the guide's step, the Menu's lists.
// drawScreen() draws all of it again after every change. `now` is the game as it stands, from gameNow().

const seatNumbers = () => [...Array(S.n).keys()];

// the parts that only change with the number of players or the colours. frameDrawnFor remembers what they were drawn for
let frameDrawnFor = '';
const drawFrame = () => {
  pageBody.dataset.n = S.n;
  pageBody.dataset.k = sideCount();
  const settings = S.n + S.pal + shapesOn() + ownColours();
  if (frameDrawnFor === settings) return;
  frameDrawnFor = settings;

  // the quick buttons. The pad takes every score above them
  const quickPoints = S.n === 3 ? [1, 2, 3] : [1, 2, 3, 4, 5];
  const padStartsAt = quickPoints.length + 1;
  $('pls').innerHTML = sideNumbers()
    .map(side => {
      const buttons = quickPoints.map(
        points => `<button data-p="${side}" data-n="${points}">+${points}</button>`
      );
      return (
        `<section class="pl" id="pl${side}"><button class="who" data-who="${side}"><span class="nm" id="h${side}"></span>` +
        `<span class="sub" id="s${side}"></span><span class="sc" id="o${side}"></span></button><div class="keys">${buttons.join('')}` +
        `<button class="pad" data-p="${side}" data-more>${PAD_ICON}${padStartsAt}+</button></div></section>`
      );
    })
    .join('');

  // the Menu's names, and the buttons that pick the first dealer
  const colourNames = sideColourNames();
  $('names').innerHTML = seatNumbers()
    .map(seat => {
      const side = sideOf(seat);
      let label = `${colourNames[seat]} pegs`;
      if (S.n === 3) label = `${seat + 1}. ${label}`;
      if (S.n === 4) label = `${seat + 1}. ${colourNames[side]} team`;
      return `<label class="c${side}" for="n${seat}">${label}<input id="n${seat}" data-name="${seat}" maxlength="12" autocomplete="off" value="${safeText(S.names[seat])}"></label>`;
    })
    .join('');
  $('pick').innerHTML = seatNumbers()
    .map(
      seat =>
        `<button data-deal="${seat}" style="background:var(--w${sideOf(seat)});color:var(--t${sideOf(seat)})"></button>`
    )
    .join('');
};

// long names shrink to fit their button rather than being cut off, down to 10 pixels
const fitWords = () => {
  const places = [
    $('next'),
    $('nudgeT'),
    $('moreT'),
    $('crib').querySelector('b'),
    ...$('pick').children,
    ...document.querySelectorAll('.nm b:not(.d),.nm b.d span')
  ];
  for (const place of places) {
    if (!place) continue;
    place.style.fontSize = '';
    let size = parseFloat(getComputedStyle(place).fontSize);
    const isTooBig = () =>
      place.scrollWidth > place.clientWidth || place.scrollHeight > place.clientHeight + 1;
    while (place.clientWidth && size > 10 && isTooBig()) {
      size -= 1;
      place.style.fontSize = size + 'px';
    }
  }
};

const drawTopLine = (now, pickingDealer) => {
  if (pickingDealer) $('handN').textContent = 'New game';
  else $('handN').textContent = now.out === 1 ? 'Counting out' : 'Hand ' + now.hand;
  $('handN').classList.toggle('long', now.out === 1);
  $('crib').hidden = pickingDealer;
  $('crib').className = 'c' + sideOf(now.dealer);
  $('crib').innerHTML = `${CARDS_ICON}<b>${safeText(possessiveName(now.dealer))}<i> crib</i></b>`;
};

const drawPlayerPanel = (side, now, pickingDealer, streak) => {
  const isDone = now.won >= 0;
  const hasCrib = !pickingDealer && side === sideOf(now.dealer);
  const mayScore = other => !scoringLock(other, now);

  // the names: two for a team. The dealer's carries the cards icon
  $('h' + side).innerHTML = (S.n === 4 ? [side, side + 2] : [side])
    .map(seat => {
      const name = safeText(playerName(seat));
      if (pickingDealer || seat !== now.dealer) return `<b>${shapeIcon(side)}${name}</b>`;
      // with the guide off the panel has no Now band to say whose crib it is: the dealer's name stands in an amber pill
      return guideOn()
        ? `<b class="d">${shapeIcon(side)}<span>${name}</span>${CARDS_ICON}</b>`
        : `<b class="d crb">${shapeIcon(side)}${CARDS_ICON}<span>${name}</span></b>`;
    })
    .join('');

  // the score, how far to go, and under it a winning streak or the games won
  let toGo = `${GOAL - now.score[side]} to go`;
  if (now.out && S.n === 3)
    toGo = side === now.champ ? 'Won' : ''; // narrow: the top line says the rest
  else if (now.out) toGo = side === now.champ ? 'Won at 121' : 'Counting out';
  else if (now.score[side] >= GOAL) toGo = 'Winner';
  const games = gamesWon(side, now);
  let secondLine = games ? `\n${games} won` : '';
  if (streak && streak.p === side) secondLine = `\n${streak.c} in a row`;
  $('o' + side).textContent = now.score[side];
  $('o' + side).classList.toggle('three', now.score[side] > 99); // three figures leave less room for the name
  $('s' + side).textContent = toGo + secondLine;

  const panel = $('pl' + side);
  const onlyOneMayScore = mayScore(side) && sideNumbers().filter(mayScore).length === 1;
  panel.classList.toggle('deal', hasCrib);
  panel.classList.toggle('rest', !mayScore(side));
  panel.classList.toggle('now', !isDone && !pickingDealer && guideOn() && onlyOneMayScore);
  panel.querySelectorAll('.keys button').forEach(button => {
    const points = button.dataset.n;
    button.disabled = isDone;
    button.setAttribute(
      'aria-label',
      points ? `${sideName(side)} plus ${points}` : `${sideName(side)}, ${S.n === 3 ? 4 : 6} points or more`
    );
  });
  panel
    .querySelector('.who')
    .setAttribute(
      'aria-label',
      `${sideName(side)}, ${now.score[side]}, ${toGo}${hasCrib ? ', has the crib' : ''}. Change name`
    );
};

// what the middle says, as [heading, explanation]
const middleWords = (now, pickingDealer) => {
  if (now.won >= 0) {
    const winner =
      now.won === 2 && pacerOn()
        ? `${pacerName()} wins`
        : `${sideName(now.won)} ${S.n === 4 ? 'win' : 'wins'}`;
    return [winner, 'First to 121. Play again when you’re ready.'];
  }
  if (guideOn() || pickingDealer) return guideWords(now);
  if (now.out === 1)
    return [`${shortName(now.champ)} won at 121`, 'Add the rest of this hand, then tap Final totals.'];
  return standingWords(now);
};

const drawStep = (now, pickingDealer) => {
  const isDone = now.won >= 0;
  const guideIsOff = !guideOn() && !pickingDealer;
  const [heading, explanation] = middleWords(now, pickingDealer);
  pageBody.classList.toggle('off', guideIsOff);
  pageBody.classList.toggle('picking', pickingDealer);
  pageBody.classList.toggle('over', isDone);
  $('bar').hidden = $('rulesB').hidden = guideIsOff;

  const stepOf = `step ${now.step} of ${now.end}`;
  $('nowL').hidden = guideIsOff || isDone;
  if (pickingDealer) $('nowL').textContent = 'Before you start';
  else $('nowL').textContent = now.out === 1 ? `Counting out, ${stepOf}` : `Now, ${stepOf}`;
  $('then').hidden = guideIsOff || isDone || pickingDealer;
  $('then').textContent = thenWords(now);

  // a new step slides in. Reading the width makes the browser start the animation from the beginning
  const step = S.games.length + ':' + now.hand + ':' + now.step;
  if (stepOnScreen && step !== stepOnScreen && !guideIsOff && !isDone) {
    const words = $('say');
    words.classList.remove('in');
    void words.offsetWidth;
    words.classList.add('in');
  }
  stepOnScreen = step;
  $('stepT').textContent = heading;
  $('stepP').textContent = explanation;
  $('bar').innerHTML = Array.from({ length: now.end }, (_, index) => {
    const isPast = index + 1 < now.step;
    const isCurrent = index + 1 === now.step;
    return `<div class="${isPast ? 'on' : isCurrent ? 'cur' : ''}"><i></i><span>${stepName(index + 1, now.end)}</span></div>`;
  }).join('');
};

// the row under the step: who deals, or Undo and Next
const drawStepButtons = (now, pickingDealer) => {
  $('pick').hidden = !pickingDealer;
  $('undo').hidden = $('next').hidden = pickingDealer;
  $('pick')
    .querySelectorAll('button')
    .forEach((button, seat) => {
      const roomForMore = S.n === 2 && !heldSideways.matches;
      button.textContent = playerName(seat) + (roomForMore ? ' deals' : '');
    });
  if (!pickingDealer) {
    // Undo says what it would take back
    const last = S.log[S.log.length - 1];
    const isStep = last.s || last.o;
    let words = `Undo +${last.n + (last.x || 0)}`;
    let spoken = `Undo ${shortName(last.p)} +${last.n}`;
    if (last.h) [words, spoken] = ['Undo hand', 'Undo next hand'];
    else if (isStep) [words, spoken] = ['Back', 'Back'];
    $('undoT').textContent = words;
    $('undo').setAttribute('aria-label', spoken);
  }
  const stepsLeft = guideOn() && now.step < now.end;
  $('next').disabled = now.won >= 0; // the ending brings its own button
  if (now.won >= 0) $('next').textContent = 'Play again';
  else if (now.out === 1 && !stepsLeft) $('next').textContent = 'Final totals';
  else $('next').textContent = guideOn() ? nextButtonWords(now) : 'Next hand';
  $('next').classList.toggle('holds', nextNeedsHold());
  $('next').classList.remove('nudge');
};

// the Menu's players, finished games, and the two buttons that ask for a second tap (armedButton says which is waiting)
const drawMenuLists = pickingDealer => {
  document.querySelectorAll('#seg button').forEach(button => pressed(button, +button.dataset.c === S.n));
  $('segN').textContent =
    armedButton[0] === 'c'
      ? `This starts a new game. Tap ${armedButton[1]} players again to confirm.`
      : [
          'Tap a name to change it.',
          `Enter names in the order you play, going ${sideBySide() ? 'across' : wayRound()}.`,
          `Enter names in the order you play, going ${sideBySide() ? 'across' : wayRound()}. Partners are 1 and 3, 2 and 4.`
        ][S.n - 2];

  const games = finishedGames();
  $('gamesS').textContent = games.length
    ? sideNumbers()
        .map(side => `${shortName(side)}: ${gamesWon(side)}`)
        .join(', ')
    : `none yet with ${S.n}`;
  const gameButton = (game, index) => {
    const losers = [].concat(game.s).map(Number);
    const skunk = S.n !== 3 && skunkKind(losers[0]) ? ', ' + skunkKind(losers[0]) : '';
    return (
      `<button data-g="${S.games.indexOf(game)}"${game.log ? '' : ' disabled'}><span>${index + 1}. ${safeText(sideName(game.w))}${skunk}</span>` +
      `<small>121 to ${losers.join(' and ')}${game.log ? ' ›' : ''}</small></button>`
    );
  };
  $('games').innerHTML = games.length
    ? `<div id="gameL">${games.map(gameButton).reverse().join('')}</div>`
    : '<p>Finished games will be listed here.</p>';

  $('fresh').textContent = armedButton === 'fresh' ? 'Tap to restart' : 'Restart game';
  $('wipe').textContent = armedButton === 'wipe' ? 'Tap to clear' : 'Clear wins';
  $('fresh').disabled = pickingDealer;
  $('wipe').disabled = !S.games.length;
};

const drawScreen = () => {
  showCardTable(); // first, because it settles where the board goes
  cancelAnimationFrame(countUpFrame);
  drawFrame();
  const pickingDealer = !S.log.length;
  if (pickingDealer) keptStarter = { h: '', c: null };
  const now = gameNow();
  const streak = now.won >= 0 ? null : winningStreak();
  drawTopLine(now, pickingDealer);
  for (const side of sideNumbers()) drawPlayerPanel(side, now, pickingDealer, streak);
  drawStep(now, pickingDealer);
  drawStepButtons(now, pickingDealer);
  showDistanceToGo(now);
  if ($('menu').open) drawMenuBoard();
  fitWords();
  drawRaceView();
  if (tableOn() && !cardsOn()) drawRealCardsTable(); // copies words from the parts drawn above
  if (!tableOn()) drawMainScreenTools();
  drawQuickBar(); // it follows the board, which may have moved
  drawMenuLists(pickingDealer);
};
