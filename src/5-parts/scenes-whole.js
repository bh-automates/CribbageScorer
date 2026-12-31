// Scenes that are one picture, not pieces set out on a ground: they draw themselves for the space they get. Each is given
// the space (I: the free space inside the track, W and H the whole board, K the play panel when it lies in it) and
// numbers that look random. They must work long and thin, tall and narrow, and square.
const isTall = I => I.h > I.w * 1.15;
const panelIn = I => (I.K ? [{ x0: I.K.x0, y0: I.K.y0, x1: I.K.x1, y1: I.K.y1 }] : []);
const putPiece = (name, { x, y, size, flip }, turn = 0) =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${turn ? ` rotate(${turn})` : ''} scale(${flip ? '-' : ''}${(size / PIECES[name].h).toFixed(3)} ${(size / PIECES[name].h).toFixed(3)})">${PIECES[name].art()}</g>`;
const gradient = (id, stops, across) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}">${stops.map(([at, colour, o = 1]) => `<stop offset="${at}" stop-color="${colour}" stop-opacity="${o}"/>`).join('')}</linearGradient>`;
const pickFrom = (random, list) => list[Math.floor(random() * list.length)];

// ---- race day ----
const SHIRTS = ['#e10600', '#2f7de1', '#f3f4f6', '#f08a24', '#7a3fc0', '#19a67a', '#ffd34d'];
// rows of people in a stand
const crowd = (x, y, w, h, random) => {
  const step = Math.max(5, Math.min(w, h) / 5);
  return many(Math.floor(h / step), k =>
    many(Math.floor(w / step), i =>
      random() < 0.12
        ? ''
        : disc(
            (x + (i + 0.5 + (k % 2) * 0.4) * step).toFixed(1),
            (y + (k + 0.5) * step).toFixed(1),
            (step * 0.34).toFixed(1),
            pickFrom(random, SHIRTS),
            0.95
          )
    )
  );
};
const crewMember = (x, foot, size, colour) =>
  `<g transform="translate(${x.toFixed(1)} ${foot.toFixed(1)}) scale(${(size / 40).toFixed(3)})">${box(-6, -28, 12, 17, colour, 'rx="4"')}${box(-6, -13, 5, 13, '#14171d')}${box(1, -13, 5, 13, '#14171d')}${disc(0, -34, 6, '#f3f4f6')}${box(-1, -36, 7, 3.5, '#14171d')}</g>`;
const checks = (x, y, w, h, size) =>
  box(x, y, w, h, '#f3f4f6') +
  many(Math.ceil(h / size), k =>
    many(Math.ceil(w / size), i =>
      (i + k) % 2
        ? ''
        : box(
            x + i * size,
            y + k * size,
            Math.min(size, w - i * size),
            Math.min(size, h - k * size),
            '#12161c'
          )
    )
  );

