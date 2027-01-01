// Where everything sits on the card table: the seats, the board between them and the play panel.
//
// The seats go round the edge of the screen, each turned to face its player, or side by side along the bottom when
// the phone is passed. What is left in the middle is shared by the board and the play panel.
// seatLayout() works it out, puts the board in its place and hands back a style for each seat. It also leaves
// boardPlace, panelPlace (null: the panel sits inside the loop), seatRotation and panelTurn behind for the others to use.
//
// With real cards around the table the guide's panel is the dealer's to read and to tap: it says what the dealer does
// next. So it sits on the dealer's side of the board and is turned to the dealer. The board itself stays as it is.

let boardPlace = [0, 0, 0, 0]; // the board's x, y, width and height
let panelPlace = null; // the play panel's
let seatRotation = [0, 0, 0]; // how far each seat is turned, in degrees
let panelTurn = 0; // how far the play panel is turned: to the dealer, with the guide on and real cards around the table

// The middle shared by the board and the play panel, the way the player at `turn` degrees sees it: the panel on their
// right where the middle is wide for them, and at their own end where it is tall. Gives back [board, panel] as
// [x, y, width, height] on the screen. sizeOfPanel(freeWidth, freeHeight, besideTheBoard) says how much the panel takes
const shareMiddle = ([x, y, width, height], turn, sizeOfPanel) => {
  const onItsSide = Math.abs(turn) === 90;
  const [seenWidth, seenHeight] = onItsSide ? [height, width] : [width, height];
  const beside = seenWidth > seenHeight * 1.15;
  const size = sizeOfPanel(seenWidth, seenHeight, beside);
  // as the player sees them, measured from the top left of the middle
  const seen = beside
    ? [
        [0, 0, seenWidth - size, seenHeight],
        [seenWidth - size, 0, size, seenHeight]
      ]
    : [
        [0, 0, seenWidth, seenHeight - size],
        [0, seenHeight - size, seenWidth, size]
      ];
  if (!turn)
    return seen.map(([seenX, seenY, itsWidth, itsHeight]) => [x + seenX, y + seenY, itsWidth, itsHeight]);
  const angle = (turn * Math.PI) / 180;
  return seen.map(([seenX, seenY, itsWidth, itsHeight]) => {
    // its middle, from the middle of the whole, turned with the player
    const across = seenX + itsWidth / 2 - seenWidth / 2;
    const down = seenY + itsHeight / 2 - seenHeight / 2;
    const centreX = x + width / 2 + across * Math.cos(angle) - down * Math.sin(angle);
    const centreY = y + height / 2 + across * Math.sin(angle) + down * Math.cos(angle);
    const [onScreenWidth, onScreenHeight] = onItsSide ? [itsHeight, itsWidth] : [itsWidth, itsHeight];
    return [
      Math.round(centreX - onScreenWidth / 2),
      Math.round(centreY - onScreenHeight / 2),
      onScreenWidth,
      onScreenHeight
    ];
  });
};

