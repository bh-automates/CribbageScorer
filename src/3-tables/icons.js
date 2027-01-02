// The small line drawings on buttons.

// two cards: marks who has the crib
const CARDS_ICON =
  '<svg class="cr" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7.5" width="11.5" height="14" rx="2.2"/><path d="M8.5 3.6 18 2.5a2.2 2.2 0 0 1 2.5 1.9l1.3 10.8a2.2 2.2 0 0 1-1.9 2.4l-1.6.2"/></svg>';

// a tick: the background in use, and "add" on the 10 keys
const TICK_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

// nine dots: the pad for bigger scores
const PAD_ICON =
  '<svg viewBox="0 0 15 15" aria-hidden="true">' +
  [2, 7.5, 13].flatMap(y => [2, 7.5, 13].map(x => `<circle cx="${x}" cy="${y}" r="1.9"/>`)).join('') +
  '</svg>';

// a little calculator: the count pad
const COUNT_PAD_ICON =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="M8 6.5h8M8 12h.01M12 12h.01M16 12h.01M8 17h.01M12 17h.01M16 17h.01"/></svg>';

// full screen: going in, and coming out
const FULL_SCREEN_ICONS = {
  full: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
  exit: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>'
};
// the ⋯ menu on the card table, and what is in it
const MORE_ICON =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';
const CLOSE_ICON =
  '<svg class="xi" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const QUICK_ICON =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 14h6l-1 7 8-11h-6z"/></svg>';
// the lock beside Hide, with digital cards: open, and shut once a player keeps their cards on one tap
const LOCK_ICONS = {
  open: '<svg class="lki" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/></svg>',
  shut: '<svg class="lki" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
};
const UNDO_ICON =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
const SCORECARD_ICON =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5M4 19h16M8 15l4-5 3 3 4-6"/></svg>';

// "erase" on the 10 keys
const ERASE_ICON =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 5H9l-6.5 7L9 19h11.5A1.5 1.5 0 0 0 22 17.5v-11A1.5 1.5 0 0 0 20.5 5z"/><path d="m17 9.5-5 5M12 9.5l5 5"/></svg>';

// The Menu's line drawings: one for each card's heading and one for each tile. Each is the inside of a 24 by 24 picture.
// The boards, the play area, the skunk and the pacer are not here: those are drawn from the real things, in
// 5-parts/menu-pictures.js
const MENU_ICONS = {
  // the headings of the cards
  players:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M16 5a3.5 3.5 0 0 1 0 6M18 14c2.5.6 4 2.5 4 6"/>',
  seat: '<rect x="6" y="9" width="12" height="6" rx="1.5"/><circle cx="12" cy="4.5" r="1.8"/><circle cx="12" cy="19.5" r="1.8"/>',
  game: '<path d="M4 19V5M4 19h16M8 15l4-5 3 3 4-6"/>',
  won: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>',
  app: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.5"/>',
  how: '<rect x="3" y="7.5" width="11.5" height="14" rx="2.2"/><path d="M8.5 3.6 18 2.5a2.2 2.2 0 0 1 2.5 1.9l1.3 10.8a2.2 2.2 0 0 1-1.9 2.4l-1.6.2"/>',
  board:
    '<rect x="3" y="6" width="18" height="12" rx="6"/><rect x="7.5" y="10" width="9" height="4" rx="2"/>',
  extras: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
  theme: '<path d="M3 18 9 8l4 6 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>',
  look: '<path d="M12 4a8 8 0 1 0 0 16c1.5 0 2-1 1.5-2-.6-1.2.2-2.5 1.7-2.5H17a3 3 0 0 0 3-3A8.2 8.2 0 0 0 12 4z"/><path d="M8.5 11v.01M11 8v.01M15 8.5v.01"/>',
  pegs: '<circle cx="12" cy="7.5" r="3.5"/><path d="M8 20l1.5-8h5L16 20z"/>',
  colours:
    '<circle cx="8" cy="10" r="4.5"/><circle cx="16" cy="10" r="4.5"/><circle cx="12" cy="15.5" r="4.5"/>',
  reading:
    '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  // the tiles
  seatTable:
    '<rect x="8" y="9" width="8" height="6" rx="1.5"/><circle cx="12" cy="4" r="2"/><circle cx="12" cy="20" r="2"/><circle cx="3.5" cy="12" r="2"/><circle cx="20.5" cy="12" r="2"/>',
  seatSide:
    '<rect x="5" y="4" width="14" height="8" rx="1.5"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  // seen from above, play to the left goes round like a clock's hands
  wayLeft: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>',
  wayRight: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/>',
  cards:
    '<rect x="3" y="7.5" width="11.5" height="14" rx="2.2"/><path d="M8.5 3.6 18 2.5a2.2 2.2 0 0 1 2.5 1.9l1.3 10.8a2.2 2.2 0 0 1-1.9 2.4l-1.6.2"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  guide: '<path d="M12 21V4M12 6h6l2 2-2 2h-6M12 12H6l-2 2 2 2h6"/>',
  you: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/>',
  appCounts:
    '<rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="M8 6.5h8M8 12h.01M12 12h.01M16 12h.01M8 17h.01M12 17h.01M16 17h.01"/>',
  muggins: '<path d="M4 5h16v11h-9l-4 4v-4H4z"/><path d="M12 8v3.5M12 13.5v.01"/>',
  win: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
  news: '<path d="M4 7h16M4 12h10M4 17h13"/>',
  solid: '<rect x="4" y="6" width="16" height="12" rx="2.5" fill="currentColor"/>',
  edging:
    '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><rect x="7" y="9" width="10" height="6" rx="1" stroke-dasharray="2 2.2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/>'
};
