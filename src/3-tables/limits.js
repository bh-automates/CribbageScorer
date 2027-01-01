// The number the game is played to, and how clearly words must stand out.
const GOAL = 121; // first to 121 wins

// Words on a player's colour: the two colours they can be, and how far they must stand out from what is behind them.
// 4.5 to 1 is the usual floor for small words. 1 to 1 is no difference at all, 21 to 1 is black on white.
const LIGHT_WORDS = '#ffffff';
const DARK_WORDS = '#12161c';
const WORDS_CONTRAST = 4.5;

// how long the points of a hand stay on every seat when the hand is over, in thousandths of a second
const HAND_POINTS_SHOWN = 3200;
