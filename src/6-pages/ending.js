// The end of a game, for digital and for real cards. The trophy and the winner's name take the middle of the board. Where
// the players had their cards or their score buttons there is a bar for each side, with a line at 121, and the buttons.
//   1. someone reaches 121      Count on (while there is something left to count), Play again, Scorecard
//   2. the hand is counted on   the ordinary screens of the count, and after the crib one button: Final totals
//   3. the final totals         the same screen as step 1, with the bars running past 121
// Undo is in the ⋯ menu. The card table draws it all, so with real cards side by side, which have no table of their own,
// the table is on for as long as the ending is: tableOn() in 4-model/settings.js.

// The ending waits until the pegs have arrived. gameChanged() in 7-shell/2-moves.js sets this
let winIsLanding = false;
const endingIsShown = () => gameIsOver() && !winIsLanding;
// around the table everyone has their own edge. With real cards too, where aroundTheTable() is only for digital cards
const ownEdges = () => !sideBySide();

const pacerWonIt = now => now.champ === 2 && pacerOn();
// "Dad wins!", or "Dad and Mom win!" on two lines for a team
const winnerWords = now => {
  if (pacerWonIt(now)) return `${safeText(pacerName())} wins`;
  if (S.n < 4) return `${safeText(playerName(now.champ))} wins!`;
  return `${safeText(playerName(now.champ))} and<br>${safeText(playerName(now.champ + 2))} win!`;
};
const wonAt121 = now =>
  S.n < 4
    ? `${safeText(pacerWonIt(now) ? pacerName() : playerName(now.champ))} won at 121`
    : `${safeText(playerName(now.champ))} and ${safeText(playerName(now.champ + 2))} won at 121`;

// ---- the bars ----
// reader: the seat they are for, which sees "You", or "Us" and "Them". -1: for everyone
const barName = (side, reader) => {
  if (side === 2 && pacerOn()) return safeText(pacerName());
  if (S.n < 4) return side === reader ? 'You' : safeText(playerName(side));
  if (reader >= 0) return side === sideOf(reader) ? 'Us' : 'Them';
  return `${safeText(playerName(side))}<br>${safeText(playerName(side + 2))}`;
};
const endingBars = (now, reader, height) => {
  const tracks = trackNumbers();
  const isFinal = now.out === 2;
  const scores = isFinal ? now.tot : now.snap || now.score;
  const pointsOf = side => (side === 2 && pacerOn() ? now.pace : scores[side]);
  // the line at 121 stays in one place, unless a total runs very far past it
  const longest = Math.max(138, ...tracks.map(side => pointsOf(side) + 4));
  const across = points => `${((100 * points) / longest).toFixed(1)}%`;
  const rows = tracks.map(side => {
    const points = pointsOf(side);
    const colour = `background-color:var(--p${side})`;
    const past =
      points > GOAL ? `<u style="left:${across(GOAL)};width:${across(points - GOAL)};${colour}"></u>` : '';
    const skunk = skunkOn() && points < GOAL && !(side === 2 && pacerOn()) ? skunkKind(points) : '';
    return (
      `<b>${barName(side, reader)}</b>` +
      `<div class="endTrack"><i style="width:${across(Math.min(points, GOAL))};${colour}"></i>${past}` +
      `${skunk && `<em style="left:${across(points)}">${skunk}</em>`}<s style="left:${across(GOAL)}"></s></div>` +
      `<strong>${points}</strong>`
    );
  });
  // each row takes its share of the height, up to a size that is easy to read
  const pitch = Math.min(50, height / tracks.length);
  const twoLines = S.n === 4 && reader < 0;
  const number = Math.min(30, Math.max(pitch * 0.76, Math.min(17, pitch * 1.08)));
  const name = twoLines
    ? Math.min(18, pitch * 0.38)
    : Math.min(19, Math.max(pitch * 0.62, Math.min(15, pitch * 0.94)));
  const sizes =
    `--bar:${Math.round(pitch * 0.66)}px;--gap:${Math.round(pitch * 0.2)}px;` +
    `--num:${number.toFixed(1)}px;--name:${name.toFixed(1)}px`;
  return `<div class="endBars" style="${sizes}">${rows.join('')}</div>`;
};
const endingButtons = now => {
  const button = (does, words, extraClass = '') =>
    `<button class="${extraClass}" data-cg="${does}">${words}</button>`;
  return (
    `<div class="endBtns">${canCountOut(now) ? button('count-on', 'Count on') : ''}` +
    `${button('again', 'Play again', 'lit')}${button('card', 'Scorecard')}</div>`
  );
};

