// Points in a hand or a crib.
// A card here is { r, u }: r its rank from 1 to 13 (ace 1, Jack 11, Queen 12, King 13), u its suit from 0 to 3, or -1
// when no suit was given. cards holds the four cards of the hand or crib, then the starter. An empty place is skipped,
// so the count can be shown while the cards are still being tapped in.
// Gives back every way the cards score, as [points, what it is], in the order the hand counter shows them.
function handPoints(cards, isCrib) {
  const found = [];
  const held = cards.filter(Boolean);
  const value = card => Math.min(10, card.r); // face cards count 10
  const rankText = card => RANKS[card.r];

  // fifteens: every group of two or more cards that adds up to 15 scores 2. `pick` runs through every group
  for (let pick = 1; pick < 1 << held.length; pick++) {
    const group = held.filter((_, i) => (pick >> i) & 1);
    if (group.length > 1 && group.reduce((sum, card) => sum + value(card), 0) === 15) {
      const names = group.sort((a, b) => a.r - b.r).map(rankText);
      found.push([2, names.join('+') + ' = 15']);
    }
  }

  // how many cards there are of each rank
  const ofRank = Array(15).fill(0);
  held.forEach(card => ofRank[card.r]++);

  // alike: two score 2, three score 6, four score 12 (2 for every pair among them)
  ofRank.forEach((count, rank) => {
    if (count > 1) {
      const kind = count === 2 ? 'Pair of ' : count === 3 ? 'Three ' : 'Four ';
      const plural = { 1: 'Aces', 11: 'Jacks', 12: 'Queens', 13: 'Kings' }[rank] || RANKS[rank] + 's';
      found.push([count * (count - 1), kind + plural]);
    }
  });

  // runs: three or more ranks in a row score 1 a card. Two cards of one rank in the run make the run twice
  for (let first = 1; first < 14;) {
    let after = first;
    let ways = 1;
    while (ofRank[after]) {
      ways *= ofRank[after];
      after++;
    }
    const length = after - first;
    if (length > 2) {
      const names = RANKS.slice(first, after).join(' ');
      found.push([length * ways, 'Run ' + names + (ways > 1 ? ' ×' + ways : '')]);
    }
    first = after + 1;
  }

  const fourCards = cards.slice(0, 4);
  const starterCard = cards[4];
  // flush: the four cards in one suit score 4, or 5 when the starter matches. In the crib only all five count
  if (fourCards.every(card => card && card.u >= 0 && card.u === fourCards[0].u)) {
    if (starterCard && starterCard.u === fourCards[0].u) found.push([5, 'Flush']);
    else if (!isCrib) found.push([4, 'Flush']);
  }
  // a Jack among the four cards, of the same suit as the starter, scores 1
  const starterHasSuit = starterCard && starterCard.u >= 0;
  if (starterHasSuit && fourCards.some(card => card && card.r === 11 && card.u === starterCard.u)) {
    found.push([1, 'Jack matches starter']);
  }
  return found;
}
