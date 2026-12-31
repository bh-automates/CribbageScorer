// The game as it stands, worked out from the list of taps: scores, pegs, hand, step, dealer, winner.
// Nothing here is saved. It is worked out again every time, so taking back a tap is just removing it from the list.
//
// One entry in the list of taps (S.log) is one of:
//   { p, n }    n points for side p. x: points past 121 that were not pegged. k: where they came from (play, hands, crib)
//   { p, n, m: 1 }   n is below zero: side p lost points for a wrong muggins call
//   { s: 1 }    on to the next step of the hand
//   { h: 1 }    on to the next hand. z: how far the pacer moved
//   { o: 1 }    someone has won and the hand is being counted out. { o: 2 }: the count-out is finished
// These short names are saved on every device, so they stay as they are.
//
// What gameNow() gives back:
//   score      each side's score, 121 at most. While counting out: its total past 121
//   tot        each side's total, counting points past 121
//   pegs       for each track, the two holes its pegs are in
//   k          how many times each track has moved, which says which of its pegs is in front
//   pace       the pacer's score
//   hand       the number of the hand
//   step, end  the step of the guide (0 before a dealer is picked), and the last step, counting the crib
//   dealer     the seat that deals
//   counter    the seat whose hand is being counted (-1: nobody's)
//   champ      the first side to 121 (-1: nobody yet; 2 with two players: the pacer)
//   snap       the scores at that moment
//   out        1 while the hand is counted out after a win, 2 when that is done, otherwise 0
//   won        the winner once the game is over (-1 while it is open)
const gameNow = () => {
  const sides = sideCount();
  const pacing = pacerOn();
  const now = {
    score: Array(sides).fill(0),
    tot: Array(sides).fill(0),
    pegs: trackNumbers().map(() => [0, -1]),
    k: Array(sides + (pacing ? 1 : 0)).fill(0),
    pace: 0,
    hand: 1,
    step: S.log.length && !S.log[0].s ? 1 : 0,
    end: 5 + S.n,
    out: 0,
    champ: -1,
    snap: null
  };
  for (const tap of S.log) {
    if (tap.o) {
      now.out = tap.o;
      continue;
    }
    if (tap.h) {
      now.hand++;
      now.step = 1;
      // the pacer moves at the end of each hand, until someone has won
      if (pacing && tap.z && now.champ < 0) {
        now.pace = Math.min(GOAL, now.pace + tap.z);
        now.k[2]++;
        now.pegs[2][now.k[2] % 2] = now.pace;
        if (now.pace >= GOAL) {
          now.champ = 2;
          now.snap = [...now.score];
        }
      }
      continue;
    }
    if (tap.s) {
      now.step = Math.min(now.end, now.step + 1);
      continue;
    }
    // points for a side: its score stops at 121, its total does not
    // or it loses some, for a wrong muggins call: then its front peg goes back
    if (tap.n < 0) {
      const front = now.k[tap.p] % 2;
      const pegs = now.pegs[tap.p];
      now.score[tap.p] = Math.max(0, now.score[tap.p] + tap.n);
      now.tot[tap.p] = Math.max(0, now.tot[tap.p] + tap.n);
      pegs[front] = now.score[tap.p];
      pegs[1 - front] = Math.min(pegs[1 - front], pegs[front] - 1);
      continue;
    }
    now.score[tap.p] = Math.min(GOAL, now.score[tap.p] + tap.n);
    now.tot[tap.p] += tap.n + (tap.x || 0);
    now.k[tap.p]++;
    now.pegs[tap.p][now.k[tap.p] % 2] = now.score[tap.p]; // the back peg leapfrogs the front one
    if (now.champ < 0 && now.score[tap.p] >= GOAL) {
      now.champ = tap.p;
      now.snap = [...now.score];
    }
  }
  // the deal passes to the left every hand
  now.dealer = (S.first + now.hand - 1) % S.n;
  // while the hand is being counted out the game is still open
  now.won = now.out === 1 ? -1 : now.champ;
  // counting out shows grand totals; the pegs stay at 121
  if (now.out) now.score = now.tot;
  // from step 5 the hands are counted: each seat from the dealer's left, the dealer last, then the dealer's crib
  if (now.step > 4 && now.step < now.end) now.counter = (now.dealer + now.step - 4) % S.n;
  else now.counter = now.step === now.end ? now.dealer : -1;
  return now;
};

// how far behind the skunk lines a losing score is: under 61 is a double skunk, under 91 a skunk
const skunkKind = score => (score < 61 ? 'double skunk' : score < 91 ? 'skunk' : '');

// the finished games with this number of players (the first version saved no number: those had two players)
const finishedGames = () => S.games.filter(game => (game.n || 2) === S.n);

// the games a side has won, counting the one in play when `now` says that side has just won it
const gamesWon = (side, now) =>
  finishedGames().filter(game => game.w === side).length + (now && now.won === side ? 1 : 0);
