// The pieces a scene is made of: a tent, a sailboat, a mug. 5-parts/stage.js decides how big and where.
//
// One piece of a scene: how wide and high it is, and its drawing. A standing piece has its foot at 0,0. A flat one (seen
// from above) and one in the air has its middle there.
const PIECES = {};
const stands = (name, w, h, art) => (PIECES[name] = { w, h, art, foot: true });
const floats = (name, w, h, art) => (PIECES[name] = { w, h, art });
const fromTable = (names, foot) =>
  names
    .split(' ')
    .forEach(n =>
      (foot ? stands : floats)(
        (foot ? '' : '~') + n,
        84,
        92,
        () => `<g transform="translate(0 ${foot ? -46 : 0})">${PICTURES[n]}</g>`
      )
    );
fromTable(
  'sign tent rock bush igloo sled hay scarecrow jukebox castle palm ball towel joystick egg cane usflag buoy tube flag speedboat pontoon boombox snowpile',
  true
);
fromTable('dartboard coin heart chips vinyl bolt tires cone', false);
floats('cloud', 74, 36, () => cloud(0, 0, 1));
floats(
  'moon',
  50,
  50,
  () => glow(0, 0, 46, '#f7e9b8') + area('M6-24A24 24 0 1 0 22 11 20 20 0 0 1 6-24Z', '#f7e9b8')
);
floats('sun', 60, 60, () => glow(0, 0, 60, '#fff3b0') + disc(0, 0, 22, '#ffe07a'));
floats('gulls', 60, 26, () => line('M-28 4q7-9 14 0 7-9 14 0M4-6q5-7 10 0 5-7 10 0', '#30586b', 3));
floats('shooting', 60, 34, () => line('M-28-14 24 12', '#fff', 2.4) + disc(25, 12.5, 3, '#fff'));
stands('fir', 54, 78, () => fir(0, 0, 1, '#2f7d4f'));
stands('firNight', 54, 78, () => fir(0, 0, 1, '#1d4030', '#20160f'));
stands('firDusk', 54, 78, () => fir(0, 0, 1, '#1d4a36'));
stands(
  'firSnow',
  54,
  78,
  () => fir(0, 0, 1, '#2e7a62') + line('M-9-54 0-60M-13-32l10-7M4-30l10-7M-18-12l12-7M6-12l10-6', '#fff', 5)
);
stands('autumn', 60, 72, () => roundTree(0, 0, 1, '#d2641f', '#ffd27a'));
stands('autumn2', 60, 72, () => roundTree(0, 0, 1, '#a8431e', '#ffb35c'));
const telescope = `${line('M0-32-14 2M0-32 14 2M0-32V2', '#8e9bd0', 3)}<g transform="rotate(-38 0 -34)">${box(-22, -40, 46, 12, '#d8def8', 'rx="3"')}${box(22, -42, 9, 16, '#8fa8ff', 'rx="2"')}${box(-29, -37, 8, 6, '#8e9bd0')}</g>`;
stands(
  'stargazers',
  132,
  66,
  () => pair(-32, 2, 1, '#5b6fd0', '#c9576d', '#070a18') + `<g transform="translate(36 0)">${telescope}</g>`
);
stands(
  'tentLit',
  92,
  66,
  () =>
    area('M-46 2 0-62 46 2Z', '#e2843a') +
    area('M0-62 46 2H22Z', '#a9491f') +
    area('M0-62-14 2H16Z', '#ffd98a')
);
stands(
  'tentBlue',
  92,
  66,
  () =>
    glow(0, -20, 60, '#ffd98a') +
    area('M-46 2 0-62 46 2Z', '#46569e') +
    area('M0-62 46 2H22Z', '#2c3870') +
    area('M0-62-14 2H16Z', '#ffd98a')
);
stands(
  'hikers',
  56,
  50,
  () =>
    `${line('M-12 0V-14M-5 0V-14M12 0V-13M18 0V-13', '#3b2c20', 4)}${box(-15, -34, 13, 22, '#e0523f', 'rx="4"')}${box(-20, -33, 8, 15, '#3d6fb6', 'rx="3"')}${disc(-8, -40, 6, '#7a4a2a')}${box(9, -31, 12, 20, '#f2b632', 'rx="4"')}${box(19, -30, 7, 13, '#2f7d4f', 'rx="3"')}${disc(15, -37, 5.5, '#3b2416')}`
);
stands(
  'fire',
  84,
  96,
  () =>
    `<g transform="translate(-8 -90)">${glow(8, 48, 84, '#ff9a3c')}${area('M8 8C30 34 38 48 34 66 30 84-14 84-18 66-22 48-6 40-4 24 2 30 6 22 8 8Z', '#ff7a1f')}${area('M8 32c12 16 16 24 13 35-3 10-24 10-27 0-3-10 4-14 6-23 4 4 7-4 8-12Z', '#ffd34d')}${line('M-20 86 38 76M36 88-18 74', '#6b3f1d', 10)}</g>`
);
stands(
  'campers',
  78,
  62,
  () => line('M-36-4H36', '#7a4a24', 15) + pair(0, -8, 1, '#4f8f8a', '#c96a3a', '#140c08')
);
stands(
  'cabin',
  92,
  92,
  () =>
    `${box(20, -66, 10, 26, '#6d4a3a')}${line('M25-70q-9-9 0-18t-2-18', '#fff', 5, 'opacity=".45"')}${box(-34, -34, 68, 36, '#8a5230')}${many(3, i => line(`M-34 ${-25 + i * 9}h68`, '#6b3d20', 1.6))}${area('M-44-32 0-64 44-32Z', '#4a2a22')}${box(-26, -24, 15, 14, '#ffd97a')}${box(11, -24, 15, 14, '#ffd97a')}${box(-6, -22, 12, 24, '#3b2016')}`
);
stands(
  'canoe',
  96,
  34,
  () =>
    area('M-46-22Q0-4 46-22 40 4 0 4T-46-22Z', '#d9482f') +
    line('M-44-21Q0-4 44-21', '#f6e3c0', 3) +
    line('M-16-30 22-6', '#f6e3c0', 4) +
    line('M-54 8q9-6 18 0t18 0 18 0 18 0 18 0', '#fff', 2.4, 'opacity=".6"')
);
stands(
  'canoers',
  100,
  66,
  () =>
    pair(0, -12, 1, '#17a398', '#f3c623') +
    area('M-50-24Q0-6 50-24 42 6 0 6T-50-24Z', '#c0392b') +
    line('M-48-23Q0-6 48-23', '#f6e3c0', 3.4) +
    line('M-58 11q10-6 20 0t20 0 20 0 20 0 20 0', '#fff', 2.8, 'opacity=".7"')
);
const raceCar = (body, trim, helmet) =>
  `<g transform="translate(0 -4) scale(1.02)">${oval(4, 8, 44, 66, '#000', 0.3)}${many(4, i => box(i % 2 ? 24 : -42, i < 2 ? -46 : 24, 18, i < 2 ? 27 : 33, '#0b0d10', 'rx="4"'))}${line('M-26-32H26M-26 40H26', '#8d96a3', 5)}` +
  `${box(-38, -72, 76, 11, trim, 'rx="2"')}${area('M-7-72H7L13-20 21 0V40L11 56H-11L-21 40V0L-13-20Z', body)}${area('M-3-70H3L6-22H-6Z', trim)}${oval(0, 2, 9, 14, '#14171d')}${disc(0, 4, 6.5, helmet)}${box(-34, 56, 68, 12, body, 'rx="2"')}${line('M-34 54v16M34 54v16', '#14171d', 4)}</g>`;
