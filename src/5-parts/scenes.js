// The scenes, one for each theme, under the theme's name.
//
// back: fills the whole board. It is given the ground line and the free space, never a fixed picture.
// hero: the main piece. sides: what stands beside it, nearest first. air: what hangs above. flat: seen from above
const wide = (y, fill, more) => band(y, fill, more);
const range = (I, g, height, step, fill) => {
  let d = `M${I.x0 - 600} ${g + 4}`,
    up = 0;
  for (let x = I.x0 - 600; x < I.x1 + 600; x += step) {
    up++;
    d += `L${(x + step / 2).toFixed(0)} ${(g - height * (0.55 + 0.45 * Math.abs(Math.sin(up * 2.3)))).toFixed(0)}L${(x + step).toFixed(0)} ${(g - height * 0.18).toFixed(0)}`;
  }
  return area(d + `V${g + 4}Z`, fill);
};
const row = (I, step, make) => {
  let out = '';
  const n = Math.ceil((I.W + step * 2) / step);
  for (let i = 0; i < n; i++) out += make(-step + i * step + (i % 2) * step * 0.12, i);
  return out;
};
const waves = (I, g, random, colour) =>
  many(Math.round((I.W * (I.H - g)) / 2600), () =>
    line(
      `M${(random() * I.W).toFixed(0)} ${(g + 8 + random() * (I.H - g - 8)).toFixed(0)}q5-3.5 10 0t10 0`,
      colour,
      1.6,
      'opacity=".5"'
    )
  );
const stars = (I, g, random, colour = '#fff') =>
  many(Math.round((I.W * g) / 1500), () =>
    disc(
      (random() * I.W).toFixed(0),
      (random() * g).toFixed(0),
      (0.5 + random() * 1.1).toFixed(1),
      colour,
      (0.35 + random() * 0.6).toFixed(2)
    )
  );
