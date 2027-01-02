// What each tap, key and switch does on the main screen, the pad and the Menu.
// Most of it is the same three steps: change a setting in S, save, and draw again what depends on it.

// a change to how things look: save it and draw everything that could show it
const lookChanged = () => {
  save();
  applyLook();
  drawScreen();
  drawBoard();
  if (tableOn()) redrawTable(); // the table sits around the new board, or inside it
  drawMenuChoices();
};
// The seating, the board's shape or the play area is changed, from the Menu or from the quick set-up bar. Digital and
// real cards each remember their own seating and play area
const chooseLayout = (id, choice) => {
  if (id === 'seat') S[S.cards ? 'cside' : 'rside'] = choice === 'side';
  else if (id === 'shape') S.shape = choice;
  else S[S.cards ? 'cin' : 'rin'] = choice === 'in';
  $('dcv').checked = !!S.cside; // the Menu's hidden switch for passing the phone says the same
  lookChanged();
};
const restartGame = () => {
  S.log = [];
  $('menu').close();
  gameChanged();
};

const chooseTheme = id => {
  S.theme = id;
  S.shape = THEMES[id].shape;
  S.scene = true;
  lookChanged();
};

// ---- buttons that carry what they do ----
// A button's data-… says what a tap on it does, and the name of that data-… is the name here. The first name in this list
// that the button has is the one that counts
const buttonTaps = {
  x: button => button.closest('dialog').close(),
  c: button => {
    changePlayers(+button.dataset.c);
    drawMenuBoard();
    $('pc').disabled = S.n !== 2;
    $('dc').disabled = S.n === 4;
    drawMenuChoices();
  },
  deal: button => {
    S.first = +button.dataset.deal;
    S.log.push({ s: 1 });
    gameChanged();
  },
  // a player's panel: the score opens the scorecard, the rest their name in the Menu
  who: (button, target) => {
    if (target.closest('.sc') && S.log.length) openScorecard(null, true);
    else openMenu(+button.dataset.who);
  },

  // the Menu's tabs, and what is under Pegs and Reading
  tab: button => showMenuPage(button.dataset.tab),
  pegs: button => {
    S.themePegs = button.dataset.pegs === 'theme';
    if (!S.themePegs) S.shapes = button.dataset.pegs === 'shapes';
    lookChanged();
  },
  // the Menu's pickers
  bg: button => {
    const hadScenery = sceneryOn();
    S.bg = button.dataset.bg;
    S.scene = false;
    save();
    applyLook();
    if (hadScenery) drawBoard();
  },
  pal: button => {
    const chosen = button.dataset.pal;
    // your own colours start from the set in use. A colour that cannot be picked by hand becomes one that can
    if (chosen === 'own' && S.pal !== 'own')
      S.own = [...colourSet().colours].map((colour, side) =>
        OWN_COLOURS.some(own => own.colour === colour) ? colour : OWN_COLOURS[[0, 5, 8][side]].colour
      );
    S.pal = chosen;
    delete S.shapes; // each set says itself whether it comes with shapes
    save();
    applyLook();
    drawScreen();
    drawBoard();
  },
  own: button => {
    const [side, index] = button.dataset.own.split(',').map(Number);
    const colours = [...ownColours()];
    const chosen = OWN_COLOURS[index].colour;
    // two sides never share a colour: whoever had this one gets the other's
    const hadIt = colours.indexOf(chosen);
    if (hadIt >= 0 && hadIt !== side) colours[hadIt] = colours[side];
    colours[side] = chosen;
    S.own = colours;
    save();
    applyLook();
    drawScreen();
    drawBoard();
  },
  theme: button => chooseTheme(button.dataset.theme),
  // any theme but the one in use, and its group opens so it can be seen in the list
  any: () => {
    const others = Object.keys(THEMES).filter(id => id !== themeId());
    const chosen = others[Math.floor(Math.random() * others.length)];
    chooseTheme(chosen);
    $('themes').querySelector(`[data-theme="${chosen}"]`).closest('details').open = true;
  },
  shape: button => chooseLayout('shape', button.dataset.shape),

  // points and the pad. Around the table the pad opens at the seat of the player who asked for it
  more: button => {
    const side = +button.dataset.p;
    const seatElement = button.closest('.seat');
    const seat = seatElement ? +seatElement.id.slice(4) : -1;
    if (!askIfLocked(side, () => openRealPad(side, seat))) openRealPad(side, seat);
  },
  g: button => openScorecard(S.games[+button.dataset.g]),
  // a number on a panel or a seat: data-p says whose
  n: button => {
    const points = +button.dataset.n;
    const side = +button.dataset.p;
    if (askIfLocked(side, () => addPoints(side, points, '', button))) return;
    addPoints(side, points, '', button);
  }
};

