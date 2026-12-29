// Points for a card as it is played, in digital cards.
// pile: the cards played since the count last started from 0, in order, each { p: the seat, c: the card }. The last one
// is the card just played. count: what the pile adds up to.
// Gives back [points, what it is] for each thing the card scored.
function peggingPoints(pile, count) {
  const ranks = pile.map(played => cardRank(played.c));
  const length = ranks.length;
  const found = [];
  if (count === 15) found.push([2, 'fifteen']);
  if (count === 31) found.push([2, 'thirty-one']);

  // alike: how many cards at the end of the pile share a rank. Two score 2, three score 6, four score 12
  let alike = 1;
  while (alike < length && ranks[length - 1 - alike] === ranks[length - 1]) alike++;
  if (alike > 1) {
    const what = alike === 2 ? 'a pair' : alike === 3 ? 'three of a kind' : 'four of a kind';
    found.push([alike * (alike - 1), what]);
  }

  // a run: the longest stretch at the end of the pile, three cards or more, whose ranks are in a row in any order
  for (let size = length; size > 2; size--) {
    const lastCards = ranks.slice(-size);
    const different = new Set(lastCards);
    if (different.size === size && Math.max(...lastCards) - Math.min(...lastCards) === size - 1) {
      found.push([size, 'a run of ' + size]);
      break;
    }
  }
  return found;
}
