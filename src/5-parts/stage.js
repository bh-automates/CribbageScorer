// ---- finding room ----
// Every piece looks for its own place, so a scene fits a long thin board, a tall one and a small one without filling them
// with rows of the same thing. Nothing covers another piece, and what is alike keeps the furthest apart.
const GROWS = /^(fir|autumn|fern|tulips|bush|palm|shrooms|reed)/; // stands in clumps
const ONLY_ONE =
  /^(lighthouse|barn|snowHouse|scarecrow|igloo|treeXmas|jukebox|drums|hole|owlStump|camper|castle|cat)/;
// how high a piece is beside the main one. A towel is not as high as a palm
const RELATIVE_SIZES = {
  rock: 0.4,
  sled: 0.42,
  gifts: 0.5,
  egg: 0.5,
  basket: 0.55,
  towel: 0.4,
  ball: 0.42,
  castle: 0.6,
  shrooms: 0.55,
  fern: 0.6,
  buoy: 0.55,
  tube: 0.4,
  lantern: 0.5,
  planter: 0.62,
  hay: 0.55,
  pumpkins: 0.5,
  canoe: 0.4,
  speedboat: 0.5,
  pontoon: 0.6,
  sign: 0.66,
  tent: 0.72,
  snowpile: 0.34,
  igloo: 0.6,
  snowHouse: 0.95,
  barn: 1.05,
  joystick: 0.45,
  boombox: 0.5,
  cane: 0.7,
  tentBlue: 0.72,
  tentLit: 0.72,
  campers: 0.6,
  woodpile: 0.34,
  camper: 0.75,
  cat: 0.32,
  beers: 0.62,
  bottles: 0.85,
  jukebox: 1.35,
  cocktail: 0.72,
  pretzels: 0.42,
  trawler: 0.72,
  surfboards: 0.95,
  cooler: 0.42,
  bush: 0.45,
  tulips: 0.42,
  owlStump: 0.72,
  keys: 0.62,
  micStand: 1,
  telescope: 0.72,
  reed: 0.5,
  usflag: 0.9,
  golfCart: 0.26,
  clubhouse: 0.6,
  water: 0.7
};
const relativeSize = name => RELATIVE_SIZES[name] || 0.9;
// Gives back a finder that remembers what it has placed. taken: boxes nothing may cover, such as the play panel.
//   room     where the foot of a standing piece may be, or the whole of one in the air or seen from above
//   sizeAt   how high the piece is at a given y
//   x, y     a place that is already chosen, or left out. gap: how much of its own width stays free around it
const roomFinder =
  (random, taken) =>
  (name, room, sizeAt, { x, y, gap = 0.08, close } = {}) => {
    const { w, h, foot } = PIECES[name];
    let best = null;
    const tries = x !== undefined && y !== undefined ? 1 : 70;
    for (let i = 0; i < tries; i++) {
      let atY = y ?? room.y0 + random() * (room.y1 - room.y0);
      const size = sizeAt(atY);
      const half = (size * w) / h / 2;
      if (size < (room.least || 13) || room.x1 - room.x0 < half * 2) continue;
      const atX = x ?? room.x0 + half + random() * (room.x1 - room.x0 - half * 2);
      if (!foot && y === undefined) {
        if (room.y1 - room.y0 < size) continue;
        atY = room.y0 + size / 2 + random() * (room.y1 - room.y0 - size);
      }
      const box = foot
        ? { x0: atX - half, x1: atX + half, y0: atY - size, y1: atY }
        : { x0: atX - half, x1: atX + half, y0: atY - size / 2, y1: atY + size / 2 };
      if (room.top !== undefined && box.y0 < room.top) continue;
      // the space between two boxes, along whichever way they are apart. Below nothing: they overlap
      let score = size * 1.6;
      taken.forEach(other => {
        const apart = Math.max(box.x0 - other.x1, other.x0 - box.x1, box.y0 - other.y1, other.y0 - box.y1);
        const least = gap < 0 && other.name === undefined ? 0 : gap * Math.min(half * 2, size);
        const alike = other.name === name && !close ? 0.3 : 1;
        if (apart < least) score = -1;
        else if (alike < 1 && gap >= 0 && apart < Math.max(size * 1.7, (room.x1 - room.x0) * 0.16))
          score = -1; // its double never stands beside it
        else if (score >= 0) score = Math.min(score, close || gap < 0 ? 1 : apart * alike);
      });
      if (score < 0) continue;
      if (!best || score > best.score) best = { x: atX, y: atY, size, score, box };
    }
    if (!best) return null;
    taken.push({ ...best.box, name });
    return { ...best, flip: !!foot && !KEEPS_ITS_WAY.test(name) && random() < 0.4 };
  };
