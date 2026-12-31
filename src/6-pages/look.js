// The colours of the whole page, and the Menu's pickers for colours, themes and boards.
// The background drives text and panels, the shade drives the track: nothing is plain white.

const isDark = colour => brightnessOf(colour) < 0.19; // dark enough for light words on top
const pressed = (button, isOn) => button.setAttribute('aria-pressed', isOn);

// Words on a player's colour are light or dark, whichever stands out more. For a few colours in the middle neither
// reaches WORDS_CONTRAST: there the colour behind the words is moved a hair deeper or lighter until it does. The peg
// and the track keep the colour as it was chosen
const wordsOnColour = colour => {
  const words = contrastOf(colour, LIGHT_WORDS) >= contrastOf(colour, DARK_WORDS) ? LIGHT_WORDS : DARK_WORDS;
  let behind = colour;
  for (let step = 0; step < 30 && contrastOf(behind, words) < WORDS_CONTRAST; step++) {
    behind = mixColours(behind, words === LIGHT_WORDS ? '#000000' : '#ffffff', 0.03);
  }
  return { words, behind };
};

// every colour the styles use, by name: --bg, --on and so on
const pageColours = () => {
  const background = pageBackground();
  const dark = isDark(background);
  const themeRow = theme();
  const track = themedTrack() ? themeRow.lane : greyAt(trackShade());
  const trackBrightness = brightnessOf(track);
  const trackIsDeep = trackBrightness < 0.16;
  const plainDark = background === BACKGROUNDS[0].colour;
  const card = dark ? (plainDark ? '#20252e' : mixColours('#1a1e25', background, 0.45)) : '#eceef1';

  // for each side: p its colour, w that colour as it lies behind words, t the words on it, s the outline of its peg,
  // q its colour made clear enough for a line or a bar on a panel
  const sides = {};
  colourSet().colours.forEach((colour, side) => {
    const brightness = brightnessOf(colour);
    const { words, behind } = wordsOnColour(colour);
    sides['p' + side] = colour;
    sides['w' + side] = behind;
    sides['t' + side] = words;
    sides['s' + side] = brightness > 0.8 ? '#12161c' : '#fff';
    if (dark) sides['q' + side] = brightness < 0.2 ? mixColours(colour, '#ffffff', 0.35) : colour;
    else sides['q' + side] = brightness > 0.3 ? mixColours(colour, '#000000', 0.42) : colour;
  });

  return {
    bg: background,
    on: dark ? '#ffffff' : '#12161c', // lines and marks on the background
    card, // panels
    ink: dark ? '#f3f4f6' : '#12161c', // words
    line: mixColours(card, dark ? '#ffffff' : '#000000', dark ? 0.24 : 0.2),
    go: dark ? '#178643' : '#13763b',
    lane: track,
    ...sides,
    edge: themedTrack()
      ? themeRow.edge
      : mixColours(track, trackIsDeep ? '#ffffff' : '#000000', trackIsDeep ? 0.3 : 0.45),
    cut: trackBrightness < 0.3 ? '#ffffff' : '#07090c',
    hole: themedTrack() ? themeRow.hole : trackBrightness < 0.055 ? '#c3cad4' : '#07090c',
    rim: themedTrack() && themeRow.rim ? '#ffffff9e' : 'transparent'
  };
};

// ---- the Menu's pickers ----
const drawColourSetPicker = () => {
  const chosen =
    S.pal === 'own' || S.pal === 'theme' || Object.hasOwn(COLOUR_SETS, S.pal) ? S.pal : 'classic';
  const sets = [
    ...Object.entries(COLOUR_SETS),
    ['theme', themeColourSet()],
    ['own', { name: 'Pick your own', colours: ownColours() }]
  ];
  $('pal').innerHTML = sets
    .map(([id, set]) => {
      const dots = set.colours.map(colour => `<i style="background:${colour}"></i>`).join('');
      return `<button data-pal="${id}" aria-pressed="${id === chosen}"><span>${dots}</span>${set.name}</button>`;
    })
    .join('');
  // a row of colours for each side
  const ownRow = side => {
    const buttons = OWN_COLOURS.map(
      ({ name, colour }, index) =>
        `<button data-own="${side},${index}" aria-label="${name}" aria-pressed="${ownColours()[side] === colour}" style="background:${colour}"></button>`
    );
    const whose = safeText(S.n === 4 ? 'Team ' + (side + 1) : playerName(side));
    return `<div class="ownr"><b>${whose}</b>${buttons.join('')}</div>`;
  };
  $('ownBox').hidden = chosen !== 'own';
  $('ownBox').innerHTML = chosen === 'own' ? sideNumbers().map(ownRow).join('') : '';
};

