// Banners, flying points, puffs, the counting-up score, the shake, confetti.
// Each one does nothing when effects are off, except the banner and the flash, which carry words.

// a banner across the top of the board for a comeback or a change of lead; it never takes a tap
let bannerTimer = 0;
const showBanner = (side, title, smallWords, showFor = 3600) => {
  const banner = $('alert');
  clearTimeout(bannerTimer);
  banner.className = 'c' + side;
  banner.style.animationDuration = showFor + 'ms';
  banner.innerHTML = `${safeText(title)}<small>${safeText(smallWords)}</small>`;
  // reading the width makes the browser start the animation again from the beginning
  void banner.offsetWidth;
  banner.classList.add('go');
  bannerTimer = setTimeout(() => {
    banner.className = '';
    banner.textContent = '';
  }, showFor);
};
// big scores: the points fly from the button to the peg, the score counts up and pops, and the board shakes when the
// peg lands. tapped: the button the points fly from. Without one they fly from the side's score
function flyPoints(tapped, side, points) {
  if (effectsOff() || !drawnBoard) return;
  const startBox = (tapped && tapped.offsetParent ? tapped : $('o' + side)).getBoundingClientRect(),
    boardBox = $('svg').getBoundingClientRect();
  let targetX = boardBox.left + boardBox.width / 2,
    targetY = boardBox.top + boardBox.height / 2;
  if ($('race').hidden) {
    const pegPoint = $('l' + side).getPointAtLength(drawnBoard.placeOf[side](gameNow().score[side]));
    targetX = boardBox.left + pegPoint.x;
    targetY = boardBox.top + pegPoint.y;
  }
  const flyer = document.createElement('div'),
    startX = startBox.left + startBox.width / 2,
    startY = startBox.top + startBox.height / 2,
    acrossBy = targetX - startX,
    downBy = targetY - startY;
  flyer.className = 'fly c' + side;
  flyer.textContent = '+' + points;
  flyer.style.cssText = `left:${startX}px;top:${startY}px;font-size:${22 + Math.min(points, 24)}px`;
  pageBody.append(flyer);
  const animation = flyer.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0.3 },
      {
        transform: `translate(calc(-50% + ${acrossBy * 0.5}px),calc(-50% + ${downBy * 0.5 - 34}px)) scale(1.2)`,
        opacity: 1,
        offset: 0.45
      },
      { transform: `translate(calc(-50% + ${acrossBy}px),calc(-50% + ${downBy}px)) scale(.45)`, opacity: 0.1 }
    ],
    { duration: 620 + Math.min(points, 24) * 12, easing: 'ease-in-out' }
  );
  animation.onfinish = animation.oncancel = () => flyer.remove();
}
// a puff of dust round the peg as it lands, in the theme's puff colour. Only with scenery on
const puffAtPeg = side => {
  if (effectsOff() || !sceneryOn() || !drawnBoard || !$('race').hidden) return;
  const drawing = $('svg'),
    pegPoint = $('l' + side).getPointAtLength(drawnBoard.placeOf[side](gameNow().score[side])),
    svgKind = 'http://www.w3.org/2000/svg';
  for (let puffNumber = 0; puffNumber < 8; puffNumber++) {
    const dot = document.createElementNS(svgKind, 'circle'),
      angle = (puffNumber * Math.PI) / 4 + 0.3,
      distance = 16 + (puffNumber % 3) * 7;
    dot.setAttribute('cx', pegPoint.x);
    dot.setAttribute('cy', pegPoint.y);
    dot.setAttribute('r', 2.2 + (puffNumber % 2));
    dot.setAttribute('fill', theme().puff);
    drawing.append(dot);
    const animation = dot.animate(
      [
        { transform: 'translate(0,0)', opacity: 1 },
        {
          transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance - 6}px)`,
          opacity: 0
        }
      ],
      { duration: 520, easing: 'ease-out' }
    );
    animation.onfinish = animation.oncancel = () => dot.remove();
  }
};
// the score on the panel counts up from the old score to the new one
let countUpFrame = 0;
const countUpScore = (side, from, to) => {
  cancelAnimationFrame(countUpFrame);
  if (effectsOff() || from === to) return;
  const scoreText = $('o' + side),
    startTime = performance.now(),
    duration = Math.min(700, 220 + (to - from) * 28);
  scoreText.classList.remove('pop');
  void scoreText.offsetWidth;
  scoreText.classList.add('pop');
  const frame = time => {
    const progress = Math.min(1, Math.max(0, (time - startTime) / duration));
    scoreText.textContent = Math.round(from + (to - from) * progress);
    if (progress < 1) countUpFrame = requestAnimationFrame(frame);
  };
  frame(startTime);
};
// the board shakes for 12 points or more, and harder for 20 or more
const shakeBoard = points => {
  const strength = points >= 20 ? 'sh2' : points >= 12 ? 'sh1' : '',
    drawing = $('svg');
  if (!strength || effectsOff() || !drawing) return;
  drawing.classList.remove('sh1', 'sh2');
  void drawing.getBoundingClientRect();
  drawing.classList.add(strength);
  setTimeout(() => drawing.classList.remove(strength), 700);
};
// ---- the hand's points, then who deals ----
// When a hand is over, every player sees what their side made in it, large, over their own seat or panel and turned to
// them. It goes by itself after HAND_POINTS_SHOWN, and sooner at a tap. points: what each side made, by side.
//
// With real cards and the guide off nothing else says who deals next. So the dealer's own place then turns amber and
// says it, for DEALER_SHOWN or until a tap, and after that the dealer's name keeps an amber pill.
let handPointsTimer = 0;
let handShowStage = ''; // what is shown now: 'points', 'dealer' or nothing
let handShowTaps = 0; // how long the list of taps was then. After another tap the game has moved on
const clearHandPoints = () => {
  clearTimeout(handPointsTimer);
  handShowStage = '';
  document.querySelectorAll('.hpts').forEach(shown => shown.remove());
};
// Every player's own place, as [place, side, players]. A seat of the table is a player's, and scores for that player's
// side: only with real cards side by side does a seat belong to a whole side. A panel of the main screen is a side's
const playerPlaces = () => {
  const seats = [...document.querySelectorAll('#tbl .seat')].filter(seat => seat.offsetParent);
  if (!seats.length) return sideNumbers().map(side => [$('pl' + side), side, playersOf(side)]);
  const seatIsPlayer = cardsOn() || !sideBySide();
  return seats.map(seat => {
    const number = +seat.id.slice(4);
    return seatIsPlayer ? [seat, sideOf(number), [number]] : [seat, number, playersOf(number)];
  });
};
const playersOf = side => [...Array(S.n).keys()].filter(player => sideOf(player) === side);
const dealerScreenOn = () => !cardsOn() && !guideOn();
const overlayClasses = place =>
  (effectsOff() ? ' still' : '') + (place.clientWidth < NARROW_PLACE ? ' tall' : '');

const showHandPoints = points => {
  clearHandPoints();
  const now = gameNow();
  playerPlaces().forEach(([place, side]) => {
    if (!place || points[side] === undefined) return;
    const narrow = place.clientWidth < NARROW_PLACE;
    const size = Math.round(
      Math.max(
        34,
        Math.min(74, place.clientHeight * (narrow ? 0.42 : 0.5), narrow ? place.clientWidth * 0.4 : 74)
      )
    );
    place.insertAdjacentHTML(
      'beforeend',
      `<div class="hpts${overlayClasses(place)}" aria-hidden="true"><b style="font-size:${size}px">+${points[side]}</b>` +
        `<span>this hand<small>total ${now.score[side]}</small></span></div>`
    );
  });
  handShowStage = 'points';
  handShowTaps = S.log.length;
  handPointsTimer = setTimeout(afterHandPoints, HAND_POINTS_SHOWN);
  $('live').textContent =
    'This hand: ' +
    sideNumbers()
      .map(side => `${sideName(side)} ${points[side]}`)
      .join(', ') +
    (dealerScreenOn() ? `. ${playerName(now.dealer)} deals` : ''); // for a screen reader
};
// when the points have had their time, or were tapped away
const afterHandPoints = () => {
  const stillThisHand = S.log.length === handShowTaps && gameNow().won < 0;
  if (handShowStage === 'points' && dealerScreenOn() && stillThisHand) showDealer();
  else clearHandPoints();
};
const showDealer = () => {
  clearHandPoints();
  const { dealer } = gameNow();
  const [place] = playerPlaces().find(([, , players]) => players.includes(dealer)) || [];
  if (!place) return;
  place.insertAdjacentHTML(
    'beforeend',
    `<div class="hpts dlr${overlayClasses(place)}" aria-hidden="true">${CARDS_ICON}` +
      `<span><b>${safeText(playerName(dealer))} deals</b><small>${safeText(possessiveName(dealer))} crib this hand</small></span></div>`
  );
  handShowStage = 'dealer';
  handPointsTimer = setTimeout(clearHandPoints, DEALER_SHOWN);
};
// a tap on what is shown: the points make way for who deals, and that is put away
const tapHandShow = () => (handShowStage === 'points' ? afterHandPoints() : clearHandPoints());
// ---- the points of a card played ----
// Large over the seat of the player who made them, turned to that player and in their colour, so that everyone sees who
// scored and how much. It lasts PLAY_POINTS_SHOWN and taps pass through it: the play does not wait. It is laid over the
// seat and not put into it, because the table is drawn again at every move.
const clearPlayPoints = () => document.querySelectorAll('.ppts').forEach(shown => shown.remove());
const showPlayPoints = () => {
  const made = playPointsToShow;
  playPointsToShow = [];
  clearPlayPoints();
  const now = gameNow();
  [...new Set(made.map(({ p }) => p))].forEach(seat => {
    const place = $('seat' + seat);
    if (!place || !place.offsetParent) return;
    const mine = made.filter(({ p }) => p === seat);
    const points = mine.reduce((sum, { n }) => sum + n, 0);
    const narrow = place.clientWidth < NARROW_PLACE;
    const size = Math.round(
      Math.max(
        34,
        Math.min(74, place.clientHeight * (narrow ? 0.42 : 0.5), narrow ? place.clientWidth * 0.4 : 74)
      )
    );
    const colours = getComputedStyle(place);
    const shown = document.createElement('div');
    shown.className = 'hpts ppts' + overlayClasses(place);
    shown.setAttribute('aria-hidden', 'true');
    shown.style.cssText = `${place.style.cssText};--c:${colours.getPropertyValue('--c')};--t:${colours.getPropertyValue('--t')}`;
    shown.innerHTML =
      `<b style="font-size:${size}px">+${points}</b>` +
      `<span>${safeText(mine.map(({ w }) => w).join(' and '))}<small>total ${now.score[sideOf(seat)]}</small></span>`;
    $('tbl').after(shown);
    setTimeout(() => shown.remove(), PLAY_POINTS_SHOWN);
  });
};

// what each side made in the hand that is being played now, from the list of taps
const pointsThisHand = () => gameStory(S.log, S.n, S.first).rows.pop().pts;

// a few words in the middle of the board, in the side's colour, for a little over a second
let flashTimer = 0;
const flashWords = (side, text) => {
  const flashBox = $('flash');
  clearTimeout(flashTimer);
  flashBox.className = 'c' + side;
  flashBox.textContent = text;
  void flashBox.offsetWidth;
  flashBox.classList.add('go');
  flashTimer = setTimeout(() => {
    flashBox.className = '';
    flashBox.textContent = '';
  }, 1300);
};
// 54 pieces of confetti in the winner's colours. It sits above everything, sheets included
function confetti(side) {
  if (effectsOff()) return;
  const party = document.createElement('div');
  party.id = 'party';
  party.setAttribute('aria-hidden', 'true');
  if (party.showPopover === undefined) return;
  party.popover = 'manual';
  const colours = [`var(--p${side})`, '#fff', `var(--q${side})`, '#f5b915'];
  party.innerHTML = Array.from(
    { length: 54 },
    (_, piece) =>
      `<i style="left:${Math.random() * 100}%;background:${colours[piece % 4]};--x:${Math.random() * 120 - 60}px;--r:${Math.random() * 900 - 450}deg;--s:${1.1 + Math.random() * 0.7}s;--d:${Math.random() * 0.35}s"></i>`
  ).join('');
  document.querySelector('#party')?.remove();
  pageBody.append(party);
  try {
    party.showPopover();
  } catch (error) {}
  setTimeout(() => party.remove(), 2300);
}
