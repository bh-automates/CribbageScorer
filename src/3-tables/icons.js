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
