// Buttons that are made once from the tables when the page opens.

// the Menu's backgrounds: the theme's scenery, the plain ones, and a colour of your own
$('looks').innerHTML =
  `<button id="sceneB"><i>${TICK_ICON}</i><span>Scenery</span></button>` +
  BACKGROUNDS.map(({ name, colour }) => {
    const tickColour = isDark(colour) ? '#fff' : '#12161c';
    return `<button data-bg="${colour}"><i style="background:${colour};color:${tickColour}">${TICK_ICON}</i>${name}</button>`;
  }).join('') +
  `<button id="mine"><i>${TICK_ICON}</i>Custom</button>`;

// the hand counter's ranks and suits
$('ranks').innerHTML = RANKS.slice(1)
  .map((rank, index) => `<button data-r="${index + 1}">${rank}</button>`)
  .join('');
$('suits').innerHTML = SUIT_MARKS.map(
  (mark, suit) =>
    `<button data-u="${suit}" class="${suit % 2 ? 'red' : ''}" aria-label="${SUIT_NAMES[suit]}">${mark}</button>`
).join('');

// the 10 keys
$('keys10').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'back', 0, 'ok']
  .map(key => {
    if (key === 'back') return `<button data-d="back" aria-label="Erase">${ERASE_ICON}</button>`;
    if (key === 'ok') return `<button data-d="ok" aria-label="Add points">${TICK_ICON}</button>`;
    return `<button data-d="${key}">${key}</button>`;
  })
  .join('');