// long boards: the finish straight seen from across the track, with the stands behind it and the pit road in front
const raceFromTheStands = (I, random) => {
  const y = share => I.y0 + I.h * share;
  const [stand, wall, track, pitWall] = [y(0.34), y(0.4), y(0.72), y(0.76)];
  const free = I.K ? [I.x0, I.K.x0, I.K.x1, I.x1] : [I.x0, I.x0 + I.w * 0.5, I.x0 + I.w * 0.5, I.x1];
  const finish = free[0] + (free[1] - free[0]) * (I.K ? 0.62 : 0.66);
  const small = I.h * 0.05;
  // stands of different lengths, with trees and the scoring tower in the gaps
  let back = '';
  let x = -30;
  for (let i = 0; x < I.W + 30; i++) {
    const length = I.h * (0.9 + random() * 1.1);
    const high = I.h * (i % 2 ? 0.2 : 0.26);
    back +=
      box(x, stand - high, length, high, '#39424f') +
      crowd(x + 4, stand - high + 3, length - 8, high - 4, random) +
      area(
        `M${x - 6} ${stand - high - I.h * 0.03}h${length + 12}l-5 ${-I.h * 0.03}h${-length - 2}z`,
        ['#d22c22', '#2f6fc0', '#e6e9ed'][i % 3]
      ) +
      line(
        `M${x + 3} ${stand - high}v${-I.h * 0.03}M${x + length - 3} ${stand - high}v${-I.h * 0.03}`,
        '#cfd4dc',
        2
      );
    x += length;
    const gap = I.h * (0.45 + random() * 0.5);
    back += many(Math.max(1, Math.round(gap / (I.h * 0.2))), k =>
      roundTree(
        x + gap * ((k + 0.5) / Math.max(1, Math.round(gap / (I.h * 0.2)))),
        stand + 2,
        (I.h / 420) * (0.8 + random() * 0.4),
        '#2f7d4f',
        '#5cae6e'
      )
    );
    if (i % 2)
      back +=
        box(x + gap / 2 - 5, stand - I.h * 0.3, 10, I.h * 0.3, '#1b1f27') +
        many(4, k =>
          box(x + gap / 2 - 3, stand - I.h * 0.28 + k * I.h * 0.06, 6, I.h * 0.035, '#ffd34d', 'rx="1"')
        );
    x += gap;
  }
  // The field: every car its own colour, in uneven groups, the nearer lane larger
  const lanes = [
    [wall + (track - wall) * 0.48, 0.8],
    [wall + (track - wall) * 0.96, 1]
  ];
  const colours = [
    ['#e10600', '#ffd34d'],
    ['#1f6fd6', '#f3f4f6'],
    ['#f08a24', '#12161c'],
    ['#f3f4f6', '#19a67a'],
    ['#7a3fc0', '#ffd34d'],
    ['#19a67a', '#f3f4f6'],
    ['#ffd34d', '#e10600'],
    ['#12161c', '#e6e9ed']
  ];
  const carLong = I.h * 0.5;
  let cars = '';
  let used = 0;
  lanes.forEach(([foot, scale], lane) => {
    for (
      let at = I.x0 - carLong * (lane ? 0.1 : 0.5) + random() * carLong;
      at < I.x1 && used < colours.length;
    ) {
      const long = carLong * scale;
      const [body, trim] = colours[(used++ * 3) % colours.length];
      cars += `<g transform="translate(${(at + long / 2).toFixed(1)} ${foot.toFixed(1)}) scale(${(long / 120).toFixed(3)})">${line(`M-66-10h${-14 - random() * 16}M-64-20h${-8 - random() * 12}`, '#fff', 2, 'opacity=".35"')}${sideCar(body, trim, used)}</g>`;
      at += long * (1.3 + random() * (random() < 0.4 ? 0.25 : 1.7));
    }
  });
  // the pit road: one stop going on, one car on its way out
  const pit = I.K
    ? I.K.x1 + (I.x1 - I.K.x1) * 0.5
    : I.x1 - Math.min(I.h * 0.42, I.w * 0.15) * 1.05 - Math.max(0, I.w - I.h * 2.6) * 0.18;
  const road = y(0.97);
  const stop = Math.min(I.h * 0.42, I.w * 0.15);
  const man = I.h * 0.18;
  const pitStop =
    box(pit - stop * 0.75, pitWall + 4, stop * 1.5, I.y1 - pitWall + 30, '#59626f', 'opacity=".55"') +
    line(
      `M${pit - stop * 0.75} ${pitWall + 4}v${I.h}M${pit + stop * 0.75} ${pitWall + 4}v${I.h}`,
      '#ffd34d',
      2.5
    ) +
    crewMember(pit - stop * 0.18, road - I.h * 0.075, man, '#d22c22') +
    crewMember(pit + stop * 0.3, road - I.h * 0.07, man, '#d22c22') +
    `<g transform="translate(${pit.toFixed(1)} ${(road - I.h * 0.02).toFixed(1)}) scale(${(stop / 120).toFixed(3)})">${sideCar('#d22c22', '#f3f4f6', 7)}</g>` +
    crewMember(pit - stop * 0.62, road, man, '#d22c22') +
    line(`M${pit - stop * 0.56} ${road - man * 0.5}l${stop * 0.1} ${man * 0.2}`, '#cfd4dc', 2.5) +
    crewMember(pit + stop * 0.63, road, man, '#d22c22') +
    many(3, i =>
      box(
        pit + stop * 0.82,
        road - (i + 1) * I.h * 0.04,
        I.h * 0.12,
        I.h * 0.037,
        '#12161c',
        `rx="${I.h * 0.015}" stroke="#6b7480" stroke-width="1"`
      )
    );
  return (
    box(-FAR, -FAR, FAR * 3, FAR + wall, '#6fa6cf') +
    box(-FAR, stand - I.h * 0.12, FAR * 3, I.h, '#a9cbe0', 'opacity=".6"') +
    cloud(I.x0 + I.w * 0.3, y(0.05), I.h / 520, 0.8) +
    cloud(I.x0 + I.w * 0.83, y(0.03), I.h / 420, 0.8) +
    wide(stand, '#3f8a4c') +
    back +
    row(I, I.h * 0.22, (at, i) =>
      box(at, wall - I.h * 0.055, I.h * 0.22, I.h * 0.055, i % 2 ? '#e6e9ed' : '#d22c22')
    ) +
    wide(wall, '#454c57') +
    line(
      `M${-20} ${wall + (track - wall) * 0.5}H${I.W + 20}`,
      '#e6e9ed',
      2,
      `stroke-dasharray="${I.h * 0.12} ${I.h * 0.1}" opacity=".6"`
    ) +
    `<g transform="translate(${finish} ${wall}) skewX(-18)">${checks(0, 0, small * 3, track - wall, small)}</g>` +
    cars +
    // the gantry over the line, and the man with the flag
    line(
      `M${finish - small * 0.6} ${wall}V${stand - I.h * 0.2}M${finish + small * 3.4} ${wall}V${stand - I.h * 0.2}`,
      '#cfd4dc',
      3.5
    ) +
    checks(finish - small, stand - I.h * 0.26, small * 4.8, small * 1.6, small * 0.8) +
    wide(track, '#e6e9ed') +
    wide(track + 3, '#8b94a1') +
    wide(pitWall, '#353b45') +
    pitStop
  );
};

