// The number the game is played to, and how clearly words must stand out.
const GOAL = 121; // first to 121 wins

// Words on a player's colour: the two colours they can be, and how far they must stand out from what is behind them.
// 4.5 to 1 is the usual floor for small words. 1 to 1 is no difference at all, 21 to 1 is black on white.
const LIGHT_WORDS = '#ffffff';
const DARK_WORDS = '#12161c';
const WORDS_CONTRAST = 4.5;

// how long the points of a hand stay on every seat when the hand is over, in thousandths of a second
const HAND_POINTS_SHOWN = 3200;
// and then, with real cards and the guide off, how long the dealer's own place says who deals
const DEALER_SHOWN = 6000;
// Digital cards, counting a hand. After a count is said the others may agree or call muggins, but nobody has to: the app
// checks the count by itself after CLAIM_WAIT seconds. Once one player has agreed, the rest have MUGGINS_WAIT
const CLAIM_WAIT = 10;
const MUGGINS_WAIT = 5;
// the points of a card played, large over the seat of the player who made them: how long, in milliseconds
const PLAY_POINTS_SHOWN = 1300;
// how long a key is held before it does its larger job: the pad's delete key closes the pad, and with real cards Next
// hand ends the hand
const HOLD_FOR = 800;
// a player's place narrower than this has the words under the hand's points, not beside them
const NARROW_PLACE = 250;
