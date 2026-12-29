// The ranks, the suits and the suit marks.
// A card is a number from 0 to 51: 13 spades, 13 hearts, 13 clubs, 13 diamonds, ace low.

// the letter or number on a card, by rank 1 to 13 (nothing has rank 0)
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

// the suits, in the order the cards are numbered
const SUIT_NAMES = ['spades', 'hearts', 'clubs', 'diamonds'];

// the mark of each suit, as a small drawing
const SUIT_MARKS = [
  'M12 2c7 5.5 10 8.5 10 12a4.6 4.6 0 0 1-8.3 2.7L15 22H9l1.3-5.3A4.6 4.6 0 0 1 2 14c0-3.5 3-6.5 10-12z',
  'M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13z',
  'M12 2a4.6 4.6 0 0 1 4.2 6.5A4.6 4.6 0 1 1 13.6 16L15 22H9l1.4-6A4.6 4.6 0 1 1 7.8 8.5 4.6 4.6 0 0 1 12 2z',
  'M12 2l8 10-8 10-8-10z'
].map(d => `<svg class="pip" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`);
