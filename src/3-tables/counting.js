// The buttons on the count pad, one row each. points: what one tap adds. choices: what can follow, one key each. over and
// under are the small words above and below the big ones, so that a key says what it is and not what it scores. name: what
// it is called in the sum. A double run already holds its pair, so its points include it.
const COUNT_BUTTONS = {
  fifteen: { button: '15', name: '15', points: 2 },
  pair: {
    button: 'Pair',
    question: 'What matches?',
    choices: {
      1: { big: '1', under: 'pair', name: 'Pair', points: 2 },
      2: { big: '2', under: 'pairs', name: '2 pairs', points: 4 },
      3: { big: '3', under: 'alike', name: '3 alike', points: 6 },
      4: { big: '4', under: 'alike', name: '4 alike', points: 12 },
      5: { big: '3 + 2', under: '3 alike and a pair', name: '3 alike and a pair', points: 8 }
    }
  },
  run: {
    button: 'Run',
    question: 'Which run? Doubles include their pairs',
    choices: {
      3: { over: 'run of', big: '3', name: 'Run of 3', points: 3 },
      4: { over: 'run of', big: '4', name: 'Run of 4', points: 4 },
      5: { over: 'run of', big: '5', name: 'Run of 5', points: 5 },
      d3: { over: 'double', big: 'run of 3', under: 'like 3 4 5 5', name: 'Double run of 3', points: 8 },
      d4: { over: 'double', big: 'run of 4', under: 'like 3 4 5 6 6', name: 'Double run of 4', points: 10 },
      t3: { over: 'triple', big: 'run of 3', under: 'like 3 4 5 5 5', name: 'Triple run of 3', points: 15 },
      q3: {
        over: 'double double',
        big: 'run of 3',
        under: 'like 3 4 4 5 5',
        name: 'Double double run',
        points: 16
      }
    }
  },
  flush: {
    button: 'Flush',
    question: 'How many of one suit?',
    choices: {
      4: { over: 'flush of', big: '4', name: 'Flush of 4', points: 4 },
      5: { over: 'flush of', big: '5', name: 'Flush of 5', points: 5 }
    }
  },
  jack: { button: 'Jack', name: 'Jack', points: 1 }
};

// What a wrong muggins call costs. A number: that many points, when the count was right after all. name: the caller first
// says how many points were missed. Right, and they take them. Wrong, and they lose as many. The first of these that is
// not free is the default
const MUGGINS_COSTS = { 0: 'Nothing', 1: '1', 2: '2', 3: '3', name: 'Name the points' };
const MUGGINS_COST = '2';

// The five parts of a hand, in order, by the names the table uses. crib is said twice: filling it, and counting it
const PHASES = {
  crib: 'Fill the crib',
  cut: 'Cut the starter',
  play: 'Count cards to 31',
  hands: 'Count the hands',
  last: 'Count the crib'
};

// the order of the cards when they are counted. The first is the default
const CARD_ORDERS = { last: 'Starter last', low: 'Low to high', high: 'High to low' };