const hills = (g, wave, length, fill, shift) => land(g, wave, length, fill, shift);
const SCENES = {
  classic: {
    hero: '',
    sides: [],
    back: (I, g) =>
      `<defs><radialGradient id="calm" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#34507a"/><stop offset="1" stop-color="#34507a" stop-opacity="0"/></radialGradient></defs>${box(0, 0, I.W, I.H, 'url(#calm)')}`
  },
  stars: {
    hero: 'stargazers',
    sides: ['tentBlue', 'firNight', 'firNight', 'telescope'],
    air: ['moon', 'shooting'],
    back: (I, g, r) =>
      `<g transform="rotate(${-Math.atan2(I.H, I.W) * 40} ${I.W / 2} ${g * 0.6})">${oval(I.W / 2, g * 0.6, I.W, I.H * 0.17, '#7f8fe0', 0.13)}${oval(I.W / 2, g * 0.58, I.W, I.H * 0.09, '#b9a7f0', 0.14)}</g>` +
      stars(I, g, r) +
      range(I, g + 2, 26, 90, '#182046') +
      hills(g, 8, 420, '#121835') +
      hills(g + (I.H - g) * 0.5, 8, 520, '#0c1129', 120)
  },
  hike: {
    airBehind: 1,
    sky: 0.5,
    hero: 'hikers',
    sides: ['fir', 'tent', 'fir', 'sign', 'fir', 'rock', 'fir'],
    air: ['sun', 'cloud', 'cloud'],
    back: (I, g) => {
      const m = Math.min(I.H * 0.42, 190),
        one = x =>
          area(`M${x - m * 0.95} ${g + 4}L${x} ${g - m}L${x + m * 0.95} ${g + 4}Z`, '#7f97ad') +
          area(`M${x} ${g - m}L${x + m * 0.95} ${g + 4}H${x + m * 0.2}Z`, '#667f97') +
          area(
            `M${x} ${g - m}l${-m * 0.27} ${m * 0.284} ${m * 0.13}-${m * 0.05} ${m * 0.08} ${m * 0.1} ${m * 0.1}-${m * 0.1} ${m * 0.09} ${m * 0.09} ${m * 0.143}-${m * 0.04}Z`,
            '#fff'
          );
      return (
        range(I, g, m * 0.62, m * 1.1, '#a9c4d8') +
        [0.36, 0.74, 1]
          .filter((_, i) => i < 2 || I.w > I.h * 1.2)
          .map(t => one(I.x0 + I.w * t))
          .join('') +
        hills(g, 10, 260, '#7cc36a') +
        hills(g + (I.H - g) * 0.4, 8, 340, '#57a852', 60)
      );
    }
  },
  camp: {
    airBehind: 1,
    sky: 0.6,
    hero: 'fire',
    sides: ['campers', 'camper', 'tentLit', 'firNight', 'woodpile', 'tentBlue'],
    air: ['moon'],
    back: (I, g, r) =>
      stars(I, g, r, '#ffe9c4') +
      range(I, g, 34, 110, '#1d1a2a') +
      row(I, 44, (x, i) =>
        fir(x, g + 6, Math.min(1.1, I.H / 420) * (0.8 + ((i * 7) % 5) * 0.12), '#142018', '#0d120d')
      ) +
      wide(g + 4, '#1a2419') +
      oval(I.W / 2, g + (I.H - g) * 0.62, I.w * 0.6, (I.H - g) * 0.45, '#5a3a1c', 0.5)
  },
  cabin: {
    airBehind: 1,
    sky: 0.4,
    hero: 'cabin',
    sides: ['woodpile', 'firDusk', 'rock'],
    air: ['cloud'],
    back: (I, g, r) => {
      const s = I.x1 - I.w * 0.2,
        R = Math.min(I.H * 0.12, 46),
        w = g - Math.min(64, I.H * 0.17),
        boat = Math.min(34, (g - w) * 0.62),
        bx = I.K && I.w > I.h * 1.1 ? I.x0 + (I.K.x0 - I.x0) * 0.62 : I.x0 + I.w * 0.17;
      return (
        glow(s, w - R * 0.3, R * 3.4, '#ffd27a') +
        disc(s, w - R * 0.3, R, '#ffe9ac') +
        range(I, w, I.H * 0.15, 150, '#5a4286') +
        range(I, w, I.H * 0.08, 110, '#43316d') +
        wide(w, '#3b6ea8') +
        box(-FAR, w, FAR * 3, 7, '#f7a873', 'opacity=".5"') +
        many(4, i =>
          line(
            `M${s - R + i * 4} ${w + 9 + i * 8}h${R * 2 - i * 8}`,
            '#ffe2a8',
            3.4,
            `opacity="${0.85 - i * 0.15}"`
          )
        ) +
        `<g transform="translate(${bx.toFixed(1)} ${(g - (g - w) * 0.26).toFixed(1)}) scale(${(boat / 34).toFixed(3)})">${PIECES.canoe.art()}</g>` +
        hills(g + 4, 5, 360, '#27553a') +
        hills(g + (I.H - g) * 0.55, 8, 420, '#1f4630', 90)
      );
    }
  },
  race: {
    flat: 1,
    hero: 'car',
    sides: ['car2', '~flag', 'car4', '~cone', 'car5', '~tires', 'car3', 'car6'],
    whole: (I, g, r) => (I.w > I.h * 1.15 ? raceFromTheStands(I, r) : raceFromAbove(I, r)),
    back: (I, g, r) =>
      many(Math.round((I.W * I.H) / 2600), () =>
        disc((r() * I.W).toFixed(0), (r() * I.H).toFixed(0), 1.6, '#4a515c', 0.7)
      ) +
      many(3, k =>
        many(Math.ceil(I.W / 14), i =>
          (i + k) % 2 ? '' : box(i * 14, I.y0 + I.h * 0.06 + k * 14, 14, 14, '#f3f4f6', 'opacity=".9"')
        )
      ) +
      many(
        2,
        k =>
          box(0, k ? I.H - 7 : 0, I.W, 7, '#d22c22') +
          many(Math.ceil(I.W / 36), i => box(i * 36, k ? I.H - 7 : 0, 18, 7, '#fff'))
      )
  },
  golf: {
    flat: 1,
    hero: 'hole1',
    sides: ['water', 'hole2', 'hole4', 'golfCart', 'hole3', 'clubhouse'],
    large: 1.75,
    edges: 'topTree',
    back: (I, g, r) => {
      // the cart path winds from end to end, and darker rough lies along the sides
      const long = I.w > I.h;
      const at = (t, off) =>
        long
          ? `${(I.x0 + I.w * t).toFixed(1)} ${(I.y0 + I.h * (0.5 + off)).toFixed(1)}`
          : `${(I.x0 + I.w * (0.5 + off)).toFixed(1)} ${(I.y0 + I.h * t).toFixed(1)}`;
      const path = `M${at(-0.1, 0.3)}C${at(0.1, 0.46)} ${at(0.2, 0.36)} ${at(0.3, 0.1)}S${at(0.42, -0.46)} ${at(0.56, -0.36)}S${at(0.7, 0.42)} ${at(0.84, 0.36)}S${at(1, 0)} ${at(1.1, -0.1)}`;
      return (
        row(I, 54, (x, i) => (i % 2 ? '' : box(x, 0, 54, I.H, '#fff', 'opacity=".045"'))) +
        many(Math.round((I.W * I.H) / 9000), () =>
          oval((r() * I.W).toFixed(0), (r() * I.H).toFixed(0), 16 + r() * 26, 9 + r() * 12, '#1d5a30', 0.22)
        ) +
        line(path, '#c9b98c', 6, 'opacity=".75"') +
        line(path, '#e6d9b0', 2.4, 'opacity=".6"')
      );
    }
  },
  snow: {
    hero: 'snowman',
    sides: ['snowHouse', 'firSnow', 'sled', 'firSnow', 'igloo', 'firSnow', 'snowpile'],
    air: ['cloud', 'cloud'],
    back: (I, g, r) =>
      hills(g - 12, 18, 420, '#dcebf5', 60) +
      row(I, 74, (x, i) => fir(x, g + 2, 0.62, '#86aeb0')) +
      hills(g, 12, 520, '#eef6fb') +
      hills(g + (I.H - g) * 0.45, 8, 620, '#fff', 200) +
      many(Math.round((I.W * I.H) / 2600), () =>
        disc((r() * I.W).toFixed(0), (r() * I.H).toFixed(0), (1.2 + r() * 1.9).toFixed(1), '#fff', 0.9)
      )
  },
  game: {
    flat: 1,
    hero: 'checkers',
    sides: ['dice', 'popcorn', 'meeples', 'greenMug', 'oneCard', 'timer'],
    back: (I, g, r) =>
      many(Math.ceil(I.H / 15), i =>
        line(
          `M0 ${i * 15}Q${I.W * 0.25} ${i * 15 - 6 + r() * 9} ${I.W / 2} ${i * 15}T${I.W} ${i * 15}`,
          '#2c170a',
          1.6,
          'opacity=".5"'
        )
      ) + oval(I.W / 2, I.H / 2, I.W * 0.46, I.H * 0.42, '#ffc56a', 0.13)
  },
  regatta: {
    water: 1,
    hero: 'yachtRed',
    sides: ['yachtTeal', 'yachtGold', 'buoy', 'yachtBlue', 'yachtRed', 'buoy'],
    air: ['cloud', 'gulls', 'cloud'],
    back: (I, g, r) =>
      box(-FAR, -FAR, FAR * 3, FAR + g, '#7cc7ec') +
      hills(g + 2, 7, 300, '#5b93a8') +
      wide(g, '#2a86c0') +
      wide(g + (I.H - g) * 0.3, '#1b6ca6') +
      wide(g + (I.H - g) * 0.7, '#12568c') +
      waves(I, g, r, '#d6effb')
  },
  woods: {
    hero: 'fox',
    sides: ['shrooms', 'fern', 'owlStump', 'fern', 'shrooms', 'rock', 'fern'],
    air: [],
    back: (I, g, r) =>
      box(-FAR, -FAR, FAR * 3, FAR * 2, '#33533c') +
      row(I, 150, (x, i) => oval(x + 70, g - I.H * 0.12, 62, I.H * 0.42, '#cfe3a0', 0.28)) +
      row(I, 46, (x, i) => box(x, -10, 11 + (i % 3) * 3, g + 14, '#3c5a42', 'opacity=".85"')) +
      wide(g, '#3d5c33') +
      row(
        I,
        158,
        (x, i) =>
          area(
            `M${x}-10h26q5 ${g * 0.6} 3 ${g} 3 12 17 20h-64q14-8 16-20 6 ${-g * 0.4} 2 ${-g}z`,
            '#4a3323'
          ) + line(`M${x + 9} 10v${g * 0.7}M${x + 17} ${g * 0.2}v${g * 0.6}`, '#33221a', 2.6)
      ) +
      row(I, 230, x => area(`M${x + 40}-10h46l70 ${I.H + 10}h-64z`, '#f6f7cf', 'opacity=".08"')) +
      wide(g + (I.H - g) * 0.7, '#2d4a26')
  },
  bar: {
    hero: 'beers',
    sides: ['jukebox', 'bottles', 'cocktail', 'pretzels'],
    air: ['neonGlass', '~dartboard', 'neonNote', '~vinyl', 'neonBolt'],
    small: 0.62,
    back: (I, g) =>
      many(
        Math.ceil(I.H / 15),
        k =>
          line(`M0 ${k * 15}H${I.W}`, '#32204f', 1.4) +
          many(Math.ceil(I.W / 32) + 1, i => line(`M${i * 32 - (k % 2) * 16} ${k * 15}v15`, '#32204f', 1.4))
      ) +
      box(0, g + 12, I.W, FAR, '#3a1f52') +
      row(I, 28, x => box(x, g + 20, 22, (I.H - g) * 0.62, '#2c1642', 'rx="3"')) +
      box(0, g, I.W, 12, '#c47a3a') +
      line(`M0 ${g + 2}H${I.W}`, '#f0ad66', 3) +
      wide(I.H - (I.H - g) * 0.2, '#120a22') +
      row(
        I,
        62,
        x =>
          box(x + 14, g + (I.H - g) * 0.38, 32, 9, '#ff3fa4', 'rx="4.5"') +
          line(
            `M${x + 25} ${g + (I.H - g) * 0.38 + 9}L${x + 20} ${I.H - 6}M${x + 35} ${g + (I.H - g) * 0.38 + 9}L${x + 40} ${I.H - 6}`,
            '#9aa1c9',
            3
          )
      )
  },
  arena: {
    hero: 'guitar',
    sides: ['drums', 'ampStack', 'micStand', 'keys', 'boombox'],
    air: ['~bolt', '~vinyl'],
    back: (I, g) =>
      row(
        I,
        120,
        (x, i) =>
          area(
            `M${x + 34}-6h8l46 ${g + 8}h-100z`,
            ['#08d9d6', '#ff2e63', '#f5e642', '#b517ff'][i % 4],
            'opacity=".2"'
          ) + disc(x + 38, 4, 7, '#fff')
      ) +
      oval(I.W / 2, g, I.W * 0.55, 20, '#ff4fd8', 0.3) +
      wide(g, '#2b1250') +
      line(`M0 ${g}H${I.W}`, '#f5e642', 3) +
      row(I, 27, (x, i) => {
        const y = I.H - 20 + (i % 3) * 6;
        return (
          disc(x, y, 10, '#0a0518') +
          box(x - 13, y + 6, 26, 90, '#0a0518', 'rx="9"') +
          (i % 2 ? line(`M${x - 10} ${y + 12}l-5-30`, '#0a0518', 5.5) : '')
        );
      })
  },
  casino: {
    flat: 1,
    hero: 'wheel',
    sides: ['towerRed', 'dice', 'towerBlue', 'oneCard', 'towerGold', '~chips'],
    back: (I, g) =>
      many(Math.ceil(I.H / 44), k =>
        many(Math.ceil(I.W / 60) + 1, i =>
          area(`M${i * 60 + (k % 2) * 30} ${k * 44}l8 12-8 12-8-12z`, '#0d4527')
        )
      ) +
      `<rect x="${I.x0 - 4}" y="${I.y0 - 2}" width="${I.w + 8}" height="${I.h + 4}" rx="26" fill="none" stroke="#f2c14e" stroke-width="1.6" opacity=".45"/>`
  },
  beach: {
    hero: 'sunbathers',
    sides: ['castle', 'palm', 'surfboards', 'ball', 'cooler', 'towel'],
    air: ['sun', 'cloud', 'gulls'],
    back: (I, g, r) => {
      const s = g - I.H * 0.16;
      return (
        wide(s, '#1c93bf') +
        wide(s + (g - s) * 0.4, '#35b3cf') +
        wide(s + (g - s) * 0.75, '#7fd8dd') +
        hills(g - 4, 5, 300, '#fff') +
        hills(g + 2, 5, 300, '#f3dca4')
      );
    }
  },
  lake: {
    water: 1,
    hero: 'canoers',
    sides: ['speedboat', 'tube', 'pontoon', 'buoy', 'canoe', 'tube'],
    air: ['sun', 'cloud', 'gulls'],
    back: (I, g, r) =>
      box(-FAR, -FAR, FAR * 3, FAR + g, '#a5dcf2') +
      hills(g - 14, 14, 380, '#7fae9c', 60) +
      hills(g - 4, 8, 260, '#4d8b62') +
      row(I, 30, (x, i) => fir(x, g + 2, 0.34 + (i % 3) * 0.09, '#2c6b48')) +
      wide(g, '#5fbbe0') +
      wide(g + (I.H - g) * 0.3, '#3a9ccc') +
      wide(g + (I.H - g) * 0.7, '#2383b8') +
      waves(I, g, r, '#e6f7ff')
  },
  arcade: {
    hero: 'machine',
    sides: ['machine2', 'machine3', 'joystick', 'machine2', 'machine3'],
    air: ['~coin', '~heart', '~coin'],
    back: (I, g, r) =>
      stars(I, g, r, '#9fe8ff') +
      wide(g, '#140a30') +
      line(`M0 ${g}H${I.W}`, '#19e3b1', 3) +
      many(8, i => line(`M0 ${g + ((I.H - g) * (i + 1) ** 1.8) / 42}H${I.W}`, '#8a2bd0', 1.6)) +
      many(41, i =>
        line(
          `M${I.W / 2 + (i - 20) * I.W * 0.05} ${g}L${I.W / 2 + (i - 20) * I.W * 0.15} ${I.H}`,
          '#8a2bd0',
          1.6
        )
      )
  },
  thanks: {
    hero: 'gobble',
    sides: ['barn', 'pumpkins', 'autumn', 'hay', 'scarecrow', 'autumn2', 'pumpkins'],
    air: ['sun', 'cloud'],
    back: (I, g) =>
      hills(g - 8, 10, 360, '#c9b26a') +
      row(I, 52, (x, i) =>
        roundTree(x, g + 3, 0.62 + (i % 3) * 0.1, ['#d2641f', '#e8a13a', '#a8431e'][i % 3], '#ffd27a')
      ) +
      wide(g, '#d9b45c') +
      many(15, i =>
        area(
          `M${I.W / 2 + (i - 7) * I.W * 0.07 - 3} ${g}h6l${(i - 7) * I.W * 0.05 + 12} ${I.H - g}h-30z`,
          '#c49a45',
          'opacity=".5"'
        )
      )
  },
  xmas: {
    hero: 'treeXmas',
    sides: ['snowHouse', 'gifts', 'snowman', 'firSnow', 'cane', 'firSnow', 'sled'],
    air: ['moon'],
    back: (I, g, r) =>
      stars(I, g, r) +
      hills(g - 10, 16, 400, '#a9c6e2') +
      row(I, 70, x => fir(x, g + 2, 0.6, '#41708a')) +
      hills(g, 10, 560, '#dbe9f5') +
      hills(g + (I.H - g) * 0.45, 6, 700, '#fff', 200) +
      row(I, 26, (x, i) =>
        disc(x, 8 + Math.abs(Math.sin(i * 0.8)) * 7, 4, ['#e0263a', '#ffd34d', '#5cc4e6', '#3fae78'][i % 4])
      )
  },
  easter: {
    hero: 'bunny',
    sides: ['basket', 'tulips', 'egg', 'tulips', 'bush', 'egg', 'basket'],
    air: ['cloud', 'cloud'],
    back: (I, g) =>
      ['#f7a1b5', '#ffd59a', '#fff0a0', '#b9e6b0', '#a9d8f2']
        .map(
          (c, i) =>
            `<ellipse cx="${I.W / 2}" cy="${I.K && I.h > I.w ? I.K.y0 + 24 : g + 10}" rx="${I.w * 0.5 - i * 9}" ry="${(I.K && I.h > I.w ? I.K.y0 + 14 : g) - I.y0 - i * 9}" fill="none" stroke="${c}" stroke-width="9.5"/>`
        )
        .join('') +
      hills(g, 14, 420, '#b7e08f') +
      hills(g + (I.H - g) * 0.4, 8, 560, '#93cf78', 90) +
      row(I, 38, (x, i) =>
        disc(x, g + (I.H - g) * (0.55 + (i % 3) * 0.16), 2.6, ['#fff', '#fff176', '#f7a1b5'][i % 3])
      )
  },
  july: {
    hero: 'picnic',
    sides: ['usflag', 'firNight', 'usflag', 'firNight', 'bush'],
    air: ['burstRed', 'burstBlue', 'burstGold', 'burstRed', 'burstBlue'],
    bigAir: 1,
    back: (I, g, r) => {
      const w = g - I.H * 0.12;
      return (
        stars(I, w, r) +
        hills(w, 9, 300, '#0c1434') +
        wide(w + 1, '#16245c') +
        row(I, 60, (x, i) =>
          line(
            `M${x} ${w + 7 + (i % 4) * 8}h${20 + (i % 3) * 7}`,
            ['#ff4d5e', '#5aa2ff', '#ffd95a'][i % 3],
            2.6,
            'opacity=".6"'
          )
        ) +
        hills(g, 6, 480, '#15351f') +
        hills(g + (I.H - g) * 0.6, 5, 600, '#0f2817', 90)
      );
    }
  },
  kitchen: {
    flat: 1,
    hero: 'plate',
    sides: ['redMug', 'blueMug', 'napkin', 'lemons', 'oneCookie', 'greenMug'],
    back: I => {
      const c = Math.min(44, Math.max(26, Math.min(I.W, I.H) / 9));
      return `<g fill="#5f92c2" fill-opacity=".36">${many(Math.ceil(I.W / c / 2) + 1, i => `<rect x="${i * c * 2}" width="${c}" height="${I.H}"/>`)}${many(Math.ceil(I.H / c / 2) + 1, i => `<rect y="${i * c * 2}" width="${I.W}" height="${c}"/>`)}</g>`;
    }
  },
  porch: {
    hero: 'porchPair',
    sides: ['planter', 'cat', 'lantern', 'rockerOne'],
    covered: ['rockerOne', 'rockerTwo', 'lantern', 'planter', 'cat'],
    air: ['moon'],
    back: (I, g, r) => {
      const f = g + 4,
        rail = Math.min(46, I.H * 0.13);
      return (
        stars(I, f, r, '#dfe6ff') +
        oval(I.W / 2, f, I.W * 0.6, I.H * 0.18, '#e88f5a', 0.26) +
        range(I, f, I.H * 0.16, 130, '#2a3358') +
        range(I, f, I.H * 0.09, 90, '#1d2745') +
        line(`M0 ${f - rail}H${I.W}`, '#8d9ac0', 7) +
        line(`M0 ${f - 4}H${I.W}`, '#8d9ac0', 3.5) +
        row(I, 17, x => line(`M${x} ${f - rail}V${f - 4}`, '#8d9ac0', 3.2, 'opacity=".75"')) +
        wide(f, '#5a4a55') +
        many(7, i => line(`M0 ${f + ((I.H - f) * (i * i + i)) / 42}H${I.W}`, '#3f3442', 2)) +
        row(I, 150, x => {
          const top = I.y0 + I.h * 0.06,
            dip = Math.min(26, I.h * 0.1);
          return (
            line(`M${x} ${top}Q${x + 75} ${top + dip * 2} ${x + 150} ${top}`, '#0a1020', 2) +
            [0.12, 0.31, 0.5, 0.69, 0.88]
              .map(t => {
                const X = x + 150 * t,
                  Y = top + dip * 4 * t * (1 - t) + 6;
                return disc(X, Y, 12, '#ffd27a', 0.2) + disc(X, Y, 4.6, '#ffe6a8');
              })
              .join('')
          );
        })
      );
    }
  },
  harbor: {
    water: 1,
    hero: 'sloop',
    sides: ['lighthouse', 'sloopDark', 'trawler', 'buoy'],
    air: ['gulls'],
    back: (I, g, r) => {
      const s = I.x0 + I.w * 0.24,
        R = Math.min(I.H * 0.13, 52);
      return (
        glow(s, g, R * 2.4, '#ffd58a') +
        disc(s, g, R, '#ffe9b0') +
        range(I, g, I.H * 0.11, 140, '#6b3f6e') +
        wide(g, '#3a4580') +
        box(0, g, I.W, (I.H - g) * 0.18, '#c9738a', 'opacity=".7"') +
        wide(g + (I.H - g) * 0.6, '#29315f') +
        many(5, i =>
          line(
            `M${s - R + i * 5} ${g + 8 + i * 9}h${R * 2 - i * 10}`,
            '#ffe0a6',
            4,
            `opacity="${0.85 - i * 0.13}"`
          )
        ) +
        waves(I, g, r, '#b9c4f2')
      );
    }
  },
  maple: {
    flat: 1,
    hero: 'compass',
    sides: ['in-heart', 'in-spade', 'in-diamond', 'in-club', 'in-heart', 'in-spade'],
    back: (I, g, r) =>
      many(Math.ceil(I.H / 74), i =>
        box(0, i * 74, I.W, 75, ['#e2b475', '#d8a562', '#dfae6c', '#d29d59'][i % 4])
      ) +
      many(Math.round(I.H / 5), i => {
        const y = i * 5 + r() * 3,
          s = 3 + r() * 7;
        return line(
          `M0 ${y.toFixed(1)}Q${I.W * 0.25} ${(y - s).toFixed(1)} ${I.W / 2} ${y.toFixed(1)}T${I.W} ${y.toFixed(1)}`,
          '#8d5a26',
          (0.6 + r() * 1.2).toFixed(1),
          `opacity="${(0.14 + r() * 0.24).toFixed(2)}"`
        );
      }) +
      `<rect x="${I.x0 - 2}" y="${I.y0}" width="${I.w + 4}" height="${I.h}" rx="30" fill="none" stroke="#5c3519" stroke-width="3.5"/><rect x="${I.x0 + 5}" y="${I.y0 + 7}" width="${I.w - 10}" height="${I.h - 14}" rx="24" fill="none" stroke="#f0d3a0" stroke-width="1.6"/>`
  },
  // a still lake between two slopes: warm on the side of the sun, blue on the other
  dawn: { hero: '', sides: [], back: (I, g, r) => dawnLake(I, r) },
  balloons: { hero: '', sides: [], back: (I, g, r) => balloonMorning(I, r) },
  reef: { hero: '', sides: [], back: (I, g, r) => coralReef(I, r) }
};
stands('telescope', 60, 60, () => telescope);
fromTable('flag', false);
