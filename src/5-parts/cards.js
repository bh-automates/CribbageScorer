// A playing card: face up, face down, and the small ones in a seat's header.
// A card is a number from 0 to 51: cardRank and cardSuit in 4-model say which. Suits 1 and 3 are red.

// what is printed on a card: its rank and its suit mark, and a large faint copy of the mark in the corner
const cardFace = card =>
    `<span class="cf${cardSuit(card) % 2 ? ' red' : ''}"><b>${RANKS[cardRank(card)]}</b>${SUIT_MARKS[cardSuit(card)]}${SUIT_MARKS[cardSuit(card)].replace('class="pip"', 'class="pip gh"')}</span>`,
  // a whole card, face up. width in pixels, when it is not the usual size
  cardFaceUp = (card, extraClass = '', width) =>
    `<span class="cd up ${extraClass}"${width ? ` style="--cw:${width}px"` : ''} role="img" aria-label="${RANKS[cardRank(card)]} of ${SUIT_NAMES[cardSuit(card)]}">${cardFace(card)}</span>`,
  // a card's back. The label is what a screen reader says
  cardFaceDown = (width, label) =>
    `<span class="cd" style="--cw:${width}px" role="img" aria-label="${label}"></span>`;
// a small card for a seat's header
const smallCard = (card, isStarter) =>
  `<span class="mc${cardSuit(card) % 2 ? ' red' : ''}${isStarter ? ' st' : ''}" role="img" aria-label="${isStarter ? 'Starter: ' : ''}${RANKS[cardRank(card)]} of ${SUIT_NAMES[cardSuit(card)]}"><b>${RANKS[cardRank(card)]}</b>${SUIT_MARKS[cardSuit(card)]}</span>`;
// the starter, as a rank and a suit symbol
const starterBadge = card =>
  `<span class="sp${cardSuit(card) % 2 ? ' red' : ''}" role="img" aria-label="Starter: ${RANKS[cardRank(card)]} of ${SUIT_NAMES[cardSuit(card)]}">${RANKS[cardRank(card)]}<i>${'♠♥♣♦'[cardSuit(card)]}</i></span>`;
