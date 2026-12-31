// What a peg looks like: plain, with a shape, the arcade monster, the pacer.

// a peg's outline. With shapes on, side 0 is a circle, side 1 a square and side 2 a triangle, so sides can be told
// apart without colour. attributes: the fill and stroke to give it
const pegShape = (side, radius, attributes) => {
  const shape = shapesOn() ? side : 0;
  return shape === 1
    ? `<rect x="${-radius * 0.9}" y="${-radius * 0.9}" width="${radius * 1.8}" height="${radius * 1.8}" rx="${radius * 0.18}" ${attributes}/>`
    : shape === 2
      ? `<path d="M0 ${-radius * 1.2}L${radius * 1.15} ${radius * 0.82}H${-radius * 1.15}Z" stroke-linejoin="round" ${attributes}/>`
      : `<circle r="${radius}" ${attributes}/>`;
};
// the same shape as a small icon, to sit beside a name
const shapeIcon = side =>
  shapesOn()
    ? `<svg class="shp" viewBox="-10 -10 20 20" aria-hidden="true">${pegShape(side, 7, 'fill="currentColor"')}</svg>`
    : '';
// Arcade pegs: a little square monster in each player's colour, with a mouth that chomps as it moves
const monsterPeg = (side, radius) =>
  `<g transform="scale(${(radius / 29).toFixed(3)})"><path d="M-30-40h10v10h-10zM20-40h10v10h-10z" fill="var(--p${side})"/><path d="M-30-30h60v10h10v50h-10v10h-60v-10h-10v-50h10z" fill="var(--p${side})" stroke="var(--s${side})" stroke-width="5" stroke-linejoin="round"/><rect x="-22" y="-18" width="16" height="16" fill="#fff"/><rect x="6" y="-18" width="16" height="16" fill="#fff"/><rect x="-14" y="-12" width="8" height="10" fill="#111"/><rect x="14" y="-12" width="8" height="10" fill="#111"/><g class="jaw"><path d="M-26 6h52v22h-52z" fill="#0a0a24"/><path d="M-26 6h10v8h-10zM-6 6h10v8h-10zM14 6h10v8h-10zM-16 20h10v8h-10zM4 20h10v8h-10z" fill="#fff"/></g></g>`;
// the pill that carries the pacer's score beside its token. paintPegs in board.js fills and places it
const PACER_SCORE_TAG =
  '<g id="pzT" pointer-events="none"><rect y="-9" height="18" rx="9" fill="#12161c" stroke="#fff" stroke-width="1.3"/><text y="4.3" text-anchor="middle" style="font-size:12.5px;font-weight:700;fill:#fff"></text></g>';
// the pacer's token: a disc in its colour with its picture on it
const pacerToken = radius => {
  const { background, picture } = pacer();
  return `<circle r="${radius}" fill="${background}" stroke="#fff" stroke-width="2.5"/><g transform="scale(${((radius * 1.45) / 100).toFixed(3)})">${picture}</g>`;
};

// one peg of a track, ready for paintPegs in board.js to put in its hole. index: each side has two, 0 and 1
const pegMarkup = (track, index, radius) => {
  const id = track + '' + index;
  if (track === 2 && pacerOn())
    return `<g id="g${id}"><circle cx="1.5" cy="2.5" r="${radius + 2.5}" fill="#0006"/>${pacerToken(radius + 1)}<text id="x${id}"></text></g>`;
  if (sceneryOn() && theme().monsterPegs)
    return `<g id="g${id}"><rect x="${-radius + 1.5}" y="${-radius + 2.5}" width="${radius * 2}" height="${radius * 2}" rx="3" fill="#0006"/>${monsterPeg(track, radius)}<text id="x${id}" style="display:none"></text></g>`;
  const themed = themePegsOn();
  const outline =
    themed || shapesOn() ? '' : `<circle r="${radius + 1.6}" fill="none" stroke="#12161c" stroke-width="1"/>`;
  const drawing = themed
    ? themePeg(track, radius + 2.5)
    : pegShape(track, radius, `fill="var(--p${track})" stroke="var(--s${track})" stroke-width="2.5"`);
  const letterDown = radius * (!themed && shapesOn() && track === 2 ? 0.62 : 0.4);
  return (
    `<g id="g${id}"><circle cx="1.5" cy="2.5" r="${radius + (themed ? -3 : 1.5)}" fill="#0006"/>${drawing}${outline}` +
    `<text id="x${id}" y="${letterDown}" text-anchor="middle" style="font-size:${radius * 1.2}px;font-weight:700;fill:var(--t${track})"></text></g>`
  );
};