// The themes in their groups. The buttons are made once, so a group stays open or closed. The first time, the group of the
// theme in use is open
const drawThemePicker = () => {
  if (!$('themes').children.length)
    $('themes').innerHTML = Object.entries(THEME_GROUPS)
      .map(([group, groupName]) => {
        const rows = Object.entries(THEMES).filter(([, row]) => row.group === group);
        const buttons = rows.map(
          ([id, row]) =>
            `<button data-theme="${id}"><i style="background:linear-gradient(${row.sky.join(',')})"></i>${row.name}</button>`
        );
        return `<details${theme().group === group ? ' open' : ''}><summary>${groupName}<span class="s">${rows.length}</span></summary><div class="thg">${buttons.join('')}</div></details>`;
      })
      .join('');
  $('themes')
    .querySelectorAll('[data-theme]')
    .forEach(button => pressed(button, button.dataset.theme === themeId()));
  const shape = boardShape();
  $('shapeSeg')
    .querySelectorAll('button')
    .forEach(button => pressed(button, button.dataset.shape === shape));
  $('themeS').textContent = `${theme().name}, on the ${shape} board. Change the board under Play.`;
};

// the shade of a plain track. A theme brings its own
const drawShadeSlider = () => {
  const shade = trackShade();
  $('shadeL').hidden = $('shade').hidden = themedTrack();
  $('shade').value = shade;
  $('shadeS').textContent =
    shade < 30
      ? 'very dark'
      : shade < 45
        ? 'dark gray'
        : shade < 62
          ? 'gray'
          : shade < 80
            ? 'light gray'
            : 'near white';
};

const drawBackgroundPicker = () => {
  const background = pageBackground();
  const themeRow = theme();
  const withScenery = sceneryOn();
  const sceneryName = themeRow.sceneryName || 'Scenery';
  const row = BACKGROUNDS.find(({ colour }) => colour === background); // undefined: a colour of the player's own

  const sceneryButton = $('sceneB');
  pressed(sceneryButton, withScenery);
  sceneryButton.lastChild.textContent = sceneryName;
  sceneryButton.firstChild.style.cssText = `background:linear-gradient(${themeRow.sky.join(',')});color:${isDark(themeRow.background) ? '#fff' : '#12161c'}`;
  $('lookS').textContent = withScenery ? sceneryName : row ? row.name : 'Your color';
  $('looks')
    .querySelectorAll('[data-bg]')
    .forEach(button => pressed(button, !withScenery && button.dataset.bg === background));

  // "Your color": a rainbow until it is in use, then the colour itself
  const ownButton = $('mine');
  const ownInUse = !row && !withScenery;
  pressed(ownButton, ownInUse);
  ownButton.querySelector('i').style.cssText = ownInUse
    ? `background:${background};color:${isDark(background) ? '#fff' : '#12161c'}`
    : 'background:conic-gradient(#e33,#fb3,#3b5,#2ad,#63d,#e33)';

  // its three sliders, each on a strip that shows what sliding it would do
  $('mix').hidden = withScenery || (!!row && !mixingColour);
  $('mixN').textContent = row
    ? `Starting from ${row.name}. Slide to change it.`
    : background === themeRow.background
      ? `Starting from ${themeRow.name}. Slide to change it. ${sceneryName} brings the scenery back.`
      : 'Your own color. Slide to change it.';
  if (!slidingNow) sliderColour = slidersFromColour(background);
  const [hue, richness, brightness] = sliderColour;
  const drawSlider = (id, value, stops) => {
    const colours = stops.map(stop => colourFromSliders(...stop)).join();
    $(id).value = value;
    $(id).style.setProperty('--g', `linear-gradient(90deg,${colours})`);
  };
  drawSlider(
    'mixH',
    hue,
    [0, 60, 120, 180, 240, 300, 360].map(stop => [stop, Math.max(richness, 35), Math.max(brightness, 55)])
  );
  drawSlider(
    'mixS',
    richness,
    [0, 50, 100].map(stop => [hue, stop, brightness])
  );
  drawSlider(
    'mixL',
    brightness,
    [8, 54, 100].map(stop => [hue, richness, stop])
  );
};

// give the page its colours, and bring the Menu's pickers in line
const applyLook = () => {
  const pageStyle = document.documentElement.style;
  const colours = pageColours();
  for (const name in colours) pageStyle.setProperty('--' + name, colours[name]);
  pageStyle.colorScheme = isDark(colours.bg) ? 'dark' : 'light';
  colourSet().colours.forEach((colour, side) =>
    pageBody.classList.toggle('lite' + side, brightnessOf(colour) > 0.6)
  );
  pageBody.classList.toggle('scene', sceneryOn());
  pageBody.classList.toggle('easyread', solidPanels());
  drawColourSetPicker();
  drawMenuBoard();
  drawThemePicker();
  drawShadeSlider();
  drawBackgroundPicker();
};
