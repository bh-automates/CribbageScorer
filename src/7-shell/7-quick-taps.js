// The taps on the quick set-up bar (6-pages/quick-bar.js). A chip moves its choice on to the next one and the bar stays
// open. Restart asks to be held (7-holds.js). A tap anywhere else closes the bar: 7-holds.js sees that finger first.

$('quick').addEventListener('click', event => {
  const button = event.target.closest('[data-q]');
  if (!button || button.disabled) return;
  const what = button.dataset.q;
  if (what === 'x') return closeQuickBar();
  if (what === 'all') {
    closeQuickBar();
    return openMenu();
  }
  if (what === 'restart') {
    button.classList.remove('nudge');
    void button.offsetWidth; // so the wobble starts again at a second tap
    button.classList.add('nudge');
    $('live').textContent = 'Hold the button to restart the game';
    return;
  }
  const { choices } = QUICK_CHIPS.find(chip => chip.id === what);
  const at = choices.findIndex(([choice]) => choice === layoutChoice(what));
  chooseLayout(what, choices[(at + 1) % choices.length][0]);
  $('quick').querySelector(`[data-q="${what}"]`)?.focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  if (quickOpen && event.key === 'Escape') closeQuickBar();
});
