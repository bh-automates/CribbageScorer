// What is behind the track: the backdrop, the pictures placed on it, the finish mark.
//
// The board hands over where there is room, and the theme's row in 3-tables/themes.js says what goes there:
//   spots   free places in the middle of the loop board, each with x, y and size. The first is the biggest
//   gaps    the strips between the rows of the classic board: how many (count), how deep (size), and at(gap, share)
//           for a point along one
//   inner   the free space inside the loop: x0, y0, x1, y1
// repeatableRandom gives the same numbers every time, so a theme looks the same each time the board is drawn.

// the pictures a theme scatters: in the sky, one of a kind, and on the ground. small: there is less room, because
// the middle also holds the distance to go
function scatterPictures(width, height, small, gaps, inner, spots) {
  // The same number of things on every screen size, each one placed only where it does not sit on top of another
  // (a little overlap is allowed on the ground, for depth).
  const placing = theme().place,
    ground = groundLine(),
    random = repeatableRandom(41 + themeId().length * 53 + themeId().charCodeAt(0)),
    placed = [],
    taken = [],
    room = Math.min(width, height) * (small ? 0.78 : 1),
    skyPictures = placing.inSky || [],
    oneOfAKind = placing.oneOfAKind || [],
    groundPictures = placing.onGround || [];
  // placed: [picture, x, y, size, foot] for each picture, drawn from the back to the front by its foot.
  // taken: [x, y, radius] of each place already used. closeness under 1 lets two pictures overlap a little
  const isFree = (x, y, radius, closeness) =>
      taken.every(other => Math.hypot(other[0] - x, other[1] - y) > (other[2] + radius) * closeness),
    addPicture = (picture, x, y, size, foot) => {
      placed.push([picture, x, y, size, foot]);
      taken.push([x, y, size * 0.42]);
    };
  // try up to 18 spots for a picture and keep the first that is free. If none is, the picture is left out
  const tryToPlace = (picture, size, pickSpot, closeness) => {
    for (let attempt = 0; attempt < 18; attempt++) {
      const spot = pickSpot();
      if (spot && isFree(spot[0], spot[1], size * 0.42, closeness)) {
        addPicture(picture, spot[0], spot[1], size, spot[2]);
        return;
      }
    }
  };
  const placedMarkup = () =>
    placed
      .sort((first, second) => first[4] - second[4])
      .map(item => placePicture(item[0], item[1], item[2], item[3]))
      .join('');
  // the centre pictures come first, so nothing is scattered on top of them
  if (themeId() !== 'classic')
    for (const centreSpot of spots || [])
      if (centreSpot.size >= 11) taken.push([centreSpot.x, centreSpot.y, centreSpot.size * 0.45]);
  // the sky: spread across the top, with the moon kept to the right
  skyPictures.forEach((picture, index) => {
    let x, y, size;
    if (inner) {
      size = Math.min(room * 0.3, (inner.y1 - inner.y0) * 0.36) * (picture === 'moon' ? 0.7 : 1);
      x =
        inner.x0 +
        (inner.x1 - inner.x0) *
          (picture === 'moon' ? 0.86 : (index + 0.5) / skyPictures.length + (random() - 0.5) * 0.1);
      y = inner.y0 + size * 0.52 + random() * 5;
    } else {
      size = room * (picture === 'moon' ? 0.2 : 0.3);
      x = width * (picture === 'moon' ? 0.84 : (index + 0.5) / skyPictures.length + (random() - 0.5) * 0.16);
      y = Math.min(
        ground ? ground * height - size * 0.6 : height * 0.3,
        size * 0.5 + 4 + random() * height * 0.12
      );
    }
    if (isFree(x, y, size * 0.42, 0.9)) addPicture(picture, x, y, size, 0);
  });
  // the classic board with no ground line: two or three pictures in each strip between the rows
  if (gaps && !ground && groundPictures.length) {
    const perGap = width < 340 ? 2 : 3,
      size = Math.max(18, Math.min(gaps.size * 1.55, room * 0.26));
    for (let gapIndex = 0; gapIndex < gaps.count; gapIndex++)
      for (let pictureIndex = 0; pictureIndex < perGap; pictureIndex++)
        tryToPlace(
          groundPictures[(gapIndex * perGap + pictureIndex) % groundPictures.length],
          size,
          () => {
            const point = gaps.at(gapIndex, 0.06 + random() * 0.88);
            return [point[0], point[1], point[1]];
          },
          1.25
        );
    return placedMarkup();
  }
  // the loop, when its pictures are spread over the ground inside it: bigger towards the front, with the very middle
  // kept clear for the theme's middle picture
  if (inner && spreadOnLoop()) {
    const innerWidth = inner.x1 - inner.x0,
      groundTop = ground * height,
      groundBottom = inner.y1 + 6,
      baseSize = Math.min((inner.y1 - inner.y0) * 0.5, innerWidth * 0.2),
      oneOfAKindCount = Math.min(oneOfAKind.length, 2);
    if (placing.middle) {
      const size = baseSize * 1.25,
        foot = groundTop + (groundBottom - groundTop) * 0.62;
      addPicture(placing.middle, inner.x0 + innerWidth * 0.44, foot - size * 0.46, size, foot);
    }
    for (let index = 0; index < (placing.middle ? 7 : 8); index++) {
      const isOneOfAKind = index < oneOfAKindCount,
        picture = isOneOfAKind
          ? oneOfAKind[index]
          : groundPictures[(index - oneOfAKindCount) % groundPictures.length],
        depth = isOneOfAKind ? 0.85 + random() * 0.15 : random() * 0.7,
        size = baseSize * (0.5 + depth * 0.5);
      tryToPlace(
        picture,
        size,
        () => {
          const acrossShare = isOneOfAKind
            ? index
              ? 0.7 + random() * 0.2
              : 0.1 + random() * 0.2
            : 0.04 + random() * 0.92;
          if (size > baseSize * 0.7 && Math.abs(acrossShare - 0.5) < 0.1) return null;
          const foot =
            groundTop + (groundBottom - groundTop) * (0.12 + (isOneOfAKind ? depth : random() * 0.7) * 0.88);
          return [inner.x0 + innerWidth * acrossShare, foot - size * 0.46, foot];
        },
        0.92
      );
    }
    return placedMarkup();
  }
  // any other board with a ground line: up to eight pictures on the ground, bigger towards the front
  if (ground) {
    for (let index = 0; index < 8; index++) {
      const isOneOfAKind = index < oneOfAKind.length,
        picture = isOneOfAKind
          ? oneOfAKind[index]
          : groundPictures[(index - oneOfAKind.length) % groundPictures.length];
      if (small && isOneOfAKind && theme().centrePictures.includes(picture)) continue;
      const fixedDepth = isOneOfAKind ? 0.25 + random() * 0.3 : random(),
        size = room * (0.17 + fixedDepth * 0.15) * (isOneOfAKind ? 1.25 : 1);
      tryToPlace(
        picture,
        size,
        () => {
          const depth = isOneOfAKind ? fixedDepth : random(),
            foot = Math.min(height + 6, height * (ground + (1 - ground) * (0.15 + depth * 0.85)));
          return [width * (isOneOfAKind ? 0.15 + random() * 0.7 : random()), foot - size * 0.46, foot];
        },
        0.86
      );
    }
    return placedMarkup();
  }
  // no ground line: pictures anywhere in the free space
  for (let index = 0; index < (inner ? 6 : 10) && groundPictures.length; index++) {
    const size = room * (0.15 + random() * 0.1);
    tryToPlace(
      groundPictures[index % groundPictures.length],
      size,
      () => {
        const x = inner ? inner.x0 + random() * (inner.x1 - inner.x0) : random() * width,
          y = inner
            ? inner.y0 + size * 0.4 + random() * (inner.y1 - inner.y0 - size * 0.8)
            : height * (0.1 + random() * 0.84);
        return [x, y, y + size / 2];
      },
      1.1
    );
  }
  return placedMarkup();
}

