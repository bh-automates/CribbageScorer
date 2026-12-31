// Where everything goes on the card table: one row for each way of playing. The first row that fits the game is used, so
// a special case stands above the general one. layoutNow() in 4-model/settings.js looks it up.
//
// What a row is for ('any' fits everything):
//   cards     digital: the app deals. real: the app only keeps score
//   seating   around: everyone at their own edge. side: everyone on the same side
//   players   2, 3 or 4
//   board     loop: it has a free middle. other: classic and hill
//   screen    upright and sideways are phones. large is a tablet or a computer
// What it says:
//   playArea  the shared panel. loop: inside the loop. beside: next to the board or under it. none: there is no panel.
//             Two places: the Menu offers both, and the first is the default
//   middle    the shared cards inside the loop. all: played cards and hands to count. played: only what was just played,
//             and every player also has the cards beside their name. none: the cards are only beside each name
//   news      whether there is room for the news line
// prettier-ignore
const LAYOUTS = [
  // digital cards, around the table
  { cards: 'digital', seating: 'around', players: 4, board: 'any', screen: 'upright', playArea: ['none'], middle: 'none', news: false },
  { cards: 'digital', seating: 'around', players: 4, board: 'any', screen: 'sideways', playArea: ['none'], middle: 'none', news: false },
  { cards: 'digital', seating: 'around', players: 3, board: 'loop', screen: 'upright', playArea: ['none'], middle: 'played', news: true },
  { cards: 'digital', seating: 'around', players: 3, board: 'loop', screen: 'sideways', playArea: ['none'], middle: 'played', news: true },
  { cards: 'digital', seating: 'around', players: 'any', board: 'loop', screen: 'any', playArea: ['none'], middle: 'all', news: true },
  { cards: 'digital', seating: 'around', players: 'any', board: 'other', screen: 'any', playArea: ['none'], middle: 'none', news: true },
  // digital cards, side by side
  { cards: 'digital', seating: 'side', players: 'any', board: 'loop', screen: 'sideways', playArea: ['beside'], middle: 'none', news: false },
  { cards: 'digital', seating: 'side', players: 'any', board: 'loop', screen: 'any', playArea: ['loop', 'beside'], middle: 'none', news: false },
  { cards: 'digital', seating: 'side', players: 'any', board: 'other', screen: 'any', playArea: ['beside'], middle: 'none', news: false },
  // real cards, the app keeps score
  { cards: 'real', seating: 'any', players: 'any', board: 'loop', screen: 'any', playArea: ['beside', 'loop'], middle: 'none', news: false },
  { cards: 'real', seating: 'any', players: 'any', board: 'other', screen: 'any', playArea: ['beside'], middle: 'none', news: false }
];

// the sizes, in pixels, that go with it
const LAYOUT_SIZES = {
  phone: 520, // a screen whose short side is less than this is a phone
  playedCards: 230, // the board's short side, before a played card fits in the middle
  handToCount: 320, // and before a whole hand can be read there
  wideSeat: 620 // a seat longer than this keeps its words, cards and buttons together in the middle
};
