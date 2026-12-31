// What runs along the edge of the track in each theme: lights at Christmas, curbs for the race, a plain line for most.
// The Menu can turn it off.
//
//   lines   drawn under the track, a little wider than it: [colour, how much wider, dashes, 1 for round ends, opacity]
//   beads   small drawings along both outside edges: [how many pixels apart, the drawings in turn]
const stones = (a, b) => [
    [a, 7, '0 15', 1],
    [b, 4, '0 11', 1]
  ],
  neon = c => [
    [c, 17, 0, 0, 0.16],
    [c, 10, 0, 0, 0.35],
    [c, 4]
  ],
  plain = (a, b) => [
    [a, 8],
    [b, 4.5]
  ];
const bulb = c => disc(0, 0, 5, c, 0.25) + disc(0, 0, 2.7, c);
const EDGINGS = {
  classic: { lines: plain('#111a33', '#8ea0cf') },
  stars: {
    lines: plain('#1c2350', '#46528c'),
    beads: [
      30,
      area('M0-5.5 1.6-1.7 5.5-1.5 2.5 1 3.5 5 0 2.7-3.5 5-2.5 1-5.5-1.5-1.6-1.7Z', '#ffe9a0'),
      disc(0, 0, 1.6, '#fff')
    ]
  },
  hike: { lines: stones('#8d8f8c', '#b9bab4') },
  camp: { lines: stones('#6b645c', '#8c8378') },
  cabin: { lines: plain('#2b2042', '#f3b27a') },
  race: {
    lines: [
      ['#fff', 9],
      ['#d22c22', 9, '13 13']
    ]
  },
  golf: { lines: plain('#1f5229', '#dff5d2') },
  snow: {
    lines: [
      ['#b9d3e6', 13],
      ['#fff', 10],
      ['#fff', 15, '0 22', 1]
    ]
  },
  game: { lines: plain('#120904', '#d9a531') },
  regatta: {
    lines: plain('#0d4468', '#f4f0df'),
    beads: [34, disc(0, 0, 4.6, '#fff') + area('M0-4.6A4.6 4.6 0 0 1 0 4.6Z', '#e63946')]
  },
  woods: {
    lines: plain('#2f4a26', '#6f9a4c'),
    beads: [30, area('M-5 3Q-5-5 5-5 5 4-5 3Z', '#8fc25a'), area('M5 3Q5-5-5-5-5 4 5 3Z', '#d9822b')]
  },
  bar: { lines: neon('#ff3fa4') },
  arena: { lines: neon('#f5e642') },
  arcade: { lines: neon('#35e0ff') },
  casino: { lines: plain('#5a1410', '#c99a2e'), beads: [13, bulb('#fff8d8')] },
  beach: {
    lines: plain('#d9b876', '#fff3d6'),
    beads: [
      36,
      area('M0 4.5-5.4-1.5Q-4-5.5 0-5.5T5.4-1.5Z', '#ff9f8a') + line('M0 4V-5M0 4-3-4M0 4 3-4', '#fff', 0.9),
      area('M0-6 1.7-1.9 6-1.7 2.7 1.1 3.8 5.4 0 3-3.8 5.4-2.7 1.1-6-1.7-1.7-1.9Z', '#f2894e')
    ]
  },
  lake: {
    lines: plain('#5b3b22', '#f3ead2'),
    beads: [26, disc(0, 0, 3.8, '#fff'), disc(0, 0, 3.8, '#ff6a3d')]
  },
  thanks: {
    lines: plain('#6b3a16', '#f0d08a'),
    beads: [
      30,
      area('M0-6 2-2.5 6-3 3.5 0.5 4.5 4 0 3-4.5 4-3.5 .5-6-3-2-2.5Z', '#e06a1e') +
        line('M0 2v4', '#8a3a12', 1.3),
      area('M0-6 2-2.5 6-3 3.5 0.5 4.5 4 0 3-4.5 4-3.5 .5-6-3-2-2.5Z', '#f2b632') +
        line('M0 2v4', '#8a3a12', 1.3)
    ]
  },
  xmas: {
    lines: plain('#1d5a38', '#1d5a38'),
    beads: [13, ...['#ff4d5e', '#ffd34d', '#5cc4e6', '#fff'].map(bulb)]
  },
  easter: {
    lines: plain('#e58aa6', '#fff'),
    beads: [
      28,
      ...['#fff176', '#fff', '#b79af0'].map(
        c =>
          [0, 72, 144, 216, 288]
            .map(a => `<circle cy="-3" r="2.3" transform="rotate(${a})" fill="${c}"/>`)
            .join('') + disc(0, 0, 1.7, '#f5a623')
      )
    ]
  },
  july: {
    lines: plain('#1d3f8f', '#fff'),
    beads: [
      28,
      ...['#e0263a', '#2a5fd0'].map(
        c =>
          `<path d="M0-6 1.7-1.9 6-1.7 2.7 1.1 3.8 5.4 0 3-3.8 5.4-2.7 1.1-6-1.7-1.7-1.9Z" fill="${c}" stroke="#fff" stroke-width="1.6" paint-order="stroke"/>`
      )
    ]
  },
  porch: { lines: plain('#2b2f45', '#2b2f45'), beads: [26, bulb('#ffe6a8')] },
  harbor: {
    lines: plain('#1a1c3a', '#f7c99a'),
    beads: [
      34,
      `<path d="M0-3.4V4M-4.4 .8Q-3.6 4.6 0 4.6T4.4 .8M-2.4-1.4H2.4" fill="none" stroke="#fff3dc" stroke-width="1.7"/><circle cy="-4.9" r="1.5" fill="none" stroke="#fff3dc" stroke-width="1.3"/>`
    ]
  },
  dawn: { lines: plain('#2a2050', '#f3c3c6') },
  balloons: { lines: plain('#6b4426', '#f7e6c4') },
  reef: {
    lines: plain('#083152', '#9be7ff'),
    beads: [30, disc(0, 0, 3.6, '#fff', 0.85) + disc(-1, -1, 1.2, '#9be7ff')]
  },
  maple: {
    lines: [
      ['#5c3519', 10],
      ['#f0d3a0', 7],
      ['#5c3519', 4]
    ]
  }
};
// draws it once the board is on the page. paths: each track's line, as SVG path text
const dressBoard = (tracks, laneWidth) => {
  const trim = edgingOn() && EDGINGS[themeId()];
  if (!trim) return;
  const group = $('l0').parentNode;
  group.insertAdjacentHTML(
    'afterbegin',
    trim.lines
      .map(([c, w, dash, , o = 1]) =>
        tracks
          .map(
            path =>
              `<path d="${path}" stroke="${c}" stroke-width="${laneWidth + w}"${dash ? ` stroke-dasharray="${dash}"${dash.startsWith('0 ') ? '' : ' stroke-linecap="butt"'}` : ''} opacity="${o}"/>`
          )
          .join('')
      )
      .join('')
  );
  if (!trim.beads) return;
  // beads go on the two outside edges of the track. Not where a number is, and not on another track
  const [step, ...drawings] = trim.beads;
  const words = [...document.querySelectorAll('#svg>text')].map(t => t.getBBox());
  const paths = tracks.map((_, k) => $('l' + k)),
    reach = laneWidth / 2 + 3;
  const middles = paths.map(p => {
    const n = Math.ceil(p.getTotalLength() / 6);
    return Array.from({ length: n }, (_, i) => p.getPointAtLength(i * 6));
  });
  let out = '';
  [...new Set([0, tracks.length - 1])].forEach(k => {
    const path = paths[k],
      length = path.getTotalLength(),
      count = Math.floor((length - 8) / step);
    [1, -1].forEach(side => {
      for (let i = 0; i < count; i++) {
        const d = 6 + (i + 0.5) * step,
          a = path.getPointAtLength(d),
          b = path.getPointAtLength(d + 1),
          x = a.x - (b.y - a.y) * reach * side,
          y = a.y + (b.x - a.x) * reach * side;
        if (
          middles.some((points, other) =>
            points.some(m => Math.hypot(m.x - x, m.y - y) < reach + (other === k ? -2.4 : 1.5))
          )
        )
          continue;
        if (words.some(w => x > w.x - 6 && x < w.x + w.width + 6 && y > w.y - 4 && y < w.y + w.height + 4))
          continue;
        out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${drawings[i % drawings.length]}</g>`;
      }
    });
  });
  $('holes').insertAdjacentHTML('beforebegin', `<g id="beads">${out}</g>`);
};