floats('car', 90, 152, () => raceCar('#e10600', '#f5d300', '#f5d300'));
floats('car2', 90, 152, () => raceCar('#1f6fd6', '#f3f4f6', '#ff8a3d'));
floats('car3', 90, 152, () => raceCar('#f3f4f6', '#19a67a', '#e10600'));

floats(
  'water',
  84,
  56,
  () =>
    area('M-40-6q8-24 36-20t42 20q4 22-28 26t-50-26z', '#4fa8dd') +
    line('M-18-8q6-4 12 0t12 0M-6 6q6-4 12 0', '#cdeafa', 2.6)
);
floats(
  'topTree',
  50,
  50,
  () => disc(3, 5, 22, '#0b3018', 0.35) + disc(0, 0, 22, '#2c7a3f') + disc(-5, -5, 13, '#4a9c55')
);
stands(
  'snowman',
  96,
  128,
  () =>
    `${oval(6, 4, 46, 9, '#b7d3e6')}${disc(0, -22, 29, '#fff')}${disc(0, -62, 21, '#fff')}${disc(0, -92, 15, '#fff')}<g fill="none" stroke="#a9c8dd" stroke-width="2"><circle cy="-22" r="29"/><circle cy="-62" r="21"/><circle cy="-92" r="15"/></g>${line('M-15-79q15 9 30 0M11-77l5 26', '#d7263d', 8)}${box(-15, -108, 30, 5, '#22303d', 'rx="2"')}${box(-10, -126, 20, 19, '#22303d')}${box(-10, -113, 20, 5, '#d7263d')}${disc(-5, -95, 2.2, '#22303d')}${disc(5, -95, 2.2, '#22303d')}${area('M0-92 18-88 0-86Z', '#f08a2c')}${disc(0, -66, 2.4, '#22303d')}${disc(0, -55, 2.4, '#22303d')}${line('M-20-66-46-84M-38-78l-9 3M20-66 46-80M38-76l10 5', '#6b4a32', 4)}`
);
stands(
  'snowHouse',
  86,
  74,
  () =>
    box(16, -64, 9, 20, '#7a4a3a') +
    line('M20-68q-8-8 0-16', '#9db6c8', 5) +
    box(-30, -34, 60, 36, '#8c3f2f') +
    area('M-42-30 0-64 42-30Z', '#fff') +
    box(-20, -24, 14, 13, '#ffdc80') +
    box(6, -24, 12, 26, '#52261c')
);
const suits = {
  heart: 'M0 9C-13-1-9-10-4-10-1-10 0-7 0-6 0-7 1-10 4-10 9-10 13-1 0 9Z',
  diamond: 'M0-11 8 0 0 11-8 0Z',
  spade: 'M0-10C13 1 9 8 4 7L2 5 4 11H-4L-2 5-4 7C-9 8-13 1 0-10Z',
  club: 'M0-10a5 5 0 0 1 4 8 5 5 0 1 1-2 7l2 6h-8l2-6a5 5 0 1 1-2-7 5 5 0 0 1 4-8Z'
};
const card = (turn, rank, suit, full) => {
  const colour = suit === 'heart' || suit === 'diamond' ? '#c3202c' : '#171a20';
  return `<g transform="rotate(${turn} 0 120)">${box(-31, -46, 62, 90, '#000', 'rx="7" opacity=".25" transform="translate(3 4)"')}${box(-31, -46, 62, 90, '#fffdf7', 'rx="7"')}<text x="-21" y="-23" text-anchor="middle" style="font:700 21px 'Zilla Slab',Rockwell,Georgia,serif;fill:${colour}">${rank}</text><g transform="translate(-21 -10) scale(.8)">${area(suits[suit], colour)}</g>${turn === 27 || full ? `<g transform="translate(5 12) scale(1.75)">${area(suits[suit], colour)}</g>` : ''}</g>`;
};
const die = (x, y, turn, dots) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})">${box(-13, -11, 28, 28, '#000', 'rx="6" opacity=".25"')}${box(-14, -14, 28, 28, '#fff', 'rx="6"')}${dots.map(([a, b]) => disc(a, b, 2.7, '#171a20')).join('')}</g>`;
const chips = (x, y, colour) =>
  `<g transform="translate(${x} ${y})">${disc(2, 4, 16, '#000', 0.25)}${disc(0, 0, 16, colour)}<circle r="13" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="6.8 6.8" stroke-linecap="butt"/>${disc(0, 0, 9, colour)}</g>`;
floats(
  'dice',
  74,
  50,
  () =>
    die(-18, -4, -14, [
      [-6, -6],
      [0, 0],
      [6, 6]
    ]) +
    die(18, 6, 18, [
      [-6, -6],
      [6, 6],
      [-6, 6],
      [6, -6]
    ])
);
const cup = (colour, turn) =>
  `<g transform="rotate(${turn})"><ellipse cx="5" cy="7" rx="37" ry="36" fill="#1c3450" opacity=".2"/><path d="M26-8h13a10 10 0 0 1 0 19H26" fill="none" stroke="${colour}" stroke-width="8"/><circle r="31" fill="${colour}"/><circle r="26" fill="#fff" opacity=".35"/><circle r="24" fill="#4a2a16"/><path d="M-15-9a18 18 0 0 1 16-9" stroke="#a8764c" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>`;
floats('redMug', 84, 80, () => cup('#c23a2a', 200));
floats('blueMug', 84, 80, () => cup('#17427f', -25));
floats('greenMug', 84, 80, () => cup('#2f7a56', 30));
const yacht = (x, y, size, sail, stripe, hull) =>
  `<g transform="translate(${x} ${y}) scale(${size}) rotate(7)">${line('M0 0V-104', '#24384c', 3.4)}${area('M5-101Q50-52 50-9L5-6Z', '#fff')}${area('M26-70Q44-42 47-24L5-20V-44Z', stripe)}${area('M-4-98Q-58-66-46-12-26-20-4-10Z', sail)}${area('M-46 0H54L42 17H-34Z', hull)}${line('M-42 5H49', '#fff', 2.4)}</g><g transform="translate(${x} ${y}) scale(${size})">${line('M-58 21q14-8 28 0t28 0 28 0 28 0', '#fff', 4)}${line('M-40 31q12-6 24 0t24 0', '#fff', 2.6, 'opacity=".6"')}</g>`;
