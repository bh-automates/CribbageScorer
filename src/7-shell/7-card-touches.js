// More than one player can touch the card table at the same time.
//
// A browser only turns the first finger on the glass into taps. While one player holds a button, everyone else's taps
// would be lost. So on the card table each finger is followed here on its own, and becomes a tap where it is lifted.
// The browser's own tap for that finger is then dropped, or it would count twice. A mouse is left alone.

const TOUCH_AREAS = '#tbl, #cgMid, #cgTools, #cgPad';
const LONGEST_SLIDE = 26; // pixels a finger may move and still be a tap
const OWN_TAP_WAIT = 700; // milliseconds in which the browser's own tap can still arrive
const fingers = {}; // pointerId -> where this finger went down, and on which button
let handledTaps = []; // taps already done here: where and when

// The table may be drawn again while a finger is down, because someone else moved. The button is then a new one with the
// same data-…, so it is looked up by that
const sameButton = button => {
  if (button.isConnected) return button;
  const data = Object.entries(button.dataset).map(([name, value]) => `[data-${name}="${value}"]`);
  return data.length ? document.querySelector('button' + data.join('')) : null;
};

addEventListener(
  'pointerdown',
  event => {
    if (event.pointerType !== 'touch' || !tableOn()) return;
    const area = event.target.closest?.(TOUCH_AREAS);
    if (!area) return;
    const target = event.target.closest('button, .sh strong');
    fingers[event.pointerId] = { target, x: event.clientX, y: event.clientY };
    // the area gets the rest of this finger's events, even if its button is drawn again meanwhile
    try {
      area.setPointerCapture(event.pointerId);
    } catch (error) {
      // the finger is already gone
    }
  },
  true
);
addEventListener('pointerup', event => {
  const finger = fingers[event.pointerId];
  delete fingers[event.pointerId];
  if (!finger) return;
  const { target, x, y } = finger;
  // beside a button nothing is done here: the browser's own tap closes the ⋯ menu or the pad
  if (!target || Math.hypot(event.clientX - x, event.clientY - y) > LONGEST_SLIDE) return;
  const button = sameButton(target);
  handledTaps.push({ x, y, time: Date.now() });
  if (button && !button.disabled)
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
});
addEventListener('pointercancel', event => delete fingers[event.pointerId]);

addEventListener(
  'click',
  event => {
    if (!event.isTrusted || !handledTaps.length) return;
    const now = Date.now();
    handledTaps = handledTaps.filter(tap => now - tap.time < OWN_TAP_WAIT);
    const index = handledTaps.findIndex(
      tap => Math.hypot(tap.x - event.clientX, tap.y - event.clientY) <= LONGEST_SLIDE
    );
    if (index < 0) return;
    handledTaps.splice(index, 1);
    event.stopImmediatePropagation();
    event.preventDefault();
  },
  true
);
// two players' fingers moving apart are not a zoom
['gesturestart', 'gesturechange'].forEach(name =>
  addEventListener(name, event => tableOn() && event.preventDefault(), { passive: false })
);