// tall boards: the same place from above. The field comes up to the line, and the pit road runs beside it
const raceFromAbove = (I, random) => {
  const left = I.x0 + I.w * 0.16;
  const right = I.x0 + I.w * 0.74;
  const line1 = I.y0 + (I.K ? Math.min(34, (I.K.y0 - I.y0) * 0.45) : I.h * 0.12);
  const size = (right - left) / 12;
  const curb = x => many(Math.ceil(I.H / 16), i => box(x, i * 16, 5, 8, '#d22c22'));
  const taken = [...panelIn(I), { x0: left, x1: right, y0: line1 - 6, y1: line1 + size * 2 + 8 }];
  taken.push({ x0: I.x0, x1: I.x1, y0: I.y1 - (I.K ? 20 : 32), y1: I.y1 }); // the words for the distance to go
  const finder = roomFinder(random, taken);
  const road = { x0: left + 6, x1: right - 6, y0: I.y0, y1: I.y1 };
  const long = Math.min(I.w * 0.38, I.h * 0.2, I.K ? (I.y1 - I.K.y1 - 24) * 0.9 : 999);
  const cars = ['car', 'car2', 'car4', 'car3', 'car5', 'car6'].map(name => {
    const spot = finder(name, road, () => long, { gap: I.K ? 0.04 : 0.16 });
    return spot ? putPiece(name, spot, Math.round(random() * 6 - 3)) : '';
  });
  const pitX = right + 14;
  const pitWide = I.x1 - pitX + 40;
  const boxHigh = long * 1.35;
  const pitY = I.K ? I.K.y1 + (I.y1 - I.K.y1) * 0.5 : I.y0 + I.h * 0.62;
  const dots = (list, x, y) =>
    list
      .map(
        ([dx, dy]) =>
          disc(x + dx * long * 0.36, y + dy * long * 0.42, long * 0.062, '#d22c22') +
          disc(x + dx * long * 0.36, y + dy * long * 0.42, long * 0.034, '#f3f4f6')
      )
      .join('');
  const pitCar = { x: pitX + (I.x1 - pitX) * 0.55, y: pitY, size: long * 0.84 };
  return (
    box(-FAR, -FAR, FAR * 3, FAR * 3, '#3f8a4c') +
    row(I, 44, (x, i) => (i % 2 ? '' : box(0, x * (I.H / I.W), I.W, 22, '#fff', 'opacity=".05"'))) +
    many(Math.round(I.H / 60), i =>
      roundTreeTop(I.x0 + I.w * (0.02 + random() * 0.05), i * 60 + random() * 24, 9 + random() * 8)
    ) +
    // a stand beside the line
    box(I.x0 - 30, line1 + I.h * 0.06, I.w * 0.13 + 30, I.h * 0.2, '#39424f', 'rx="3"') +
    crowd(I.x0 - 2, line1 + I.h * 0.065, I.w * 0.12, I.h * 0.19, random) +
    box(left, -10, right - left, I.H + 20, '#3a4049') +
    box(left - 5, -10, 5, I.H + 20, '#f3f4f6') +
    curb(left - 5) +
    box(right, -10, 5, I.H + 20, '#f3f4f6') +
    curb(right) +
    line(`M${(left + right) / 2} 0V${I.H}`, '#e6e9ed', 2, 'stroke-dasharray="14 12" opacity=".5"') +
    checks(left, line1, right - left, size * 2, size) +
    box(pitX, -10, pitWide, I.H + 20, '#59626f') +
    line(`M${pitX} 0V${I.H}`, '#ffd34d', 2.5) +
    many(Math.ceil(I.H / boxHigh), i =>
      line(
        `M${pitX + 4} ${pitY - boxHigh / 2 + (i - Math.floor(I.H / boxHigh / 2)) * boxHigh}h${pitWide}`,
        '#fff',
        2,
        'opacity=".7"'
      )
    ) +
    putPiece('car7', pitCar) +
    dots(
      [
        [-0.75, -0.7],
        [-0.75, 0.75],
        [0.75, -0.7],
        [0.75, 0.75],
        [0, -1.32]
      ],
      pitCar.x,
      pitCar.y
    ) +
    cars.join('')
  );
};
const roundTreeTop = (x, y, r) =>
  disc(x + 2, y + 3, r, '#0b3018', 0.3) +
  disc(x, y, r, '#2c7a3f') +
  disc(x - r * 0.25, y - r * 0.25, r * 0.55, '#4a9c55');

