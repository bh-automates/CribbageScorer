// The story of a game for the scorecard: points by hand, where they came from, streaks, comebacks and the lead.
// Worked out from the list of taps, like the score. log: the taps. players: 2, 3 or 4. firstDealer: the seat that
// dealt the first hand.
//
// What gameStory() gives back:
//   ks       the sides, by number
//   rows     one per hand: pts each side's points in it, dealer the seat that dealt it, ent every score entered for
//            each side as [where it came from, points]
//   src      for each side, its points from play, hands, crib and other
//   tot      each side's total
//   best     the biggest single score: n the points, p the side, kind where it came from
//   swaps    how many times the lead changed hands
//   gap      the biggest lead: n the points, p the side
//   win      for each hand, the side that took the most points in it (-1: a tie, or nobody scored)
//   run(h)   the streak that ends at hand h: p the side, c how many hands in a row it took
//   streak   the longest streak of the game
function gameStory(log, players, firstDealer) {
  const sides = players === 3 ? 3 : 2;
  const sideList = [...Array(sides).keys()];
  // when the hand was counted on after a win, points past 121 count too
  const countedOut = log.some(tap => tap.o);
  const newHand = number => ({
    pts: Array(sides).fill(0),
    dealer: (firstDealer + number) % players,
    ent: sideList.map(() => [])
  });
  const hands = [newHand(0)];
  const from = sideList.map(() => ({ play: 0, hands: 0, crib: 0, other: 0 }));
  const totals = Array(sides).fill(0);
  const lastStep = 5 + players;
  let step = log.length && !log[0].s ? 1 : 0;
  let best = null;
  let leader = -1;
  let leadChanges = 0;
  let biggestLead = { n: 0, p: 0 };

  for (const tap of log) {
    if (tap.o) continue;
    if (tap.h) {
      hands.push(newHand(hands.length));
      step = 1;
      continue;
    }
    if (tap.s) {
      step = Math.min(lastStep, step + 1);
      continue;
    }

    // where the points came from: the tap says so (digital cards), or the step of the guide does
    const counting = step > 4 && step < lastStep;
    const kind =
      tap.k ||
      (step === 3 || step === 4 ? 'play' : counting ? 'hands' : step === lastStep ? 'crib' : 'other');
    const label = tap.k
      ? { play: 'Play', hands: 'Hand', crib: 'Crib' }[tap.k]
      : step === 3
        ? 'Cut'
        : step === 4
          ? 'Play'
          : counting
            ? 'Hand'
            : step === lastStep
              ? 'Crib'
              : 'Entered';
    const points = tap.n + (countedOut ? tap.x || 0 : 0);
    const thisHand = hands[hands.length - 1];
    totals[tap.p] += points;
    thisHand.pts[tap.p] += points;
    from[tap.p][kind] += points;
    thisHand.ent[tap.p].push([label, points]);
    if (!best || points > best.n) best = { n: points, p: tap.p, kind };

    // the lead: how far this side is ahead of the best of the others
    const bestOfOthers = Math.max(...totals.filter((_, side) => side !== tap.p));
    const ahead = totals[tap.p] - bestOfOthers;
    if (ahead > 0) {
      if (leader >= 0 && leader !== tap.p) leadChanges++;
      leader = tap.p;
    }
    if (ahead > biggestLead.n) biggestLead = { n: ahead, p: tap.p };
  }

  // who took each hand
  const winners = hands.map(row => {
    const most = Math.max(...row.pts);
    return most && row.pts.filter(points => points === most).length === 1 ? row.pts.indexOf(most) : -1;
  });
  const streakEndingAt = lastHand => {
    let count = 0;
    let side = -1;
    for (let i = lastHand; i >= 0 && winners[i] >= 0 && (side < 0 || winners[i] === side); i--) {
      side = winners[i];
      count++;
    }
    return { p: side, c: count };
  };
  let longest = { p: -1, c: 0 };
  winners.forEach((_, i) => {
    const streak = streakEndingAt(i);
    if (streak.c > longest.c) longest = streak;
  });

  return {
    rows: hands,
    src: from,
    tot: totals,
    best,
    swaps: leadChanges,
    gap: biggestLead,
    win: winners,
    run: streakEndingAt,
    streak: longest,
    ks: sideList
  };
}

// A side that has closed the gap two hands in a row, by 10 or more in all, and is still behind.
// Gives back p the side, d how much it has closed, was and now how far behind it was and is. null: there is none
function comeback() {
  const story = gameStory(S.log, S.n, S.first);
  const lastHand = story.rows.length - 1;
  if (lastHand < 3) return null;
  // how far each side was behind the leader after so many hands
  const behindAfter = handCount => {
    const totals = story.ks.map(side =>
      story.rows.slice(0, handCount).reduce((sum, row) => sum + row.pts[side], 0)
    );
    const most = Math.max(...totals);
    return totals.map(total => most - total);
  };
  const twoBack = behindAfter(lastHand - 2);
  const oneBack = behindAfter(lastHand - 1);
  const latest = behindAfter(lastHand);
  let best = null;
  for (const side of story.ks) {
    const closed = twoBack[side] - latest[side];
    const closing = twoBack[side] > oneBack[side] && oneBack[side] > latest[side];
    if (closing && latest[side] > 0 && closed >= 10 && (!best || closed > best.d)) {
      best = { p: side, d: closed, was: twoBack[side], now: latest[side] };
    }
  }
  return best;
}

// the last side to hold the lead outright, going by the points pegged. -1: nobody has yet
const lastLeader = log => {
  const totals = Array(sideCount()).fill(0);
  let leader = -1;
  for (const tap of log) {
    if (tap.s || tap.h || tap.o) continue;
    totals[tap.p] += tap.n;
    const most = Math.max(...totals);
    if (totals.filter(total => total === most).length === 1) leader = totals.indexOf(most);
  }
  return leader;
};

// the side that took the most points in each of the last three or more finished hands, or null
const winningStreak = () => {
  const story = gameStory(S.log, S.n, S.first);
  const streak = story.run(story.rows.length - 2);
  return streak.c > 2 ? streak : null;
};
