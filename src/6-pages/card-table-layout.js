// Where everything sits on the card table: the seats, the board between them and the play panel.
//
// The seats go round the edge of the screen, each turned to face its player, or side by side along the bottom when
// the phone is passed. What is left in the middle is shared by the board and the play panel.
// seatLayout() works it out, puts the board in its place and hands back a style for each seat. It also leaves
// boardPlace, panelPlace (null: the panel sits inside the loop) and seatRotation behind for the others to use.

let boardPlace = [0, 0, 0, 0]; // the board's x, y, width and height
let panelPlace = null; // the play panel's
let seatRotation = [0, 0, 0]; // how far each seat is turned, in degrees
let extraSeatHeight = 0; // side by side on a tall screen: what the fullest seat needs on top of the sum below
let extraHeightFor = ''; // the screen that was measured on

const seatLayout = () => {
  const app = $('app');
  const width = app.clientWidth;
  const height = app.clientHeight;
  const shortSide = Math.min(width, height);
  const lyingWide = width > height;
  const players = S.n;
  const realCards = !cardsOn();
  // with real cards, partners sitting side by side share a seat
  const seatsInRow = realCards ? sideCount() : players;
  const mostCards = players === 2 ? 6 : 5;

  // how deep a seat is, from the edge of the screen inwards
  const depth =
    players === 4 && !sideBySide()
      ? Math.round(Math.max(98, Math.min(170, shortSide * 0.19)))
      : Math.round(Math.max(120, Math.min(176, shortSide * 0.21)));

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
    const fourHands = players === 4 && !realCards; // two cards to a row instead of three
    columnCardWidth = Math.floor(
      fourHands
        ? Math.min(46, (width / players - 18 - 5) / 2)
        : Math.min(46, (width / seatsInRow - 18 - 10) / 3)
    );
    // drawCardTable measures the seats and asks for more height when something does not fit. A new screen starts again
    const screen = width + 'x' + height + 'x' + players;
    if (extraHeightFor !== screen) {
      extraHeightFor = screen;
      extraSeatHeight = 0;
    }
    if (realCards) columnHeight = Math.round(34 + 2 * 46 + 6 + 24);
    else {
      const needed = fourHands
        ? 32 + 3 * columnCardWidth * 1.4 + 10 + 74 + 30
        : 32 + 2 * columnCardWidth * 1.4 + 5 + 38 + 30;
      columnHeight = Math.round(needed) + extraSeatHeight;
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

  // the middle is shared by the board and the play panel: side by side when it is wide, stacked when it is tall.
  // Inside the loop the board keeps all of it, unless that is too small
  panelPlace = null;
  if (!playAreaInLoop() || Math.min(middle[2], middle[3]) < 240) {
    const [x, y, freeWidth, freeHeight] = middle;
    if (freeWidth > freeHeight * 1.15) {
      const panelWidth = Math.round(Math.max(206, Math.min(340, freeWidth * 0.36)));
      middle = [x, y, freeWidth - panelWidth, freeHeight];
      panelPlace = [x + freeWidth - panelWidth, y, panelWidth, freeHeight];
    } else {
      const panelHeight = realCards
        ? Math.round(Math.max(196, Math.min(250, freeHeight * 0.45)))
        : Math.round(Math.max(150, Math.min(210, freeHeight * 0.36)));
      middle = [x, y, freeWidth, freeHeight - panelHeight];
      panelPlace = [x, y + freeHeight - panelHeight, freeWidth, panelHeight];
    }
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
      : Math.floor(Math.max(20, Math.min(depth * 0.38, roomForCards / mostCards)));
    const left = onItsSide ? x + depth / 2 - length / 2 : x;
    const top = onItsSide ? y + seatHeight / 2 - depth / 2 : y;
    const side = sideOf(seat);
    seatRotation[seat] = rotation;
    return {
      seat,
      asColumn,
      asBar,
      css:
        `left:${left}px;top:${top}px;width:${length}px;height:${asColumn ? columnHeight : depth}px;` +
        `transform:rotate(${rotation}deg);--cw:${cardWidth}px;--c:var(--p${side});--t:var(--t${side})`
    };
  });
};

// Fit what is in the play panel to its place: beside the board, or inside the loop. It is laid out at its own size and
// then scaled up or down
const fitPlayPanel = () => {
  const content = $('cgMid');
  const panel = $('cgPan');
  if (content.hidden || !tableOn()) {
    panel.hidden = true;
    return;
  }
  const realCards = !cardsOn();
  const board = $('board');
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
    largestScale = 1.6;
    widestReal = 340;
    narrowing = 1.12;
  }
  panel.hidden = !panelPlace;
  const stacked = freeHeight > freeWidth * 0.8; // tall: what is in the panel goes one under the other
  const realWidth = Math.min(widestReal, freeWidth);
  content.classList.toggle('dock', !!panelPlace);
  content.style.maxWidth = stacked ? Math.round(freeWidth / narrowing) + 'px' : 'none';
  content.style.width = realCards ? Math.max(236, realWidth) + 'px' : '';
  content.classList.toggle('nar', realCards && realWidth < 300);
  content.classList.toggle('stack', stacked);
  content.style.left = centreX + 'px';
  content.style.top = centreY + 'px';
  content.style.transform = 'translate(-50%,-50%)'; // measured at its own size first
  const scale = Math.min(largestScale, freeWidth / content.offsetWidth, freeHeight / content.offsetHeight);
  content.style.transform = `translate(-50%,-50%) scale(${scale.toFixed(3)})`;
};
