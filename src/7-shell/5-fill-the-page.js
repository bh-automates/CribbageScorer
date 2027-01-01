// Buttons that are made once from the tables when the page opens.

// the Menu's backgrounds: the theme's scenery, the plain ones, and a colour of your own
$('looks').innerHTML =
  `<button id="sceneB"><i>${TICK_ICON}</i><span>Scenery</span></button>` +
  BACKGROUNDS.map(({ name, colour }) => {
    const tickColour = isDark(colour) ? '#fff' : '#12161c';
    return `<button data-bg="${colour}"><i style="background:${colour};color:${tickColour}">${TICK_ICON}</i>${name}</button>`;
  }).join('') +
  `<button id="mine"><i>${TICK_ICON}</i>Custom</button>`;