stands('yachtRed', 112, 118, () => yacht(0, -26, 1, '#e63946', '#1d3f72', '#0f2c47'));
stands('yachtTeal', 112, 118, () => yacht(0, -26, 1, '#2a9d8f', '#ffb703', '#5b2333'));
stands('yachtGold', 112, 118, () => yacht(0, -26, 1, '#ffb703', '#e63946', '#12385a'));
stands('yachtBlue', 112, 118, () => yacht(0, -26, 1, '#5b7fd6', '#fff', '#3a1f52'));
stands(
  'fox',
  84,
  70,
  () =>
    `${area('M22 2C58 4 56-34 34-32 48-22 38-10 18-8Z', '#e07b2c')}${area('M50-30q-8-6-16-2 8 4 8 10z', '#fff')}${area('M-12 4Q-14-32 4-36 24-30 24 4Z', '#e07b2c')}${area('M-6 4Q-8-20 2-26 10-18 8 4Z', '#fff')}${area('M-20-62-14-44Q-20-34 0-24 20-34 14-44L20-62 6-52H-6Z', '#e07b2c')}${area('M-15-40Q-8-26 0-24 8-26 15-40 6-36 0-28-6-36-15-40Z', '#fff')}${disc(-6, -42, 2, '#20140c')}${disc(6, -42, 2, '#20140c')}${disc(0, -26, 2.8, '#20140c')}`
);
stands(
  'shrooms',
  86,
  64,
  () =>
    `<g transform="translate(12 0)">${area('M-9 0q2-16-1-30H10q-3 14 0 30z', '#f3e8d2')}${area('M-32-26Q-28-60 0-60T32-26Q0-16-32-26Z', '#cf3b2c')}${disc(-12, -42, 5, '#fff')}${disc(8, -48, 4, '#fff')}${disc(17, -34, 4.5, '#fff')}</g><g transform="translate(-28 2) scale(.55)">${area('M-9 0q2-16-1-30H10q-3 14 0 30z', '#f3e8d2')}${area('M-32-26Q-28-60 0-60T32-26Q0-16-32-26Z', '#cf3b2c')}${disc(-10, -42, 5, '#fff')}${disc(12, -44, 5, '#fff')}</g>`
);
stands('fern', 70, 50, () =>
  many(7, i =>
    line(
      `M0 2Q${(i - 3) * 7} ${-40 + Math.abs(i - 3) * 6} ${(i - 3) * 12} ${-44 + Math.abs(i - 3) * 13}`,
      i % 2 ? '#5f9a4c' : '#7fb85f',
      6
    )
  )
);
stands(
  'owlStump',
  60,
  74,
  () =>
    area('M-26 2Q-20-14-20-32H20Q20-14 26 2Z', '#6b4a30') +
    oval(0, -32, 20, 6, '#c9a06a') +
    oval(0, -50, 14, 17, '#8a6a4a') +
    oval(0, -45, 9, 11, '#d9c09a') +
    disc(-5.5, -57, 5.5, '#fff') +
    disc(5.5, -57, 5.5, '#fff') +
    disc(-5.5, -57, 2.4, '#20140c') +
    disc(5.5, -57, 2.4, '#20140c') +
    area('M-2.5-53H2.5L0-48Z', '#f2a23a') +
    area('M-13-61-12-70-5-64ZM13-61 12-70 5-64Z', '#8a6a4a')
);
const tube = (d, colour, w = 4) =>
  line(d, colour, w * 3.4, 'opacity=".25"') + line(d, colour, w) + line(d, '#fff', w * 0.3, 'opacity=".8"');
floats(
  'neonGlass',
  76,
  96,
  () =>
    `<g transform="translate(0 62)">${tube('M-24-94H24L0-62ZM0-62V-32M-14-31H14', '#ff3fa4') + tube('M8-82 24-108', '#f7e733', 3)}</g>`
);
floats('neonBolt', 50, 84, () => tube('M10-38-16 6H4L-8 38', '#f7e733'));
floats(
  'neonNote',
  60,
  76,
  () =>
    tube('M-14 24V-26L18-34V16', '#27d3f5') +
    tube('M-24 24a10 7 0 1 0 20 0 10 7 0 1 0-20 0M8 16a10 7 0 1 0 20 0 10 7 0 1 0-20 0', '#27d3f5')
);
const beer = x =>
  `<g transform="translate(${x} 0)">${line('M11-20h6a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-6', '#e8edf7', 3.4)}${box(-11, -27, 23, 27, '#f2b632', 'rx="3"')}${box(-13, -34, 27, 11, '#fff', 'rx="5.5"')}</g>`;
stands('beers', 80, 36, () => beer(-20) + beer(18));
stands('bottles', 60, 58, () =>
  ['#2f9a6b', '#c96a3a', '#5a86d6']
    .map(
      (c, i) =>
        box(-24 + i * 18, -34, 13, 34, c, 'rx="3"') +
        box(-20.5 + i * 18, -52, 6, 20, c, 'rx="2"') +
        box(-24 + i * 18, -24, 13, 10, '#fff', 'opacity=".75"')
    )
    .join('')
);
stands(
  'guitar',
  100,
  172,
  () =>
    `<g transform="translate(0 -62) rotate(-24)">${line('M0-8V-92', '#e9c08a', 9)}${many(6, i => line(`M-4 ${-86 + i * 12}h8`, '#8a5a2c', 1.6))}${area('M-9-92H9L12-112-6-116Z', '#20242c')}${area('M0-24C-14-30-26-24-22-8-20 2-30 6-32 22-34 48-14 56 0 56S34 48 32 22C30 6 20 2 22-8 26-24 14-30 0-24Z', '#e8232f')}${area('M-6-14C-18-6-14 12-16 24-8 40 12 38 14 24 12 8 14-8 6-14Z', '#fff')}${box(-9, 2, 18, 6, '#20242c', 'rx="2"')}${box(-9, 16, 18, 6, '#20242c', 'rx="2"')}${box(-11, 32, 22, 6, '#c9ced8', 'rx="2"')}${line('M-2-90V34M2-90V34', '#f3f4f6', 0.9)}</g>`
);
stands(
  'ampStack',
  66,
  118,
  () =>
    `<g transform="translate(0 -86) scale(.78)">${PICTURES.amp}</g><g transform="translate(0 -32) scale(.86)">${PICTURES.amp}</g>`
);
stands(
  'drums',
  124,
  88,
  () =>
    line('M-52 2-44-60M52 2 44-60', '#aab', 3) +
    oval(-44, -62, 22, 5, '#f2c14e') +
    oval(44, -62, 22, 5, '#f2c14e') +
    box(-34, -56, 28, 22, '#08d9d6', 'rx="3"') +
    box(6, -56, 28, 22, '#08d9d6', 'rx="3"') +
    disc(0, -24, 27, '#20242c') +
    disc(0, -24, 23, '#f3f4f6') +
    area('M3-42-9-22H-1L-5-6 9-28H1Z', '#ff2e63')
);
const roulette = () => {
  const slots = 24,
    wedge = (i, r0, r1, fill) => {
      const a = (i / slots) * 6.28318,
        b = ((i + 1) / slots) * 6.28318,
        p = (t, r) => `${(Math.sin(t) * r).toFixed(1)} ${(-Math.cos(t) * r).toFixed(1)}`;
      return area(
        `M${p(a, r0)}L${p(a, r1)}A${r1} ${r1} 0 0 1 ${p(b, r1)}L${p(b, r0)}A${r0} ${r0} 0 0 0 ${p(a, r0)}Z`,
        fill
      );
    };
  return `${disc(4, 8, 84, '#000', 0.3)}${disc(0, 0, 84, '#7a4a22')}${disc(0, 0, 77, '#f2c14e')}${disc(0, 0, 74, '#2a1a10')}${many(slots, i => wedge(i, 46, 71, i === 0 ? '#1f9a55' : i % 2 ? '#c9202f' : '#15171c'))}${disc(0, 0, 46, '#8a5528')}${disc(0, 0, 40, '#a86c36')}${line('M0-30V30M-30 0H30', '#f2c14e', 6)}${disc(0, 0, 11, '#f2c14e')}${disc(0, 0, 5, '#fff3c4')}${disc(41, -41, 5.5, '#fff')}`;
};
floats('wheel', 172, 172, roulette);
const tower = (x, y, colour, count) =>
  `<g transform="translate(${x} ${y})">${oval(3, 5, 20, 9, '#000', 0.3)}${many(count, i => `${oval(0, -i * 6 + 3, 18, 8, '#0008')}${oval(0, -i * 6, 18, 8, colour)}${line(`M-12 ${-i * 6 + 5}l1.500 2M0 ${-i * 6 + 8}v2M12 ${-i * 6 + 5}l-1.500 2`.replace(/1\.500/g, '1.5'), '#fff', 3)}`)}${oval(0, -(count - 1) * 6, 11, 4.6, '#fff', 0.35)}</g>`;