document.addEventListener('click', event => {
  const target = event.target;
  if (target.closest('.hpts')) return tapHandShow(); // the hand's points, then who deals: a tap moves on
  if (target.tagName === 'DIALOG') {
    target.close(); // a tap beside a sheet closes it
    return;
  }
  // the scorecard's "Points by hand": open or close the scores of one hand
  const bar = target.closest('.hb [data-row]');
  if (bar) {
    const row = bar.dataset.row;
    const detail = $('hd' + row);
    const opens = detail.hidden;
    detail.hidden = !opens;
    detail.parentNode.querySelector(`.hn[data-row="${row}"]`).setAttribute('aria-expanded', opens);
    return;
  }
  const button = target.closest('button');
  if (!button) return;
  if (button.id === 'sceneB') {
    S.scene = true;
    save();
    applyLook();
    drawBoard();
    return;
  }
  const name = Object.keys(buttonTaps).find(key => key in button.dataset);
  if (name) buttonTaps[name](button, target);
});

// ---- Undo and Next ----
// taking something back needs two taps: the first asks, the second (on either button) does it
$('undo').onclick = () => {
  if ($('undo').classList.contains('arm')) return takeBackLastTap();
  const last = S.log[S.log.length - 1];
  if (!last) return;
  let question = `Take back ${shortName(last.p)} +${last.n}?`;
  if (last.h) question = 'Go back to the last hand?';
  else if (last.o) question = last.o === 1 ? 'Stop counting out?' : 'Go back to counting?';
  else if (last.s) question = 'Go back one step?';
  hideMessage();
  $('undo').classList.add('arm');
  $('nudgeB').textContent = 'Yes, undo';
  showMessage(question, 5000);
};
$('nudgeB').onclick = event => {
  event.stopPropagation();
  if (!messageAction) return takeBackLastTap();
  const action = messageAction; // hiding the bar forgets it
  hideMessage();
  action();
};

