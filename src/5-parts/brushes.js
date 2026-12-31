// The brushes: small shapes every scene, piece and edging is drawn with. Each gives back one piece of SVG.

// Land, water and floors are drawn far too wide on purpose, so any screen is covered
const FAR = 4000;
const box = (x, y, w, h, fill, more = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const band = (y, fill, more) => box(-FAR, y, FAR * 2, FAR, fill, more);
const disc = (x, y, r, fill, opacity = 1) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${opacity}"/>`;
const oval = (x, y, rx, ry, fill, opacity = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"/>`;
const area = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, colour, w = 2, more = '') =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" ${more}/>`;
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join('');
const glow = (x, y, r, colour) =>
  disc(x, y, r, colour, 0.12) + disc(x, y, r * 0.7, colour, 0.16) + disc(x, y, r * 0.42, colour, 0.25);
// rolling land across the whole width: height y, waves of this size
const land = (y, wave, length, fill, shift = 0) => {
  let d = `M${-FAR} ${FAR}V${y}`;
  for (let x = -FAR + shift; x < FAR; x += length)
    d += `Q${x + length / 4} ${y - wave} ${x + length / 2} ${y}T${x + length} ${y}`;
  return area(d + `V${FAR}Z`, fill);
};
const fir = (x, foot, size, colour, trunk = '#5a3b22') =>
  `<g transform="translate(${x} ${foot}) scale(${size})">${box(-3, -10, 6, 11, trunk)}${area('M0-76 13-48H7L20-28H11L26-8H-26L-11-28H-20L-7-48H-13Z', colour)}</g>`;
const roundTree = (x, foot, size, colour, light) =>
  `<g transform="translate(${x} ${foot}) scale(${size})">${line('M0 0V-26', '#6b4526', 6)}${disc(0, -46, 25, colour)}${disc(-15, -36, 16, colour)}${disc(15, -36, 16, colour)}${disc(-6, -52, 13, light, 0.55)}</g>`;
const cloud = (x, y, size, opacity = 0.95) =>
  `<g transform="translate(${x} ${y}) scale(${size})" fill="#fff" opacity="${opacity}"><circle cx="-20" r="14"/><circle cy="-8" r="19"/><circle cx="21" cy="-1" r="15"/><rect x="-34" y="0" width="70" height="14" rx="7"/></g>`;
// two people sitting close together, seen from behind
const pair = (x, y, size, coat, coat2, hair = '#2a1a14') =>
  `<g transform="translate(${x} ${y}) scale(${size})">${area('M-30 0q-2-32 14-33 16 1 14 33z', coat)}${disc(-16, -42, 9, hair)}${area('M2 0q-2-29 13-30 15 1 13 30z', coat2)}${disc(15, -38, 8.5, hair)}</g>`;