floats('towerRed', 50, 62, () => tower(0, 18, '#c9202f', 6));
floats('towerBlue', 50, 50, () => tower(0, 12, '#2456a8', 4));
floats('towerGold', 50, 62, () => tower(0, 18, '#d8a531', 5));
stands('sunbathers', 178, 178, () => {
  const chair = (x, colour) =>
    `<g transform="translate(${x} -10)">${area('M-15-50H15L18-16H-18Z', colour)}${many(2, i => box(-12 + i * 15, -50, 6, 34, '#fff', 'opacity=".85"'))}${area('M-20-16H20L24 0H-24Z', colour)}${line('M-18-52-24 10M18-52 24 10M-24-2H24', '#a8713a', 4)}</g>`;
  return (
    `<g transform="translate(-4 -98)">${oval(4, 100, 88, 11, '#d9bd7e', 0.7)}${line('M4 100V-34', '#f6f0e2', 5)}${area('M-84-14Q-70-66 4-68 78-66 92-14Q70-24 48-14 26-24 4-14-18-24-40-14-62-24-84-14Z', '#ff6b6b')}${area('M-40-14Q-34-56 4-68 42-56 48-14 26-24 4-14-18-24-40-14Z', '#fff')}${area('M-10-18Q-8-52 4-68 16-52 18-18L4-14Z', '#ff6b6b')}</g>` +
    chair(-40, '#1fa3b8') +
    chair(38, '#ff9f43')
  );
});
const machine = (main, trim, glowing) =>
  `${oval(0, 0, 60, 9, glowing, 0.3)}<g transform="translate(0 -104)">${area('M-40-84H40L44-54H40V30L48 44V104H-48V44L-40 30V-54H-44Z', main)}${area('M-40-84H40L44-54H-44Z', trim)}${line('M-40-84H40L44-54H40V30L48 44V104H-48V44L-40 30V-54H-44Z', glowing, 3)}<text x="0" y="-63" text-anchor="middle" style="font:700 15px 'Zilla Slab',Rockwell,Georgia,serif;fill:#fff;letter-spacing:2px">PLAY</text>${box(-31, -46, 62, 62, '#07071a', 'rx="4"')}${many(3, r => many(5, i => box(-25 + i * 10.5, -39 + r * 8, 8, 5, ['#ff4fd8', '#ffe600', '#35e0ff'][r], 'rx="1"')))}${line('M4 2V-10', '#fff', 2.4)}${area('M4 1 11 11 4 8-3 11Z', '#19e3b1')}${line('M-22 38V26', '#e6e9ed', 3)}${disc(-22, 24, 5, '#ff3b3b')}${disc(6, 37, 4, '#ffe600')}${disc(19, 37, 4, '#19e3b1')}${box(-13, 62, 26, 26, '#0b0d2a', 'rx="3"')}${line('M-4 70v10M6 70v10', '#ffe600', 2.6)}</g>`;
stands('machine', 100, 190, () => machine('#2a2f7a', '#ff4fd8', '#35e0ff'));
stands('machine2', 100, 190, () => machine('#5a1f6e', '#ff8a3d', '#ffe600'));
stands('machine3', 100, 190, () => machine('#0f5a52', '#3d7bff', '#19e3b1'));
stands(
  'gobble',
  128,
  122,
  () =>
    `${oval(2, 3, 46, 8, '#8a6a2a', 0.5)}${many(9, i => `<g transform="rotate(${-84 + i * 21} 0 -26)">${oval(0, -62, 10, 30, ['#a8431e', '#e8a13a', '#7a2f1c'][i % 3])}${disc(0, -84, 5, '#fff0c8')}</g>`)}${oval(0, -24, 27, 25, '#6b3a20')}${oval(0, -18, 17, 17, '#8f5530')}${disc(0, -56, 13, '#8f5530')}${disc(-5, -58, 2.2, '#1c100a')}${disc(5, -58, 2.2, '#1c100a')}${area('M-4-53H4L0-45Z', '#f2b632')}${line('M3-47q3 6 0 9', '#d7263d', 4)}${line('M-9 0v5M9 0v5', '#f2b632', 4)}`
);
stands(
  'barn',
  106,
  92,
  () =>
    `${box(-44, -44, 88, 46, '#a5281f')}${area('M-52-42-34-72 0-88 34-72 52-42Z', '#8a1f18')}${line('M-52-42-34-72 0-88 34-72 52-42', '#fff', 4)}${box(-17, -28, 34, 30, '#7a1a14')}${line('M-17-28H17V2H-17ZM-17-28 17 2M17-28-17 2', '#fff', 3)}${box(-8, -66, 16, 14, '#fff')}${box(-5, -63, 10, 8, '#5a1510')}`
);
stands(
  'pumpkins',
  104,
  46,
  () =>
    placePicture('pumpkin', 2, -22, 50) +
    placePicture('pumpkin', -34, -14, 34) +
    placePicture('pumpkin', 36, -13, 30)
);
stands(
  'treeXmas',
  122,
  184,
  () =>
    glow(0, -90, 110, '#ffe9a8') +
    `${oval(0, 2, 60, 9, '#b9d0e4')}${box(-7, -18, 14, 20, '#5a3720')}${area('M0-86 58-14H-58Z', '#14643d')}${area('M0-122 46-48H-46Z', '#1b7f4b')}${area('M0-154 33-84H-33Z', '#23965a')}${line('M-42-26Q0-8 44-32M-32-62Q0-46 34-68M-20-98Q0-86 22-104', '#f1d27a', 3.4)}${[
      [-34, -20, 0],
      [-8, -26, 1],
      [26, -20, 2],
      [40, -18, 0],
      [-22, -56, 2],
      [6, -52, 0],
      [24, -60, 1],
      [-12, -92, 0],
      [10, -94, 2],
      [0, -120, 1]
    ]
      .map(([x, y, c]) => disc(x, y, 5, ['#e0263a', '#ffd34d', '#5cc4e6'][c]))
      .join('')}${area('M0-176 6-162 21-161 9-151 13-137 0-145-13-137-9-151-21-161-6-162Z', '#ffe27a')}`
);
stands('gifts', 88, 48, () => placePicture('gift', -20, -18, 40) + placePicture('gift', 20, -21, 48));
stands(
  'bunny',
  76,
  128,
  () =>
    `${oval(6, 6, 44, 7, '#6ea858', 0.6)}${area('M-19-66C-34-100-32-124-22-124S-8-96-8-68Z', '#fff')}${area('M8-68C8-98 16-124 26-122S30-92 18-64Z', '#fff')}${area('M-17-74C-26-98-26-114-22-114S-13-94-12-74Z', '#f7b6c8')}${area('M12-74C13-96 19-112 23-112S24-90 16-72Z', '#f7b6c8')}${oval(0, -14, 31, 27, '#fff')}${disc(0, -52, 25, '#fff')}${disc(-9, -55, 3, '#3a2430')}${disc(9, -55, 3, '#3a2430')}${area('M-4-48H4L0-43Z', '#f0809c')}${line('M0-43v4q-5 5-9 1M0-39q5 5 9 1', '#3a2430', 1.8)}${disc(-15, -46, 4.5, '#fbd0db')}${disc(15, -46, 4.5, '#fbd0db')}${oval(-14, 8, 13, 6, '#fff')}${oval(14, 8, 13, 6, '#fff')}`
);
stands(
  'basket',
  90,
  74,
  () =>
    `<g transform="translate(0 -12)">${line('M-34-22C-34-78 34-78 34-22', '#a8713a', 6)}${[
      [-19, '#7ec8e3', -10],
      [0, '#f48fb1', 0],
      [19, '#ffd95a', 10],
      [-9, '#c9a0e8', -4],
      [10, '#8fd694', 6]
    ]
      .map(
        ([x, colour, turn], i) =>
          `<g transform="translate(${x} ${i > 2 ? -24 : -30}) rotate(${turn})">${oval(0, 0, 12, 16, colour)}${line('M-10-3q5-5 10 0t10 0', '#fff', 2.8)}</g>`
      )
      .join(
        ''
      )}${area('M-40-24H40L31 12H-31Z', '#c98d4e')}${line('M-38-14H38M-35-3H35', '#a8713a', 3)}${line('M-22-24-17 12M0-24V12M22-24 17 12', '#a8713a', 3)}${line('M-42-24H42', '#dcae74', 7)}</g>`
);
stands('tulips', 76, 46, () =>
  [-26, 0, 26].map((x, i) => placePicture('tulip', x, -20 + (i % 2) * 4, 44)).join('')
);
const burst = (r, colour, colour2) =>
  glow(0, 0, r * 1.05, colour) +
  many(18, i => {
    const a = (i / 18) * 6.28318,
      c = Math.cos(a),
      s = Math.sin(a),
      k = i % 2 ? 1 : 0.74;
    return (
      line(
        `M${(c * r * 0.22).toFixed(1)} ${(s * r * 0.22).toFixed(1)}L${(c * r * 0.86 * k).toFixed(1)} ${(s * r * 0.86 * k).toFixed(1)}`,
        i % 2 ? colour : colour2,
        2.8
      ) + disc((c * r * k).toFixed(1), (s * r * k).toFixed(1), 2.4, '#fff')
    );
  });
