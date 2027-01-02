// The Menu: opening it, its little preview board, and the choices for how you play.

// the "Your color" sliders: the hue, richness and brightness they show, whether they were opened from a ready-made
// background, and whether one is being slid right now
let sliderColour = [0, 0, 0];
let mixingColour = false;
let slidingNow = false;

// the little board in the Menu: shows the colours, the track and, when they are on, the peg shapes
const drawMenuBoard = () => {
  const sides = sideNumbers();
  const holeAt = index => 18 + index * 11 + Math.floor(index / 5) * 7; // a wider gap after every five
  const row = side => {
    const y = 17 + side * 18;
    const peg = holeAt([9, 5, 13][side]);
    const line = (from, to, colour, width) =>
      `<path d="M${from} ${y}H${to}" stroke="var(--${colour})" stroke-width="${width}" stroke-linecap="round"/>`;
    const holes = Array.from(
      { length: 25 },
      (_, index) => `<circle cx="${holeAt(index)}" cy="${y}" r="2.6" fill="var(--hole)" stroke="var(--rim)"/>`
    );
    const pegColours = `fill="var(--p${side})" stroke="var(--s${side})" stroke-width="2"`;
    return (
      line(14, 326, 'edge', 17) +
      line(14, 326, 'lane', 15) +
      line(14, peg, 'p' + side, 15) +
      holes.join('') +
      `<g transform="translate(${peg} ${y})">${themePegsOn() && !theme().monsterPegs ? themePeg(side, 9) : pegShape(side, shapesOn() ? 7.5 : 8, pegColours)}</g>`
    );
  };
  $('peek').setAttribute('viewBox', `0 0 340 ${16 + sides.length * 18}`);
  $('peek').innerHTML = sides.map(row).join('');
};

// ---- the tabs ----
// The pages lie side by side and scroll sideways, so a swipe turns them, and a tap on a tab scrolls there
let menuPage = 'players'; // the page in view
const markMenuTab = () =>
  document
    .querySelectorAll('#mtabs [data-tab]')
    .forEach(tab => tab.setAttribute('aria-selected', tab.dataset.tab === menuPage));
const showMenuPage = (name, atOnce) => {
  menuPage = name;
  markMenuTab();
  $('mpages').scrollTo({
    left: $('page-' + name).offsetLeft - $('mpages').offsetLeft,
    behavior: atOnce || effectsOff() ? 'instant' : 'smooth'
  });
};

// circles, shapes or theme pegs, each drawn as it will look for the first two sides
const drawPegChoices = () => {
  const plain = side => `fill="var(--p${side})" stroke="var(--s${side})" stroke-width="2.5"`;
  const shapes = [
    ['round', 'Circles', side => `<circle r="13" ${plain(side)}/>`],
    [
      'shapes',
      'Shapes',
      side =>
        side
          ? `<rect x="-12" y="-12" width="24" height="24" rx="2.5" ${plain(side)}/>`
          : `<circle r="13" ${plain(side)}/>`
    ],
    ['theme', 'Theme pegs', side => (theme().monsterPegs ? monsterPeg(side, 13) : themePeg(side, 13))]
  ];
  const chosen = themePegsOn() ? 'theme' : shapesOn() ? 'shapes' : 'round';
  $('pegSeg').innerHTML = shapes
    .map(
      ([id, name, draw]) =>
        `<button data-pegs="${id}" aria-pressed="${id === chosen}"${id === 'theme' && !sceneryOn() ? ' disabled' : ''}>` +
        `<svg style="width:64px" viewBox="-36 -20 72 40" aria-hidden="true"><g transform="translate(-17 0)">${draw(0)}</g><g transform="translate(17 0)">${draw(1)}</g></svg>${name}</button>`
    )
    .join('');
  $('pegN').textContent = !sceneryOn()
    ? 'Theme pegs need the theme’s scenery: Background, under Theme.'
    : 'Shapes also tell the players apart without color.';
};

