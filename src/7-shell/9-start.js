// Start-up: read what is saved, draw, and tell the player if something had to be put right. Stays last.

// Reads the game kept on this device into S. Gives back its text, or null when there is none
const readSavedGame = () => {
  let text = null;
  try {
    text = localStorage.getItem(SAVE_KEY);
  } catch (error) {
    // storage is blocked: play without it
  }
  if (text === null) return null;
  let saved = null;
  try {
    saved = JSON.parse(text);
  } catch (error) {
    // not readable at all: handled below
  }
  if (looksLikeASave(saved)) useSavedGame(saved);
  else repairs.push('The saved game could not be read, so a new one was started.');
  return text;
};

const drawEverything = () => {
  applyLook();
  drawScreen();
  drawBoard();
};

// handedOver: a game passed on by a preview that reloads the page while it is being worked on. Normally there is none
const startApp = handedOver => {
  let savedText = null;
  if (looksLikeASave(handedOver?.S)) useSavedGame(handedOver.S);
  else savedText = readSavedGame();

  try {
    drawEverything();
  } catch (error) {
    // the last resort: something in the save still cannot be drawn, so start a new game rather than show a broken page
    S = newGame();
    repairs = ['The saved game could not be shown, so a new one was started.'];
    drawEverything();
  }

  if (repairs.length) {
    // what was there is kept beside the game, so nothing is lost
    if (savedText !== null)
      try {
        localStorage.setItem(SAVE_KEY + '-unread', savedText);
      } catch (error) {
        // a full store: the game still goes on
      }
    save();
    showBanner(0, 'Saved game put right', repairs.join(' '), 9000);
  }
  startClaimWait(CLAIM_WAIT); // a count that was said when the app was last open: its clock runs again

  // everything is drawn to fit, so it is drawn again whenever the board's space changes
  new ResizeObserver(() => {
    drawBoard();
    fitWords();
    drawRaceView();
    fitPlayPanel();
  }).observe($('board'));
  // and the table with it. Watching the page itself is surer than waiting for the browser to say its window changed
  new ResizeObserver(() => {
    redrawTable();
    placePad();
  }).observe($('app'));
  // and once more when the lettering is there: until then words were fitted by the phone's own font, which is wider or narrower
  Promise.all([500, 700].map(weight => document.fonts.load(`${weight} 16px "App Slab"`))).then(() => {
    fitWords();
    redrawTable();
    fitPlayPanel();
  });
};

const preview = window.claude?.hot;
preview?.snapshot?.(() => ({ S }));
if (preview?.ready) preview.ready(startApp);
else startApp(preview?.data ?? {});