// ---- a mountain lake at dawn ----
const dawnLake = (I, random) => {
  const tall = isTall(I);
  const shore = I.y0 + I.h * (tall ? 0.52 : 0.5);
  const high = Math.min(I.h * 0.6, I.w * 0.9);
  const [W, H] = [I.W, I.H];
  // One slope, from the edge of the board down to the water. share: how far across it reaches. With trees on its ridge
  const slope = (fromLeft, share, height, colour, treeSize) => {
    const reach = I.w * share + (fromLeft ? I.x0 : W - I.x1);
    const steps = Math.max(5, Math.round(reach / 26));
    const points = many(steps + 1, i => {
      const t = i / steps;
      const x = fromLeft ? t * reach : W - t * reach;
      const y = shore - height * (1 - t) ** 1.12 * (0.93 + 0.14 * random()) * (i === steps ? 0 : 1);
      return `L${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    const edge = fromLeft ? -10 : W + 10;
    const trees = !treeSize
      ? ''
      : many(Math.round(reach / (treeSize * 0.34)), i => {
          const t = (i + random() * 0.8) / Math.round(reach / (treeSize * 0.34));
          const x = fromLeft ? t * reach : W - t * reach;
          const y = shore - height * (1 - t) ** 1.12 * 0.93;
          const s = treeSize * (0.55 + random() * 0.6);
          return area(
            `M${x.toFixed(1)} ${(y - s).toFixed(1)}l${(s * 0.24).toFixed(1)} ${(s * 1.3).toFixed(1)}h${(-s * 0.48).toFixed(1)}z`,
            colour
          );
        });
    return area(`M${edge} ${shore}V${(shore - height).toFixed(1)}${points}V${shore}Z`, colour) + trees;
  };
  // hills across the water, rounded and pale
  const farHills = `M${I.x0 - 20} ${shore}${many(5, i => `Q${(I.x0 + I.w * (i * 0.2 + 0.1)).toFixed(1)} ${(shore - high * [0.42, 0.66, 0.5, 0.3, 0.44][i]).toFixed(1)} ${(I.x0 + I.w * (i * 0.2 + 0.2)).toFixed(1)} ${(shore - high * [0.26, 0.3, 0.2, 0.18, 0.3][i]).toFixed(1)}`)}V${shore}Z`;
  const tree = Math.max(9, high * 0.13);
  const land =
    area(farHills, '#e8a5a6', 'opacity=".75"') +
    slope(false, 0.52, high * 1.12, '#8b9fd6') +
    slope(true, 0.42, high * 0.92, '#b5617c') +
    slope(false, 0.4, high * 0.52, '#4a65b0', tree * 0.8) +
    slope(true, 0.36, high * 0.66, '#7d3752', tree * 0.8) +
    slope(false, 0.3, high * 0.3, '#1d2a55', tree) +
    slope(true, 0.25, high * 0.46, '#2a1830', tree);
  const sunX = I.x0 + I.w * 0.55;
  const sun = Math.min(I.w, I.h) * 0.5;
  // rings on the water, where they can be seen: under the panel, or in the wing beside it
  const ringX = I.K && !tall ? (I.K.x1 + I.x1) / 2 : I.x0 + I.w * (tall ? 0.6 : 0.64);
  const ringY = I.K && tall ? (I.K.y1 + I.y1) / 2 : shore + (I.y1 - shore) * 0.62;
  const ring = Math.min(I.w * 0.24, I.h * 0.5, I.K && !tall ? (I.x1 - I.K.x1) * 0.42 : 999);
  const boatX = I.K && !tall ? (I.x0 + I.K.x0) / 2 : I.x0 + I.w * (tall ? 0.3 : 0.36);
  const boatY = I.K && tall ? I.K.y1 + (I.y1 - I.K.y1) * 0.55 : shore + (I.y1 - shore) * 0.36;
  const boat = Math.min(I.h * 0.15, I.w * 0.13);
  return (
    `<defs>${gradient(
      'dw1',
      [
        [0, '#d65a78'],
        [0.34, '#f0a3a6'],
        [0.56, '#fdeee0'],
        [0.76, '#a9b6e6'],
        [1, '#4a6cc2']
      ],
      1
    )}${gradient('dw2', [
      [0, '#8f63d2', 0.85],
      [0.6, '#c58bd8', 0.4],
      [1, '#f6d2c8', 0]
    ])}${gradient('dw3', [
      [0, '#fff', 0.1],
      [1, '#2a2f7a', 0.6]
    ])}<radialGradient id="dw4"><stop offset="0" stop-color="#fffbe9"/><stop offset=".35" stop-color="#fff1d8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe3cf" stop-opacity="0"/></radialGradient></defs>` +
    box(0, 0, W, H, 'url(#dw1)') +
    box(0, 0, W, shore, 'url(#dw2)') +
    oval(sunX, shore - high * 0.16, sun, sun * 0.8, 'url(#dw4)') +
    many(5, i =>
      oval(
        I.x0 + I.w * (0.08 + i * 0.21 + random() * 0.08),
        I.y0 + (shore - I.y0) * (0.12 + random() * 0.4),
        I.w * (0.09 + random() * 0.08),
        I.h * 0.014,
        '#fff',
        0.22
      )
    ) +
    `<g id="dwLand">${land}</g>` +
    // mist where the slopes meet the water
    many(3, i =>
      oval(I.x0 + I.w * (0.3 + i * 0.2), shore - high * 0.05, I.w * 0.2, high * 0.07, '#fff3ec', 0.3)
    ) +
    `<svg x="0" y="${shore}" width="${W}" height="${H - shore}"><g transform="translate(0 ${shore}) scale(1 -1)"><use href="#dwLand" opacity=".62"/></g></svg>` +
    box(0, shore, W, H - shore, 'url(#dw3)') +
    line(`M0 ${shore}H${W}`, '#ffe9f0', 1.6, 'opacity=".75"') +
    many(Math.round(((I.y1 - shore) * I.w) / 3600), () => {
      const y = shore + 6 + random() * (I.H - shore - 8);
      return line(
        `M${(random() * W).toFixed(0)} ${y.toFixed(0)}h${(12 + random() * 34).toFixed(0)}`,
        '#fff',
        1.1,
        'opacity=".28"'
      );
    }) +
    [1, 0.84, 0.6, 0.38, 0.18]
      .map(
        (k, i) =>
          `<ellipse cx="${ringX.toFixed(1)}" cy="${ringY.toFixed(1)}" rx="${(ring * k).toFixed(1)}" ry="${(ring * k * 0.24).toFixed(1)}" fill="${i ? 'none' : '#fff'}" fill-opacity=".1" stroke="${i % 2 ? '#fff' : '#55408c'}" stroke-width="${i ? 1.5 : 2.4}" opacity="${0.75 - i * 0.06}"/>`
      )
      .join('') +
    putPiece('canoers', { x: boatX, y: boatY, size: boat })
  );
};

// ---- hot-air balloons ----
const balloonMorning = (I, random) => {
  const tall = isTall(I);
  const ground = I.y0 + I.h * (tall ? 0.8 : 0.74);
  const finder = roomFinder(random, panelIn(I));
  const sky = { x0: I.x0, x1: I.x1, y0: I.y0 + 4, y1: ground + I.h * 0.04 };
  const largest = Math.min(
    I.h * (tall ? 0.26 : 0.56),
    I.w * (tall ? 0.5 : 0.3),
    I.K && tall ? (I.K.y0 - I.y0) * 0.95 : 999
  );
  const names = ['balloon1', 'balloon2', 'balloon3', 'balloon4', 'balloon5', 'balloon6'];
  const count = Math.max(4, Math.min(10, Math.round((I.w * I.h) / (largest * largest * 2.2))));
  // near ones first, then the ones far off, each smaller
  const flying = many(count, i => {
    const size = largest * [1, 0.72, 0.5, 0.62, 0.34, 0.42, 0.28, 0.36, 0.24, 0.3][i];
    const spot = finder(names[(i * 5) % 6], sky, () => size, { gap: 0.18 });
    return spot ? putPiece(names[(i * 5) % 6], spot) : '';
  });
  const field = (y, height, colours, step) =>
    row(I, step, (x, i) =>
      area(
        `M${x} ${y + height}l${step * 0.3} ${-height}h${step}l${-step * 0.3} ${height}z`,
        colours[i % colours.length]
      )
    );
  const u = (I.H - ground) / 100;
  const village = I.x0 + I.w * (tall ? 0.5 : 0.7);
  return (
    disc(I.x0 + I.w * 0.16, ground - I.h * 0.1, Math.min(I.w, I.h) * 0.34, '#fff1c4', 0.35) +
    disc(I.x0 + I.w * 0.16, ground - I.h * 0.1, Math.min(I.w, I.h) * 0.1, '#fff6da') +
    many(4, i =>
      cloud(
        I.x0 + I.w * (0.12 + i * 0.27),
        I.y0 + I.h * (0.12 + random() * 0.4),
        (0.4 + random() * 0.4) * Math.min(1.2, I.h / 260),
        0.5
      )
    ) +
    range(I, ground - 2, I.h * 0.13, Math.max(80, I.h * 0.4), '#b9a5cf') +
    hills(ground, I.h * 0.03, 340, '#8dbb7a') +
    hills(ground + 22 * u, 7, 420, '#6fa862', 120) +
    field(
      ground + 30 * u,
      30 * u,
      ['#d9c25a', '#84b765', '#a3c96f', '#c99a4a', '#5f9c5c'],
      Math.max(46, I.h * 0.3)
    ) +
    many(5, i => {
      const x = village + (i - 2) * I.h * 0.055;
      const s = I.h * 0.032;
      return (
        box(x - s / 2, ground + 12 * u - s, s, s, '#f7efe0') +
        area(
          `M${x - s * 0.7} ${ground + 12 * u - s}l${s * 0.7} ${-s * 0.7} ${s * 0.7} ${s * 0.7}z`,
          i % 2 ? '#b5513a' : '#8c3f2f'
        )
      );
    }) +
    row(I, 61, (x, i) =>
      roundTree(
        x + ((i * 37) % 23),
        ground + (14 + ((i * 29) % 34)) * u,
        0.2 + ((i * 13) % 5) * 0.03,
        '#3f7f4a',
        '#6fb06a'
      )
    ) +
    flying
  );
};

// ---- a coral reef ----
const coralReef = (I, random) => {
  const tall = isTall(I);
  const sand = I.y0 + I.h * (tall ? 0.84 : 0.78);
  const finder = roomFinder(random, panelIn(I));
  const water = { x0: I.x0, x1: I.x1, y0: I.y0 + 4, y1: sand };
  const turtle = Math.min(
    I.h * 0.36,
    I.w * (tall ? 0.34 : 0.22),
    I.K && !tall ? (I.K.x0 - I.x0) * 0.62 : 999,
    I.K && tall ? (I.K.y0 - I.y0) * 0.8 : 999
  );
  const swims = (name, size) => {
    const spot = finder(name, water, () => size, { gap: 0.2 });
    return spot ? putPiece(name, { ...spot, flip: random() < 0.5 }) : '';
  };
  // a school: a handful of one kind, all going the same way
  const school = (colour, trim, size) => {
    const count = 5 + Math.round(random() * 3);
    PIECES.school = { w: 200, h: 90, art: () => '' };
    const spot = finder('school', water, () => size, { gap: 0.05 });
    if (!spot) return '';
    const way = random() < 0.5 ? -1 : 1;
    return many(count, i => {
      const x = spot.x + ((i % 4) - 1.5) * size * 0.62 + (random() - 0.5) * size * 0.2;
      const y = spot.y + ((i % 3) - 1) * size * 0.32 + (random() - 0.5) * size * 0.1;
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((way * size) / 105).toFixed(3)} ${(size / 105).toFixed(3)})">${littleFish(colour, trim)}</g>`;
    });
  };
  // the bottom: coral and weed in clumps, with bare sand between them
  const plants = ['coralPink', 'kelp', 'coralGold', 'coralRound', 'kelp', 'coralBlue'];
  let bottom = '';
  let x = I.x0 + I.w * 0.02;
  for (let i = 0; x < I.x1 - 10; i++) {
    const clump = 2 + Math.round(random());
    for (let k = 0; k < clump; k++) {
      const name = plants[(i * 2 + k) % plants.length];
      const size =
        Math.min(I.h * (name === 'kelp' ? (tall ? 0.36 : 0.5) : 0.24), I.w * 0.5) * (0.62 + random() * 0.45);
      bottom += putPiece(name, { x, y: sand + I.h * (0.03 + random() * 0.09), size, flip: random() < 0.5 });
      x += size * (PIECES[name].w / PIECES[name].h) * 0.62;
    }
    x += I.h * (0.16 + random() * 0.42);
  }
  const area1 = I.w * I.h;
  const small = Math.min(I.h, I.w) * 0.3;
  const schools = [
    ['#ffd34d', '#1d3f72'],
    ['#ff8a5c', '#7a2f5c'],
    ['#9be7ff', '#2a5fd0'],
    ['#f7a1d5', '#7a3fc0']
  ];
  return (
    row(I, 170, (at, i) =>
      area(
        `M${at}-20h${40 + (i % 3) * 22}l${-90 - (i % 2) * 40} ${I.H + 20}h-70z`,
        '#d8fbff',
        'opacity=".09"'
      )
    ) +
    hills(sand - I.h * 0.12, 16, 380, '#1d7a96', 60) +
    hills(sand, 7, 330, '#e8d3a0') +
    hills(sand + (I.H - sand) * 0.45, 6, 420, '#d9bd84', 90) +
    bottom +
    swims('turtle', turtle) +
    many(Math.max(2, Math.min(4, Math.round(area1 / (small * small * 9)))), i =>
      school(...schools[i], small * (0.95 - i * 0.1))
    ) +
    swims('ray', turtle * 0.6) +
    swims('jelly', turtle * 0.7) +
    many(
      Math.round(area1 / 5200),
      () =>
        `<circle cx="${(I.x0 + random() * I.w).toFixed(0)}" cy="${(I.y0 + random() * I.h * 0.7).toFixed(0)}" r="${(1.4 + random() * 3).toFixed(1)}" fill="none" stroke="#e6fbff" stroke-width="1" opacity=".5"/>`
    )
  );
};
