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
      (_, index) => `<circle cx="${holeAt(index)}" cy="${y}" r="2.6" fill="var(--hole)"/>`
    );
    const pegColours = `fill="var(--p${side})" stroke="var(--s${side})" stroke-width="2"`;
    return (
      line(14, 326, 'edge', 17) +
      line(14, 326, 'lane', 15) +
      line(14, peg, 'p' + side, 15) +
      holes.join('') +
      `<g transform="translate(${peg} ${y})">${pegShape(side, shapesOn() ? 7.5 : 8, pegColours)}</g>`
    );
  };
  $('peek').setAttribute('viewBox', `0 0 340 ${16 + sides.length * 18}`);
  $('peek').innerHTML = sides.map(row).join('');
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
  drawMenuChoices();
  $('menu').showModal();
  $('menu').scrollTop = 0;
  if (player === undefined) $('menu').querySelector('[data-x]').focus();
  else {
    $('n' + player).focus();
    $('n' + player).select();
  }
};

// how you play: real or digital cards, the seating, the play area, the cards' faces and who counts
const drawMenuChoices = () => {
  const digital = cardsOn();
  const four = S.n === 4;
  // press the button in this row whose data-… says what is chosen
  const choose = (row, kind, chosen) =>
    document
      .querySelectorAll(`#${row} button`)
      .forEach(button => pressed(button, button.dataset[kind] === chosen));
  choose('modeSeg', 'mode', digital ? 'dig' : 'real');
  document
    .querySelectorAll('#faceSeg button')
    .forEach(button => pressed(button, (button.dataset.face === 'night') === !!S.cnight));

  const isLoop = boardShape() === 'loop';
  const insideButton = $('areaSeg').querySelector('[data-area=in]');
  insideButton.disabled = !isLoop;
  insideButton.textContent = isLoop ? 'Inside the Loop' : 'Inside (Loop board only)';
  document
    .querySelectorAll('#areaSeg button')
    .forEach(button => pressed(button, (button.dataset.area === 'in') === playAreaInLoop()));
  $('areaSeg').querySelector('[data-area=side]').disabled = false;

  choose('seatSeg', 'seat', sideBySide() ? 'side' : 'table');
  document.querySelectorAll('#seatSeg button').forEach(button => (button.disabled = false));
  choose('cntSeg', 'cnt', S.cself ? 'self' : 'app');

  $('realBox').hidden = digital;
  $('digBox').hidden = !digital;
  $('dcmL').hidden = !S.cself; // muggins only makes sense when you count yourselves
  const howYouPlay = digital
    ? 'The app deals and pegs the play.'
    : 'You play with real cards and tap in the points.';
  $('modeN').textContent = howYouPlay + (four ? ' Partners sit opposite and share a score.' : '');
  $('exS').textContent =
    [S.fx !== false && 'effects', S.pacer && S.n === 2 && 'pacer', skunkOn() && 'skunk']
      .filter(Boolean)
      .join(', ') || 'all off';
};