// open the Menu with every switch as it is set. player: go straight to this player's name
const openMenu = player => {
  for (let index = 0; index < S.n; index++) $('n' + index).value = S.names[index];
  $('gd').checked = guideOn();
  $('fx').checked = S.fx !== false;
  $('sk').checked = skunkOn();
  $('pc').checked = !!S.pacer;
  $('pc').disabled = S.n !== 2;
  $('dc').checked = !!S.cards;
  $('dc').disabled = S.n === 4;
  $('dcs').checked = !!S.cself;
  $('dcv').checked = !!S.cside;
  $('dcm').checked = S.cmug !== false;
  $('dcw').checked = mugginsCanWin();
  $('news').checked = S.news !== false;
  $('solid').checked = solidPanels();
  $('edging').checked = S.edging !== false;
  drawMenuPictures();
  drawMenuChoices();
  $('menu').showModal();
  // a player's name goes straight to their name. Otherwise the Menu opens where it was left
  showMenuPage(player === undefined ? menuPage : 'players', true);
  if (player === undefined) $('menu').querySelector('[data-x]').focus();
  else {
    $('n' + player).focus({ preventScroll: true });
    $('n' + player).select();
  }
};

// Who sits where, seen from above, with arrows from each player to the next
const drawSeatPicture = () => {
  const around = !sideBySide();
  const places = !around
    ? [...Array(S.n).keys()].map(seat => [100 + (seat - (S.n - 1) / 2) * 44, 62])
    : {
        2: [
          [100, 82],
          [100, 18]
        ],
        3: [
          [100, 82],
          [48, 50],
          [100, 18]
        ],
        4: [
          [100, 82],
          [48, 50],
          [100, 18],
          [152, 50]
        ]
      }[S.n].map(([x, y]) => [goesRight() ? 200 - x : x, y]);
  const seat = ([x, y], index) =>
    `<circle cx="${x}" cy="${y}" r="13" fill="var(--p${sideOf(index)})" stroke="var(--on)" stroke-width="1.5"/>` +
    `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--t${sideOf(index)})">${safeText(playerName(index)[0])}</text>`;
  // an arrow from each player to the next, bending round the outside of the table
  const arrow = ([x1, y1], index) => {
    const [x2, y2] = places[(index + 1) % places.length];
    if (!around && index === places.length - 1) return '';
    const [middleX, middleY] = [(x1 + x2) / 2, (y1 + y2) / 2];
    const isOpposite = Math.hypot(middleX - 100, middleY - 50) < 5;
    // across the table with three players: round by the empty side
    const bendX = !around ? middleX : isOpposite ? (goesRight() ? 20 : 180) : 100 + (middleX - 100) * 2;
    const bendY = !around ? middleY : 50 + (middleY - 50) * 2;
    const towards = (x, y, gap) => {
      const length = Math.hypot(bendX - x, bendY - y) || 1;
      return `${(x + ((bendX - x) / length) * gap).toFixed(1)} ${(y + ((bendY - y) / length) * gap).toFixed(1)}`;
    };
    return `<path d="M${towards(x1, y1, 17)}Q${bendX} ${bendY} ${towards(x2, y2, 20)}" marker-end="url(#seatTip)"/>`;
  };
  const table = around
    ? '<rect x="72" y="34" width="56" height="32" rx="8"/>'
    : '<rect x="55" y="8" width="90" height="32" rx="8"/>';
  $('seatPic').innerHTML =
    '<defs><marker id="seatTip" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--on)"/></marker></defs>' +
    `<g fill="none" stroke="var(--on)" stroke-opacity=".45">${table}</g>` +
    `<g fill="none" stroke="var(--on)" stroke-width="2">${S.n === 2 ? '' : places.map(arrow).join('')}</g>${places.map(seat).join('')}`;
};

// ---- the cards ----
// Each group of the Menu is a card that folds. Its heading says what is set now, and under its tiles there is a line
// for every tile that is lit

// the picture of every heading and tile, drawn as the Menu opens
const drawMenuPictures = () =>
  document
    .querySelectorAll('#menu [data-i]')
    .forEach(place => (place.innerHTML = menuPicture(place.dataset.i)));
// what a card's heading says, for the cards that have nothing lit to name
const CARD_SAYS = {
  players: () => `${S.n} players: ${[...Array(S.n).keys()].map(playerName).join(', ')}`,
  game: () => THIS_GAME_HOLDS,
  app: () => ($('ver').hidden ? '' : $('ver').textContent)
};
// the tiles, buttons and switches of a card that are on. What is hidden or greyed is not, and a row of plain amounts
// (data-quiet) says nothing in the heading
const litControls = card =>
  [...card.querySelectorAll('.body [aria-pressed="true"], .body .chk input:checked')].filter(
    control => !control.closest('[hidden], [data-quiet]') && !control.disabled
  );
