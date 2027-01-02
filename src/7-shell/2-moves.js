// What changes the game: points, undo, play again, a new number of players.
// Each one changes S and then calls gameChanged(), which saves, redraws and moves the pegs.

// afterLanding: what to do once the pegs have arrived. If that ended the game, the ending comes then too
const gameChanged = afterLanding => {
  hideMessage();
  clearHandPoints(); // what the hand before left on the seats is out of date now
  clearPlayPoints();
  const last = S.log[S.log.length - 1];
  winIsLanding = gameIsOver() && (last?.n > 0 || last?.z > 0); // z: the pacer moved
  save();
  drawScreen();
  movePegs(true, () => {
    afterLanding?.();
    bringEnding();
  });
};

// ---- buttons that ask for a second tap ----
// Which one is waiting for it: 'fresh' (restart), 'wipe' (clear wins) or 'c3' (change to 3 players). It lets go by itself
// after four seconds
let armedButton = '';
let armTimer = 0;
const armButton = id => {
  clearTimeout(armTimer);
  armedButton = id;
  if (id)
    armTimer = setTimeout(() => {
      armedButton = '';
      drawScreen();
    }, 4000);
};

// ---- points ----
// both of a side's monster pegs chew for a moment
const chompPegs = side => {
  if (!sceneryOn() || !theme().monsterPegs || effectsOff()) return;
  for (const peg of [0, 1]) {
    const monster = $('g' + side + peg);
    if (!monster) continue;
    monster.classList.remove('chomp');
    void monster.getBoundingClientRect(); // makes the browser start the animation from the beginning
    monster.classList.add('chomp');
    setTimeout(() => monster.classList.remove('chomp'), 1800);
  }
};

// Add points to a side. kind: where they came from ('play', 'hands', 'crib'), when that is known. tapped: the button,
// which the points fly from
const addPoints = (side, points, kind, tapped) => {
  const before = gameNow();
  if (before.won >= 0) return;
  const oldScore = before.score[side];
  const oldLeader = lastLeader(S.log);

  // a side stops at 121, unless the hand is being counted out. x keeps the points past it
  const tap = { p: side, n: before.out ? points : Math.min(points, GOAL - oldScore) };
  if (points > tap.n) tap.x = points - tap.n;
  if (kind) tap.k = kind;
  const reached = oldScore + tap.n;
  const linePassed =
    !before.out && skunkOn() && [91, 61].find(line => oldScore < line && reached >= line && reached < GOAL);

  S.log.push(tap);
  gameChanged(() => {
    shakeBoard(tap.n);
    puffAtPeg(side);
    if (linePassed) showSkunk(side, linePassed, '', 'open', true, 2800);
    else warnOfSkunk();
  });

  const now = gameNow();
  flyPoints(tapped, side, tap.n);
  countUpScore(side, oldScore, now.score[side]);
  chompPegs(side);
  if (points >= 12 && now.won < 0) flashWords(side, `${shortName(side)} +${points}!`);
  if (linePassed)
    showBanner(
      side,
      `${shortName(side)} is past the ${linePassed === 61 ? 'double skunk' : 'skunk'} line`,
      `Safe with ${now.score[side]}`
    );
  // a change of lead, but not in the first hand, when it changes with every tap
  const leader = lastLeader(S.log);
  if (oldLeader >= 0 && leader !== oldLeader && now.won < 0 && !now.out && now.hand > 1) {
    const nextBest = Math.max(...now.score.filter((_, other) => other !== leader));
    showBanner(leader, `${shortName(leader)} takes the lead`, `${now.score[leader]} to ${nextBest}`);
  }
  $('live').textContent = `${sideName(side)} ${now.score[side]}`; // read out by a screen reader
};

// a wrong muggins call costs points. Nobody goes below zero. Gives back how many were lost
const losePoints = (side, points) => {
  const lost = Math.min(points, gameNow().score[side]);
  if (!lost) return 0;
  S.log.push({ p: side, n: -lost, m: 1 });
  gameChanged();
  return lost;
};

// "Count on" after a win: the points held back when the game was won are added now
const countOn = () => {
  if (!canCountOut(gameNow())) return;
  $('win').close();
  const digital = cardsOn() && S.cg;
  if (digital) rememberForUndo();
  S.log.push({ o: 1 });
  if (digital) {
    const heldBack = S.cg.pend || [];
    delete S.cg.pend;
    heldBack.forEach(([side, points, kind]) => addPoints(side, points, kind));
  }
  gameChanged();
};

const takeBackLastTap = () => {
  $('win').close();
  if (cardsOn() && S.cg) return undoCardMove();
  S.log.pop();
  gameChanged();
};

// how far the pacer moves at the end of a hand: 9 to 14, and never past 121
const pacerMove = now => Math.min(9 + Math.floor(Math.random() * 6), GOAL - now.pace);

// ---- the next game ----
const playAgain = () => {
  const now = gameNow();
  $('win').close();
  if (now.won < 0) return;

  // keep the finished game: who won, what the others had at that moment, and its taps for the scorecard
  const score = now.snap || now.score;
  const pacerWon = now.won === 2 && pacerOn();
  const losers = score.filter((_, side) => side !== now.won);
  S.games.push(
    pacerWon
      ? { w: 2, pz: 1, n: 2, s: [...score], first: S.first, log: S.log }
      : { w: now.won, n: S.n, s: S.n === 3 ? losers : losers[0], first: S.first, log: S.log }
  );
  // the taps are kept for the last 30 games. Before that, only the result
  S.games.slice(0, -30).forEach(game => {
    delete game.log;
  });

  // with two players the loser deals first, or the other player after the pacer won. Otherwise it starts over
  if (pacerWon) S.first = 1 - S.first;
  else S.first = S.n === 2 ? 1 - now.won : 0;
  S.log = [];
  gameChanged();
};

// a new number of players starts a new game, so in the middle of one it asks for a second tap
const changePlayers = players => {
  if (players === S.n) return;
  if (S.log.length && armedButton !== 'c' + players) {
    armButton('c' + players);
    return drawScreen();
  }
  armButton('');
  S.n = players;
  S.first = 0;
  S.log = [];
  gameChanged();
};