const seatLayout = () => {
  const app = $('app');
  const width = app.clientWidth;
  const height = app.clientHeight;
  const shortSide = Math.min(width, height);
  const lyingWide = width > height;
  const players = S.n;
  // the ending has bars and buttons, which need the depth that digital cards have
  const ending = endingIsShown();
  const realCards = !cardsOn() && !ending;
  // with real cards, partners sitting side by side share a seat
  const seatsInRow = realCards ? sideCount() : players;
  const mostCards = players === 2 ? 6 : 5;

  // how deep a seat is, from the edge of the screen inwards
  const fourInARow = players === 4 && sideBySide() && !realCards; // the buttons have a line of their own
  const depth =
    (newsOn() || (ending && !cardsOn() && !sideBySide() && players < 4) ? 37 : 0) +
    (players === 4 && !sideBySide()
      ? Math.round(Math.max(98, Math.min(170, shortSide * 0.19)))
      : Math.round(Math.max(fourInARow ? 128 : 120, Math.min(176, shortSide * 0.21))));

  const seatAt = (seat, x, y, seatWidth, seatHeight, rotation) => ({
    seat,
    x,
    y,
    seatWidth,
    seatHeight,
    rotation
  });
  const rowOfSeats = rowHeight =>
    [...Array(seatsInRow).keys()].map(seat =>
      seatAt(seat, (seat * width) / seatsInRow, height - rowHeight, width / seatsInRow, rowHeight, 0)
    );
  const asBar = sideBySide() && lyingWide; // side by side on a wide screen: the buttons sit in the seat's header
  const asColumn = sideBySide() && !lyingWide; // side by side on a tall screen: the cards wrap onto rows
  let seats;
  let middle; // the free space, as [x, y, width, height]
  let columnCardWidth = 0;
  let columnHeight = depth;

  if (asBar) {
    seats = rowOfSeats(depth);
    middle = [0, 0, width, height - depth];
  } else if (asColumn) {
    const columnWidth = width / seatsInRow;
    // Three cards to a row, or two in a narrow seat, where three would be too small to read
    const perRow = !realCards && columnWidth < (players === 4 ? 260 : 170) ? 2 : 3;
    const rows = Math.ceil(mostCards / perRow);
    const acrossSeat = Math.floor((columnWidth - 18 - (perRow > 2 ? 14 : 7)) / perRow);
    if (realCards) {
      columnCardWidth = Math.min(46, acrossSeat);
      columnHeight = Math.round(34 + 2 * 46 + 6 + 24);
    } else {
      // One height for the whole game, with room for the fullest moment, so no tap can change the size of the board. The
      // cards are as large as the seat is wide, while the board keeps half of the screen
      const header = players > 2 ? 50 : 32; // in a narrow seat the score is under the name
      const buttons = players === 4 ? 70 : 36;
      const rest = 14 + header + 5 + buttons + 6 + (rows - 1) * 5 + 12;
      columnCardWidth = Math.floor(Math.min(84, acrossSeat, (height / 2 - rest) / rows / 1.4));
      columnHeight = Math.round(rest + rows * columnCardWidth * 1.4);
    }
    seats = rowOfSeats(columnHeight);
    middle = [0, 0, width, height - columnHeight];
  } else if (players === 4) {
    // one on each edge. The long edges get the full length, the other two fit between them
    seats = lyingWide
      ? [
          seatAt(0, depth, height - depth, width - 2 * depth, depth, 0),
          seatAt(1, 0, 0, depth, height, 90),
          seatAt(2, depth, 0, width - 2 * depth, depth, 180),
          seatAt(3, width - depth, 0, depth, height, -90)
        ]
      : [
          seatAt(0, 0, height - depth, width, depth, 0),
          seatAt(1, 0, depth, depth, height - 2 * depth, 90),
          seatAt(2, 0, 0, width, depth, 180),
          seatAt(3, width - depth, depth, depth, height - 2 * depth, -90)
        ];
    middle = [depth, depth, width - 2 * depth, height - 2 * depth];
  } else if (lyingWide && players === 2) {
    // at the two ends
    seats = [seatAt(0, 0, 0, depth, height, 90), seatAt(1, width - depth, 0, depth, height, -90)];
    middle = [depth, 0, width - 2 * depth, height];
  } else if (lyingWide) {
    // at the two ends, and the third along the bottom
    seats = [
      seatAt(0, depth, height - depth, width - 2 * depth, depth, 0),
      seatAt(1, 0, 0, depth, height, 90),
      seatAt(2, width - depth, 0, depth, height, -90)
    ];
    middle = [depth, 0, width - 2 * depth, height - depth];
  } else if (players === 2) {
    // bottom and top
    seats = [seatAt(0, 0, height - depth, width, depth, 0), seatAt(1, 0, 0, width, depth, 180)];
    middle = [0, depth, width, height - 2 * depth];
  } else {
    // bottom and top, and the third on the left
    seats = [
      seatAt(0, 0, height - depth, width, depth, 0),
      seatAt(1, 0, depth, depth, height - 2 * depth, 90),
      seatAt(2, 0, 0, width, depth, 180)
    ];
    middle = [depth, depth, width - depth, height - 2 * depth];
  }

  // going round to the right: the same table in a mirror, so the next player sits on the other side
  if (goesRight() && players > 2) {
    const mirrored = (x, itsWidth) => width - x - itsWidth;
    seats.forEach(place => {
      place.x = mirrored(place.x, place.seatWidth);
      if (Math.abs(place.rotation) === 90) place.rotation = -place.rotation;
    });
    middle[0] = mirrored(middle[0], middle[2]);
  }

  // the middle is shared by the board and the play panel: side by side when it is wide, stacked when it is tall.
  // Inside the loop the board keeps all of it, unless that is too small
  panelPlace = null;
  // the guide's panel is turned to the dealer, once there is one: real cards around the table, with the guide on
  const forTheDealer = realCards && guideOn() && !sideBySide() && S.log.length > 0;
  const dealerSeat = players === 4 ? gameNow().dealer : sideOf(gameNow().dealer);
  panelTurn = forTheDealer ? seats.find(place => place.seat === dealerSeat).rotation : 0;
  // Around the table there is no panel: the board has the middle to itself
  const trophyInLoop = ending && boardShape() === 'loop';
  if (!aroundTheTable() && !trophyInLoop && (!playAreaInLoop() || Math.min(middle[2], middle[3]) < 240)) {
    // with the words on every player's news line the panel holds only Undo and Next, so it is slim and the board grows
    const onlyButtons = realCards && wordsOnNews();
    const sizeOfPanel = (freeWidth, freeHeight, besideTheBoard) => {
      if (besideTheBoard)
        return onlyButtons
          ? Math.round(Math.max(132, Math.min(190, freeWidth * 0.22)))
          : Math.round(Math.max(206, Math.min(340, freeWidth * 0.36)));
      if (onlyButtons) return 82;
      return realCards
        ? Math.round(Math.max(196, Math.min(250, freeHeight * 0.45)))
        : Math.round(Math.max(150, Math.min(210, freeHeight * 0.36)));
    };
    [middle, panelPlace] = shareMiddle(middle, panelTurn, sizeOfPanel);
  }

  boardPlace = middle;
  const [boardX, boardY, boardWidth, boardHeight] = middle;
  const boardStyle = `position:absolute;left:${boardX}px;top:${boardY}px;width:${boardWidth}px;height:${boardHeight}px`;
  const board = $('board');
  if (board.style.cssText !== boardStyle) board.style.cssText = boardStyle;

  // Each seat is drawn upright and then turned about its middle, so a seat on the left or right edge is placed by its
  // centre. Its cards are as wide as the seat allows
  return seats.map(({ seat, x, y, seatWidth, seatHeight, rotation }) => {
    const onItsSide = Math.abs(rotation) === 90;
    const length = onItsSide ? seatHeight : seatWidth;
    const roomForCards = length - 18 - (asBar ? 0 : 112) - (mostCards - 1) * 5;
    const cardWidth = asColumn
      ? columnCardWidth
      : Math.floor(Math.max(20, Math.min((depth - (newsOn() ? 37 : 0)) * 0.38, roomForCards / mostCards)));
    const left = onItsSide ? x + depth / 2 - length / 2 : x;
    const top = onItsSide ? y + seatHeight / 2 - depth / 2 : y;
    const side = sideOf(seat);
    seatRotation[seat] = rotation;
    return {
      seat,
      asColumn,
      asBar,
      length,
      depth,
      isWide: aroundTheTable() && length >= LAYOUT_SIZES.wideSeat,
      css:
        `left:${left}px;top:${top}px;width:${length}px;height:${asColumn ? columnHeight : depth}px;` +
        `transform:rotate(${rotation}deg);--cw:${cardWidth}px;--c:var(--w${side});--t:var(--t${side})`
    };
  });
};