// the tile or button a control belongs to, and the name it goes by
const controlHolder = control => control.closest('label, button');
const controlName = control => {
  const holder = controlHolder(control);
  return holder.dataset.n || (holder.querySelector('.tn') || holder).textContent.trim();
};
const drawMenuCards = () => {
  // the pacer's token belongs to the theme, and the theme may just have changed
  document
    .querySelectorAll('#menu [data-i="pacer"]')
    .forEach(place => (place.innerHTML = menuPicture('pacer')));
  document.querySelectorAll('#menu details.gc').forEach(card => {
    const lit = litControls(card);
    const says = card.querySelector('summary small');
    // a heading with a name of its own is written elsewhere: the games won, the background
    if (!says.id)
      says.textContent = (CARD_SAYS[card.dataset.card] || (() => lit.map(controlName).join(', ')))();
    const why = card.querySelector('.why');
    if (!why) return;
    const lines = lit.map(control => {
      const key = controlHolder(control).dataset.w;
      if (!MENU_WORDS[key]) return '';
      const partners = key.startsWith('mode:') && S.n === 4 ? PARTNERS_WORDS : '';
      return `<p><b>${safeText(controlHolder(control).querySelector('.tn').textContent)}</b> ${MENU_WORDS[key]}${partners}</p>`;
    });
    why.innerHTML = lines.join('');
    why.hidden = !lines.join('');
  });
  // "This app" holds the install and update buttons and the version: with none of them to show, the card goes too
  $('appCard').hidden = [...$('appCard').querySelectorAll('.body > *')].every(part => part.hidden);
};

// how you play: real or digital cards, the seating, the play area, the cards' faces and who counts
const drawMenuChoices = () => {
  const digital = cardsOn();
  // press the button in this row whose data-… says what is chosen
  const choose = (row, kind, chosen) =>
    document
      .querySelectorAll(`#${row} button`)
      .forEach(button => pressed(button, button.dataset[kind] === chosen));
  choose('modeSeg', 'mode', digital ? 'dig' : 'real');
  document
    .querySelectorAll('#faceSeg button')
    .forEach(button => pressed(button, (button.dataset.face === 'night') === !!S.cnight));

  // only where both places work. Everywhere else the app picks the one that does
  $('areaBox').hidden = layoutNow().playArea.length < 2;
  document
    .querySelectorAll('#areaSeg button')
    .forEach(button => pressed(button, (button.dataset.area === 'in') === playAreaInLoop()));

  choose('seatSeg', 'seat', sideBySide() ? 'side' : 'table');
  document.querySelectorAll('#seatSeg button').forEach(button => (button.disabled = false));
  choose('cntSeg', 'cnt', S.cself ? 'self' : 'app');

  $('wayBox').hidden = sideBySide() || S.n === 2;
  choose('waySeg', 'way', wayRound());
  drawSeatPicture();

  $('realBox').hidden = digital;
  $('digBox').hidden = !digital;
  $('dcmL').hidden = !S.cself; // muggins only makes sense when you count yourselves
  $('costBox').hidden = !S.cself || S.cmug === false;
  $('costSeg').innerHTML = Object.entries(MUGGINS_COSTS)
    .map(([id, name]) => `<button data-cost="${id}" aria-pressed="${id === mugginsCost()}">${name}</button>`)
    .join('');
  $('winN').textContent = mugginsCanWin()
    ? 'Points from muggins count like any others.'
    : `Muggins stops at ${GOAL - 1}. The last point has to be your own.`;
  $('costN').textContent =
    mugginsCost() === 'name'
      ? 'The caller says how many points were missed. Right: they take them. Wrong: they lose as many.'
      : mugginsCost() === '0'
        ? 'Calling muggins on a count that was right costs nothing.'
        : `Calling muggins on a count that was right costs ${mugginsCost()}.`;
  $('newsBox').hidden = !layoutNow().news;
  $('faceBox').hidden = $('orderBox').hidden = !digital;
  $('orderSeg').innerHTML = Object.entries(CARD_ORDERS)
    .map(([id, name]) => `<button data-order="${id}" aria-pressed="${id === cardOrder()}">${name}</button>`)
    .join('');
  drawPegChoices();
  drawMenuCards();
};
