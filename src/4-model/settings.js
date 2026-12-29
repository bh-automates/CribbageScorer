// What the saved settings mean, with a safe answer when one is missing or not known.
// S is the saved game and its settings (7-shell/1-saved-game.js). Its short names are saved on every device, so they
// stay as they are: n the number of players, pal the colour set, bg the plain background, own the colours picked,
// shapes, shade, scene, theme, shape, guide, fx the effects, skunk, pacer, pad, cards (digital cards), cside and rside
// (sitting side by side, with digital and with real cards), cin and rin (the play area inside the loop).

// ---- the look ----

// the plain background picked in the Menu, or the default when what is saved is not a colour
const plainBackground = () => (/^#[0-9a-f]{6}$/i.test(S.bg) ? S.bg.toLowerCase() : BACKGROUNDS[0].colour);

// the colour behind everything: the theme's when its scenery is on, otherwise the plain one
const pageBackground = () =>
  S.scene && Object.hasOwn(THEMES, S.theme || 'classic')
    ? THEMES[S.theme || 'classic'].background
    : plainBackground();

// the track's shade runs from 20 (near black) to 92 (near white). Until someone moves it, it suits the background
const trackShade = () =>
  Number.isFinite(S.shade)
    ? Math.min(92, Math.max(20, S.shade))
    : brightnessOf(pageBackground()) < 0.19
      ? 35
      : 72;

const themeId = () => (Object.hasOwn(THEMES, S.theme) ? S.theme : 'classic');
const theme = () => THEMES[themeId()];
const sceneryOn = () => !!S.scene;
const boardShape = () => (['classic', 'loop', 'hill'].includes(S.shape) ? S.shape : 'classic');

// the track wears the theme's colours, not a plain grey
const themedTrack = () => sceneryOn() || themeId() !== 'classic';

// where the ground starts on this board, as a share of the height. Nothing: the theme has no ground
const groundLine = () => {
  const place = theme().place;
  return (boardShape() === 'loop' && place.groundOnLoop) || place.ground;
};

// on the loop board, a theme with a ground spreads its pictures over the middle
const spreadOnLoop = () => sceneryOn() && boardShape() === 'loop' && !!theme().place.groundOnLoop;

// ---- the peg colours ----

const themeColourSet = () => {
  const row = theme();
  return { name: 'Match the theme', colours: row.pegs, colourNames: row.pegNames };
};

// the three colours picked under "Pick your own", or the classic ones when what is saved is not three of those offered
const ownColours = () =>
  Array.isArray(S.own) &&
  S.own.length === 3 &&
  S.own.every(colour => OWN_COLOURS.some(row => row.colour === colour))
    ? S.own
    : COLOUR_SETS.classic.colours;

// the colour set in use: the theme's, your own, or one from the table (the classic one when the saved name is not known)
const colourSet = () => {
  if (S.pal === 'theme') return themeColourSet();
  if (S.pal === 'own') {
    const colours = ownColours();
    return {
      name: 'Your own',
      colours,
      colourNames: colours.map(colour => OWN_COLOURS.find(row => row.colour === colour).name)
    };
  }
  return Object.hasOwn(COLOUR_SETS, S.pal) ? COLOUR_SETS[S.pal] : COLOUR_SETS.classic;
};

// a shape for each side as well as a colour: what the player chose, or what the colour set asks for
const shapesOn = () => (typeof S.shapes === 'boolean' ? S.shapes : !!colourSet().shapes);
const sideColourNames = () => colourSet().colourNames;

// ---- how the game is played ----

// digital cards: the app deals
const cardsOn = () => !!S.cards;

// sitting side by side, not around the table. Real cards start side by side, digital cards around the table
const sideBySide = () => (S.cards ? !!S.cside : S.rside !== false);

// the play area sits inside the loop board
const playAreaInLoop = () => !!(S.cards ? S.cin : S.rin) && boardShape() === 'loop';

// the table is drawn, with a seat for each player
const tableOn = () => cardsOn() || !sideBySide() || playAreaInLoop();

const guideOn = () => S.guide !== false;
const skunkOn = () => S.skunk !== false;

// no shakes, fly-ins or confetti: switched off in the Menu, or the device asks for less motion
const effectsOff = () => S.fx === false || matchMedia('(prefers-reduced-motion:reduce)').matches;

// which face of the pad opens: the 10 keys, every number, or the hand counter
const padFace = () => (['all', 'cards'].includes(S.pad) ? S.pad : 'keys');

// ---- the pacer: with two players, a third track that nobody plays ----

const pacerOn = () => !!S.pacer && S.n === 2;

// its token: the theme's, or the rocket under the classic starry night
const pacer = () => PACERS[themeId() === 'classic' && sceneryOn() ? 'rocket' : theme().pacer];
const pacerName = () => 'The ' + pacer().name;

// the tracks on the board, by number: one for each side, and the pacer's when it is on
const trackNumbers = () => (pacerOn() ? [0, 1, 2] : sideNumbers());
