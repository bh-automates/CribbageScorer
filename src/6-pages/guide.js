// The guide's words for each step, and the small bar that asks or explains.
// `now` is always the game as it stands, from gameNow().

// what to do in this step, as [heading, explanation]. Step 0 is before a dealer is picked, steps 1 to 4 are the same for
// everyone, then there is one step for each hand counted and the last is the crib
const guideWords = now => {
  const players = S.n;
  const two = players === 2;
  const dealer = playerName(now.dealer);
  const first = playerName((now.dealer + 1) % players); // sits on the dealer's left: cuts, plays and counts first
  if (now.step === 0)
    return [
      'Who deals first?',
      two && finishedGames().length
        ? `${playerName(S.first)} lost the last game, so usually deals first.`
        : 'Each of you cuts a card. Lowest deals, and ace is low. Then tap who deals.'
    ];
  if (now.step === 1) {
    if (two) return ['Deal', `${dealer} deals 6 cards each, one at a time, starting with ${first}.`];
    if (players === 3)
      return [
        'Deal',
        `${dealer} deals 5 cards each, starting with ${first}, then 1 card face down for the crib.`
      ];
    return ['Deal', `${dealer} deals 5 cards each, one at a time, starting with ${first}.`];
  }
  if (now.step === 2)
    return [
      'Fill the crib',
      `Keep 4 cards. Each of you puts ${two ? 2 : 1} face down in ${possessiveName(now.dealer)} crib.`
    ];
  if (now.step === 3)
    return [
      'Turn the starter',
      `${first} cuts and ${dealer} flips the top card. If it’s a Jack, ${dealer} gets 2.`
    ];
  if (now.step === 4) {
    if (two) return ['Play the cards', `${first} goes first. Take turns, up to 31, and score as you play.`];
    if (players === 3) {
      const second = playerName((now.dealer + 2) % players);
      return [
        'Play the cards',
        `${first} goes first, then ${second}, then ${dealer}. Up to 31, scoring as you play.`
      ];
    }
    return [
      'Play the cards',
      `${first} goes first, then around to the ${wayRound()}. Up to 31, scoring as you play.`
    ];
  }
  if (now.step === now.end) {
    const partner = players === 4 ? ` and ${playerName((now.dealer + 2) % players)}` : '';
    const next = now.out === 1 ? '' : ` Then ${first} deals.`;
    return ['Count the crib', `Crib plus the starter, all for ${dealer}${partner}.${next}`];
  }
  const whoseTurn =
    now.step === 5
      ? `${first} counts first`
      : now.counter === now.dealer
        ? `Dealer counts ${two ? 'second' : 'last'}`
        : `${playerName(now.counter)} is next`;
  const team = players === 4 ? ` Points go to ${shortName(sideOf(now.counter))}.` : '';
  return [`Count ${possessiveName(now.counter)} hand`, `${whoseTurn}: 4 cards plus the starter.${team}`];
};

// guide off: the middle says how the game stands instead of what to do
const standingWords = now => {
  const best = Math.max(...now.score);
  const leaders = sideNumbers().filter(side => now.score[side] === best);
  const nextBest = Math.max(...now.score.filter(score => score < best), 0);
  let heading;
  if (leaders.length === 1) heading = `${shortName(leaders[0])} leads by ${best - nextBest}`;
  else if (leaders.length === sideCount()) heading = `Tied at ${best}`;
  else heading = `${leaders.map(shortName).join(' and ')} tied at ${best}`;
  return [heading, `${playerName((now.dealer + 1) % S.n)} plays first and counts first.`];
};

// the button names what you are finishing; what comes after it is small print underneath
const nextButtonWords = now => {
  if (now.step >= now.end) return 'Next hand';
  return (
    ['', 'Done dealing', 'Crib is filled', 'Starter is turned', 'Done playing'][now.step] || 'Done counting'
  );
};
const thenWords = now => {
  const seatFromDealer = places => (now.dealer + places) % S.n;
  if (now.step >= now.end)
    return now.out === 1 ? 'Then: the higher total' : `Then: ${playerName(seatFromDealer(1))} deals`;
  if (now.step < 4) return 'Then: ' + ['', 'fill the crib', 'turn the starter', 'play the cards'][now.step];
  if (now.step === now.end - 1) return 'Then: count the crib';
  return `Then: count ${possessiveName(seatFromDealer(now.step - 3))} hand`;
};
// one word for the row of steps
const stepName = (step, end) => {
  if (step === 1) return 'Deal';
  if (step === 2 || step === end) return 'Crib';
  if (step === 3) return 'Cut';
  return step === 4 ? 'Play' : 'Count';
};

// ---- the small bar ----
// It asks before taking something back, or says why a button is locked. messageAction is what its button does. Without
// one the button takes back the last tap
let messageTimer = 0;
let messageAction = null;
let stepOnScreen = ''; // the step last drawn, so that a new one can slide in
let unlockedStep = ''; // the step and side a player has chosen to score in out of turn

const hideMessage = () => {
  hideSkunk();
  clearTimeout(messageTimer);
  messageAction = null;
  $('nudge').hidden = true;
  $('nudgeB').hidden = false;
  $('nudgeB').textContent = 'Back';
  $('undo').classList.remove('arm');
};

// Show the bar with these words, for so many milliseconds. The button beside them is set before this, because the words
// shrink to fit the room it leaves
const showMessage = (words, showFor) => {
  $('nudgeT').textContent = words;
  $('nudge').hidden = false;
  fitWords();
  messageTimer = setTimeout(hideMessage, showFor);
};

// Is scoring locked for this side in this step? If so, say why in the bar and give back true. The bar's button either
// unlocks it and does `scoreIt` after all, or moves on to the next step
const askIfLocked = (side, scoreIt) => {
  const now = gameNow();
  const lock = scoringLock(side, now);
  if (!lock) return false;
  const [reason, buttonWords, canUnlock] = lock;
  hideMessage();
  $('nudgeB').hidden = !buttonWords;
  $('nudgeB').textContent = buttonWords;
  messageAction = canUnlock
    ? () => {
        unlockedStep = stepKey(now) + ':' + side;
        drawScreen();
        scoreIt();
      }
    : () => $('next').click();
  showMessage(reason, 6000);
  return true;
};
