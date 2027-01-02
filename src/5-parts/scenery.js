// What is behind the track: the sky, the theme's scene, the words for the distance to go, and the finish mark.

// numbers from 0 to 1 that look random but are the same every time for the same seed
const repeatableRandom = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// a picture from the picture table, centred on a point. The pictures are drawn 100 across, so size 50 is half size
const placePicture = (picture, x, y, size) =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size / 100).toFixed(3)})">${PICTURES[picture]}</g>`;
// Everything under the track, as one group. stage.js arranges the scene.
//   gaps    the strips between the rows of the classic and hill boards: how many (count), how deep (size), and
//           at(gap, share) for a point along one
//   inner   the free space inside the loop: x0, y0, x1, y1
const drawScenery = (width, height, distanceText, gaps, inner) => {
  if (!sceneryOn()) return '';
  const { sky, showsDistance } = theme();
  const words =
    distanceText && showsDistance
      ? `<text id="heroT" x="${distanceText.x}" y="${distanceText.y}" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#f3f4f6;paint-order:stroke;stroke:#12161c;stroke-width:3px"></text>`
      : '';
  return (
    `<g id="under"><defs><linearGradient id="skyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#skyFill)"/>${setStage(width, height, inner, gaps)}${words}</g>`
  );
};
// the theme's mark at the finish: a flag on a pole, a chequered line across the tracks, or nothing
const finishMark = (finish, nearEnd, farEnd) => {
  if (!sceneryOn()) return '';
  const mark = theme().finish,
    fixed = point => point[0].toFixed(1) + ' ' + point[1].toFixed(1);
  if (mark === 'flag')
    return `<path d="M${fixed(finish)}v-24" stroke="var(--on)" stroke-width="2.5" stroke-linecap="round"/><path d="M${finish[0].toFixed(1)} ${(finish[1] - 24).toFixed(1)}l15 5-15 6Z" fill="#e23b3b"/>`;
  if (mark === 'line')
    return `<path d="M${fixed(nearEnd)}L${fixed(farEnd)}" stroke="#fff" stroke-width="7"/><path d="M${fixed(nearEnd)}L${fixed(farEnd)}" stroke="#12161c" stroke-width="3.5" stroke-dasharray="3.5 3.5" transform="translate(-1.75 0)"/><path d="M${fixed(nearEnd)}L${fixed(farEnd)}" stroke="#12161c" stroke-width="3.5" stroke-dasharray="3.5 3.5" stroke-dashoffset="3.5" transform="translate(1.75 0)"/>`;
  return '';
};
