// The chips of the quick set-up bar, in the order they stand. Each is one of the choices of how the screen is laid out,
// which the Menu offers too: both read it with layoutChoice() and change it with chooseLayout(), so they cannot come apart.
//
//   id        which choice: the seating, the board's shape, or where the play area sits
//   name      the small word on the chip
//   choices   [what is saved, what the chip says], in the order a tap goes through them
const QUICK_CHIPS = [
  {
    id: 'seat',
    name: 'Seating',
    choices: [
      ['table', 'Around'],
      ['side', 'Side by side']
    ]
  },
  {
    id: 'shape',
    name: 'Board',
    choices: [
      ['loop', 'Loop'],
      ['classic', 'Classic'],
      ['hill', 'Hill']
    ]
  },
  {
    id: 'area',
    name: 'Play area',
    choices: [
      ['in', 'In the loop'],
      ['side', 'Beside']
    ]
  }
];
// The bar is as wide as the board, but never narrower than QUICK_NARROWEST. From QUICK_ONE_ROW on, everything is in one
// row. Under QUICK_SLIM the cross moves down beside Restart, so the three chips have the whole first row
const QUICK_NARROWEST = 250;
const QUICK_SLIM = 300;
const QUICK_ONE_ROW = 540;
