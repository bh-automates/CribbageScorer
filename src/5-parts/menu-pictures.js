// The Menu's pictures that are drawn from the real things: each board's own track, the play area, the skunk and the
// pacer. The plain line drawings are in 3-tables/icons.js.

// the track of each board, small, in a picture 48 wide and 44 high. The loop and the hill come from the same lines
// the board is drawn along, so a tile looks like the board it picks
const BOARD_THUMBS = {
  loop: () => loopCentreLine(6, 5, 42, 39, 11, 9),
  hill: () => hillCentreLine(10, 38, 39, 3.2, 7.4, 3),
  // the classic board: four straight rows, joined by three turns
  classic: () => 'M8 39V10a5.3 5.3 0 0 1 10.6 0v24a5.3 5.3 0 0 0 10.6 0V10a5.3 5.3 0 0 1 10.6 0v29'
};
const boardThumbPath = (shape, more = '') => {
  const line = BOARD_THUMBS[shape]();
  const d =
    typeof line === 'string'
      ? line
      : line.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  return `<path d="${d}"${more}/>`;
};
const boardThumb = shape =>
  `<svg class="th" viewBox="0 0 48 44" aria-hidden="true">${boardThumbPath(shape)}</svg>`;
// where the play area sits: the loop is faint and the play area is the solid block, so the tile does not read as
// one more board
const PLAY_AREA_THUMBS = {
  in: () =>
    boardThumbPath('loop', ' class="faint"') +
    '<rect class="blk" x="15" y="15" width="18" height="14" rx="3"/>',
  side: () =>
    boardThumbPath('loop', ' class="faint" transform="translate(7 0) scale(.72)"') +
    '<rect class="blk" x="5" y="37" width="38" height="16" rx="4"/>'
};
const playAreaThumb = where =>
  `<svg class="th thl" viewBox="0 0 48 ${where === 'in' ? 44 : 56}" aria-hidden="true">${PLAY_AREA_THUMBS[where]()}</svg>`;

// a tile's picture, by the name in its data-i
const MENU_PICTURES = {
  loop: () => boardThumb('loop'),
  classic: () => boardThumb('classic'),
  hill: () => boardThumb('hill'),
  areaIn: () => playAreaThumb('in'),
  areaSide: () => playAreaThumb('side'),
  // the app's own skunk, waving, on a pale disc so that it shows on a dark tile too, and the pacer's token of the theme
  // in use
  skunk: () => `<span class="disc">${skunkPicture('open', true, 0)}</span>`,
  pacer: () => `<svg viewBox="-17 -17 34 34" aria-hidden="true">${pacerToken(14)}</svg>`
};
const menuPicture = name =>
  MENU_PICTURES[name]
    ? MENU_PICTURES[name]()
    : `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${MENU_ICONS[name]}</svg>`;