floats('burstRed', 90, 90, () => burst(44, '#ff4d5e', '#ffd0d0'));
floats('burstBlue', 90, 90, () => burst(44, '#5aa2ff', '#fff'));
floats('burstGold', 90, 90, () => burst(44, '#ffd95a', '#fff'));
stands(
  'picnic',
  146,
  68,
  () =>
    `<g transform="translate(0 -10)">${area('M-58-4H58L70 12H-70Z', '#e8e9ef')}${many(6, i => area(`M${-52 + i * 20}-4h9l${(1.5 + (i - 2.5) * 0.9).toFixed(1)} 16h-11z`, '#d62839'))}</g>` +
    pair(0, -8, 1.05, '#d62839', '#2a6fdb', '#140d0a')
);
const cookie = (x, y, r) =>
  `<g transform="translate(${x} ${y})"><circle cx="1.5" cy="3" r="${r}" fill="#7a5a3a" opacity=".3"/><circle r="${r}" fill="#d59a55"/><circle r="${r * 0.82}" fill="#e2ad69"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${(Math.cos(i * 2.4) * r * (0.25 + 0.09 * i)).toFixed(1)}" cy="${(Math.sin(i * 2.4) * r * (0.25 + 0.09 * i)).toFixed(1)}" r="${(r * 0.13).toFixed(1)}" fill="#4a2a16"/>`).join('')}</g>`;
floats(
  'plate',
  164,
  164,
  () =>
    oval(5, 9, 82, 80, '#1c3450', 0.2) +
    disc(0, 0, 78, '#fff') +
    '<circle r="72" fill="none" stroke="#2f6aa6" stroke-width="3"/>' +
    disc(0, 0, 52, '#f1f5f9') +
    cookie(-19, -17, 22) +
    cookie(23, -11, 21) +
    cookie(1, 23, 23)
);
floats('oneCookie', 50, 50, () => cookie(0, 0, 22));
floats(
  'napkin',
  70,
  96,
  () =>
    box(-24, -40, 54, 84, '#1c3450', 'rx="3" opacity=".2"') +
    box(-28, -44, 54, 84, '#c23a2a', 'rx="3"') +
    box(-23, -39, 44, 74, 'none', 'stroke="#fff" stroke-width="2" stroke-dasharray="5 4"') +
    line('M-10-28V26M-16-28V-14Q-10-6-4-14V-28M10-28V26', '#eef1f5', 4.4) +
    area('M7-28q9 6 7 26H7Z', '#eef1f5')
);
const rocker = cushion =>
  `<g fill="none" stroke="#f3ead9" stroke-width="6"><path d="M-46 0Q-2 20 46-4"/><path d="M-24 8-30-36M24 7l4-43M-32-36H34"/><path d="M-32-36-48-108M-19-37-34-108M-48-108h14"/><path d="M-37-62H24v26"/><path d="M-24-44H28" stroke="${cushion}" stroke-width="11"/></g>`;
stands(
  'porchPair',
  236,
  116,
  () =>
    oval(0, 2, 124, 13, '#ffd27a', 0.18) +
    `<g transform="translate(-68 -10)">${rocker('#7fd4c1')}</g><g transform="translate(68 -10) scale(-1 1)">${rocker('#f28b82')}</g><g transform="translate(0 -6)"><path d="M0 2V-34M-13 3h26" stroke="#c98d56" stroke-width="6"/>${box(-24, -41, 48, 8, '#dca169', 'rx="4"')}${box(-15, -52, 10, 11, '#fff')}${box(6, -52, 10, 11, '#fff')}</g>`
);
stands('rockerOne', 96, 116, () => `<g transform="translate(0 -10)">${rocker('#7fd4c1')}</g>`);
stands('rockerTwo', 96, 116, () => `<g transform="translate(0 -10) scale(-1 1)">${rocker('#f28b82')}</g>`);
stands(
  'planter',
  60,
  74,
  () =>
    area('M-20-28H20L14 2H-14Z', '#b5623c') +
    box(-23, -33, 46, 8, '#cf7a50', 'rx="3"') +
    [
      [-16, -44],
      [0, -56],
      [16, -45],
      [-7, -40],
      [9, -38]
    ]
      .map(([x, y], i) => disc(x, y + 6, 9, '#3f8f5a') + disc(x, y, 7.5, i % 2 ? '#ff9f96' : '#e8556a'))
      .join('')
);
stands(
  'lantern',
  40,
  66,
  () =>
    glow(0, -26, 44, '#ffd27a') +
    box(-13, -42, 26, 38, '#ffe6a8', 'rx="4"') +
    line('M-13-42H13V-4H-13ZM0-42V-4', '#2b2f45', 3.4) +
    line('M-8-46Q0-62 8-46', '#2b2f45', 3) +
    box(-16, -5, 32, 7, '#2b2f45', 'rx="2"')
);
const sloop = hull =>
  `<path d="M0 2V-92" stroke="#241c40" stroke-width="3.5"/><path d="M5-88Q50-44 46-8H5Z" fill="#f6f0e2"/><path d="M-5-74Q-34-34-36-8H-5Z" fill="#ffd9b8"/><path d="M-44 0H52L38 20H-32Z" fill="${hull}"/><path d="M-32 28h70M-18 35h44" stroke="#f6f0e2" stroke-width="3" opacity=".45" stroke-linecap="round"/>`;
stands('sloop', 104, 128, () => `<g transform="translate(-4 -34)">${sloop('#c8452e')}</g>`);
stands('sloopDark', 104, 128, () => `<g transform="translate(-4 -34)">${sloop('#241c40')}</g>`);
stands(
  'lighthouse',
  134,
  146,
  () =>
    `<g transform="translate(-4 -14)"><defs><linearGradient id="beam"><stop offset="0" stop-color="#fff2c4" stop-opacity="0"/><stop offset="1" stop-color="#fff2c4" stop-opacity=".6"/></linearGradient></defs><path d="M-4-108-190-138v44Z" fill="url(#beam)"/><path d="M-60 14Q-30-14 0-12T70 14Z" fill="#241c40"/><path d="M-15-10-10-92H10l5 82Z" fill="#f6f0e2"/><path d="M-13.5-34-11.8-60H11.8l1.7 26Z" fill="#c8452e"/><rect x="-14" y="-97" width="28" height="6" fill="#241c40"/><rect x="-8" y="-114" width="16" height="17" fill="#ffe9b0"/><path d="M-12-114 0-128l12 14Z" fill="#c8452e"/></g>`
);
const point = (turn, length, light, dark) =>
  `<g transform="rotate(${turn})"><path d="M0 0-14-14 0-${length}Z" fill="${light}"/><path d="M0 0 14-14 0-${length}Z" fill="${dark}"/></g>`;
floats(
  'compass',
  196,
  196,
  () =>
    '<circle r="92" fill="none" stroke="#5c3519" stroke-width="5"/><circle r="84" fill="none" stroke="#f0d3a0" stroke-width="2"/>' +
    [45, 135, 225, 315].map(turn => point(turn, 62, '#c08a4a', '#8a5226')).join('') +
    [0, 90, 180, 270].map(turn => point(turn, 82, '#f3dcb0', '#5c3519')).join('') +
    '<circle r="9" fill="#d9a531" stroke="#5c3519" stroke-width="2"/>'
);
Object.entries(suits).forEach(([name, d]) =>
  floats(
    'in-' + name,
    74,
    80,
    () =>
      `<circle r="36" fill="#e9c48c" stroke="#5c3519" stroke-width="3"/><g transform="scale(2.1)">${area(d, name === 'heart' || name === 'diamond' ? '#9a3b22' : '#4a2a12')}</g>`
  )
);

const meeple = (x, y, k, colour) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${disc(2, 3, 18, '#000', 0.18)}${area('M0-24A9 9 0 0 1 8-11C14-9 22-5 22 0 22 4 14 4 9 4 11 10 16 16 16 20H4L0 12-4 20H-16C-16 16-11 10-9 4-14 4-22 4-22 0-22-5-14-9-8-11A9 9 0 0 1 0-24Z', colour)}</g>`;
floats(
  'meeples',
  84,
  60,
  () => meeple(-22, 4, 1, '#e0533d') + meeple(8, -4, 1, '#f0c969') + meeple(28, 12, 0.8, '#5a9be0')
);
floats(
  'checkers',
  176,
  176,
  () =>
    box(-82, -80, 170, 170, '#000', 'rx="8" opacity=".3"') +
    box(-86, -86, 172, 172, '#7a4a24', 'rx="8"') +
    box(-76, -76, 152, 152, '#ecd6ac') +
    many(32, i => {
      const row = Math.floor(i / 4);
      return box(-76 + ((i % 4) * 2 + ((row + 1) % 2)) * 19, -76 + row * 19, 19, 19, '#8a5230');
    }) +
    [
      [1, 0],
      [3, 0],
      [7, 0],
      [0, 1],
      [4, 1],
      [6, 1],
      [3, 2],
      [5, 4]
    ]
      .map(
        ([c, r]) =>
          disc(-65.5 + c * 19, -65 + r * 19, 7.6, '#000', 0.3) +
          disc(-66.5 + c * 19, -66.5 + r * 19, 7.4, '#c9302c') +
          disc(-66.5 + c * 19, -66.5 + r * 19, 4, '#e8655c')
      )
      .join('') +
    [
      [0, 7],
      [2, 7],
      [6, 7],
      [1, 6],
      [5, 6],
      [7, 6],
      [4, 5],
      [2, 3]
    ]
      .map(
        ([c, r]) =>
          disc(-65.5 + c * 19, -65 + r * 19, 7.6, '#000', 0.3) +
          disc(-66.5 + c * 19, -66.5 + r * 19, 7.4, '#23262d') +
          disc(-66.5 + c * 19, -66.5 + r * 19, 4, '#4a4f5a')
      )
      .join('')
);
floats(
  'popcorn',
  78,
  78,
  () =>
    disc(3, 4, 37, '#000', 0.25) +
    disc(0, 0, 37, '#d8442f') +
    disc(0, 0, 31, '#fff') +
    many(19, i => {
      const a = i * 2.4,
        d = 5.6 * Math.sqrt(i);
      return (
        disc((Math.cos(a) * d).toFixed(1), (Math.sin(a) * d).toFixed(1), 6.4, i % 3 ? '#fff3cf' : '#ffd978') +
        disc((Math.cos(a) * d + 1.6).toFixed(1), (Math.sin(a) * d + 1).toFixed(1), 2, '#e6b84e')
      );
    })
);
floats(
  'timer',
  50,
  76,
  () =>
    box(-20, -34, 40, 8, '#c98d56', 'rx="3"') +
    box(-20, 26, 40, 8, '#c98d56', 'rx="3"') +
    area('M-15-26H15C15-10 4-6 4 0 4 6 15 10 15 26H-15C-15 10-4 6-4 0-4-6-15-10-15-26Z', '#dcecf5') +
    area('M-11-15H11C8-8 2-4 0 0-2-4-8-8-11-15ZM-13 26C-11 16-4 14 0 12 4 14 11 16 13 26Z', '#f0b64a')
);
floats('oneCard', 64, 88, () => `<g transform="translate(0 22) scale(.95)">${card(9, 'Q', 'heart', 1)}</g>`);
floats(
  'lemons',
  76,
  60,
  () =>
    oval(-13, 5, 24, 18, '#1c3450', 0.18) +
    `<g transform="rotate(-24 -14 0)">${oval(-14, 0, 24, 17, '#f7d03c')}${oval(-19, -5, 9, 5, '#fff', 0.45)}${oval(11, 0, 4, 3, '#e3b52a')}</g>` +
    disc(23, 11, 16, '#1c3450', 0.18) +
    disc(21, 8, 16, '#f7d03c') +
    disc(21, 8, 13, '#fff7cf') +
    many(6, i => {
      const a = i * 1.047;
      return area(
        `M21 8L${(21 + Math.cos(a) * 11.5).toFixed(1)} ${(8 + Math.sin(a) * 11.5).toFixed(1)}A11.5 11.5 0 0 1 ${(21 + Math.cos(a + 0.85) * 11.5).toFixed(1)} ${(8 + Math.sin(a + 0.85) * 11.5).toFixed(1)}Z`,
        '#fbe06a'
      );
    })
);
// a golf hole seen from above: rough edge, fairway from the tee to the green, sand, the flag
const golfHole = (fairway, [tx, ty], [gx, gy], sand) =>
  area(fairway, '#58b567', 'stroke="#27713a" stroke-width="7"') +
  area(fairway, '#58b567') +
  sand
    .map(
      ([x, y, a, b]) =>
        oval(x, y, a, b, '#efdcaa') + oval(x + a * 0.5, y + b * 0.4, a * 0.62, b * 0.7, '#efdcaa')
    )
    .join('') +
  `<g transform="translate(${tx} ${ty})">${box(-9, -6, 18, 12, '#a8eaa4', 'rx="3"')}${disc(-4, 0, 1.8, '#fff')}${disc(4, 0, 1.8, '#fff')}</g>` +
  oval(gx, gy, 25, 18, '#8fdc8f') +
  oval(gx, gy, 20, 14, '#b8f2b0') +
  oval(gx + 3, gy + 2, 3.4, 2, '#1a4726') +
  line(`M${gx + 3} ${gy + 1}v-36`, '#fff', 2.8) +
  area(`M${gx + 3} ${gy - 35}l22 7-22 8z`, '#e23b33') +
  disc(gx - 10, gy + 3, 2.6, '#fff');