// words, or a shape that would look wrong in a mirror
const KEEPS_ITS_WAY = /^(machine|jukebox|sign|usflag|drums|keys|porchPair|yacht|sloop)/;

// the place a piece takes, for the checks: left, top, right, bottom
const boxOf = ({ w, h, foot }, x, y, size) => {
  const half = (size * w) / h / 2;
  const top = foot ? y - size : y - size / 2;
  return [x - half, top, x + half, top + size].map(Math.round).join(' ');
};

// ---- setting the stage ----
// Puts a scene's pieces into the space that is really free: around the play panel when it sits in the middle, spread out
// when the board is long, between the rows on the classic and hill boards.
const setStage = (width, height, inner, gaps) => {
  const scene = SCENES[themeId()];
  const random = repeatableRandom(41 + themeId().length * 53);
  const I = inner ? { ...inner } : { x0: 14, y0: 14, x1: width - 14, y1: height - 14 };
  Object.assign(I, { w: I.x1 - I.x0, h: I.y1 - I.y0, W: width, H: height });
  const covered = inner && tableOn() && playAreaInLoop();
  const long = I.w > I.h * 1.1;
  if (covered) {
    // around the table only cards lie in the middle: a column for the players at the ends, a row for the others
    const cards =
      aroundTheTable() &&
      (long && S.n < 4
        ? [Math.min(I.w * 0.34, 230), I.h]
        : [I.w * (long ? 0.6 : 0.94), I.h * (long ? 0.7 : 0.3)]);
    const kw = cards ? cards[0] : long ? Math.min(I.w * 0.78, I.h * 1.5, 556) : Math.min(I.w * 0.8, 380),
      kh = cards ? cards[1] : long ? Math.min(I.h * 0.8, 340) : Math.min(I.h * 0.62, I.w * 1.2, 560),
      cx = width / 2,
      cy = height / 2;
    I.K = { x0: cx - kw / 2, x1: cx + kw / 2, y0: cy - kh / 2, y1: cy + kh / 2 };
  }
  const K = I.K,
    tall = K && !long;
  // on the hill the track climbs, so the land goes nearly all the way up
  const climbs = gaps && boardShape() === 'hill' && !scene.water && !scene.flat && !scene.small;
  const ground = Math.round(
    climbs ? height * 0.2 : tall ? K.y1 + (I.y1 - K.y1) * 0.22 : I.y0 + I.h * (scene.water ? 0.42 : 0.56)
  );
  // a scene that is one picture draws itself for the space there is. It gets the free space, the ground and the panel (I.K)
  if (!scene.hero || (scene.whole && !gaps))
    return `<g stroke-linecap="round" stroke-linejoin="round">${(scene.whole || scene.back)(I, ground, random)}</g>`;
  const put = [];
  const place = (name, x, y, size, turn = 0, flip = false) => {
    const p = PIECES[name];
    if (p && size > 9)
      put.push([
        p.foot ? y : -999,
        `<g data-piece="${name}" data-box="${boxOf(p, x, y, size)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${turn ? ` rotate(${turn})` : ''} scale(${flip ? '-' : ''}${(size / p.h).toFixed(3)} ${(size / p.h).toFixed(3)})">${p.art()}</g>`
      ]);
  };
  const above = []; // what hangs in the sky
  const hang = (name, x, y, size) => {
    const n = put.length;
    place(name, x, y, size);
    if (put.length > n) above.push(put.pop());
  };
  const ratio = name => PIECES[name].w / PIECES[name].h;
  const fit = (name, w, h) => Math.min(h, w / ratio(name));
  const cast = [...(K && scene.covered ? scene.covered : [scene.hero, ...scene.sides])];
  const mini = scene.small || 1; // things on a counter stay small
  let air = [...(scene.air || [])];

  if (gaps) {
    const inRows = cast.filter(name => !/golfCart|clubhouse/.test(name)); // too tall to show between two rows
    // the classic and hill boards: small pieces in the strips between the rows, the ground's below the ground line
    const size = Math.max(20, gaps.size * 1.5),
      per = Math.max(3, Math.round(Math.max(width, height) / (size * 2.6)));
    let g = 0,
      a = 0;
    for (let i = 0; i < gaps.count; i++)
      for (let k = 0; k < per; k++) {
        const [x, y] = gaps.at(i, (k + 0.5) / per);
        if (scene.flat) {
          const n = inRows[g++ % inRows.length];
          place(n, x, y, fit(n, size, size));
        } else if (y > ground + size * 0.2) {
          const n = inRows[g++ % inRows.length];
          place(n, x, y + size * 0.45, fit(n, size * 1.15, size));
        } else if (y < ground - size && air.length && a < air.length * 2 && (k + i) % 2) {
          const n = air[a++ % air.length];
          place(n, x, y, fit(n, size, size * 0.9));
        }
      }
  } else {
    const finder = roomFinder(random, K ? [{ x0: K.x0, y0: K.y0, x1: K.x1, y1: K.y1 }] : []);
    const put1 = (name, spot, turn = 0) => spot && place(name, spot.x, spot.y, spot.size, turn, spot.flip);
    // the free places: the whole, both sides of the panel, or what is above and below it
    const zones = !K
      ? [[I.x0, I.y0, I.x1, I.y1]]
      : !tall
        ? [
            [I.x0, I.y0, K.x0 - 4, I.y1],
            [K.x1 + 4, I.y0, I.x1, I.y1]
          ]
        : scene.flat
          ? [
              [I.x0, I.y0, I.x1, K.y0 - 4],
              [I.x0, K.y1 + 4, I.x1, I.y1]
            ]
          : [[I.x0, K.y1 + 2, I.x1, I.y1]];
    const hero = K && scene.covered ? scene.covered[0] : scene.hero;
    const others = [...new Set(K && scene.covered ? scene.covered : scene.sides)].filter(n => n !== hero);
    const [clumps, single] = [others.filter(n => GROWS.test(n)), others.filter(n => !GROWS.test(n))];

    zones.forEach(([x0, y0, x1, y1], zone) => {
      const w = x1 - x0;
      const h = y1 - y0;
      const upright = h > w * 1.15;
      // every zone takes its share of the cast. Only a very long one may show a piece again, far from the first
      const mine = list => list.filter((_, i) => zones.length < 2 || i % zones.length === zone);
      const again = w > h * 3.3 && !K && !scene.large ? mine(single).filter(n => !ONLY_ONE.test(n)) : [];
      if (scene.flat) {
        const heroSize = Math.min(
          h * (K && tall ? 0.94 : upright ? 0.42 : 0.74),
          (w * (upright ? 0.86 : 0.46)) / ratio(hero)
        );
        const small = Math.min(h * (K && tall ? 0.7 : upright ? 0.24 : 0.4), w * 0.44) * (scene.large || 1);
        const room = { x0, y0, x1, y1 };
        const lift = theme().showsDistance ? 0.44 : 0.5;
        if (!zone || !single.length) {
          const x = K ? undefined : x0 + w * (upright ? 0.5 : [0.5, 0.44, 0.57][themeId().length % 3]);
          put1(
            hero,
            finder(hero, room, () => heroSize, { x, y: K ? undefined : y0 + h * lift })
          );
        }
        let covered = 0;
        [...mine(single), ...again].forEach((name, i) => {
          if (covered > w * h * (scene.large ? 0.55 : 0.3)) return;
          const size = Math.min(
            small * (0.82 + random() * 0.32) * (scene.large ? relativeSize(name) : 1),
            (w * 0.8) / ratio(name)
          );
          const spot = finder(name, room, () => size, { gap: 0.1 });
          if (spot) covered += size * size * ratio(name);
          put1(name, spot, spot && Math.round(random() * 24 - 12));
        });
        if (scene.edges)
          for (let i = 0; i < Math.round((w * h) / (small * small) / 1.3); i++) {
            const size = small * (0.24 + random() * 0.2);
            put1(
              scene.edges,
              finder(scene.edges, room, () => size, { gap: -0.25, close: 1 })
            );
          }
        return;
      }
      // standing pieces: further off is higher up and smaller
      const top = Math.max(ground, y0);
      const front = y1 - (scene.small ? y1 - ground - 2 : h * 0.02);
      const far = scene.small ? front : top + (front - top) * (tall ? 0.55 : 0.22);
      const nearness = y => (front - top < 8 ? 1 : 0.58 + 0.42 * Math.min(1, (y - top) / (front - top)));
      const tallest = scene.small ? Math.min(h * 0.36, 96) : tall ? h * 0.98 : Math.min(h * 0.62, w * 1.1);
      const sizeOf = name => y =>
        Math.min(tallest * nearness(y) * relativeSize(name), (w * (upright ? 0.62 : 0.5)) / ratio(name));
      const room = {
        x0: x0 - 3,
        x1: x1 + 3,
        y0: far,
        y1: front,
        top: tall ? y0 - 8 : I.y0,
        least: tall ? 20 : 13
      };
      const wide = Math.max(1, Math.min(2.6, (front - top) / (tallest * 0.55)));
      const limit = w * (scene.small ? 0.66 : tall ? 0.94 : 0.56 * wide);
      let used = 0;
      const add = (name, more) => {
        const spot = finder(name, room, sizeOf(name), more);
        if (!spot) return null;
        used += spot.size * ratio(name);
        put1(name, spot);
        return spot;
      };
      if (!zone || K) {
        const name = zone ? single.find((_, i) => i % zones.length === zone) || hero : hero;
        const x =
          K && !tall
            ? undefined
            : x0 + w * (tall ? 0.24 : upright ? 0.5 : [0.5, 0.42, 0.6][themeId().length % 3]);
        add(name, { x, y: front });
        if (zone) mine(single).includes(name) && single.splice(single.indexOf(name), 1);
      }
      // trees and plants stand in twos and threes, the rest alone, in turn
      const singles = zone ? single.slice() : mine(single);
      const groups = clumps.length ? Math.max(1, Math.min(4, Math.round(w / h))) : 0;
      const grow = i => {
        const name = clumps[i % clumps.length];
        const first = add(name, {});
        if (!first) return;
        const crowd = 1 + Math.round(random());
        for (let k = 0; k < crowd; k++) {
          const size = first.size * (0.62 + random() * 0.24);
          const side = k % 2 ? -1 : 1;
          const x = first.x + side * first.size * ratio(name) * (0.5 + random() * 0.18);
          const y = scene.small ? first.y : first.y - (first.y - top) * 0.22 * (k + 1);
          if (x < x0 + 6 || x > x1 - 6) continue;
          const spot = finder(name, room, () => size, { x, y, gap: -0.6 });
          if (spot) used += size * ratio(name) * 0.5;
          put1(name, spot);
        }
      };
      const order = [...singles, ...again.filter(n => singles.includes(n))];
      const steps = Math.max(order.length, groups);
      for (let i = 0, g = 0; i < steps && used < limit; i++) {
        if (i < order.length) add(order[i], {});
        if (used < limit && g < groups && i % 2 === 0) grow(g++);
      }
    });

    // the sky, or the wall behind the counter: each thing once, clouds now and then twice
    const top = I.y0 + (themeId() === 'porch' ? I.h * 0.2 : 2);
    const bottom = tall ? K.y0 : I.y0 + (ground - I.y0) * (scene.sky || 1);
    const sky = { x0: I.x0, x1: I.x1, y0: top, y1: Math.max(top + 12, bottom - 4) };
    const skyWidth = I.w - (K && !tall ? K.x1 - K.x0 : 0);
    const most = Math.max(
      1,
      Math.round((skyWidth / Math.max(60, sky.y1 - top)) * (scene.bigAir ? 2 : 1.1) + (tall ? 0 : 0.6))
    );
    const flying = scene.bigAir ? [...air] : air.filter((n, i) => n === 'cloud' || air.indexOf(n) === i);
    flying.slice(0, Math.max(2, most)).forEach((name, i) => {
      const size = Math.min(
        (sky.y1 - top) * (scene.bigAir ? 0.62 : 0.5),
        (skyWidth * 0.36) / ratio(name),
        120
      );
      const spot = finder(name, sky, () => size * (i % 2 ? 0.72 : 1), { gap: 0.05 });
      if (spot) hang(name, spot.x, spot.y, spot.size);
    });
  }
  put.sort((a, b) => a[0] - b[0]);
  return `<g stroke-linecap="round" stroke-linejoin="round">${scene.airBehind ? above.map(p => p[1]).join('') : ''}${scene.back(I, ground, random)}${scene.airBehind ? '' : above.map(p => p[1]).join('')}${put.map(p => p[1]).join('')}</g>`;
};
