// The skunk: its drawing, its waves and its warnings.
// It waves when a peg passes a skunk line, warns a player who is in danger, and turns up at the end with a stink cloud
// or two.

// the grey outline every part of the skunk shares
const SKUNK_OUTLINE = 'stroke="#aab2bf" stroke-width="1.5"';
// the skunk. eye: open, wink or sorry. wave: its arm is up and waving. clouds: how many stink clouds, 0 to 2
const skunkPicture = (eye, wave, clouds) => {
  const eyeMarkup = {
    open: '<ellipse cx="12" cy="-9" rx="5" ry="5.6" fill="#fff"/><circle cx="13.5" cy="-8.5" r="2.7" fill="#111"/><path d="M6-14.500l12 1.5" stroke="#16181d" stroke-width="3"/>',
    wink: '<path d="M7-8q5-5 10 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    sorry:
      '<ellipse cx="12" cy="-8" rx="5" ry="5.6" fill="#fff"/><circle cx="12" cy="-5.500" r="2.7" fill="#111"/><path d="M6-16l11 4" stroke="#fff" stroke-width="1.8"/>'
  }[eye];
  const cloud = (x, y, scale) =>
    `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 0c-22 4-36-10-30-26-14-8-10-30 8-30 2-16 26-20 34-6 14-8 32 4 26 20 14 6 12 28-6 30-4 14-24 18-32 12z" fill="#9bd34a" stroke="#e9f7c8" stroke-width="2"/><path d="M-12-44q-7-8 0-15t0-15M6-50q-7-8 0-15t0-15M24-44q-7-8 0-15t0-15" stroke="#9bd34a" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>`;
  const arm = wave
    ? `<g class="skw"><path d="M-6 14-30-12" stroke="#aab2bf" stroke-width="11" stroke-linecap="round"/><path d="M-6 14-30-12" stroke="#16181d" stroke-width="8" stroke-linecap="round"/><circle cx="-32" cy="-14" r="5.5" fill="#16181d" ${SKUNK_OUTLINE}/></g>`
    : `<ellipse cx="-13" cy="26" rx="4.5" ry="8" fill="#16181d" ${SKUNK_OUTLINE}/>`;
  return `<svg viewBox="${clouds ? -100 : -66} -66 ${clouds ? 148 : 114} 120" aria-hidden="true">${clouds ? cloud(-62, -2, 0.36) : ''}${clouds > 1 ? cloud(-84, -22, 0.29) : ''}
<path d="M-10 44C-44 40-58 2-46-28-34-54 0-60 10-42 15-31 6-22-3-26-1-38-18-38-25-22-33-5-24 16-8 24Z" fill="#16181d" ${SKUNK_OUTLINE}/>
<path d="M-12 35C-33 27-40 0-32-20-25-36-8-39-2-32" stroke="#f3f4f6" stroke-width="9" fill="none" stroke-linecap="round"/>
<ellipse cx="-8" cy="46" rx="9" ry="5" fill="#16181d" ${SKUNK_OUTLINE}/><ellipse cx="10" cy="46" rx="9" ry="5" fill="#16181d" ${SKUNK_OUTLINE}/>
<path d="M-15 46C-24 30-17 9 1 5 18 9 24 30 15 46Z" fill="#16181d" ${SKUNK_OUTLINE}/><path d="M-5 44C-9 34-6 22 1 20 8 22 10 34 7 44Z" fill="#f3f4f6"/>
<ellipse cx="14" cy="27" rx="4.500" ry="8" fill="#16181d" ${SKUNK_OUTLINE}/>
<circle cx="-7" cy="-22" r="6.5" fill="#16181d" ${SKUNK_OUTLINE}/><circle cx="12" cy="-26" r="6.5" fill="#16181d" ${SKUNK_OUTLINE}/><circle cx="-7" cy="-22" r="3" fill="#e58aa8"/><circle cx="12" cy="-26" r="3" fill="#e58aa8"/>
<path d="M-14-7C-14-21 0-27 9-25 19-23 24-17 30-5 32-1 31 5 26 6 19 9 12 11 3 10-8 9-14 3-14-7Z" fill="#16181d" ${SKUNK_OUTLINE} stroke-linejoin="round"/>
<path d="M24-3Q13-12 2-25" stroke="#f3f4f6" stroke-width="6" fill="none" stroke-linecap="round"/>
<ellipse cx="28.500" cy="1" rx="3.4" ry="2.8" fill="#e58aa8"/>${eyeMarkup}<path d="M14 5.500q5 4 11 1" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>${arm}</svg>`;
};
// the timer that takes the skunk away again, and the hand in which the warning was last given
let skunkTimer = 0,
  warnedAbout = '';
// Show the skunk beside this side's peg at this score, with words above it, for so long. With the race view up it
// sits in the middle. It is kept inside the board
function showSkunk(side, score, words, eye, wave, showFor) {
  const skunk = $('skunk'),
    board = $('board'),
    boardWidth = board.clientWidth,
    boardHeight = board.clientHeight,
    size = Math.max(62, Math.min(Math.min(boardWidth, boardHeight) * 0.36, 120));
  let x = boardWidth / 2,
    y = boardHeight / 2 + size * 0.45;
  if ($('race').hidden && drawnBoard) {
    const pegPoint = $('l' + side).getPointAtLength(drawnBoard.placeOf[side](score));
    x = pegPoint.x;
    y = pegPoint.y - 10;
  }
  const topRoom = size * 0.92 + (words ? 34 : 0) + 4;
  x = Math.max(size / 2 + 6, Math.min(boardWidth - size / 2 - 6, x));
  y = Math.max(topRoom, Math.min(boardHeight - 2, y));
  clearTimeout(skunkTimer);
  $('skSay').textContent = words;
  $('skArt').innerHTML = skunkPicture(eye, wave, 0);
  skunk.style.cssText = `left:${x}px;top:${y}px;width:${size}px;--d:${showFor}ms`;
  skunk.hidden = false;
  skunk.classList.remove('go');
  void skunk.offsetWidth;
  skunk.classList.add('go');
  skunkTimer = setTimeout(() => {
    skunk.hidden = true;
  }, showFor);
}
const hideSkunk = () => {
  clearTimeout(skunkTimer);
  $('skunk').hidden = true;
};
// in danger: someone is within 15 of winning and this player is still behind a skunk line. The player furthest behind
// is told how many more they need, once a hand
function warnOfSkunk() {
  const now = gameNow();
  if (!skunkOn() || now.won >= 0 || now.out) return;
  const bestScore = Math.max(...now.score, now.pace);
  if (bestScore < GOAL - 15) return;
  const sideInDanger = sideNumbers()
      .filter(side => now.score[side] < 91 && now.score[side] < bestScore)
      .sort((first, second) => now.score[first] - now.score[second])[0],
    handKey = S.games.length + ':' + now.hand;
  if (sideInDanger === undefined || warnedAbout === handKey) return;
  warnedAbout = handKey;
  const pointsNeeded = (now.score[sideInDanger] < 61 ? 61 : 91) - now.score[sideInDanger];
  showSkunk(
    sideInDanger,
    now.score[sideInDanger],
    `${pointsNeeded} more, ${shortName(sideInDanger)}…`,
    'wink',
    false,
    3600
  );
}
