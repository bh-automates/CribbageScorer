// Who is playing: names, sides and teams.
// A seat is a player, 0 to 3, going left around the table. A side is a track on the board: with four players seats 0
// and 2 share side 0 and seats 1 and 3 share side 1. Otherwise each seat is its own side.

// "Ann" gives "Ann’s", "James" gives "James’"
const possessive = word => word + (/s$/i.test(word) ? '’' : '’s');

// a seat's name, or "Player 2" when it was left empty
const playerName = seat => String(S.names[seat]).trim() || 'Player ' + (seat + 1);
const possessiveName = seat => possessive(playerName(seat));

const sideCount = () => (S.n === 3 ? 3 : 2);
const sideNumbers = () => [...Array(sideCount()).keys()];
const sideOf = seat => (S.n === 4 ? seat % 2 : seat);

// a side in full: "Ann & Cy" for a team
const sideName = side => (S.n === 4 ? `${playerName(side)} & ${playerName(side + 2)}` : playerName(side));

// a side in short: a team goes by the name of its colour
const shortName = side => (S.n === 4 ? sideColourNames()[side] : playerName(side));

// the letter on a peg: R or B for the two teams, the number of an unnamed player, otherwise the name's first letter
const pegLetter = side =>
  S.n === 4
    ? 'RB'[side]
    : /^Player \d$/.test(playerName(side))
      ? playerName(side).slice(-1)
      : Array.from(playerName(side))[0].toUpperCase();