// the holes grow with the board, so the course reads as one: a pond, trees along the edges, the clubhouse
floats('hole1', 200, 130, () =>
  golfHole(
    'M-92 38C-92 20-66 22-44 20-14 18-16-8 4-30 24-52 92-50 92-18 92 10 56 6 40 18 22 34 10 56-30 58-60 60-92 58-92 38Z',
    [-74, 40],
    [62, -20],
    [
      [14, -48, 14, 7],
      [66, 26, 14, 8]
    ]
  )
);
floats('hole2', 84, 150, () =>
  golfHole(
    'M-24 56C-30 36-20 20-22 0-24-22-34-30-28-48-20-68 26-68 32-46 36-28 20-20 18 0 16 22 24 34 18 54 12 70-20 72-24 56Z',
    [-3, 54],
    [2, -40],
    [
      [-34, -8, 9, 9],
      [30, 2, 9, 9]
    ]
  )
);
floats('hole3', 160, 84, () =>
  golfHole(
    'M72 22C70 40 40 36 20 30-4 24-20 34-44 30-76 26-76-20-44-24-20-26-6-8 16-4 40 0 74 2 72 22Z',
    [56, 20],
    [-44, 4],
    [
      [-2, 38, 13, 6],
      [2, -18, 12, 6]
    ]
  )
);
floats('hole4', 104, 128, () =>
  golfHole(
    'M44 50C40 66 12 64 12 46 12 26 6 18-14 10-44 0-50-50-18-54 10-56 14-34 26-20 44 0 48 30 44 50Z',
    [28, 48],
    [-18, -28],
    [
      [24, -38, 11, 7],
      [-14, 24, 10, 7]
    ]
  )
);

