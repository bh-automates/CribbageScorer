// The themes. One row is one theme: add a row here and a drawing of the same name in 5-parts/backdrops.js, and the
// Menu shows it. The first row is what an unknown theme falls back to.
//
//   name, sceneryName   the name in the Menu, and the name of its scenery when that differs
//   holiday             true: listed under Holidays
//   shape               the board it starts on: classic, loop or hill (any theme works on any board)
//   background, sky     the page colour, and the two colours the backdrop fades between
//   lane, edge, hole, puff   the track, its rim, the holes, and the puff when a peg lands
//   pegs, pegNames      the three peg colours of "Match the theme", and what each is called
//   centrePictures      the pictures set in the middle of the loop board (names from pictures.js)
//   place               where pictures are scattered. ground is where the ground starts, as a share of the height
//                       (groundOnLoop on the loop board). oneOfAKind appear once, onGround repeat on the ground,
//                       inSky float above it, middle is the one in the centre. With no ground the theme is indoors
//                       or seen from above, so things can sit anywhere, even behind the track
//   pacer               the token that runs the third track when the pacer is on (a name from pacers.js)
//   finish              the mark at the end of the track: flag or line. Left out: none
//   showsDistance       the board shows how far there is to go
//   monsterPegs         the pegs are little monsters
const THEMES = {
  classic: {
    name: 'Classic',
    sceneryName: 'Starry night',
    shape: 'classic',
    background: '#0b1026',
    sky: ['#070b1d', '#1b2450'],
    lane: '#333d63',
    edge: '#8e9bd0',
    hole: '#05070f',
    puff: '#ffffff',
    pegs: ['#f2d16b', '#8fa8ff', '#ff8fa3'],
    pegNames: ['Gold', 'Periwinkle', 'Rose'],
    centrePictures: ['moon'],
    place: { inSky: ['moon'] },
    pacer: 'tortoise'
  },
  hike: {
    name: 'Mountain hike',
    shape: 'hill',
    background: '#bfe2f6',
    sky: ['#8fd0f5', '#dff3d0'],
    lane: '#b98f5c',
    edge: '#6b4f2c',
    hole: '#33230f',
    puff: '#f1dfb5',
    pegs: ['#2f7d4f', '#e07a3f', '#3d6fb6'],
    pegNames: ['Pine', 'Sunset', 'Lake'],
    centrePictures: ['sign', 'pine', 'tent'],
    place: {
      ground: 0.8,
      groundOnLoop: 0.56,
      oneOfAKind: ['tent', 'sign'],
      onGround: ['pine', 'rock', 'bush', 'pine'],
      inSky: ['cloud', 'cloud']
    },
    pacer: 'goat'
  },
  camp: {
    name: 'Campfire',
    shape: 'loop',
    background: '#120d10',
    sky: ['#0d0a12', '#2a1a12'],
    lane: '#5b4a38',
    edge: '#8a6d4c',
    hole: '#1d150d',
    puff: '#f5c542',
    pegs: ['#f4802a', '#c94f3d', '#f2d98a'],
    pegNames: ['Flame', 'Tent', 'Moon'],
    centrePictures: ['fire', 'tent', 'pine'],
    place: {
      ground: 0.8,
      groundOnLoop: 0.54,
      middle: 'fire',
      oneOfAKind: ['tent'],
      onGround: ['pine', 'rock', 'pine', 'bush', 'pine'],
      inSky: ['moon']
    },
    pacer: 'firefly'
  },
  cabin: {
    name: 'Cabin sunrise',
    shape: 'loop',
    background: '#2b2452',
    sky: ['#2b2452', '#f0935a'],
    lane: '#4a3f6b',
    edge: '#f3b27a',
    hole: '#17122b',
    puff: '#ffd27a',
    pegs: ['#f0935a', '#7b5ea7', '#ffd27a'],
    pegNames: ['Sunrise', 'Dusk', 'Glow'],
    centrePictures: ['cabin', 'pine', 'pine'],
    place: {
      ground: 0.82,
      groundOnLoop: 0.58,
      middle: 'cabin',
      onGround: ['pine', 'bush', 'pine', 'rock', 'pine'],
      inSky: ['cloud']
    },
    pacer: 'canoe'
  },
  race: {
    name: 'Race day',
    shape: 'classic',
    background: '#1f2228',
    sky: ['#262a31', '#1f2228'],
    lane: '#3a4049',
    edge: '#e6e9ed',
    hole: '#0b0d10',
    puff: '#e6e9ed',
    pegs: ['#e10600', '#f5d300', '#e6e9ed'],
    pegNames: ['Red', 'Yellow', 'Silver'],
    centrePictures: ['flag', 'cone', 'cone'],
    place: { onGround: ['cone', 'tires', 'cone', 'flag'] },
    pacer: 'car',
    finish: 'line',
    showsDistance: 1
  },
  golf: {
    name: 'Golf course',
    shape: 'classic',
    background: '#1f5a33',
    sky: ['#2f7d46', '#286b3c'],
    lane: '#a5dd92',
    edge: '#1f5229',
    hole: '#1f5229',
    puff: '#e9d8a6',
    pegs: ['#f2f2ea', '#e23b33', '#f5d04a'],
    pegNames: ['Ball', 'Flag', 'Sand'],
    centrePictures: ['green', 'bunker', 'bunker'],
    place: { onGround: ['green', 'bunker', 'pond', 'green', 'bush', 'bunker'] },
    pacer: 'cart',
    finish: 'flag'
  },
  snow: {
    name: 'Snow day',
    shape: 'loop',
    background: '#c4dff0',
    sky: ['#a9cfe8', '#eef6fb'],
    lane: '#6c8db0',
    edge: '#3f5f80',
    hole: '#12263a',
    puff: '#ffffff',
    pegs: ['#d7263d', '#1b6ca8', '#2e8b57'],
    pegNames: ['Scarf', 'Ice', 'Pine'],
    centrePictures: ['snowman', 'igloo', 'sled'],
    place: {
      ground: 0.74,
      groundOnLoop: 0.5,
      oneOfAKind: ['igloo', 'snowman'],
      onGround: ['pine', 'sled', 'snowpile', 'pine', 'snowman'],
      inSky: ['cloud', 'cloud']
    },
    pacer: 'yeti',
    finish: 'flag'
  },
  game: {
    name: 'Board game night',
    shape: 'loop',
    background: '#3a200d',
    sky: ['#5a3418', '#3a200d'],
    lane: '#24130a',
    edge: '#c9a063',
    hole: '#080402',
    puff: '#f2c14e',
    pegs: ['#b3202a', '#1f7a5c', '#e2b04a'],
    pegNames: ['Burgundy', 'Felt', 'Brass'],
    centrePictures: ['glass', 'cards', 'die'],
    place: { onGround: ['glass', 'cards', 'die', 'chips'] },
    pacer: 'meeple'
  },
  regatta: {
    name: 'Regatta',
    shape: 'classic',
    background: '#0c3d6b',
    sky: ['#1565a0', '#0c3d6b'],
    lane: '#8fd3ea',
    edge: '#e8f6fc',
    hole: '#0d4468',
    puff: '#e8f6fc',
    pegs: ['#e63946', '#f1faee', '#ffb703'],
    pegNames: ['Red sail', 'White sail', 'Buoy'],
    centrePictures: ['boat', 'buoy', 'buoy'],
    place: { onGround: ['boat', 'buoy', 'boat', 'boat', 'buoy'] },
    pacer: 'boat'
  },
  woods: {
    name: 'Walk through the woods',
    shape: 'classic',
    background: '#16261c',
    sky: ['#16261c', '#24382a'],
    lane: '#6b573f',
    edge: '#3a2e20',
    hole: '#1d150d',
    puff: '#e8f2a0',
    pegs: ['#d9822b', '#7fb069', '#e6d5a8'],
    pegNames: ['Fox', 'Fern', 'Birch'],
    centrePictures: ['oak', 'mushroom', 'pine'],
    place: { onGround: ['oak', 'pine', 'mushroom', 'bush', 'rock', 'pine'] },
    pacer: 'bear'
  },
  bar: {
    name: '80s bar',
    shape: 'loop',
    background: '#140a24',
    sky: ['#1f1236', '#0e0818'],
    lane: '#2f1c4a',
    edge: '#ff3fa4',
    hole: '#07040f',
    puff: '#00e5ff',
    pegs: ['#ff3fa4', '#27d3f5', '#f7e733'],
    pegNames: ['Pink neon', 'Blue neon', 'Yellow neon'],
    centrePictures: ['jukebox', 'pooltable', 'stool'],
    place: {
      ground: 0.76,
      oneOfAKind: ['stool'],
      onGround: ['stool', 'mug', 'eight', 'stool'],
      inSky: ['dartboard', 'barsign', 'neon', 'dartboard']
    },
    pacer: 'eight'
  },
  arena: {
    name: 'Rock arena',
    shape: 'loop',
    background: '#1a0b3e',
    sky: ['#1b0b4a', '#8a1fa0'],
    lane: '#1d1d28',
    edge: '#f5e642',
    hole: '#05050a',
    puff: '#f5e642',
    pegs: ['#b517ff', '#ff2e63', '#08d9d6'],
    pegNames: ['Purple', 'Magenta', 'Cyan'],
    centrePictures: ['guitar', 'stack', 'stack'],
    place: { onGround: ['guitar', 'stack', 'bolt', 'vinyl', 'boombox', 'amp'] },
    pacer: 'jukebox'
  },
  casino: {
    name: 'Casino night',
    shape: 'loop',
    background: '#0a3520',
    sky: ['#11502f', '#0a3520'],
    lane: '#5a0f1a',
    edge: '#f2c14e',
    hole: '#1a0508',
    puff: '#f2c14e',
    pegs: ['#d7263d', '#f5f5f5', '#e2b04a'],
    pegNames: ['Red chip', 'Ivory chip', 'Gold chip'],
    centrePictures: ['roulette', 'chips', 'slot'],
    place: { onGround: ['chips', 'die', 'cards', 'slot', 'roulette', 'glass'] },
    pacer: 'joker'
  },
  beach: {
    name: 'Beach day',
    shape: 'loop',
    background: '#bfe6f5',
    sky: ['#6cc3f0', '#d6f1fb'],
    lane: '#1f8fb0',
    edge: '#ffffff',
    hole: '#0d4468',
    puff: '#ffe07a',
    pegs: ['#ff6b6b', '#1fa3b8', '#ffd23f'],
    pegNames: ['Coral', 'Sea', 'Sun'],
    centrePictures: ['umbrella', 'castle', 'ball'],
    place: {
      ground: 0.66,
      groundOnLoop: 0.5,
      oneOfAKind: ['umbrella', 'castle'],
      onGround: ['ball', 'towel', 'palm', 'umbrella', 'castle'],
      inSky: ['cloud', 'cloud']
    },
    pacer: 'ball'
  },
  lake: {
    name: 'Lake day',
    shape: 'loop',
    background: '#1f7fb5',
    sky: ['#49b0dc', '#1f7fb5'],
    lane: '#b98f5c',
    edge: '#6b4f2c',
    hole: '#33230f',
    puff: '#ffffff',
    pegs: ['#e4572e', '#17a398', '#f3c623'],
    pegNames: ['Boat', 'Teal', 'Sun'],
    centrePictures: ['speedboat', 'tube', 'pontoon'],
    place: { onGround: ['speedboat', 'tube', 'pontoon', 'buoy', 'boat', 'dock'] },
    pacer: 'speedboat'
  },
  arcade: {
    name: 'Arcade',
    shape: 'classic',
    background: '#0a0a1e',
    sky: ['#120a2e', '#0a0a1e'],
    lane: '#16162c',
    edge: '#19e3b1',
    hole: '#ff8ad8',
    puff: '#ffd84a',
    pegs: ['#ffe600', '#ff4fd8', '#35e0ff'],
    pegNames: ['Yellow', 'Pink', 'Cyan'],
    centrePictures: ['cabinet', 'joystick', 'coin'],
    place: { onGround: ['cabinet', 'coin', 'joystick', 'heart', 'gobbler', 'coin'] },
    pacer: 'gobbler',
    monsterPegs: 1
  },
  thanks: {
    name: 'Thanksgiving',
    holiday: 1,
    shape: 'loop',
    background: '#f8dfa6',
    sky: ['#9fd3ee', '#fbe6b0'],
    lane: '#a8431e',
    edge: '#fbe9c0',
    hole: '#2a1208',
    puff: '#f5a623',
    pegs: ['#d2691e', '#8d2f23', '#e8b84a'],
    pegNames: ['Pumpkin', 'Cranberry', 'Corn'],
    centrePictures: ['turkey', 'pumpkin', 'roundbale'],
    place: {
      ground: 0.74,
      groundOnLoop: 0.5,
      oneOfAKind: ['turkey', 'scarecrow'],
      onGround: ['atree', 'pumpkin', 'roundbale', 'cornstalk', 'atree', 'pumpkin'],
      inSky: ['cloud']
    },
    pacer: 'turkey'
  },
  xmas: {
    name: 'Christmas',
    holiday: 1,
    shape: 'loop',
    background: '#10284f',
    sky: ['#10284f', '#2a4f85'],
    lane: '#b3202a',
    edge: '#ffffff',
    hole: '#3d0a0e',
    puff: '#ffffff',
    pegs: ['#c1121f', '#1b7f4b', '#f1d27a'],
    pegNames: ['Red', 'Green', 'Gold'],
    centrePictures: ['xtree', 'gift', 'snowman'],
    place: {
      ground: 0.78,
      groundOnLoop: 0.54,
      middle: 'xtree',
      oneOfAKind: ['house', 'snowman'],
      onGround: ['gift', 'cane', 'pine', 'gift', 'cane'],
      inSky: ['moon']
    },
    pacer: 'reindeer'
  },
  easter: {
    name: 'Easter',
    holiday: 1,
    shape: 'loop',
    background: '#cfeaf5',
    sky: ['#bfe6f5', '#eaf7d2'],
    lane: '#f4b6c8',
    edge: '#c97a95',
    hole: '#7a3550',
    puff: '#ffffff',
    pegs: ['#f48fb1', '#7ec8e3', '#fff176'],
    pegNames: ['Pink', 'Sky', 'Yellow'],
    centrePictures: ['basket', 'egg', 'tulip'],
    place: {
      ground: 0.72,
      groundOnLoop: 0.52,
      oneOfAKind: ['basket'],
      onGround: ['egg', 'tulip', 'bush', 'tulip', 'egg'],
      inSky: ['cloud', 'cloud']
    },
    pacer: 'rabbit'
  },
  july: {
    name: 'July 4th',
    holiday: 1,
    shape: 'loop',
    background: '#0a1030',
    sky: ['#070b26', '#1d2a6b'],
    lane: '#f3f4f6',
    edge: '#d22c22',
    hole: '#1d3f8f',
    puff: '#f5c542',
    pegs: ['#d62839', '#f4f4f4', '#2a6fdb'],
    pegNames: ['Red', 'White', 'Blue'],
    centrePictures: ['burst', 'usflag', 'usflag'],
    place: {
      ground: 0.8,
      groundOnLoop: 0.62,
      oneOfAKind: ['usflag', 'usflag'],
      onGround: ['pine', 'bush', 'pine', 'bush']
    },
    pacer: 'cracker'
  }
};