// what the Next button adds to the list of taps: the next step of the guide, the final totals, or the next hand
const nextTap = now => {
  if (guideOn() && now.step < now.end) return { s: 1 };
  return now.out === 1 ? { o: 2 } : { h: 1 };
};
// With real cards the button sits where thumbs pass all hand long, and a slip ends the hand for everyone. So the tap
// that ends a hand asks to be held for HOLD_FOR (7-shell/7-holds.js). A short tap only says so
const nextNeedsHold = () => {
  const now = gameNow();
  return now.won < 0 && !cardsOn() && !!nextTap(now).h;
};
const askToHoldNext = () => {
  document.querySelectorAll('#next, [data-cg="rnext"]').forEach(button => {
    button.classList.remove('nudge');
    void button.offsetWidth; // so the wobble starts again at a second tap
    button.classList.add('nudge');
  });
  $('live').textContent = 'Hold the button to go to the next hand';
};
// held: the button was held long enough, or a keyboard pressed it, which is no slip of a thumb
const goToNext = held => {
  const before = gameNow();
  if (before.won >= 0) return; // the ending has its own buttons
  if (!held && nextNeedsHold()) return askToHoldNext();
  const next = nextTap(before);
  if (next.h && pacerOn()) next.z = pacerMove(before);
  const question = missedCount(before);
  const madeThisHand = next.h ? pointsThisHand() : null;
  S.log.push(next);
  gameChanged();
  if (madeThisHand && gameNow().won < 0) showHandPoints(madeThisHand);

  if (next.z) {
    const now = gameNow();
    const places = sideNumbers().map(side => {
      const ahead = now.pace - now.score[side];
      if (!ahead) return `level with ${shortName(side)}`;
      return `${Math.abs(ahead)} ${ahead > 0 ? 'ahead of' : 'behind'} ${shortName(side)}`;
    });
    if (now.won < 0)
      showBanner(2, `${pacerName()} moves ${next.z}`, `Now on ${now.pace}: ${places.join(', ')}`);
  }
  if (question) showMessage(question, 7000);
  if (next.h) {
    const streak = winningStreak();
    const chaser = comeback();
    if (streak) flashWords(streak.p, `${shortName(streak.p)}: ${streak.c} hands in a row!`);
    if (chaser)
      showBanner(
        chaser.p,
        `${shortName(chaser.p)} is closing in`,
        `${chaser.was} behind two hands ago, ${chaser.now} behind now`
      );
    warnOfSkunk();
  }
};
$('next').onclick = event => goToNext(event.isTrusted && event.detail === 0);

// ---- the board ----
const switchBoardAndRace = () => showRaceView($('race').hidden);
$('raceB').onclick = switchBoardAndRace;
$('board').addEventListener('click', event => {
  if (!event.target.closest('button')) switchBoardAndRace();
});

// ---- the Menu: names and switches ----
$('open').onclick = () => openMenu();
$('names').addEventListener('input', event => {
  S.names[+event.target.dataset.name] = event.target.value;
  save();
  drawScreen();
  movePegs(false, afterMove);
});
$('gd').onchange = event => {
  S.guide = event.target.checked;
  save();
  drawScreen();
};
$('fx').onchange = event => {
  S.fx = event.target.checked;
  save();
};
$('pc').onchange = event => {
  S.pacer = event.target.checked;
  save();
  drawScreen();
  drawBoard();
};
// switches under Reading
['news', 'solid', 'edging'].forEach(id => {
  $(id).onchange = event => {
    S[id] = event.target.checked;
    lookChanged();
  };
});
// after any tap, switch or letter typed in the Menu, its cards say what is set now. A moment later, so that the
// change itself is made first
['click', 'change', 'input'].forEach(kind =>
  $('menu').addEventListener(kind, () => setTimeout(drawMenuCards, 0))
);
// while the pages are swiped, the tab of the page in view is marked
$('mpages').addEventListener('scroll', () => {
  const { scrollLeft, clientWidth } = $('mpages');
  const page = $('mpages').children[Math.round(scrollLeft / clientWidth)];
  if (!page || page.id === 'page-' + menuPage) return;
  menuPage = page.id.slice(5);
  markMenuTab();
});
// the skunk says hello, or looks sorry to go
let skunkHelloTimer = 0;
$('sk').onchange = event => {
  S.skunk = event.target.checked;
  save();
  if (!S.skunk) hideSkunk();
  const hello = $('skHi');
  clearTimeout(skunkHelloTimer);
  hello.innerHTML = skunkPicture(S.skunk ? 'open' : 'sorry', true, 0);
  hello.hidden = false;
  hello.classList.remove('go');
  void hello.offsetWidth; // makes the browser start the animation from the beginning
  hello.classList.add('go');
  skunkHelloTimer = setTimeout(() => {
    hello.hidden = true;
  }, 2400);
};

