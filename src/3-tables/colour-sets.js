// The sets of peg colours in the Menu. One row is one set: its name, a colour for each of three sides, and what each
// colour is called (teams are named by their colour). The first row is the default for an unknown set.
// None of them is yellow or gold: on the card table amber always means "this is what to do next".
// shapes: each side also gets a shape (circle, square, triangle), so the pegs stay apart for red-green colour blindness.
const COLOUR_SETS = {
  classic: {
    name: 'Classic',
    colours: ['#d22c22', '#1d5fc2', '#f0f0f0'],
    colourNames: ['Red', 'Blue', 'White']
  },
  forest: {
    name: 'Forest greens',
    colours: ['#1f6b45', '#9bc53d', '#e3ecd0'],
    colourNames: ['Pine', 'Lime', 'Sage']
  },
  flame: {
    name: 'Flame',
    colours: ['#c81e1e', '#f47a20', '#e9e2dc'],
    colourNames: ['Red', 'Orange', 'Ash']
  },
  racing: {
    name: 'Racing',
    colours: ['#d22c22', '#12824a', '#cfd4dc'],
    colourNames: ['Red', 'Green', 'Silver']
  },
  safe: {
    name: 'Color-blind friendly',
    colours: ['#0072b2', '#d987b5', '#f0f0f0'],
    colourNames: ['Blue', 'Pink', 'White'],
    shapes: 1
  }
};

// The colours "Pick your own" offers.
const OWN_COLOURS = [
  { name: 'Red', colour: '#d22c22' },
  { name: 'Orange', colour: '#e8730c' },
  { name: 'Lemon', colour: '#f6ef9a' },
  { name: 'Green', colour: '#1f8a4c' },
  { name: 'Teal', colour: '#0f8b8d' },
  { name: 'Blue', colour: '#1d5fc2' },
  { name: 'Purple', colour: '#7a3fc0' },
  { name: 'Pink', colour: '#e0569b' },
  { name: 'White', colour: '#f0f0f0' }
];

// In a chart each side also has its own line: solid, long dashes, short dashes.
const SIDE_DASHES = ['', '9 4', '2 4'];
