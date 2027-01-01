// Where everything goes on the card table: one row for each way of playing. The first row that fits the game is used, so
// a special case stands above the general one. layoutNow() in 4-model/settings.js looks it up.
//
// What a row is for ('any' fits everything):
//   cards     digital: the app deals. real: the app only keeps score
//   guide     on: the panel says what to do at each step. off: nobody is told, and it only says who leads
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
//   words     real cards around the table with the guide off: how the few words left (who leads, whose crib) reach every
//             seat. mirrored: inside the loop, once turned to each of the two players. news: on the news line along every
//             player's edge, and only Undo and Next stay in the panel. Nothing: the panel says it all, facing one way
// prettier-ignore
const LAYOUTS = [
  // digital cards, around the table
  { cards: 'digital', guide: 'any', seating: 'around', players: 4, board: 'any', screen: 'upright', playArea: ['none'], middle: 'none', news: false },
  { cards: 'digital', guide: 'any', seating: 'around', players: 4, board: 'any', screen: 'sideways', playArea: ['none'], middle: 'none', news: false },
  { cards: 'digital', guide: 'any', seating: 'around', players: 3, board: 'loop', screen: 'upright', playArea: ['none'], middle: 'played', news: true },
  { cards: 'digital', guide: 'any', seating: 'around', players: 3, board: 'loop', screen: 'sideways', playArea: ['none'], middle: 'played', news: true },
  { cards: 'digital', guide: 'any', seating: 'around', players: 'any', board: 'loop', screen: 'any', playArea: ['none'], middle: 'all', news: true },
  { cards: 'digital', guide: 'any', seating: 'around', players: 'any', board: 'other', screen: 'any', playArea: ['none'], middle: 'none', news: true },
  // digital cards, side by side
  { cards: 'digital', guide: 'any', seating: 'side', players: 'any', board: 'loop', screen: 'sideways', playArea: ['beside'], middle: 'none', news: false },
  { cards: 'digital', guide: 'any', seating: 'side', players: 'any', board: 'loop', screen: 'any', playArea: ['loop', 'beside'], middle: 'none', news: false },
  { cards: 'digital', guide: 'any', seating: 'side', players: 'any', board: 'other', screen: 'any', playArea: ['beside'], middle: 'none', news: false },
  // real cards around the table with the guide off: what is left to say must read from every seat.
  // Four players on a phone have no room for four news lines, so they fall through to the rows below
  { cards: 'real', guide: 'off', seating: 'around', players: 2, board: 'loop', screen: 'any', playArea: ['loop', 'beside'], middle: 'none', news: false, words: 'mirrored' },
  { cards: 'real', guide: 'off', seating: 'around', players: 2, board: 'other', screen: 'any', playArea: ['beside'], middle: 'none', news: true, words: 'news' },
  { cards: 'real', guide: 'off', seating: 'around', players: 3, board: 'loop', screen: 'any', playArea: ['beside', 'loop'], middle: 'none', news: true, words: 'news' },
  { cards: 'real', guide: 'off', seating: 'around', players: 3, board: 'other', screen: 'any', playArea: ['beside'], middle: 'none', news: true, words: 'news' },
  { cards: 'real', guide: 'off', seating: 'around', players: 4, board: 'loop', screen: 'large', playArea: ['beside', 'loop'], middle: 'none', news: true, words: 'news' },
  { cards: 'real', guide: 'off', seating: 'around', players: 4, board: 'other', screen: 'large', playArea: ['beside'], middle: 'none', news: true, words: 'news' },
  // real cards, the app keeps score
  { cards: 'real', guide: 'any', seating: 'any', players: 'any', board: 'loop', screen: 'any', playArea: ['beside', 'loop'], middle: 'none', news: false },
  { cards: 'real', guide: 'any', seating: 'any', players: 'any', board: 'other', screen: 'any', playArea: ['beside'], middle: 'none', news: false }
];

// the sizes, in pixels, that go with it
const LAYOUT_SIZES = {
  phone: 520, // a screen whose short side is less than this is a phone
  playedCards: 230, // the board's short side, before a played card fits in the middle
  handToCount: 320, // and before a whole hand can be read there
  wideSeat: 620 // a seat longer than this keeps its words, cards and buttons together in the middle
};