// ---- race day, seen from the side ----
const sideCar = (body, trim, number) =>
  oval(0, 1, 60, 4, '#000', 0.3) +
  area('M-58-34h16v5l8 12h30l8-9h12l6 9 34 5q6 2 6 8H-52l-4-14z', body) +
  box(-60, -37, 20, 5, trim, 'rx="1.5"') +
  box(46, -8, 15, 4, trim, 'rx="1.5"') +
  area('M-34-17h30l-3 6h-30z', trim) +
  disc(9, -27, 6.4, trim) +
  box(9, -29, 7, 3.4, '#14171d') +
  [-37, 34]
    .map(x => disc(x, -10, 11, '#14171d') + disc(x, -10, 5, '#aab2bd') + disc(x, -10, 1.8, '#14171d'))
    .join('') +
  `<text x="-19" y="-5.5" style="font:800 9px Arial,sans-serif;fill:${body === '#f3f4f6' || body === '#ffd34d' ? '#12161c' : '#fff'};stroke:none">${number}</text>`;
floats('car4', 90, 152, () => raceCar('#f08a24', '#12161c', '#f3f4f6'));
floats('car5', 90, 152, () => raceCar('#7a3fc0', '#ffd34d', '#f3f4f6'));
floats('car6', 90, 152, () => raceCar('#19a67a', '#f3f4f6', '#ffd34d'));
floats('car7', 90, 152, () => raceCar('#d22c22', '#f3f4f6', '#1f6fd6'));
// ---- golf, seen from above ----
floats(
  'golfCart',
  60,
  84,
  () =>
    disc(3, 6, 27, '#0b3018', 0.25) +
    many(4, i => box(i % 2 ? 15 : -24, i < 2 ? -32 : 18, 9, 15, '#14171d', 'rx="3"')) +
    box(-18, -36, 36, 72, '#f3f4f6', 'rx="9"') +
    box(-16, -22, 32, 40, '#d9e2ea', 'rx="4"') +
    area('M-14-34H14l-3 8h-22z', '#8fbbe0') +
    disc(-6, 28, 5, '#d22c22') +
    disc(6, 28, 5, '#2f6fb3')
);
floats(
  'clubhouse',
  110,
  80,
  () =>
    box(-46, -26, 100, 62, '#0b3018', 'opacity=".28" rx="3"') +
    area('M-52-34H48V28H-52Z', '#b5513a') +
    area('M-52-34-26-3H22L48-34Z', '#c96a4e') +
    area('M-52 28-26-3H22L48 28Z', '#a04430') +
    line('M-26-3H22', '#e9b8a4', 2.5) +
    box(-14, 28, 24, 10, '#e9d8a6') +
    disc(-40, 40, 7, '#4a9c55') +
    disc(36, 40, 7, '#4a9c55')
);
// ---- more to stand about ----
stands('woodpile', 84, 44, () =>
  [
    [-26, -10],
    [0, -10],
    [26, -10],
    [-13, -29],
    [13, -29]
  ]
    .map(([x, y]) => disc(x, y, 13, '#7a4f2e') + disc(x, y, 9.5, '#d9a86c') + disc(x, y, 4.5, '#b98248'))
    .join('')
);
stands(
  'camper',
  128,
  84,
  () =>
    box(-60, -74, 116, 60, '#f2e6c8', 'rx="16"') +
    box(-60, -44, 116, 13, '#3f9c94') +
    box(-46, -65, 30, 18, '#ffdc80', 'rx="4"') +
    box(-6, -65, 26, 18, '#ffdc80', 'rx="4"') +
    box(28, -62, 20, 46, '#c9b48a', 'rx="3"') +
    box(32, -57, 12, 14, '#ffdc80', 'rx="2"') +
    disc(-22, -12, 12, '#1b1f27') +
    disc(-22, -12, 5, '#aab2bd') +
    line('M56-18h12', '#5a6270', 4)
);
stands(
  'cocktail',
  46,
  74,
  () =>
    area('M-22-70H22L0-36Z', '#ff8ac0', 'opacity=".9"') +
    line('M-24-71H24L0-34V-3M-13-2H13', '#e6f6ff', 3) +
    disc(12, -72, 7, '#f7d03c') +
    line('M-6-46 14-84', '#3fae78', 2.4)
);
stands(
  'pretzels',
  80,
  42,
  () =>
    many(
      5,
      i =>
        `<circle cx="${-24 + i * 12}" cy="${-27 - (i % 2) * 6}" r="7" fill="none" stroke="#c98a45" stroke-width="4"/>`
    ) +
    area('M-36-26H36Q30 0 0 0T-36-26Z', '#3aa7c9') +
    line('M-36-26H36', '#9be7ff', 3)
);
stands(
  'micStand',
  40,
  112,
  () =>
    line('M0-2V-84M-16 0 0-14 16 0', '#cfd4dc', 4) +
    `<g transform="rotate(38 0 -88)">${box(-4, -92, 8, 20, '#2a2f3a', 'rx="2"')}${disc(0, -96, 9, '#aab2bd')}</g>`
);
stands(
  'keys',
  116,
  66,
  () =>
    line('M-34 0 30-40M34 0-30-40', '#aab2bd', 4) +
    box(-54, -62, 108, 22, '#22263a', 'rx="4"') +
    box(-49, -52, 98, 11, '#f3f4f6') +
    many(13, i => (i % 7 === 2 || i % 7 === 6 ? '' : box(-44 + i * 7, -52, 4, 6.5, '#12161c'))) +
    many(5, i => disc(-40 + i * 9, -57, 2, ['#ff2e63', '#08d9d6', '#f5e642'][i % 3]))
);
stands('surfboards', 84, 112, () =>
  [
    [-20, '#ff8a5c', '#fff'],
    [6, '#2aa7a0', '#ffe07a'],
    [30, '#f7d03c', '#d7263d']
  ]
    .map(
      ([x, c, t], i) =>
        `<g transform="translate(${x} 0) rotate(${i * 5 - 6})">${area('M0-110C13-92 13-20 5 2H-5C-13-20-13-92 0-110Z', c)}${line('M0-104V0', t, 3.4)}</g>`
    )
    .join('')
);
stands(
  'cooler',
  76,
  56,
  () =>
    box(-34, -36, 68, 36, '#d7443e', 'rx="5"') +
    box(-37, -48, 74, 14, '#fff', 'rx="5"') +
    line('M-22-20h44', '#fff', 4) +
    box(-20, -60, 9, 16, '#3aa7c9', 'rx="3"') +
    box(4, -58, 9, 14, '#5cae6e', 'rx="3"')
);
stands(
  'cat',
  78,
  44,
  () =>
    area('M-34 0Q-40-30-6-32 26-34 32-8 33 0 26 0Z', '#d98a45') +
    disc(-24, -16, 13, '#d98a45') +
    area('M-35-22-33-35-24-28ZM-24-28-15-35-13-22Z', '#d98a45') +
    line('M-30-15q3 3 6 0M-21-15q3 3 6 0', '#4a2a14', 1.8) +
    line('M28-6Q44-10 34-24', '#d98a45', 7) +
    line('M-4-31q3 9 0 16M8-31q3 9 0 16', '#b56a2e', 3)
);
stands(
  'trawler',
  128,
  96,
  () =>
    area('M-60-26H62L48 0H-46Z', '#2d6e8a') +
    box(-58, -28, 118, 5, '#f7efe0') +
    box(-22, -58, 36, 32, '#f7efe0', 'rx="2"') +
    box(-16, -52, 11, 11, '#ffdc80') +
    box(-1, -52, 11, 11, '#ffdc80') +
    box(-26, -63, 44, 6, '#c8452e') +
    line('M32-28V-92L58-34M32-90-4-63', '#e8d5b0', 3) +
    line('M-58 8q9-5 18 0t18 0 18 0 18 0 18 0 18 0', '#b9c4f2', 2.6, 'opacity=".7"')
);
// ---- balloons ----
const balloon = (a, b, c, zigzag) =>
  `<g transform="translate(0 -8)">${area('M0-52C27-52 40-32 40-11 40 12 16 27 11 38H-11C-16 27-40 12-40-11-40-32-27-52 0-52Z', a)}` +
  area('M0-52C12-46 17-30 17-11 17 12 8 28 5 38H-5C-8 28-17 12-17-11-17-30-12-46 0-52Z', b) +
  area(
    'M-26-43C-36-34-40-22-40-11-40 12-16 27-11 38H-8C-12 26-31 10-31-12-31-24-28-36-22-46ZM26-43C36-34 40-22 40-11 40 12 16 27 11 38H8C12 26 31 10 31-12 31-24 28-36 22-46Z',
    c
  ) +
  (zigzag
    ? line('M-39-8l8-7 8 7 8-7 8 7 7-7 8 7 8-7 8 7 8-7 7 7', '#fff', 4)
    : area('M-38 1Q0 16 38 1L34 11Q0 25-34 11Z', '#fff', 'opacity=".85"')) +
  `${line('M-9 39-6 50M9 39 6 50', '#5a3b22', 1.6)}${box(-8, 49, 16, 11, '#8a5a32', 'rx="2"')}${box(-8, 49, 16, 3.4, '#5a3b22')}</g>`;
