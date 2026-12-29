// The sheet that holds the scorecard. It opens when a game ends, from the Menu during one, and for past games.

const andJoin = scores => [].concat(scores).map(Number).join(' and ');

// the line under "… wins!": the scores, the totals after counting out, and the games won
const resultWords = (now, score, pacerWon) => {
  const sides = sideNumbers();
  const losers = sides.filter(side => side !== now.won);
  const skunk = side => {
    const kind = skunkKind(score[side]);
    return kind ? `, a ${kind}` : '';
  };
  const scoreOf = side => `${playerName(side)} ${score[side]}${skunk(side)}`;
  const parts = [];
  if (pacerWon) parts.push(...sides.map(scoreOf), 'Nobody takes this one');
  else if (S.n === 3) parts.push(...losers.map(scoreOf));
  else parts.push(`121 to ${score[losers[0]]}${skunk(losers[0])}`);
  if (now.out === 2) {
    const best = Math.max(...now.tot);
    const highest = sides.filter(side => now.tot[side] === best);
    parts.push('Counted out: ' + sides.map(side => `${shortName(side)} ${now.tot[side]}`).join(', '));
    parts.push(highest.length > 1 ? 'Level on total' : `${shortName(highest[0])} had the higher total`);
  }
  parts.push('Games won: ' + sides.map(side => `${shortName(side)}: ${gamesWon(side, now)}`).join(', '));
  return parts.join('. ');
};

// "Keep counting this hand" is offered when a player has just won and the hand still has points to count
const canCountOut = now => {
  const playerWon = now.won >= 0 && now.won === now.champ && !(now.won === 2 && pacerOn());
  if (!playerWon || now.out) return false;
  const handIsFinished =
    cardsOn() && S.cg
      ? S.cg.ph === 'done' && !(S.cg.pend || []).length // pend: points held back when the game was won
      : guideOn() && now.step >= now.end;
  return !handIsFinished;
};

// pastGame: a finished game from the Menu's list. Without one it shows the game in play. toHands: go straight to
// "Points by hand"
const openScorecard = (pastGame, toHands) => {
  const now = gameNow();
  const justWon = !pastGame && now.won >= 0;
  $('winSk').hidden = true;
  if (justWon) {
    const score = now.snap || now.score; // as it was at 121, if the hand was counted out after that
    const lowest = Math.min(...score);
    if (skunkOn() && lowest < 91) {
      const isDouble = lowest < 61;
      $('winSk').hidden = false;
      $('winSk').innerHTML = skunkPicture(isDouble ? 'wink' : 'sorry', false, isDouble ? 2 : 1);
    }
    const pacerWon = now.won === 2 && pacerOn();
    const winner = pacerWon ? pacerName() : S.n === 4 ? `${shortName(now.won)} team` : playerName(now.won);
    $('winT').textContent = `${winner} wins!`;
    $('winP').textContent = resultWords(now, score, pacerWon);
  } else if (!pastGame) {
    $('winT').textContent = 'Scorecard';
    $('winP').textContent = S.log.length ? `Hand ${now.hand}, so far` : 'New game';
  } else if (pastGame.pz) {
    $('winT').textContent = 'The pacer won';
    $('winP').textContent = `You finished on ${andJoin(pastGame.s)}`;
  } else {
    const winner = S.n === 4 ? shortName(pastGame.w) + ' team' : playerName(pastGame.w);
    $('winT').textContent = `${winner} won`;
    $('winP').textContent = `121 to ${andJoin(pastGame.s)}`;
  }
  $('card').innerHTML = pastGame
    ? scorecardMarkup(pastGame.log, pastGame.n, pastGame.first || 0)
    : scorecardMarkup(S.log, S.n, S.first);
  $('winB').hidden = !justWon;
  $('keep').hidden = !(justWon && canCountOut(now));
  if (!$('win').open) $('win').showModal();
  $('win').scrollTop = 0;
  if (toHands) $('byHand')?.scrollIntoView();
};

// the game is over: open the sheet, unless another one is open. party: with confetti
const openWinSheet = (party = true) => {
  const now = gameNow();
  if (now.won < 0 || document.querySelector('dialog[open]')) return;
  openScorecard();
  if (party && !now.out) confetti(now.won);
};
