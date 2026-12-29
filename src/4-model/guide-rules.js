// The guide: which side can score in each step, and a count that was stepped past with no points.
// `now` is the game as it stands (gameNow() in score.js).

// Stepping past a count with no points for that player gets a quiet question, never a stop.
// Gives the question, or '' when points were entered or there is nothing to ask
const missedCount = now => {
  if (!guideOn() || now.step < 5 || now.won >= 0) return '';
  const counting = sideOf(now.counter);
  // look back through the taps of this step for points to the side that is counting
  for (let i = S.log.length - 1; i >= 0; i--) {
    const tap = S.log[i];
    if (tap.s || tap.h || tap.o) break;
    if (tap.p === counting) return '';
  }
  return now.step === now.end
    ? `${possessiveName(now.dealer)} crib: no points?`
    : `${possessiveName(now.counter)} hand: no points?`;
};

// one name for this step of this hand of this game
const stepKey = now => S.games.length + ':' + now.hand + ':' + now.step;

// With the guide on, a side can only score in a step where it can earn points.
// Gives null when the side may score. Otherwise: why not, what the button beside the reason says, and 1 when that
// button adds the points anyway
const scoringLock = (side, now) => {
  if (!guideOn() || now.won >= 0) return null;
  const step = now.step;
  const dealerSide = sideOf(now.dealer);
  if (!S.log.length) return ['Tap who deals first', ''];
  if (step === 1 || step === 2) return ['No points in this step', nextButtonWords(now)];
  if (step === 3 && side !== dealerSide)
    return [`Cut: only ${shortName(dealerSide)} can score`, nextButtonWords(now)];
  // a count belongs to one side, unless "Add anyway" has freed this side for this step
  if (step > 4 && side !== sideOf(now.counter) && unlockedStep !== stepKey(now) + ':' + side) {
    const whose =
      step === now.end
        ? `This is ${possessiveName(now.dealer)} crib`
        : `This is ${possessiveName(now.counter)} hand`;
    return [whose, 'Add anyway', 1];
  }
  return null;
};
