// What each tile of the Menu does, in one line. A card shows the line of every tile that is lit, so the words are
// there to read for whatever is on. The name before the colon is what the tile carries in its data-w
const MENU_WORDS = {
  'seat:table': 'You sit around the device. Each player’s panel faces them.',
  'seat:side': 'You sit side by side. Every panel faces the same way.',
  'way:left': 'The deal and the turn pass to the left.',
  'way:right': 'The deal and the turn pass to the right.',
  'mode:real': 'You play with a real deck and tap in the points.',
  'mode:dig': 'The app deals and pegs the play.',
  gd: 'The app walks you through each hand, one step at a time.',
  'cnt:self': 'Each player says their own count, and the app checks it.',
  'cnt:app': 'The app counts every hand and crib for you.',
  dcm: 'Others can take the points a player misses in a count.',
  'shape:loop': 'One lap round the board, with room in the middle.',
  'shape:classic': 'Four straight rows joined by three turns, like a wooden board.',
  'shape:hill': 'Four rows that climb a little, joined by turns.',
  'area:in': 'The play area sits inside the loop.',
  'area:side': 'The play area sits beside the board, and the middle of the loop stays clear.',
  fx: 'The board shakes, points fly in, and confetti falls for the winner.',
  pc: 'A pacer moves along its own track every hand. Get to the finish before it does.',
  sk: 'A skunk waves when a peg passes a skunk line, warns a player in danger, and turns up at the end with a stink cloud.',
  news: 'A line of news runs along each player’s edge.',
  solid: 'The panels are solid, so nothing shows behind the words.',
  edging: 'The track gets an edging that belongs to the theme.',
  'face:light': 'The cards have light faces.',
  'face:night': 'The cards have dark faces, for a dim room.'
};
// with four players, the line about how you play says this too
const PARTNERS_WORDS = ' Partners sit opposite and share a score.';
// what the heading of "This game" says: the card holds buttons, and nothing in it is lit
const THIS_GAME_HOLDS = 'Scorecard, how to play, restart';
