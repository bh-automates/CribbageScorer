// Keys that do their larger job only when they are held for HOLD_FOR. While a finger is down the key fills from the
// left, so it is plain that something is coming and when.
//
//   the pad's delete key   a tap takes the last entry back, a hold closes the pad
//   Next hand, real cards  a tap only says to hold it, a hold ends the hand
//
// Every such key carries the class "holds". A tap that follows the finger lifting is dropped, so the job is not done twice.

const HELD_KEYS = [
  { key: '#cgPad [data-k="b"]', then: () => $('cgPad').close() },
  { key: '#next.holds, [data-cg="rnext"].holds', then: () => goToNext(true) },
  { key: '#quick [data-q="restart"]', then: () => restartGame() }
];
let holdTimer = 0;
let heldKey = null; // the button a finger is holding now
let holdStart = [0, 0]; // where that finger went down
let holdDidItsJob = false; // until the finger is well gone, taps are dropped

const letGoOfKey = () => {
  clearTimeout(holdTimer);
  heldKey?.classList.remove('holding');
  heldKey = null;
};

addEventListener(
  'pointerdown',
  event => {
    letGoOfKey();
    holdDidItsJob = false;
    // a finger that comes down beside the open quick set-up bar closes it, and that is all it does
    if (closesQuickBar(event)) {
      holdDidItsJob = true;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (event.button) return; // only the main button of a mouse
    const held = HELD_KEYS.find(({ key }) => event.target.closest?.(key));
    const button = held && event.target.closest(held.key);
    if (!button || button.disabled) return;
    heldKey = button;
    holdStart = [event.clientX, event.clientY];
    button.style.setProperty('--hold', HOLD_FOR + 'ms');
    button.classList.add('holding');
    holdTimer = setTimeout(() => {
      const stillOnThePage = button.isConnected;
      letGoOfKey();
      if (!stillOnThePage) return; // the table was drawn again meanwhile: start over
      holdDidItsJob = true;
      buzz(40);
      held.then();
    }, HOLD_FOR);
  },
  true
);
// a finger that slides off the key is not holding it
addEventListener('pointermove', event => {
  if (heldKey && Math.hypot(event.clientX - holdStart[0], event.clientY - holdStart[1]) > LONGEST_SLIDE)
    letGoOfKey();
});
const fingerLifted = () => {
  letGoOfKey();
  if (holdDidItsJob) setTimeout(() => (holdDidItsJob = false), 250); // the taps of this finger arrive first
};
addEventListener('pointerup', fingerLifted);
addEventListener('pointercancel', fingerLifted);
addEventListener(
  'click',
  event => {
    if (!holdDidItsJob) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  },
  true
);