[
  ['#e63946', '#ffd34d', '#b3202a', 1],
  ['#2a7fc9', '#f3f4f6', '#174f86', 0],
  ['#7a4fc0', '#ff9fb8', '#4f2f8c', 1],
  ['#1f9e8f', '#fbe3a0', '#12665c', 0],
  ['#f08a3c', '#fff1d8', '#b5532a', 1],
  ['#e0558a', '#8fd3ee', '#9c2f5c', 0]
].forEach((colours, i) => floats('balloon' + (i + 1), 84, 124, () => balloon(...colours)));
// ---- under water ----
const littleFish = (colour, trim) =>
  area('M-28-14Q-14 0-28 14L-10 5Q8 19 28 0 8-19-10-5Z', colour) +
  area('M2-11q6 11 0 22l-7-2q5-9 0-18z', trim) +
  disc(17, -3, 2.6, '#12161c');
floats(
  'turtle',
  150,
  104,
  () =>
    area(
      'M34-26Q58-58 70-44 66-20 40-10ZM30 26Q48 52 60 42 58 24 38 12ZM-40-22Q-62-36-66-24-60-10-44-8ZM-40 18Q-58 34-64 22-60 8-44 6Z',
      '#6fa862'
    ) +
    disc(60, 0, 15, '#7dba6c') +
    disc(65, -5, 2.6, '#12161c') +
    oval(0, 0, 50, 36, '#3f6b3a') +
    oval(-2, -3, 44, 30, '#8a7a3c') +
    area('M-14-22H10L22-2 10 18H-14L-26-2Z', '#b5a552') +
    line('M-14-22-22-30M10-22 18-30M22-2H42M10 18 18 26M-14 18-22 26M-26-2H-46', '#5f5426', 3)
);
floats(
  'ray',
  120,
  84,
  () =>
    area('M44 0Q14-14-8-40-26-14-44-4L-60 0-44 4Q-26 14-8 40 14 14 44 0Z', '#4c6fa8') +
    line('M-50 0-74 6', '#4c6fa8', 3) +
    disc(-6, -14, 3, '#a9c4ee') +
    disc(8, 6, 3, '#a9c4ee') +
    disc(-14, 10, 2.4, '#a9c4ee') +
    disc(28, -4, 2.2, '#12161c') +
    disc(28, 4, 2.2, '#12161c')
);
floats(
  'jelly',
  64,
  96,
  () =>
    line(
      'M-18-8q-8 14 0 26t-2 24M-6-6q7 15 0 28t2 26M8-6q-7 14 0 26t0 22M20-8q7 13 0 24t2 20',
      '#ffd0ea',
      2.8,
      'opacity=".8"'
    ) +
    area('M-28-8Q-28-44 0-44T28-8Q14 0 0-6-14 0-28-8Z', '#f29ac8', 'opacity=".9"') +
    oval(-9, -28, 6, 9, '#fff', 0.4)
);
const branches = colour =>
  line('M0 0V-40M0-14-22-34V-54M0-22 20-42V-66M0-40-10-58V-78M0-40 8-60M20-52 32-64M-22-44-34-54', colour, 9);
stands('coralPink', 80, 84, () => branches('#ff6f91'));
stands('coralGold', 80, 84, () => branches('#ffb03b'));
stands('coralBlue', 90, 60, () =>
  many(
    5,
    i =>
      box(
        -40 + i * 17,
        -26 - ((i * 23) % 30),
        14,
        30 + ((i * 23) % 30),
        i % 2 ? '#8a6fe0' : '#a78bf0',
        'rx="7"'
      ) + oval(-33 + i * 17, -24 - ((i * 23) % 30), 4.4, 3, '#4b2f9a')
  )
);
stands(
  'coralRound',
  84,
  48,
  () =>
    area('M-40 0Q-42-44 0-46T40 0Z', '#e0704a') +
    line('M-30-8q6-16 14-6t14-8 12 8 16-4M-26-24q8-12 16-2t14-8 18 6M-10-38q8 6 20 0', '#ffb59a', 3)
);
stands('kelp', 46, 150, () =>
  [-12, 2, 14]
    .map((x, i) =>
      line(`M${x} 0q-14-22 0-44t0-44 ${i - 1}-${40 + i * 6}`, ['#2f8a5c', '#3fa56c', '#277a52'][i], 7)
    )
    .join('')
);