// ---- where the cards were ----
// around the table: each player's own edge, with the result in their words
const endingSeat = ({ seat, css, length, depth }, now) => {
  const isWinner = !pacerWonIt(now) && sideOf(seat) === now.champ;
  let words = winnerWords(now);
  if (now.out === 2) words = 'Final totals';
  else if (S.n === 4) words = isWinner ? 'Your team wins!' : 'They win!';
  else if (isWinner) words = 'You win!';
  // the buttons go beside the bars where the edge is long, or too shallow to stack them
  const isShallow = depth < 106;
  const beside = length > 500 || isShallow;
  const buttonHeight = 38;
  const room = depth - 14 - 32 - 5 - 10 - (beside ? 0 : buttonHeight + 6);
  return (
    `<div class="seat endSeat${beside ? ' beside' : ''}${length > 500 ? '' : ' short'}" id="seat${seat}" style="${css};--btn:${buttonHeight}px">` +
    `<div class="sh"><b>${safeText(playerName(seat))}</b><span class="endWords">${words}</span></div>` +
    `<div class="endBody">${endingBars(now, seat, room)}${endingButtons(now)}</div></div>`
  );
};
// side by side everyone reads the same, so it is one panel over all the seats. The middle has said who won
const endingPanel = now => {
  const app = $('app');
  const boardEnds = boardPlace[1] + boardPlace[3];
  const top = panelPlace ? Math.max(boardEnds, panelPlace[1] + panelPlace[3]) : boardEnds;
  const height = app.clientHeight - top;
  const isWide = app.clientWidth > app.clientHeight;
  const title = now.out === 2 ? '<h2>Final totals</h2>' : '';
  const titleHeight = title ? (isWide ? 28 : 40) : 0;
  const room = height - 6 - 22 - titleHeight - (isWide ? 0 : 56 + 12);
  return (
    `<div class="endPanel${isWide ? ' beside' : ''}" style="top:${top}px;height:${height}px;--c:var(--p${now.champ})">` +
    `<div class="endLeft">${title}${endingBars(now, -1, room)}</div>${endingButtons(now)}</div>`
  );
};

// ---- the trophy ----
// in the winner's colour, with the name under it. Around the table the name is there for the reader opposite too
const drawTrophy = now => {
  const middle = $('cgMid');
  middle.className = 'faces';
  $('cgPan').hidden = true;
  // a long name takes a line of its own, or the trophy would have to be small beside it
  const isLong = S.n < 4 && playerName(now.champ).length > 8;
  const words = isLong ? winnerWords(now).replace(/ (wins!?)$/, '<br>$1') : winnerWords(now);
  const name = extraClass => `<h2 class="${extraClass}">${words}</h2>`;
  const around = ownEdges();
  middle.innerHTML =
    `<div class="wonBox">${around ? name('wonFar') : ''}<div class="wonCup">${trophyPicture(`var(--p${now.champ})`)}</div>${name('wonNear')}</div>` +
    `<span class="sr" role="status">${winnerWords(now).replace('<br>', ' ')}</span>`;
  placeTrophy();
};
const placeTrophy = () => {
  const middle = $('cgMid');
  const box = middle.querySelector('.wonBox');
  // inside the loop. The other boards have no free middle: beside them the panel's place is free, or it lies over them
  const inLoop = boardShape() === 'loop';
  const [left, top, width, height] = panelPlace || (inLoop ? middleSpace() : boardPlace);
  middle.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;transform:none;max-width:none`;
  const isWide = width > height * 1.25;
  const turns = seatRotation.slice(0, S.n);
  const hasReader = turn => turns.includes(turn);
  let form = 'tall';
  if (isWide) {
    if (ownEdges() && !hasReader(0))
      form = 'ends'; // two players, at the short ends
    else form = 'flat';
  }
  box.className = `wonBox ${form}${ownEdges() && (hasReader(180) || form === 'ends') ? ' both' : ''}`;
  box.style.transform = 'translate(-50%,-50%)';
  // the trophy may come closer to the numbers beside the track than cards do: in a narrow loop it needs the room
  const nearer = inLoop && !panelPlace ? 22 : 0;
  const share = panelPlace ? 0.94 : inLoop ? 1 : 0.55;
  const scale = Math.min(
    2.4,
    (width * share + nearer) / box.offsetWidth,
    (height * share) / box.offsetHeight
  );
  box.style.transform = `translate(-50%,-50%) scale(${scale.toFixed(3)})`;
};

const drawEnding = (places, now) => {
  if (!$('race').hidden) showRaceView(false); // the trophy belongs on the board
  $('tbl').className = 'for' + S.n;
  $('tbl').innerHTML = ownEdges() ? places.map(place => endingSeat(place, now)).join('') : endingPanel(now);
  drawTrophy(now);
};

// the pegs of the last points have arrived: on with the ending, if those points won the game
const bringEnding = () => {
  if (!winIsLanding) return;
  winIsLanding = false;
  drawScreen();
  const now = gameNow();
  if (now.won >= 0 && !now.out) confetti(now.won);
};