// numbers from 0 to 1 that look random but are the same every time for the same seed
const repeatableRandom = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// the sky and what is painted behind everything: the theme's two sky colours, then its own drawing
function drawBackdrop(width, height) {
  const themeRow = theme(),
    id = themeId(),
    random = repeatableRandom(7 + id.length * 31),
    whole = (range, from = 0) => (from + random() * range).toFixed(0);
  // the brushes every theme's drawing can use
  const dots = (count, colour, radius, heightShare = 1) =>
    `<g fill="${colour}">${Array.from({ length: count }, () => `<circle cx="${whole(width)}" cy="${whole(height * heightShare)}" r="${(radius * (0.6 + random() * 0.8)).toFixed(1)}" opacity="${(0.35 + random() * 0.6).toFixed(2)}"/>`).join('')}</g>`;
  const ridge = (y, peakHeight, peaks, colour) => {
    let pathText = `M0 ${height}V${y.toFixed(0)}`;
    for (let peak = 1; peak <= peaks; peak++)
      pathText += `L${((width * (peak - 0.5)) / peaks).toFixed(0)} ${(y - peakHeight * (0.45 + random() * 0.55)).toFixed(0)}L${((width * peak) / peaks).toFixed(0)} ${(y - peakHeight * random() * 0.3).toFixed(0)}`;
    return `<path d="${pathText}V${height}Z" fill="${colour}"/>`;
  };
  const pines = (count, colour, scale) =>
    Array.from({ length: count }, () => [
      +whole(width),
      +whole(height * 0.8, height * 0.25),
      scale * (0.7 + random() * 0.7)
    ])
      .sort((firstTree, secondTree) => firstTree[1] - secondTree[1])
      .map(
        ([x, y, size]) =>
          `<path d="M${x} ${y - 22 * size}l${7 * size} ${13 * size}h${-3 * size}l${5 * size} ${9 * size}H${x - 9 * size}l${5 * size} ${-9 * size}h${-3 * size}Z" fill="${colour}"/>`
      )
      .join('');
  let drawing = `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${themeRow.sky[0]}"/><stop offset="1" stop-color="${themeRow.sky[1]}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#sk)"/>`;
  const drawTheme = BACKDROPS[id];
  if (drawTheme) drawing += drawTheme({ width, height, random, whole, dots, ridge, pines }); // each theme's own drawing is in backdrops.js
  return drawing;
}
// a picture from the picture table, centred on a point. The pictures are drawn 100 across, so size 50 is half size
const placePicture = (picture, x, y, size) =>
  `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size / 100).toFixed(3)})">${PICTURES[picture]}</g>`;
// everything under the track, as one group: the backdrop, the scattered pictures, the theme's centre pictures in the
// free spots, and the words for the distance to go
const drawScenery = (width, height, spots, distanceText, gaps, inner) => {
  if (!sceneryOn()) return '';
  const centrePictures = theme().centrePictures;
  return `<g id="under">${drawBackdrop(width, height)}${scatterPictures(width, height, !!distanceText, gaps, inner, spots)}${(themeId() === 'classic' ? [] : spots).map((spot, index) => (spot.size < 11 ? '' : placePicture(centrePictures[index % centrePictures.length], spot.x, spot.y, spot.size))).join('')}${distanceText && theme().showsDistance ? `<text id="heroT" x="${distanceText.x}" y="${distanceText.y}" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#f3f4f6"></text>` : ''}</g>`;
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
