// What the saved settings mean, with a safe answer when one is missing or not known.
// S is the saved game and its settings (7-shell/1-saved-game.js). Its short names are saved on every device, so they
// stay as they are: n the number of players, pal the colour set, bg the plain background, own the colours picked,
// shapes, themePegs, edging, shade, scene, theme, shape, guide, fx the effects, skunk, pacer, pad, cards (digital cards), cside and rside
// (sitting side by side, with digital and with real cards), cin and rin (the play area inside the loop), news, solid.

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

// what runs along the edge of the track. It belongs to the scenery, and the Menu can turn it off
const edgingOn = () => sceneryOn() && S.edging !== false;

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
const shapesOn = () => !themePegsOn() && (typeof S.shapes === 'boolean' ? S.shapes : !!colourSet().shapes);
// Pegs drawn to suit the theme, unless the players picked others. They need the theme's scenery, and they give way to a
// colour set that comes with shapes, like the colour-blind friendly one, until someone asks for them
const themePegsOn = () => {
  if (!sceneryOn() || S.themePegs === false) return false;
  return S.themePegs || !(S.shapes || colourSet().shapes);
};
const sideColourNames = () => colourSet().colourNames;

// ---- how the game is played ----

// digital cards: the app deals
const cardsOn = () => !!S.cards;

// sitting side by side, not around the table. Real cards start side by side, digital cards around the table
const sideBySide = () => (S.cards ? !!S.cside : S.rside !== false);

// digital cards with the players around one device
const aroundTheTable = () => cardsOn() && !sideBySide();

// ---- the layout ----

const phoneSideways = () => innerWidth > innerHeight && innerHeight < LAYOUT_SIZES.phone;
const screenKind = () =>
  phoneSideways() ? 'sideways' : Math.min(innerWidth, innerHeight) < LAYOUT_SIZES.phone ? 'upright' : 'large';

// the row of LAYOUTS that fits this game on this screen
const layoutNow = () => {
  const game = {
    cards: cardsOn() ? 'digital' : 'real',
    guide: guideOn() ? 'on' : 'off',
    seating: sideBySide() ? 'side' : 'around',
    players: S.n,
    board: boardShape() === 'loop' ? 'loop' : 'other',
    screen: screenKind()
  };
  return LAYOUTS.find(row => Object.keys(game).every(key => row[key] === 'any' || row[key] === game[key]));
};

// The shared panel sits inside the loop. Where the table names two places, it is what the players chose
const playAreaInLoop = () => {
  const { playArea } = layoutNow();
  if (playArea.length === 1) return playArea[0] === 'loop';
  const chosen = cardsOn() ? S.cin : S.rin;
  return typeof chosen === 'boolean' ? chosen : playArea[0] === 'loop';
};

// The three choices of how the screen is laid out, as the Menu's buttons and the quick set-up bar name them.
// What is chosen now: the seating ('table' or 'side'), the board's shape, and the play area ('in' the loop or at its 'side')
const layoutChoice = id => {
  if (id === 'seat') return sideBySide() ? 'side' : 'table';
  if (id === 'shape') return boardShape();
  return playAreaInLoop() ? 'in' : 'side';
};
// The play area has a choice only where both places work. The other two always have one
const layoutHasChoice = id => id !== 'area' || layoutNow().playArea.length > 1;

// the table is drawn, with a seat for each player
const tableOn = () => cardsOn() || !sideBySide() || playAreaInLoop() || endingIsShown();

const guideOn = () => S.guide !== false;
const skunkOn = () => S.skunk !== false;

// no shakes, fly-ins or confetti: switched off in the Menu, or the device asks for less motion
const effectsOff = () => S.fx === false || matchMedia('(prefers-reduced-motion:reduce)').matches;

// digital cards: what a wrong muggins call costs
// whether muggins points can win the game. If not, they take a player no further than the last hole before 121
const mugginsCanWin = () => S.mugwin !== false;
const mugginsCost = () => (Object.hasOwn(MUGGINS_COSTS, S.mugcost) ? String(S.mugcost) : MUGGINS_COST);

// the way round the table, when everyone sits at their own edge: to the left, unless the players chose the right
const goesRight = () => S.way === 'right' && !sideBySide();
const wayRound = () => (goesRight() ? 'right' : 'left');

// ---- easier to read ----

// a line of news along each player's edge, around the table: what was just played and what it scored
// The news line along each player's edge. With two players and real cards the words are mirrored inside the loop
// instead: when the players move the panel out of the loop, they go on the news line like everywhere else
const wordsMirrored = () => layoutNow().words === 'mirrored' && playAreaInLoop();
const newsOn = () =>
  (layoutNow().news || (layoutNow().words === 'mirrored' && !wordsMirrored())) && S.news !== false;
// real cards with the guide off: the words are on every player's news line, and the panel keeps only its buttons
const wordsOnNews = () => !!layoutNow().words && !wordsMirrored() && newsOn();
// the order of the cards when a hand is counted
const cardOrder = () => (Object.hasOwn(CARD_ORDERS, S.order) ? S.order : 'last');
// nothing shows through behind the words
const solidPanels = () => !!S.solid;

// ---- the pacer: with two players, a third track that nobody plays ----

const pacerOn = () => !!S.pacer && S.n === 2;

// its token
const pacer = () => PACERS[theme().pacer];
const pacerName = () => 'The ' + pacer().name;

// the tracks on the board, by number: one for each side, and the pacer's when it is on
const trackNumbers = () => (pacerOn() ? [0, 1, 2] : sideNumbers());