// digital cards: on or off, who counts, passing the phone, muggins. 7-card-taps.js has the buttons that set these
$('dc').onchange = event => {
  S.cards = event.target.checked;
  if (S.cards) {
    S.cself = true; // digital cards start as "you count, app checks"
    $('dcs').checked = true;
  } else S.cg = null;
  cardUndoList = [];
  lookChanged();
};
$('dcs').onchange = event => {
  S.cself = event.target.checked;
  if (S.cg) delete S.cg.chk;
  drawMenuChoices();
  save();
  drawScreen();
};
$('dcv').onchange = event => chooseLayout('seat', event.target.checked ? 'side' : 'table');
$('dcw').onchange = event => {
  S.mugwin = event.target.checked;
  save();
  drawMenuChoices();
};
$('dcm').onchange = event => {
  S.cmug = event.target.checked;
  save();
  drawScreen();
};

// the rules open at the step the game is in. Every count has the same rules, and the crib has its own
const openRules = () => {
  const now = gameNow();
  let current = now.step;
  if (now.step >= 5) current = now.step === now.end ? 6 : 5;
  document.querySelectorAll('#rules .way').forEach(word => (word.textContent = wayRound()));
  document.querySelectorAll('#rules .in>details').forEach((rule, index) => (rule.open = index === current));
  $('menu').close();
  $('rules').showModal();
  $('rules').scrollTop = 0;
};
$('rulesB').onclick = openRules;
$('howto').onclick = openRules;
$('cardB').onclick = () => {
  $('menu').close();
  openScorecard();
};

// the first tap asks, the second does it
const needsTwoTaps = (id, action) => {
  $(id).onclick = () => {
    if (armedButton === id) {
      armButton('');
      action();
    } else armButton(id);
    drawScreen();
  };
};
needsTwoTaps('fresh', restartGame);
needsTwoTaps('wipe', () => {
  S.games = S.games.filter(game => (game.n || 2) !== S.n);
  save();
});

// ---- the Menu's sliders ----
applyLook(); // they need their first values
$('shade').oninput = event => {
  S.shade = +event.target.value;
  save();
  applyLook();
};
$('mine').onclick = () => {
  mixingColour = true;
  // a colour of your own takes the place of the scenery, and starts from the theme's
  if (sceneryOn()) {
    S.bg = pageBackground();
    S.scene = false;
    save();
    drawBoard();
  }
  applyLook();
  $('mix').scrollIntoView({ block: 'nearest' });
};
$('menu').addEventListener('close', () => {
  mixingColour = false;
  applyLook();
});
['mixH', 'mixS', 'mixL'].forEach((id, index) => {
  $(id).oninput = event => {
    sliderColour[index] = +event.target.value;
    S.bg = colourFromSliders(...sliderColour);
    save();
    slidingNow = true; // so the sliders stay where the finger is
    applyLook();
    slidingNow = false;
  };
});

// ---- full screen ----
// the same screen without the browser around it; the button is hidden where the browser or app has none
const drawFullScreenButton = () => {
  const isFull = !!document.fullscreenElement;
  $('full').innerHTML = isFull ? FULL_SCREEN_ICONS.exit : FULL_SCREEN_ICONS.full;
  $('full').setAttribute('aria-label', isFull ? 'Exit full screen' : 'Full screen');
  $('full').hidden = !document.fullscreenEnabled;
};
const hideFullScreenButton = () => {
  $('full').hidden = true;
};
$('full').onclick = () => {
  try {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    change?.catch?.(hideFullScreenButton);
  } catch (error) {
    hideFullScreenButton();
  }
};
document.addEventListener('fullscreenchange', drawFullScreenButton);
drawFullScreenButton();

// ---- the header's buttons ----
// with the phone held sideways they join the Next row
const heldSideways = matchMedia('(min-aspect-ratio:5/4) and (max-height:520px)');
const placeHeaderButtons = () => {
  if (drawnBoard) drawScreen();
  if (heldSideways.matches) {
    $('top').append($('status'), $('tools'));
    $('tools').prepend($('undo'), $('rulesB'));
  } else {
    $('hd').append($('status'), $('tools'));
    $('acts').prepend($('undo'));
    $('undo').after($('rulesB'));
  }
  boardIsWide = null; // the board may lie the other way now
};
heldSideways.addEventListener('change', placeHeaderButtons);
placeHeaderButtons();