// Fit what is in the play panel to its place: beside the board, or inside the loop. It is laid out at its own size and
// then scaled up or down
const fitPlayPanel = () => {
  const content = $('cgMid');
  const panel = $('cgPan');
  if (content.classList.contains('faces')) return placeMiddle();
  if (content.hidden || !tableOn()) {
    panel.hidden = true;
    return;
  }
  const realCards = !cardsOn();
  const board = $('board');
  content.style.cssText = ''; // around the table it had the size of the whole loop
  let centreX, centreY, freeWidth, freeHeight, largestScale, widestReal, narrowing;
  if (panelPlace) {
    const [x, y, width, height] = panelPlace;
    panel.style.cssText = `left:${x + 5}px;top:${y + 5}px;width:${width - 10}px;height:${height - 10}px`;
    centreX = x + width / 2 + 3;
    centreY = y + height / 2;
    freeWidth = width - 36;
    freeHeight = height - 24;
    largestScale = 1.7;
    widestReal = 380;
    narrowing = 1.05;
  } else {
    // the loop's own free space, if the board on screen was drawn at this size. If not, a fair guess until it is
    const inner =
      drawnBoard && drawnBoard.inner && Math.abs(drawnBoard.width - board.clientWidth) < 2
        ? drawnBoard.inner
        : null;
    centreX = board.offsetLeft + board.clientWidth / 2;
    centreY = board.offsetTop + board.clientHeight / 2;
    freeWidth = (inner ? inner.x1 - inner.x0 : board.clientWidth * 0.6) - 30;
    freeHeight = (inner ? inner.y1 - inner.y0 : board.clientHeight * 0.55) - 26;
    // larger on a tablet or a computer, where the loop has the room
    largestScale = Math.min(2.3, Math.max(1.6, Math.min(board.clientWidth, board.clientHeight) / 280));
    widestReal = 340;
    narrowing = 1.12;
  }
  panel.hidden = !panelPlace;
  // The guide's panel is turned to the dealer. The mirrored words have one copy turned to each of the two players, so
  // that whole block is turned with the first seat: lying on its side when the players sit at the two ends of a wide
  // screen. Turned on its side, its width lies along the height
  const turn = panelTurn || (realCards && content.querySelector('.rmir') ? seatRotation[0] : 0);
  if (Math.abs(turn) === 90) [freeWidth, freeHeight] = [freeHeight, freeWidth];
  const onlyButtons = realCards && !!content.querySelector('.rt.only');
  const stacked = freeHeight > freeWidth * 0.8; // tall: what is in the panel goes one under the other
  const realWidth = Math.min(widestReal, freeWidth);
  content.classList.toggle('dock', !!panelPlace);
  content.style.maxWidth = stacked ? Math.max(212, Math.round(freeWidth / narrowing)) + 'px' : 'none';
  // only Undo and Next: one over the other where the panel is tall, side by side where it is wide
  if (onlyButtons) content.style.width = (stacked ? 150 : 270) + 'px';
  else content.style.width = realCards ? Math.max(236, realWidth) + 'px' : '';
  content.classList.toggle('nar', realCards && (onlyButtons ? stacked : realWidth < 300));
  content.classList.toggle('stack', stacked);
  content.style.left = centreX + 'px';
  content.style.top = centreY + 'px';
  content.style.transform = 'translate(-50%,-50%)'; // measured at its own size first
  const scale = Math.min(largestScale, freeWidth / content.offsetWidth, freeHeight / content.offsetHeight);
  content.style.transform = `translate(-50%,-50%) rotate(${turn}deg) scale(${scale.toFixed(3)})`;
};
