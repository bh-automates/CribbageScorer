// ---- the quick set-up bar ----
// A slim bar to try the seating, the board's shape and the play area without the Menu in the way: the table rearranges
// behind it. It opens from the ⋯ list, at the ⋯, and lies on the board so that it covers nobody's seat. It stays open
// while its chips are tapped, and closes at its cross or at a tap anywhere else.
let quickOpen = false;

// one chip: what is chosen now, and a tap moves on to the next choice
const quickChip = ({ id, name, choices }) => {
  const at = choices.findIndex(([choice]) => choice === layoutChoice(id));
  const next = choices[(at + 1) % choices.length][1];
  if (!layoutHasChoice(id))
    return `<button class="chip" data-q="${id}" disabled aria-label="${name}: no choice on this screen"><small>${name}</small><b>no choice</b></button>`;
  return `<button class="chip" data-q="${id}" aria-label="${name}: ${choices[at][1]}. Tap for ${next}"><small>${name}</small><b>${choices[at][1]}</b></button>`;
};

const drawQuickBar = () => {
  const bar = $('quick');
  bar.hidden = !quickOpen;
  if (!quickOpen) return;
  bar.innerHTML =
    QUICK_CHIPS.map(quickChip).join('') +
    `<button class="qx" data-q="x" aria-label="Close">${CLOSE_ICON}</button>` +
    `<button class="qg holds" data-q="restart"${S.log.length ? '' : ' disabled'}>Restart game<small>hold</small></button>` +
    `<button class="qg" data-q="all">All settings ›</button>`;
  // as wide as the board and on it, starting level with the ⋯
  const board = $('board').getBoundingClientRect();
  const width = Math.round(Math.max(board.width - 8, Math.min(QUICK_NARROWEST, innerWidth - 12)));
  const left = Math.round(
    Math.max(6, Math.min(innerWidth - width - 6, board.left + board.width / 2 - width / 2))
  );
  const top = Math.round($('cgTools').getBoundingClientRect().top);
  bar.classList.toggle('wide', width >= QUICK_ONE_ROW);
  bar.classList.toggle('slim', width < QUICK_SLIM);
  bar.style.cssText = `left:${left}px;top:${top}px;width:${width}px`;
};
const openQuickBar = () => {
  quickOpen = true;
  drawQuickBar();
  $('quick').querySelector('button:not(:disabled)').focus({ preventScroll: true });
};
const closeQuickBar = () => {
  quickOpen = false;
  drawQuickBar();
};
// A finger that comes down anywhere else closes the bar, and does nothing more: says whether this one did
const closesQuickBar = event => {
  if (!quickOpen || event.target.closest?.('#quick')) return false;
  closeQuickBar();
  return true;
};
