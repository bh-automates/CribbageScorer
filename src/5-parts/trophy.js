// The trophy for the winner. colour: its base, in the colour of the side that won.
const trophyPicture = colour => {
  const handles = 'M28 16H10C8 42 20 58 40 60M92 16h18c2 26-10 42-30 44';
  return (
    `<svg viewBox="0 0 120 132" aria-hidden="true"><g stroke="#12161c" stroke-width="3" stroke-linejoin="round">` +
    `<path d="${handles}" fill="none" stroke-width="13" stroke-linecap="round"/><path d="${handles}" fill="none" stroke="#f0b429" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M26 6H94C94 46 84 72 60 78 36 72 26 46 26 6Z" fill="#ffd45e"/><path d="M53 76h14l4 20H49Z" fill="#f0b429"/><path d="M36 96H84v9H36Z" fill="#ffd45e"/>` +
    `<path d="M28 105H92v20a4 4 0 0 1-4 4H32a4 4 0 0 1-4-4Z" style="fill:${colour}"/></g>` +
    `<path d="M35 14C36 40 42 56 51 65 42 50 42 30 43 14Z" fill="#fff" opacity=".65"/>` +
    `<path d="M60 20l5.4 11.4 12.4 1.6-9.1 8.6 2.4 12.4L60 48l-11.1 6 2.4-12.4L42.2 33l12.4-1.6Z" fill="#fff" stroke="#12161c" stroke-width="2.2" stroke-linejoin="round"/></svg>`
  );
};
