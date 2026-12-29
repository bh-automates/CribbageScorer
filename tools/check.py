#!/usr/bin/env python3
"""Checks that the cribbage scorer still works, in a real browser, with made-up games.

    python3 tools/check.py              every check (about 2 minutes)
    python3 tools/check.py undo cards   only the groups named

Needs Playwright once:  pip install playwright  &&  python3 -m playwright install chromium
GitHub runs this by itself after every push (.github/workflows/check.yml).

Nothing outside this computer is contacted. The page's one outside request (Google's font) is refused here,
so every check also shows the app works without it. Each check taps the page the way a person does, then
reads what is on the screen and what the app saved on the device.

The groups, and what each one checks:
  opens    the page opens for 2, 3 and 4 players, on three screen sizes, with nothing off the screen
  buttons  the score buttons and the 6+ pad move the right peg
  counter  the hand counter on known hands, including a 29 and a zero
  undo     Undo asks first, and puts back exactly what was there
  game     a whole scripted game to 121, for 2, 3 and 4 players, and the scorecard reads properly
  reopen   a game that is closed and reopened carries on where it was
  saves    a game saved by an older version still works, and damaged saved data never leaves a blank page
  boards   every theme on every board draws, and score N lands on hole N
  cards    digital cards: a deal is 52 different cards; pegging scores fifteens, pairs, runs, 31, go and
           last card; in "you count, app checks" the claim shows before the app's count
  files    the published page matches src/, stays small, asks only the listed services, and the files it names exist

tools/prove.py breaks a copy of the app in one place at a time and shows that the right check fails.
"""
import contextlib
import gzip, json, os, re, socket, subprocess, sys, time
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('CHECK_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # CHECK_ROOT: check another copy of the repo
KEY = 'cribbage-board-v1'                  # where the app keeps its data on a device
MAX_GZIP_KB = 90                           # the page was 68 KB over the wire in December 2026
GOAL = 121

# Every service the page may ask. Today that is only Google's font. A new one belongs here and in the README.
ALLOWED = {'fonts.googleapis.com', 'fonts.gstatic.com'}

SIZES = {'a phone held upright': (390, 844), 'a phone held sideways': (844, 390), 'a desktop': (1280, 800)}
NAMES = ['Ann', 'Bob', 'Cy', 'Dee']        # made-up players. Each starts with a different letter, which is what a peg shows


def game(n=2, **more):
    """What the app saves for a new game with `n` players, the way the current version writes it."""
    return {'n': n, 'v': 5, 'pal': 'theme', 'theme': 'game', 'shape': 'loop', 'scene': True, 'cself': True, 'bg': '#14171d',
            'names': list(NAMES), 'games': [], 'log': [], 'first': 0, **more}


def side(seat, n):
    """With 4 players, seats 0 and 2 share one track and seats 1 and 3 the other. Otherwise each seat has its own."""
    return seat % 2 if n == 4 else seat


# ---- cards, for the digital mode. A card is 0 to 51: 13 spades, 13 hearts, 13 clubs, 13 diamonds, ace low ----
RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']


def card(text):
    """'7H' -> the app's number for the seven of hearts."""
    return 'SHCD'.index(text[-1]) * 13 + RANKS.index(text[:-1])


def cards(text):
    return [card(t) for t in text.split()]


def stacked(first, last):
    """A whole deck with `first` on top and `last` at the bottom, and every other card in between."""
    rest = [c for c in range(52) if c not in first and c not in last]
    return first + rest + last


def shuffle_for(deck):
    """The 52 random numbers that make the app's own shuffle end with exactly this deck.
    The app swaps card i with card (number % (i + 1)), from the last card down to the second."""
    d, numbers = list(range(52)), [0] * 52
    for i in range(51, 0, -1):
        j = d.index(deck[i])
        numbers[i] = j
        d[i], d[j] = d[j], d[i]
    assert d == deck
    return numbers


# Runs in the page before the app starts: the next shuffles come out as the decks given, later ones are random again.
# How many have been used is remembered across a reload, so a reopened game does not get the first deck twice.
RIG = """(()=>{const queue=%s.slice(+sessionStorage.dealt||0),real=crypto.getRandomValues.bind(crypto);
crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===52&&queue.length){a.set(queue.shift());sessionStorage.dealt=(+sessionStorage.dealt||0)+1;return a}return real(a)}})()"""

# Runs in the page: where the pegs are. For each track: [hole of the front peg, hole of the back peg], worked out from
# the drawing itself (the holes' own path and each peg's own position), not from the app's numbers. 121 is the finish.
BOARD = """(()=>{const svg=document.getElementById('svg');if(!svg)return null;
const tracks=[0,1,2].filter(p=>document.getElementById('l'+p));
const holes=[...document.getElementById('holes').getAttribute('d').matchAll(/M(-?[\\d.]+) (-?[\\d.]+)a(-?[\\d.]+)/g)].map(m=>[+m[1]+ +m[3],+m[2]]);
const pegs=tracks.map((p,t)=>{const mine=holes.slice(t*122,t*122+122),line=document.getElementById('l'+p),end=line.getPointAtLength(line.getTotalLength());
 const at=i=>{const m=/translate\\((-?[\\d.e-]+)[ ,]+(-?[\\d.e-]+)\\)/.exec(document.getElementById('g'+p+i).getAttribute('transform')||'');if(!m)return 'not drawn';
  const x=+m[1],y=+m[2];let best=-1,near=1e9;mine.forEach((h,k)=>{const q=Math.hypot(h[0]-x,h[1]-y);if(q<near){near=q;best=k}});
  return near<1.5?best-1:Math.hypot(end.x-x,end.y-y)<1.5?121:'off a hole, '+near.toFixed(1)+' from hole '+(best-1)};
 const front=document.getElementById('g'+p+'0').classList.contains('bk')?1:0;return [at(front),at(1-front)]});
return {tracks:tracks.length,holes:holes.length,pegs,broken:(svg.outerHTML.match(/NaN|undefined/)||[''])[0]}})()"""

# Runs in the page: everything a person can tap or read that is partly off the screen, and whether the page scrolls.
OFF_SCREEN = """(()=>{const W=innerWidth,H=innerHeight,out=[];
for(const e of document.querySelectorAll('button,#svg,.pl,.seat,#guide,#cgMid,h1,h2,h3')){if(e.closest('dialog:not([open])'))continue;
 const r=e.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(e).visibility==='hidden')continue;
 if(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)out.push((e.id||e.className||e.tagName)+' at '+[r.left,r.top,r.right,r.bottom].map(Math.round))}
const d=document.documentElement;if(d.scrollWidth>W+1||d.scrollHeight>H+1)out.push('the page scrolls: '+d.scrollWidth+' by '+d.scrollHeight);return out})()"""

# Known hands for the hand counter: four cards, the starter, hand or crib, the points, and why.
HANDS = [
    ('5H 5C 5D JS', '5S', 'hand', 29, 'the best hand there is: eight fifteens 16, four 5s 12, the Jack matches the starter 1'),
    ('2S 4H 6C 8D', 'QS', 'hand', 0, 'all even cards: no fifteen, no pair, no run'),
    ('5S 5H 5C 5D', 'KS', 'hand', 28, 'eight fifteens 16, four 5s 12'),
    ('7S 7H 8C 8D', '9S', 'hand', 24, 'four fifteens 8, two pairs 4, the run 7 8 9 four times 12'),
    ('3S 3H 4C 4D', '5S', 'hand', 20, 'two fifteens 4, two pairs 4, the run 3 4 5 four times 12'),
    ('2S 7H 8C 9D', 'KS', 'hand', 5, 'from the rules page: 7 + 8 is 15 for 2, the run 7 8 9 is 3'),
    ('3S 5H 10C KD', '5S', 'hand', 10, 'from the rules page: four fifteens 8, a pair of 5s 2'),
    ('4S 5H 6C 6D', 'JS', 'hand', 14, 'from the rules page: three fifteens 6, a pair 2, the run 4 5 6 twice 6'),
    ('AS 2H 3C 4D', '5S', 'hand', 7, 'all five cards make 15 for 2, and a run of five'),
    ('AH 3H 7H 9H', 'KS', 'hand', 4, 'four hearts in the hand are a flush, the starter is a spade'),
    ('AH 3H 7H 9H', 'KS', 'crib', 0, 'the same cards in the crib: a flush there needs all five'),
    ('AH 3H 7H 9H', 'KH', 'crib', 5, 'five hearts are a flush in the crib too'),
    ('2S 4H 6C JD', 'QD', 'hand', 1, 'only the Jack matching the starter'),
    ('2S 4H 6C JD', 'QS', 'hand', 0, 'the same hand with a spade starter: the Jack does not match'),
]

# Whole games for the real-cards scorer. Each hand: points for a Jack starter, points during play as (seat, points),
# each hand's count by seat, and the crib. The first dealer is seat 0 and the deal passes to the left.
GAMES = {
    2: {'hands': [
        {'play': [(1, 2), (0, 1)], 'count': {1: 8, 0: 12}, 'crib': 4},
        {'cut': 2, 'play': [(0, 2), (1, 3), (0, 1)], 'count': {0: 16, 1: 6}, 'crib': 2},
        {'play': [(1, 1)], 'count': {1: 24, 0: 0}, 'crib': 6},
        {'play': [(0, 6), (1, 2)], 'count': {0: 29, 1: 10}, 'crib': 0},
        {'cut': 2, 'play': [(1, 12), (0, 2)], 'count': {1: 14, 0: 8}, 'crib': 5},
        {'play': [(0, 1), (1, 1)], 'count': {0: 12, 1: 20}, 'crib': 7},
        {'play': [(1, 2), (0, 3)], 'count': {1: 10, 0: 9}, 'crib': 3}],       # Bob is on 116 and counts 10: he stops at 121 before Ann counts
        'after': [[17, 10], [36, 23], [42, 48], [77, 60], [94, 86], [107, 114], [110, 121]],
        'title': 'Bob wins!', 'says': '121 to 110', 'kept': {'w': 1, 'n': 2, 's': 110}},
    3: {'hands': [
        {'play': [(1, 2), (2, 3), (0, 1)], 'count': {1: 12, 2: 8, 0: 16}, 'crib': 6},
        {'cut': 2, 'play': [(2, 4)], 'count': {2: 20, 0: 24, 1: 7}, 'crib': 9},
        {'play': [(0, 2), (1, 1)], 'count': {0: 28, 1: 17, 2: 12}, 'crib': 5},
        {'play': [(1, 3)], 'count': {1: 10, 2: 21, 0: 29}, 'crib': 12},
        {'play': [(0, 2), (2, 1), (0, 1)], 'count': {}, 'crib': 0}],          # Ann is on 118 and pegs out during play
        'after': [[23, 14, 11], [47, 32, 35], [77, 50, 52], [118, 63, 73], [121, 63, 74]],
        'title': 'Ann wins!', 'says': 'Bob 63, a skunk. Cy 74, a skunk', 'kept': {'w': 0, 'n': 3, 's': [63, 74]}},
    4: {'hands': [
        {'play': [(1, 2), (2, 1)], 'count': {1: 8, 2: 6, 3: 12, 0: 10}, 'crib': 4},
        {'cut': 2, 'play': [(0, 3)], 'count': {2: 14, 3: 9, 0: 20, 1: 16}, 'crib': 8},
        {'play': [(3, 5), (0, 2)], 'count': {3: 24, 0: 12, 1: 18, 2: 7}, 'crib': 3},
        {'play': [(0, 4)], 'count': {0: 16, 1: 15, 2: 11, 3: 6}, 'crib': 0}],  # the second team is on 119 and its dealer counts 6
        'after': [[21, 22], [58, 57], [82, 104], [113, 121]],
        'title': 'team wins!', 'says': '121 to 113', 'kept': {'w': 1, 'n': 4, 's': 113}},
}


class Checks:
    def __init__(self, browser, base):
        self.browser, self.base, self.failed, self.n, self.hosts = browser, base, [], 0, set()

    def net(self, route):
        """The page's own files come from this computer. Anything else is noted and refused."""
        u = route.request.url
        if u.startswith(self.base.rsplit('/', 1)[0]):
            return route.continue_()
        self.hosts.add(urlparse(u).hostname)
        return route.abort()

    def page(self, saved=None, size=(390, 844), still=True, decks=None):
        """A fresh browser. `saved` is what is already on the device (default: nothing, a first visit).
        `still` asks for no animation, so pegs land at once. `decks` are the next deals of the digital cards."""
        ctx = self.browser.new_context(viewport={'width': size[0], 'height': size[1]}, reduced_motion='reduce' if still else 'no-preference',
                                       service_workers='block')
        pg = ctx.new_page()
        pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)[:160]))
        pg.route('**/*', self.net)
        pg.set_default_timeout(4000)
        if saved is not None:
            text = saved if isinstance(saved, str) else json.dumps(saved)
            pg.add_init_script(f"if(!sessionStorage.seeded){{sessionStorage.seeded=1;localStorage.setItem({json.dumps(KEY)},{json.dumps(text)})}}")
        if decks:
            pg.add_init_script(RIG % json.dumps([shuffle_for(d) for d in decks]))
        pg.goto(self.base)
        pg.wait_for_timeout(350)
        return pg

    def ok(self, name, good, detail=''):
        self.n += 1
        print(('  ok   ' if good else '  FAIL ') + name + ('' if good else f'\n         {str(detail)[:600]}'))
        if not good:
            self.failed.append(name)

    @contextlib.contextmanager
    def part(self, name):
        """One group of taps. If the page is so broken that the taps cannot even be made, that is a failure of this
        group, not a crash of the checks."""
        try:
            yield
        except Exception as e:
            self.ok(name, False, 'the taps could not be made: ' + str(e).splitlines()[0][:200])

    # ---- reading the page ----
    @staticmethod
    def kept(pg):
        """What the app has saved on the device, as text and as data."""
        text = pg.evaluate(f"localStorage.getItem('{KEY}')")
        return text, json.loads(text or 'null')

    @staticmethod
    def screen(pg):
        """The words on the screen: the top line, the guide, each player's panel or seat, and the middle of the card table."""
        return pg.evaluate("[...document.querySelectorAll('#hd,#guide,#pls,#tbl,#cgMid')].map(e=>e.innerText).join(' | ')")

    @staticmethod
    def shown(pg, n):
        """The score beside each name."""
        return [int(pg.inner_text(f'#o{p}')) for p in range(3 if n == 3 else 2)]

    @staticmethod
    def points(pg, to, n, players=2):
        """Tap `n` points for the side `to`: a quick button when there is one, otherwise the pad's 10 keys."""
        if n <= (3 if players == 3 else 5):
            return pg.click(f'#pl{to} [data-n="{n}"]')
        pg.click(f'#pl{to} [data-more]')
        for digit in str(n):
            pg.click(f'#keys10 [data-d="{digit}"]')
        pg.click('#keys10 [data-d="ok"]')

    # ---- opens ----
    def opens(self):
        """Every number of players, every screen size, every way of sitting: the page draws, and nothing is off the screen."""
        want = {2: (2, 2), 3: (3, 3), 4: (2, 2)}        # players: (score panels, tracks). Four play as two teams
        started = [{'s': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 0, 'n': 12}, {'p': 1, 'n': 7}]
        ways = {'side by side': {}, 'around the table': {'rside': False}, 'digital cards': {'cards': True}}
        for n in (2, 3, 4):
            wrong, off = [], []
            with self.part(f'the page opens for {n} players'):
                for where, size in SIZES.items():
                    for way, more in ways.items():
                        pg = self.page(game(n, log=list(started), **more), size)
                        b = pg.evaluate(BOARD)
                        seats = pg.evaluate("document.querySelectorAll('#tbl .seat').length")
                        panels = pg.evaluate("document.querySelectorAll('#pls .pl').length")
                        seats_due = 0 if way == 'side by side' else n
                        if pg.errors or not b or b['tracks'] != want[n][1] or b['holes'] != 122 * want[n][1] or b['broken'] or panels != want[n][0] or seats != seats_due:
                            wrong.append(f"{where}, {way}: errors {pg.errors[:1]}, board {b and (b['tracks'], b['holes'], b['broken'])}, panels {panels}, seats {seats}")
                        gone = pg.evaluate(OFF_SCREEN)
                        if gone:
                            off.append(f'{where}, {way}: {gone[:3]}')
                        pg.context.close()
                self.ok(f'the page opens for {n} players', not wrong, wrong)
                self.ok(f'nothing is off the screen for {n} players', not off, off)
        with self.part('a first visit opens, and changing the number of players in the Menu redraws everything'):
            pg = self.page()
            first = pg.evaluate(BOARD)
            seen = []
            pg.click('#open')
            for n in (3, 4, 2):
                pg.click(f'#seg [data-c="{n}"]')
                seen.append((n, pg.evaluate("document.querySelectorAll('#pls .pl').length"), pg.evaluate(BOARD)['tracks'], pg.evaluate("document.querySelectorAll('#names input').length"),
                             pg.evaluate("document.querySelectorAll('#pick button').length")))
            good = first and first['tracks'] == 2 and pg.inner_text('#handN') == 'New game' and seen == [(3, 3, 3, 3, 3), (4, 2, 2, 4, 4), (2, 2, 2, 2, 2)] and not pg.errors
            self.ok('a first visit opens, and changing the number of players in the Menu redraws everything', good, f'{seen} errors {pg.errors}')
            pg.context.close()

    # ---- buttons ----
    def buttons(self):
        """A tap on a score button, the 10 keys or the list of numbers moves that side's peg, and nobody else's."""
        for n in (2, 3, 4):
            k = 3 if n == 3 else 2
            with self.part(f'{n} players: the score buttons move the right peg'):
                pg = self.page(game(n, guide=False, log=[{'s': 1}]))
                at, went, quick = [[0, -1] for _ in range(k)], [], (1, 2, 3) if n == 3 else (1, 2, 3, 4, 5)
                order = [(p, q) for q in quick for p in range(k)]
                for p, q in order:
                    pg.click(f'#pl{p} [data-n="{q}"]')
                    at[p] = [at[p][0] + q, at[p][0]]           # the back peg jumps over the front one
                    b = pg.evaluate(BOARD)
                    if b['pegs'] != at or self.shown(pg, n) != [x[0] for x in at]:
                        went.append(f"+{q} for side {p}: pegs {b['pegs']}, scores {self.shown(pg, n)}, expected {at}")
                self.ok(f'{n} players: the score buttons move the right peg', not went and not pg.errors, f'{went[:3]} errors {pg.errors}')

                # the pad: its label, the 10 keys, the list of every number
                label = pg.inner_text('#pl0 [data-more]').strip()
                pg.click(f'#pl{k - 1} [data-more]')
                for digit in '12':
                    pg.click(f'#keys10 [data-d="{digit}"]')
                says = pg.inner_text('#typed')
                pg.click('#keys10 [data-d="ok"]')
                at[k - 1] = [at[k - 1][0] + 12, at[k - 1][0]]
                keyed = pg.evaluate(BOARD)['pegs'] == at
                pg.click('#pl0 [data-more]')
                pg.click('#faces [data-f="all"]')
                lowest = pg.evaluate("document.querySelector('#grid button').dataset.n")
                pg.click('#grid [data-n="17"]')
                at[0] = [at[0][0] + 17, at[0][0]]
                listed = pg.evaluate(BOARD)['pegs'] == at
                low = '4' if n == 3 else '6'
                self.ok(f'{n} players: the {low}+ pad adds the number keyed or picked to the right peg',
                        keyed and listed and label == low + '+' and lowest == low and f'makes {at[k - 1][0]}' in says and self.shown(pg, n) == [x[0] for x in at] and not pg.errors,
                        f"keyed {keyed}, listed {listed}, label {label!r}, list starts at {lowest}, pad said {says!r}, pegs {pg.evaluate(BOARD)['pegs']}, expected {at}, errors {pg.errors}")
                pg.context.close()
        with self.part('around the table, each seat has its own buttons and they score for that seat'):
            went = []
            for n in (2, 3, 4):
                pg = self.page(game(n, guide=False, rside=False, log=[{'s': 1}]))
                tot = [0] * (3 if n == 3 else 2)
                for seat in range(n):
                    pg.click(f'#seat{seat} [data-n="{seat % 3 + 1}"]')
                    tot[side(seat, n)] += seat % 3 + 1
                    front = [x[0] for x in pg.evaluate(BOARD)['pegs']]
                    on_seats = [int(pg.inner_text(f'#ss{s}')) for s in range(n)]
                    if front != tot or on_seats != [tot[side(s, n)] for s in range(n)] or pg.errors:
                        went.append(f'{n} players, seat {seat}: pegs {front}, seats show {on_seats}, expected {tot}, errors {pg.errors}')
                pg.context.close()
            self.ok('around the table, each seat has its own buttons and they score for that seat', not went, went[:3])
        with self.part('with the guide on, a button that cannot score in this step says why and adds nothing'):
            pg = self.page(game(2, log=[{'s': 1}]))            # step 1, Deal: nobody can score yet
            pg.click('#pl0 [data-n="2"]')
            why = pg.inner_text('#nudgeT')
            self.ok('with the guide on, a button that cannot score in this step says why and adds nothing',
                    self.shown(pg, 2) == [0, 0] and 'No points in this step' in why and not pg.errors, f'scores {self.shown(pg, 2)}, said {why!r}, errors {pg.errors}')
            pg.context.close()

    # ---- counter ----
    def counter(self):
        """The hand counter in the pad: tap four cards and the starter, and it adds the points up."""
        with self.part('the hand counter'):
            pg = self.page(game(2, guide=False, pad='cards', log=[{'s': 1}]))
            pg.click('#pl0 [data-more]')
            for hand, starter, kind, points, why in HANDS:
                pg.click(f'#kind [data-h="{kind}"]')
                for slot, c in [(4, starter)] + list(enumerate(hand.split())):     # the starter first: it is kept from the hand before
                    pg.click(f'#slots [data-slot="{slot}"]')
                    pg.click(f'#ranks [data-r="{RANKS.index(c[:-1]) + 1}"]')
                    pg.click(f'#suits [data-u="{"SHCD".index(c[-1])}"]')
                button, lines = pg.inner_text('#cadd').strip(), pg.inner_text('#why').replace('\n', '; ')
                good = button == (f'Add {points}' if points else 'Nothing to add') and pg.evaluate("document.getElementById('cadd').disabled") == (points == 0)
                self.ok(f'the hand counter finds {points} in {hand} with {starter} as a {kind}', good and not pg.errors, f'the button says {button!r}; the app found: {lines}; it should be {points}: {why}')
            # "Add": the 1-point hand goes to Ann, then the 29 to Bob
            seen = []
            for to, (hand, starter) in ((0, ('2S 4H 6C JD', 'QD')), (1, HANDS[0][:2])):
                if to:
                    pg.click(f'#pl{to} [data-more]')
                for slot, c in [(4, starter)] + list(enumerate(hand.split())):
                    pg.click(f'#slots [data-slot="{slot}"]')
                    pg.click(f'#ranks [data-r="{RANKS.index(c[:-1]) + 1}"]')
                    pg.click(f'#suits [data-u="{"SHCD".index(c[-1])}"]')
                pg.click('#cadd')
                seen.append(self.shown(pg, 2))
            one = seen[0]
            b = pg.evaluate(BOARD)
            self.ok('"Add" in the hand counter puts the points on that player', one == [1, 0] and self.shown(pg, 2) == [1, 29] and b['pegs'] == [[1, 0], [29, 0]] and not pg.errors,
                    f"scores {one} then {self.shown(pg, 2)}, pegs {b['pegs']}, errors {pg.errors}")
            pg.context.close()

    # ---- undo ----
    def undo(self):
        """Taking something back needs two taps: the first only asks. After the second, the game is exactly as it was."""
        with self.part('Undo asks first'):
            pg = self.page(game(2, log=[{'s': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 0, 'n': 4}, {'p': 1, 'n': 9}]))   # step 4, Play the cards
            pg.click('#pl1 [data-n="2"]')
            before, _ = self.kept(pg)
            pegs_before, text_before = pg.evaluate(BOARD)['pegs'], self.screen(pg)
            pg.click('#pl0 [data-n="3"]')
            after, _ = self.kept(pg)
            pg.click('#undo')
            asked = [pg.evaluate("document.getElementById('nudge').hidden"), pg.inner_text('#nudgeT'), pg.inner_text('#nudgeB')]
            still, _ = self.kept(pg)
            self.ok('one tap on Undo only asks, and changes nothing', asked == [False, 'Take back Ann +3?', 'Yes, undo'] and still == after and self.shown(pg, 2) == [7, 11] and not pg.errors,
                    f'the question: {asked}; scores {self.shown(pg, 2)} (should still be [7, 11]); saved changed: {still != after}; errors {pg.errors}')
            pg.click('#nudgeB')
            back, _ = self.kept(pg)
            self.ok('"Yes, undo" puts the game back exactly: the saved game, the pegs and the screen',
                    back == before and pg.evaluate(BOARD)['pegs'] == pegs_before and self.screen(pg) == text_before and not pg.errors,
                    f"saved the same: {back == before}; pegs {pg.evaluate(BOARD)['pegs']}, were {pegs_before}; screen the same: {self.screen(pg) == text_before}; errors {pg.errors}")
            # a step forward, then back with two taps on Undo itself
            pg.click('#next')
            moved = pg.inner_text('#stepT')
            pg.click('#undo')
            ask2 = pg.inner_text('#nudgeT')
            mid, _ = self.kept(pg)
            pg.click('#undo')
            back2, _ = self.kept(pg)
            self.ok('a step is taken back the same way: Back asks, a second tap goes back one step',
                    moved == 'Count Bob’s hand' and ask2 == 'Go back one step?' and mid != before and back2 == before and pg.inner_text('#stepT') == 'Play the cards' and not pg.errors,
                    f'moved to {moved!r}, asked {ask2!r}, saved back the same: {back2 == before}, now on {pg.inner_text("#stepT")!r}, errors {pg.errors}')
            # the question goes away by itself, and the next tap asks again
            pg.click('#pl0 [data-n="1"]')
            pg.click('#undo')
            pg.wait_for_timeout(5400)
            gone = pg.evaluate("document.getElementById('nudge').hidden")
            pg.click('#undo')
            self.ok('an Undo that is not confirmed lapses after 5 seconds, and the next tap asks again', gone and self.shown(pg, 2) == [5, 11] and pg.inner_text('#nudgeB') == 'Yes, undo',
                    f'question gone: {gone}, scores {self.shown(pg, 2)} (should still be [5, 11])')
            pg.context.close()
        with self.part('starting over, clearing the wins and changing the players in the middle of a game each take two taps'):
            done = {'w': 0, 'n': 2, 's': 80, 'first': 0, 'log': [{'s': 1}, {'p': 0, 'n': 121}]}
            pg = self.page(game(2, games=[done], log=[{'s': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 0, 'n': 4}]))
            pg.click('#open')
            once = []
            for button, word in (('#fresh', 'Tap to restart'), ('#wipe', 'Tap to clear'), ('#seg [data-c="3"]', '')):
                pg.click(button)
                _, s = self.kept(pg)
                once.append((button, len((s or {'log': [1] * 5})['log']), len((s or {'games': [1]})['games']), (s or {'n': 2})['n'], word in pg.inner_text(button)))
            warned = pg.inner_text('#segN')
            pg.click('#seg [data-c="3"]')
            _, s = self.kept(pg)
            self.ok('starting over, clearing the wins and changing the players in the middle of a game each take two taps',
                    all(x[1:] == (5, 1, 2, True) for x in once) and 'Tap 3 players again to confirm' in warned and s['n'] == 3 and s['log'] == [] and not pg.errors,
                    f"after one tap each (taps kept, wins kept, players): {once}; the warning: {warned!r}; after the second tap: {s['n']} players, {len(s['log'])} taps kept; errors {pg.errors}")
            pg.context.close()

    # ---- game ----
    def whole_game(self, n, still):
        """Play a scripted game from "who deals" to 121 with the guide on, checking every step, score and peg on the way."""
        g, k = GAMES[n], 3 if n == 3 else 2
        name = f'a whole game to 121 for {n} players' + ('' if still else ', with the animations running')
        with self.part(name):
            pg = self.page(game(n), still=still)
            pg.click('#pick [data-deal="0"]')
            tot, was, wrong, steps = [0] * k, [-1] * k, [], []
            won = lambda: pg.evaluate("document.getElementById('win').open")

            def add(seat, pts):
                to = side(seat, n)
                self.points(pg, to, pts, n)
                was[to], tot[to] = tot[to], min(GOAL, tot[to] + pts)
                if not still:                                  # the number counts up to its new value
                    with contextlib.suppress(Exception):
                        pg.wait_for_function(f"document.getElementById('o{to}').textContent=='{tot[to]}'", timeout=1500)
                if self.shown(pg, n) != tot:
                    wrong.append(f'hand {h + 1}: after +{pts} for {NAMES[seat]} the scores are {self.shown(pg, n)}, expected {tot}')

            def step(title):
                steps.append(pg.inner_text('#stepT'))
                if steps[-1] != title:
                    wrong.append(f'hand {h + 1}: the guide says {steps[-1]!r}, expected {title!r}')

            for h, hand in enumerate(g['hands']):
                dealer = h % n
                if pg.inner_text('#handN') != f'Hand {h + 1}' or NAMES[dealer] not in pg.inner_text('#crib'):
                    wrong.append(f"hand {h + 1}: the top says {pg.inner_text('#handN')!r} and {pg.inner_text('#crib')!r}, expected {NAMES[dealer]} to have the crib")
                step('Deal'); pg.click('#next')
                step('Fill the crib'); pg.click('#next')
                step('Turn the starter')
                if hand.get('cut'):
                    add(dealer, hand['cut'])
                pg.click('#next')
                step('Play the cards')
                for seat, pts in hand['play']:
                    add(seat, pts)
                if max(tot) >= GOAL:
                    break
                pg.click('#next')
                for i in range(1, n + 1):
                    seat = (dealer + i) % n
                    step(f'Count {NAMES[seat]}’s hand')
                    if hand['count'][seat]:
                        add(seat, hand['count'][seat])
                    if max(tot) >= GOAL:
                        break
                    pg.click('#next')
                if max(tot) >= GOAL:
                    break
                step('Count the crib')
                if hand['crib']:
                    add(dealer, hand['crib'])
                pg.click('#next')
                if not still:
                    pg.wait_for_timeout(1700)                 # let the pegs finish hopping
                b = pg.evaluate(BOARD)
                if tot != g['after'][h] or b['pegs'] != [[tot[p], was[p]] for p in range(k)]:
                    wrong.append(f"after hand {h + 1}: scores {tot}, the script says {g['after'][h]}; pegs {b['pegs']}, expected {[[tot[p], was[p]] for p in range(k)]}")
            with contextlib.suppress(Exception):
                pg.wait_for_function("document.getElementById('win').open", timeout=4000)
            b = pg.evaluate(BOARD)
            title, says = pg.inner_text('#winT'), pg.inner_text('#winP')
            race = pg.evaluate("(document.querySelector('#card svg.race')||{getAttribute:()=>''}).getAttribute('aria-label')")
            due = [', '.join(str(a[p]) for a in g['after']) for p in range(k)]
            self.ok(name, not wrong and won() and tot == g['after'][-1] and b['pegs'] == [[tot[p], was[p]] for p in range(k)] and not pg.errors,
                    f"{wrong[:3]}; the win sheet is open: {won()}; scores {tot}; pegs {b['pegs']}; errors {pg.errors}")
            self.ok(f'{n} players: the win sheet names the winner and the score, and the scorecard has every hand\'s running score',
                    g['title'] in title and g['says'] in says and all(d in race for d in due),
                    f'the sheet says {title!r} and {says!r}, expected {g["title"]!r} and {g["says"]!r}; the scorecard reads {race!r}, expected {due}')
            if still:
                pg.click('#again')
                _, s = self.kept(pg)
                last = (s['games'] or [{}])[-1]
                first = 1 - g['kept']['w'] if n == 2 else 0         # with two players the loser deals first next time
                self.ok(f'{n} players: "Play again" keeps the finished game and starts a new one',
                        {x: last.get(x) for x in ('w', 'n', 's')} == g['kept'] and s['log'] == [] and s['first'] == first and pg.inner_text('#handN') == 'New game'
                        and self.shown(pg, n) == [0] * k and '1 won' in pg.inner_text(f"#s{g['kept']['w']}") and not pg.errors,
                        f"kept {({x: last.get(x) for x in ('w', 'n', 's')})}, expected {g['kept']}; first dealer {s['first']}, expected {first}; top says {pg.inner_text('#handN')!r}; errors {pg.errors}")
            pg.context.close()

    def scorecard(self):
        """The scorecard's three parts sit one under the other, and the real-cards table keeps its row of buttons."""
        won = [{'s': 1}] + [e for h in ((29, 24), (29, 28), (29, 20), (29, 8)) for e in ({'p': 0, 'n': h[0]}, {'p': 1, 'n': h[1]}, {'h': 1})] + [{'p': 0, 'n': 5}]
        measure = """(()=>{const box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)},s=document.getElementById('byHand');
return {section:box(s),parts:[...s.children].map(e=>[e.tagName.toLowerCase()+(e.className?'.'+e.className:''),...box(e)]),sections:[...document.querySelectorAll('#card>section')].map(box)}})()"""
        with self.part('the scorecard reads properly'):
            wrong = []
            for where in ('a phone held upright', 'a desktop'):
                pg = self.page(game(2, log=won), SIZES[where])
                pg.click('#o0')
                pg.wait_for_timeout(150)
                m = pg.evaluate(measure)
                left, _, right, _ = m['section']
                parts = m['parts']
                stacked_up = all(b[2] >= a[4] - 1 for a, b in zip(parts, parts[1:]))                   # each part starts below the one before
                full = all(p[3] - p[1] >= 0.85 * (right - left) for p in parts if p[0].startswith(('div', 'dl')))   # the bars and the facts use the whole width
                apart = all(a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1] for i, a in enumerate(m['sections']) for b in m['sections'][i + 1:])
                if not (stacked_up and full and apart and len(parts) == 4) or pg.errors:
                    wrong.append(f"{where}: one under the other {stacked_up}, full width {full}, sections apart {apart}; Points by hand is {m['section']}, its parts {parts}; errors {pg.errors}")
                pg.context.close()
            self.ok('the scorecard reads properly: the race, Points by hand and its facts sit one under the other at full width', not wrong, wrong)
        with self.part('around the table, Undo, the rules and the next step sit in a row of full-size buttons'):
            pg = self.page(game(2, rside=False, log=[{'s': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 0, 'n': 12}]), SIZES['a desktop'])
            row = pg.evaluate("""(()=>{const r=document.querySelector('#cgMid .rtb');if(!r)return null;const b=[...r.children].map(e=>e.getBoundingClientRect());
return {flex:getComputedStyle(r).display,n:b.length,tall:b.every(x=>x.height>=44),inRow:b.every(x=>Math.abs(x.top-b[0].top)<2)}})()""")
            self.ok('around the table, Undo, the rules and the next step sit in a row of full-size buttons',
                    row == {'flex': 'flex', 'n': 3, 'tall': True, 'inRow': True} and not pg.errors, f'{row}, errors {pg.errors}')
            pg.context.close()

    def games(self):
        self.whole_game(2, True)
        self.whole_game(3, True)
        self.whole_game(4, False)
        self.scorecard()

    # ---- reopen ----
    def reopen(self):
        """Close the page in the middle of a hand and open it again: the same game, the same step, the same look."""
        with self.part('a reopened game carries on where it was'):
            pg = self.page()                                   # a first visit, so everything saved comes from taps
            pg.click('#open')
            pg.click('#seg [data-c="3"]')
            pg.fill('#n1', 'Zed')
            pg.click('[data-theme="camp"]')
            pg.click('#shapeSeg [data-shape="hill"]')
            pg.click('#menu .top [data-x]')
            pg.click('#pick [data-deal="1"]')
            for _ in range(3):
                pg.click('#next')
            pg.click('#pl2 [data-n="2"]')
            pg.click('#pl0 [data-n="3"]')
            pg.click('#pl2 [data-n="1"]')
            see = lambda: {'screen': self.screen(pg), 'pegs': pg.evaluate(BOARD)['pegs'], 'look': pg.inner_text('#themeS'), 'saved': self.kept(pg)[0],
                           'colours': pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg')+getComputedStyle(document.documentElement).getPropertyValue('--p0')")}
            was = see()
            pg.reload()
            pg.wait_for_timeout(350)
            now = see()
            same = [x for x in was if was[x] != now[x]]
            self.ok('a reopened game carries on where it was: scores, pegs, hand, step, dealer, names, theme and board',
                    not same and was['pegs'] == [[3, 0], [0, -1], [3, 2]] and 'Zed' in was['screen'] and 'Play the cards' in was['screen'] and was['look'] == 'Campfire, hill' and not pg.errors,
                    f"different after reopening: {same}; before: pegs {was['pegs']}, look {was['look']!r}; errors {pg.errors}")
            pg.click('#pl1 [data-n="3"]')
            pg.click('#next')
            self.ok('and it can be played on from there', self.shown(pg, 3) == [3, 3, 3] and pg.inner_text('#stepT') == 'Count Player 3’s hand' and not pg.errors,
                    f"scores {self.shown(pg, 3)}, step {pg.inner_text('#stepT')!r}, errors {pg.errors}")
            pg.context.close()

    # ---- saves ----
    def saves(self):
        """What is already on the device may come from an older version, or be damaged. The page has to cope with both."""
        banner = lambda pg: pg.inner_text('#alert').replace('\n', ' ').strip()
        drawn = lambda pg: (pg.evaluate(BOARD) or {}).get('tracks')
        # what the first version saved, 19 to 22 December 2026: no colour set, theme, board shape or scenery. The second is older still
        olds = {'the first version': {'n': 2, 'v': 5, 'bg': '#14171d', 'names': ['Ann', 'Bob', 'Player 3', 'Player 4'], 'games': [], 'log': [{'s': 1}, {'p': 0, 'n': 7}], 'first': 0},
                'the first version with the old green table': {'n': 2, 'bg': '#12503a', 'names': ['Ann', 'Bob'], 'games': [{'w': 0, 's': 80}], 'log': [], 'first': 1}}
        for which, old in olds.items():
            with self.part(f'a game saved by {which} opens and can change its number of players'):
                pg = self.page(old)
                said, look, first = banner(pg), None, self.shown(pg, 2)
                seen = []
                pg.click('#open')
                look = pg.inner_text('#themeS')
                for n in (3, 4, 2):
                    pg.click(f'#seg [data-c="{n}"]')
                    if old['log']:
                        pg.click(f'#seg [data-c="{n}"]')       # in the middle of a game it asks first
                    seen.append((n, pg.evaluate("document.querySelectorAll('#pls .pl').length"), drawn(pg), pg.evaluate("document.querySelectorAll('#names input').length")))
                    pg.click('#menu .top [data-x]')
                    pg.click('#open')                          # the Menu must open again
                _, s = self.kept(pg)
                self.ok(f'a game saved by {which} opens with its scores and its classic look, and can change its number of players',
                        seen == [(3, 3, 3, 3), (4, 2, 2, 4), (2, 2, 2, 2)] and first == ([7, 0] if old['log'] else [0, 0]) and look == 'Classic, classic board'
                        and s['pal'] == 'classic' and len(s['games']) == len(old['games']) and said == '' and pg.evaluate("document.getElementById('menu').open") and not pg.errors,
                        f"players, panels, tracks, name boxes: {seen}; scores at first {first}; look {look!r}; colour set saved as {s.get('pal')!r}; message {said!r}; errors {pg.errors}")
                pg.context.close()

        # damaged saves. Each: what is on the device, how many tracks the board must have, and the words the page must say (or none)
        play = [{'s': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 0, 'n': 12}, {'p': 1, 'n': 7}]
        done = {'w': 0, 'n': 2, 's': 88, 'first': 0}
        shapes = {
            'text that is not a saved game': ('{oops', 2, 'could not be read, so a new one was started'),
            'a number where the game should be': ('7', 2, 'could not be read, so a new one was started'),
            'a list where the game should be': ('[1,2]', 2, 'could not be read, so a new one was started'),
            'a score for a player who is not there': (game(2, log=play + [{'p': 7, 'n': 3}, {'p': 0, 'n': 2}]), 2, 'went back to the last tap that could be read'),
            'an empty entry in the list of taps': (game(3, log=play + [None]), 3, 'went back to the last tap that could be read'),
            'points that are not a number': (game(2, log=play + [{'p': 0, 'n': 'x'}]), 2, 'went back to the last tap that could be read'),
            'an empty finished game': (game(2, log=list(play), games=[done, None, {'w': 0}]), 2, 'finished game that could not be read was left out'),
            'a finished game whose taps cannot be read': (game(2, log=list(play), games=[{**done, 'log': [{'p': 9, 'n': 1}]}]), 2, ''),
            'names that are not text': (game(4, names=[None, 5, 'Cy'], log=list(play)), 2, ''),
            'a half-saved card table': (game(2, cards=True, log=play + [{'h': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 1, 'n': 2}], cg={'n': 2, 'ph': 'play'}), 2, 'cards could not be read, so this hand is dealt again'),
            'a card table with a card that does not exist': (game(3, cards=True, log=[{'s': 1}, {'s': 1}], cg={'n': 3, 'ph': 'crib', 'hands': [[1, 2, 3, 4, 99], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14]], 'keep': [], 'crib': [0],
                                                                 'deck': [], 'st': -1, 'sel': [[], [], []], 'sent': [False] * 3, 'seq': [], 'cnt': 0, 'turn': -1, 'pass': [False] * 3, 'last': -1, 'rs': False, 'ci': 0, 'msg': ''}),
                                                             3, 'cards could not be read, so this hand is dealt again'),
            'a theme, board and colours that do not exist': (game(2, theme='constructor', shape='zzz', pal='toString', bg='red', shade='dark', own=[1], pad='?', log=list(play)), 2, ''),
            'a dealer who is not at the table': (game(2, first=-7, log=list(play)), 2, ''),
        }
        blank, quiet, kept = [], [], []
        seen = {}
        for what, (text, tracks, words) in shapes.items():
            with self.part(f'damaged saved data: {what}'):
                pg = self.page(text)
                said, raw = banner(pg), text if isinstance(text, str) else json.dumps(text)
                _, s = self.kept(pg)
                # the page must be whole, and the game must go on from here
                dig = bool(s and s.get('cards'))
                panels = pg.evaluate("document.querySelectorAll(document.body.classList.contains('cards')?'#tbl .seat':'#pls .pl').length")
                before = len((s or {'log': []})['log'])
                pg.click('[data-cg^="deal"], #pick [data-deal="0"]' if not before else '.seat [data-card]' if dig else '#next')
                _, after = self.kept(pg)
                on = bool(after) and (dig or len(after['log']) == before + 1)
                seen[what] = (s, said, after)
                if pg.errors or drawn(pg) != tracks or not panels or not on or 'undefined' in self.screen(pg) or 'null' in self.screen(pg):
                    blank.append(f'{what}: errors {pg.errors[:1]}, tracks {drawn(pg)}, panels or seats {panels}, a tap still works: {on}, screen {self.screen(pg)[:80]!r}')
                if (words not in said) if words else said:
                    quiet.append(f'{what}: the page said {said!r}, expected {words!r}')
                if words and pg.evaluate(f"localStorage.getItem('{KEY}-unread')") != raw:
                    kept.append(what)
                pg.context.close()
        self.ok(f'damaged saved data never leaves a blank page: {len(shapes)} kinds of damage, and each one draws a board that can be played on', not blank and len(seen) == len(shapes), blank[:4])
        self.ok('when part of a save had to be put right the page says which part, and says nothing when it had not', not quiet, quiet[:4])
        self.ok('what could not be read is kept on the device beside the game, so nothing is lost', not kept, f'not kept for: {kept}')
        got = lambda what: seen.get(what, ({}, ''))[0] or {}                 # as it was saved when the page opened
        later = lambda what: seen.get(what, ({}, '', {}))[2] or {}           # after one more tap: a quiet repair is saved with the next tap
        s = got('a score for a player who is not there')
        self.ok('a score for a player who is not there: the game goes back to the last tap that could be read, with its scores', s.get('log') == play, f"taps kept: {s.get('log')}")
        s = got('an empty finished game')
        self.ok('an empty finished game is left out; the other finished games and the game in play stay', s.get('games') == [done] and s.get('log') == play, f"finished games kept: {s.get('games')}, taps kept: {len(s.get('log', []))} of {len(play)}")
        s = later('a finished game whose taps cannot be read')
        self.ok('a finished game whose taps cannot be read stays in the list of wins, without its scorecard', s.get('games') == [done], f"kept: {s.get('games')}")
        s = later('names that are not text')
        self.ok('names that are not text become Player 1, Player 2, and the real names stay', s.get('names') == ['Player 1', 'Player 2', 'Cy', 'Player 4'], f"names: {s.get('names')}")
        s = got('a half-saved card table')
        cg = s.get('cg') or {'hands': [], 'crib': [], 'deck': [], 'st': -1}
        self.ok('a half-saved card table: the scores of the hands before stay, and this hand is dealt again as a whole deck',
                s.get('log') == play + [{'h': 1}, {'s': 1}] and sorted(self.all_cards(cg)[0]) == list(range(52)) and cg.get('ph') == 'crib',
                f"taps kept: {s.get('log')}; cards on the table: {len(set(self.all_cards(cg)[0]))}")
        s = later('a dealer who is not at the table')
        self.ok('a dealer who is not at the table becomes one who is', s.get('first') in (0, 1), f"first dealer: {s.get('first')}")

    # ---- boards ----
    def boards(self):
        """Every theme on every board shape, for two tracks and for three, upright and sideways."""
        measure = """(()=>{const b=document.getElementById('board');let worst=0,at=0;for(let n=-1;n<=120;n++){const d=Math.max(...b.geo(n));if(d>worst){worst=d;at=n}}return [worst,at]})()"""
        with self.part('every theme draws on every board'):
            pg = self.page(game(2))
            pg.click('#open')
            themes = pg.evaluate("[...document.querySelectorAll('#menu [data-theme]')].map(b=>[b.dataset.theme,b.textContent])")
            shapes = pg.evaluate("[...document.querySelectorAll('#shapeSeg [data-shape]')].map(b=>b.dataset.shape)")
            pg.context.close()
            themes.append(['classic', 'Classic with its starry night'])    # Classic starts plain; its scenery is switched on under Colors
            bad, far, count = [], [], 0
            for where in ('a phone held upright', 'a phone held sideways'):
                pg = self.page(game(2), SIZES[where])
                pg.click('#open')
                for n in (2, 3):
                    pg.click(f'#seg [data-c="{n}"]')
                    for theme, title in themes:
                        for shape in shapes:
                            pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click();document.querySelector('#shapeSeg [data-shape={shape}]').click()")
                            if 'starry' in title:
                                pg.evaluate("document.getElementById('sceneB').click()")
                            b, (worst, at), label = pg.evaluate(BOARD), pg.evaluate(measure), pg.inner_text('#themeS')
                            count += 1
                            what = f'{title} on the {shape} board, {n} tracks, {where}'
                            scenery = pg.evaluate("!!document.getElementById('under')")
                            if pg.errors or not b or b['tracks'] != n or b['holes'] != 122 * n or b['broken'] or b['pegs'] != [[0, -1]] * n or scenery != (title != 'Classic') or title.split(' with')[0] not in label:
                                bad.append(f"{what}: errors {pg.errors[:1]}, board {b and (b['tracks'], b['holes'], b['broken'], b['pegs'])}, scenery {scenery}, Menu says {label!r}")
                                pg.errors.clear()
                            if worst > 1:
                                far.append(f'{what}: score {at} is {worst:.1f} away from hole {at}')
                pg.context.close()
            self.ok(f'every theme draws on every board ({len(themes) - 1} themes and the starry night, {len(shapes)} boards, 2 and 3 tracks, upright and sideways: {count} boards)',
                    not bad and len(themes) >= 21 and len(shapes) == 3, bad[:4])
            self.ok('on every one of them, score N is on hole N, for every N from the start holes to 120', not far, far[:4])
        with self.part('the finish mark'):
            pg = self.page(game(2))
            pg.click('#open')
            marks = {}
            for theme, _ in themes[:-1]:
                pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click()")
                marks[theme] = pg.evaluate("""(()=>{const s=document.getElementById('svg').innerHTML;return s.includes('l15 5-15 6Z')?'flag':s.includes('stroke-dasharray="3.5 3.5"')?'line':''})()""")
            odd = {t: m for t, m in marks.items() if m != {'golf': 'flag', 'snow': 'flag', 'race': 'line'}.get(t, '')}
            self.ok('the finish mark is a flag for golf and snow, a finish line for the race, and plain for the rest', not odd and len(marks) >= 20, f'wrong: {odd}')
            pg.context.close()
        # walk the pegs by real points, one board of each shape: one track a hole at a time, the other in fives
        walk = """(()=>{const out=[],read=%s;const tap=(p,n)=>document.querySelector('#pl'+p+' [data-n="'+n+'"]').click();
for(let i=1;i<=120;i++){tap(0,1);if(i%%5===0)tap(1,5);out.push(read().pegs)}tap(0,1);out.push(read().pegs);return out})()""" % BOARD[:-2]
        for shape, theme in (('classic', 'classic'), ('loop', 'game'), ('hill', 'hike')):
            with self.part(f'tapping +1 a hundred and twenty-one times on the {shape} board'):
                pg = self.page(game(2, guide=False, shape=shape, theme=theme, log=[{'s': 1}]))
                seen = pg.evaluate(walk)
                wrong = []
                for i, pegs in enumerate(seen[:120], 1):
                    five = i - i % 5
                    due = [[i, i - 1], [five, five - 5 if five else -1]]
                    if pegs != due:
                        wrong.append(f'after {i} points: pegs {pegs}, expected {due}')
                self.ok(f'tapping +1 a hundred and twenty-one times on the {shape} board walks the peg through every hole to the finish, and the win sheet opens',
                        not wrong and seen[120][0] == [121, 120] and pg.evaluate("document.getElementById('win').open") and not pg.errors,
                        f"{wrong[:3]}; at the end {seen[120]}; errors {pg.errors}")
                pg.context.close()

    # ---- cards ----
    @staticmethod
    def all_cards(cg):
        """Every card of a deal, wherever it is now."""
        out = [c for h in cg['hands'] for c in h] + cg['crib'] + cg['deck'] + [x['c'] for x in cg.get('seq', [])]
        played = [c for h in cg.get('keep', []) for c in h]
        return out + ([cg['st']] if cg['st'] >= 0 else []), played

    def deals(self):
        """A deal is a whole deck: 52 different cards, the right number each, and never the same deal twice."""
        sizes = {2: ([6, 6], 0, 40), 3: ([5, 5, 5], 1, 36), 4: ([5, 5, 5, 5], 0, 32)}     # players: cards each, cards dealt to the crib, cards left in the deck
        for n in (2, 3, 4):
            with self.part(f'{n} players: a deal is 52 different cards'):
                pg = self.page(game(n, cards=True))
                wrong, seen = [], set()
                for i in range(8):
                    pg.click(f'[data-cg="deal:{i % n}"]')
                    _, s = self.kept(pg)
                    cg = s['cg']
                    out, _ = self.all_cards(cg)
                    got = ([len(h) for h in cg['hands']], len(cg['crib']), len(cg['deck']))
                    if sorted(out) != list(range(52)) or got != sizes[n] or s['first'] != i % n:
                        wrong.append(f'deal {i + 1}: {len(set(out))} different cards of {len(out)}; cards each, crib, deck: {got}, expected {sizes[n]}')
                    seen.add(tuple(map(tuple, cg['hands'])))
                    pg.click('[data-cg="tools"]')              # start over: Menu, Restart game, tap again
                    pg.click('[data-cg="menu"]')
                    pg.click('#fresh')
                    pg.click('#fresh')
                self.ok(f'{n} players: a deal is 52 different cards, {" and ".join(map(str, sizes[n][0][:1]))} each, and 8 deals are all different',
                        not wrong and len(seen) == 8 and not pg.errors, f'{wrong[:3]}; different deals: {len(seen)} of 8; errors {pg.errors}')
                pg.context.close()

    def cards(self):
        self.deals()
        # One hand for two players with the deck stacked, so every point is known. Ann (seat 0) deals, Bob plays first.
        ann, bob = cards('8S 7H KS JD 2C 3D'), cards('7S 9H KH 5C QC 9S')
        second = stacked(cards('AS 2S 3S 4S 6S 10S') + cards('AH 2H 3H 4H 6H 10H'), cards('JC'))      # the next deal ends with a Jack as the starter
        deck = stacked(ann + bob, cards('6D'))
        with self.part('digital cards: playing a hand'):
            pg = self.page(game(2, cards=True), still=False, decks=[deck, second])
            ss = lambda: [int(pg.inner_text('#ss0')), int(pg.inner_text('#ss1'))]
            said = lambda: pg.inner_text('#cgMid .cmf span')
            play = lambda seat, c: pg.dblclick(f'[data-card="{seat}:{card(c)}"]')
            pg.click('[data-cg="deal:0"]')
            _, s = self.kept(pg)
            self.ok('the stacked deck is dealt as stacked: the check controls the cards, the app still does its own shuffle and deal',
                    sorted(s['cg']['hands'][0]) == sorted(ann) and sorted(s['cg']['hands'][1]) == sorted(bob), f"hands {s['cg']['hands']}")
            for seat, pair in ((0, '2C 3D'), (1, 'QC 9S')):
                for c in pair.split():
                    play(seat, c)
                pg.click(f'[data-cg="send:{seat}"]')
            pg.click('[data-cg="cut"]')
            _, s = self.kept(pg)
            out, _ = self.all_cards(s['cg'])
            self.ok('after the crib and the cut it is still one deck: 4 cards each, 4 in the crib, one starter',
                    sorted(out) == list(range(52)) and [len(h) for h in s['cg']['hands']] == [4, 4] and sorted(s['cg']['crib']) == sorted(cards('2C 3D QC 9S')) and s['cg']['st'] == card('6D')
                    and ss() == [0, 0] and 'Bob plays first' in said(), f"cards {len(set(out))}, crib {s['cg']['crib']}, starter {s['cg']['st']}, scores {ss()}, message {said()!r}")

            # pegging. Each line: who plays what, the count shown after it, the scores [Ann, Bob], the check it proves and the words the app says
            rows = [(1, '7S', 7, [0, 0], '', ()),
                    (0, '8S', 15, [2, 0], 'pegging: a fifteen scores 2', ('Fifteen: 2 for Ann',)),
                    (1, '9H', 24, [2, 3], 'pegging: a run of three scores 3', ('A run of 3: 3 for Bob',)),
                    (0, '7H', 0, [7, 3], 'pegging: thirty-one scores 2, and a run made by the same card is added', ('Thirty-one', 'a run of 3', '5 for Ann')),
                    (1, 'KH', 10, [7, 3], 'pegging: after thirty-one the count starts again from 0 and the other player leads', ()),
                    (0, 'KS', 20, [9, 3], 'pegging: a pair scores 2', ('A pair: 2 for Ann',)),
                    (1, '5C', 25, [9, 3], '', ())]
            quiet = []
            for i, (seat, c, count, due, name, words) in enumerate(rows):
                before = self.kept(pg)[0]
                play(seat, c)
                pg.wait_for_timeout(60)
                seen, msg = (ss(), int(pg.inner_text('#cgMid .cnt'))), said()
                good = seen == (due, count) and all(w in msg for w in words)
                detail = f"after {NAMES[seat]}'s {c}: scores and the count shown {seen}, expected {(due, count)}; the app said {msg!r}"
                if name:
                    self.ok(name, good, detail)
                elif not good:
                    quiet.append(detail)
                if i == 1:                                     # Ann's 8 is taken back with Undo, then played again
                    pg.click('[data-cg="tools"]')
                    pg.click('[data-cg="undo"]')
                    pg.wait_for_timeout(60)
                    undone = (self.kept(pg)[0] == before, ss(), int(pg.inner_text('#cgMid .cnt')))
                    self.ok('in digital cards Undo is behind the ⋯ button, and puts the card and the points back exactly', undone == (True, [0, 0], 7),
                            f'saved game the same as before the card: {undone[0]}; scores {undone[1]}, count {undone[2]} (should be [0, 0] and 7)')
                    play(seat, c)
                    pg.wait_for_timeout(60)
                if i == 2:                                     # close the page and open it again in the middle of the play
                    look = lambda: (self.kept(pg)[0], pg.inner_text('#cgMid .cm'), ss(), pg.evaluate("[...document.querySelectorAll('.seat.turn')].map(e=>e.id)"))
                    was = look()
                    pg.reload()
                    pg.wait_for_timeout(400)
                    now = look()
                    self.ok('a card game that is closed and reopened carries on: the same cards, count, scores and turn', was == now and was[3] == ['seat0'] and not pg.errors,
                            f'different: {[a for a, b in zip(("saved game", "middle of the board", "scores", "whose turn"), zip(was, now)) if b[0] != b[1]]}; turn {was[3]}; errors {pg.errors}')
            self.ok('pegging: a card that scores nothing adds nothing', not quiet, quiet)

            # Ann holds a Jack and the count is 25: she cannot play, so she says go
            cannot = pg.evaluate("document.querySelector('[data-cg=\"go:0\"]').disabled")
            play(0, 'JD')
            refused = (ss(), self.kept(pg)[1]['cg']['cnt'], said())
            self.ok('pegging: a card that would pass 31 is refused', refused[0] == [9, 3] and refused[1] == 25 and 'would pass 31' in refused[2], f'scores, count, message: {refused}')
            pg.click('[data-cg="go:0"]')
            go = (ss(), said())
            self.ok('pegging: a go gives 1 to the player who laid the last card', cannot is False and go[0] == [9, 4] and 'Go: 1 for Bob' in go[1],
                    f'"Say go" could be tapped: {not cannot}; scores {go[0]}, expected [9, 4]; the app said {go[1]!r}')
            play(0, 'JD')
            last = (ss(), said(), self.kept(pg)[1]['cg']['ph'])
            self.ok('pegging: the last card scores 1, and the hands are counted next', last[0] == [10, 4] and 'Last card: 1 for Ann' in last[1] and last[2] == 'count',
                    f'scores {last[0]}, expected [10, 4]; the app said {last[1]!r}; now in {last[2]!r}')

            # counting, "you count, app checks". Bob 7 (two fifteens and a run), Ann 6 (a fifteen, a run, the Jack), crib 4 (two fifteens)
            mid = lambda: pg.inner_text('#cgMid')
            counted = lambda: pg.evaluate("!!document.querySelector('#cgMid .cgl')||/Total|Take \\d/.test(document.getElementById('app').innerText)")

            def claim(seat, n):
                pg.click(f'[data-cg="pad:{seat}"]')
                for digit in str(n):
                    pg.click(f'#cgPad [data-k="{digit}"]')
                pg.click('#cgPad [data-k="ok"]')
                pg.wait_for_timeout(60)

            start = (counted(), mid(), self.kept(pg)[1]['cself'])
            self.ok('digital cards start as "you count, app checks", and the app shows no count of its own before the player gives one',
                    start[2] is True and not start[0] and 'Count it out loud' in start[1], f'you count: {start[2]}; a count is showing: {start[0]}; the middle says {start[1]!r}')
            claim(1, 5)                                        # Bob says 5; he has 7
            told = (counted(), mid(), pg.inner_text('#seat0'), ss(), pg.evaluate("!!document.querySelector('[data-cg=take]')"))
            self.ok('in "you count, app checks" the claim shows first: everyone sees "Bob says 5", and the app\'s count is still hidden',
                    not told[0] and 'Bob says 5' in told[1] and '= 5?' in told[2] and 'Muggins' in told[2] and told[3] == [10, 4] and not told[4],
                    f"the app's count is showing: {told[0]}; the middle says {told[1]!r}; Ann's seat says {told[2]!r}; scores {told[3]}; a Take button: {told[4]}")
            pg.click('[data-cg="chk"]')
            pg.wait_for_timeout(60)
            opened = (counted(), mid())
            pg.click('[data-cg="take"]')
            self.ok('"Check it" then shows the app\'s count with its reasons, and a hand counted short still gets its full points',
                    opened[0] and 'Total 7' in opened[1] and 'you said 5' in opened[1] and 'The app finds 7' in opened[1] and ss() == [10, 11], f'the middle says {opened[1]!r}; scores {ss()}, expected [10, 11]')
            claim(0, 8)                                        # Ann says 8; she has 6
            hidden = counted()
            pg.click('[data-cg="chk"]')
            pg.wait_for_timeout(60)
            over = mid()
            pg.click('[data-cg="take"]')
            self.ok('a count that is too high is put right: the player takes what the app finds', not hidden and 'only finds 6' in over and ss() == [16, 11], f'hidden first: {not hidden}; the middle says {over!r}; scores {ss()}, expected [16, 11]')
            claim(0, 2)                                        # the crib is Ann's: she says 2, it has 4, and Bob calls muggins
            hidden = counted()
            pg.click('[data-cg="mug:1"]')
            pg.wait_for_timeout(60)
            mug = (mid(), ss())
            pg.click('[data-cg="take"]')
            self.ok('muggins: the points a player missed go to the one who called it', not hidden and 'Muggins! Ann missed 2, so Bob takes 2' in mug[0] and mug[1] == [16, 13] and ss() == [18, 13],
                    f'hidden first: {not hidden}; the middle says {mug[0]!r}; scores {mug[1]} then {ss()}, expected [16, 13] then [18, 13]')
            _, s = self.kept(pg)
            kinds = [(e['p'], e['n'], e.get('k', '')) for e in s['log'] if 'p' in e]
            self.ok('every point of the hand is kept in order, with where it came from',
                    kinds == [(0, 2, 'play'), (1, 3, 'play'), (0, 5, 'play'), (0, 2, 'play'), (1, 1, 'play'), (0, 1, 'play'), (1, 7, 'hands'), (0, 6, 'hands'), (1, 2, ''), (0, 2, 'crib')], kinds)

            # the next hand: Bob deals, and the starter is a Jack
            pg.click('[data-cg="next"]')
            for seat, pair in ((0, 'AS 2S'), (1, 'AH 2H')):
                for c in pair.split():
                    play(seat, c)
                pg.click(f'[data-cg="send:{seat}"]')
            pg.click('[data-cg="cut"]')
            self.ok('a Jack turned as the starter gives the dealer 2', ss() == [18, 15] and '2 for Bob' in said() and not pg.errors, f'scores {ss()}, expected [18, 15]; the app said {said()!r}; errors {pg.errors}')
            pg.context.close()
        with self.part('"App counts for you" shows the count straight away'):
            pg = self.page(game(2, cards=True, cself=False), decks=[deck])
            pg.click('[data-cg="deal:0"]')
            for seat, pair in ((0, '2C 3D'), (1, 'QC 9S')):
                for c in pair.split():
                    pg.dblclick(f'[data-card="{seat}:{card(c)}"]')
                pg.click(f'[data-cg="send:{seat}"]')
            pg.click('[data-cg="cut"]')
            for seat, c in ((1, '7S'), (0, '8S'), (1, '9H'), (0, '7H'), (1, 'KH'), (0, 'KS'), (1, '5C')):
                pg.dblclick(f'[data-card="{seat}:{card(c)}"]')
            pg.click('[data-cg="go:0"]')
            pg.dblclick(f'[data-card="0:{card("JD")}"]')
            text = pg.inner_text('#cgMid')
            self.ok('"App counts for you" shows the count straight away, with a Take button', 'Total 7' in text and pg.inner_text('[data-cg="take"]') == 'Take 7' and not pg.errors, f'the middle says {text!r}; errors {pg.errors}')
            pg.context.close()
        with self.part('turning digital cards on in the Menu picks "you count, app checks"'):
            pg = self.page(game(2, cself=False))
            pg.click('#open')
            pg.click('#modeSeg [data-mode="dig"]')
            _, s = self.kept(pg)
            pressed = pg.evaluate("document.querySelector('#cntSeg [data-cnt=self]').getAttribute('aria-pressed')")
            self.ok('turning digital cards on in the Menu picks "you count, app checks"', s['cards'] is True and s['cself'] is True and pressed == 'true' and not pg.errors,
                    f"cards on: {s['cards']}, you count: {s['cself']}, the button is pressed: {pressed}, errors {pg.errors}")
            pg.context.close()

    # ---- files ----
    def claims(self):
        """Every seat's claim, for 2, 3 and 4 players: the panel and the line under it must name the same player."""
        for n in (2, 3, 4):
            wrong = []
            each = lambda make: [make(i) for i in range(n)]
            table = {'n': n, 'ph': 'count', 'hands': each(lambda i: []), 'keep': each(lambda i: [4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3]), 'crib': [20, 21, 22, 23], 'deck': [30, 31],
                     'st': 40, 'sel': each(lambda i: []), 'sent': each(lambda i: True), 'seq': [], 'cnt': 0, 'turn': -1, 'pass': each(lambda i: False), 'last': 0, 'rs': True, 'msg': ''}
            for turn in range(n + 1):                             # each hand, starting left of the dealer, then the dealer's crib
                who = NAMES[(1 + turn) % n] if turn < n else NAMES[0]
                pg = self.page(game(n, cards=True, log=[{'s': 1}] * (4 + turn), cg={**table, 'ci': turn}), (844, 390))
                try:
                    pg.click('[data-cg^="pad:"]')
                    pg.click('#cgPad [data-k="7"]')
                    pg.click('#cgPad [data-k="ok"]')
                    panel, line = pg.inner_text('#cgMid .cl'), pg.inner_text('#cgMid .cmf').split('\n')[0]
                except Exception as e:                            # no button to count with, or no claim to read
                    panel, line = '', str(e).split('\n')[0]
                if panel != f'{who} says 7' or not line.startswith(f'{who} says 7.'):
                    wrong.append(f'{who} claims 7: the panel says "{panel}", the line under it says "{line}"')
                pg.context.close()
            self.ok(f'{n} players: a claimed count carries the name of the player who made it, in the panel and in the line under it', not wrong, wrong)

    def update(self):
        """"Check for update" with a newer page on the site, with this same page, and with no connection."""
        page, said = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(), {}
        newer = re.sub(r"const BUILD='[^']+'", "const BUILD='2099-01-01 z'", page, count=1)
        for what, served in (('newer', newer), ('same', page), ('none', None)):
            pg = self.page()
            pg.route('**/*?u=*', lambda route: route.abort() if served is None else route.fulfill(body=served, content_type='text/html; charset=utf-8'))
            pg.evaluate('window.notReloaded=true')
            pg.click('#open')
            pg.click('#upd')
            pg.wait_for_timeout(300)
            said[what] = pg.inner_text('#instP')
            pg.wait_for_timeout(900)
            said[what] += ' reloaded' if not pg.evaluate('window.notReloaded') else ''
            pg.context.close()
        good = said['newer'] == 'Found version 2099-01-01 z. Updating… reloaded' and said['same'] == 'You have the latest version.' and said['none'].startswith('No connection')
        self.ok('"Check for update" finds a newer version and loads it, and says so when there is none or no connection', good, said)

    def outside(self):
        pg = self.page()                                       # a first visit, in case no other group was run
        pg.wait_for_timeout(300)
        pg.context.close()
        self.ok('the page only asks the services in ALLOWED (and works when they do not answer)', self.hosts <= ALLOWED,
                f'not in ALLOWED: {sorted(self.hosts - ALLOWED)}. Read its terms, then add it to ALLOWED in tools/check.py and to the README')


def files(failed):
    """Checks that need no browser. Returns how many were run."""
    def ok(name, good, detail=''):
        print(('  ok   ' if good else '  FAIL ') + name + ('' if good else f'\n         {detail}'))
        if not good:
            failed.append(name)

    n = 2
    if os.path.exists(os.path.join(ROOT, 'build.py')):
        built = subprocess.run([sys.executable, 'build.py', '--check'], cwd=ROOT, capture_output=True, text=True)
        ok('the published page matches src/', built.returncode == 0, (built.stderr or built.stdout).strip()[-300:])
        n = 3
        # every row of the theme table must find what it points at: its drawing, its pictures, its pacer
        read = lambda name: open(os.path.join(ROOT, 'src', name), encoding='utf-8').read()
        themes, lost = read('3-tables/themes.js'), []
        rows = re.findall(r'^  (\w+): \{\n(.*?)^  \},?$', themes, re.S | re.M)
        drawings = set(re.findall(r'^  (\w+)\(\{\s*width,\s*height', read('5-parts/backdrops.js'), re.M))
        pictures = set(re.findall(r'^  (\w+):', read('3-tables/pictures.js'), re.M))
        pacers = set(re.findall(r'^  (\w+): \{', read('3-tables/pacers.js'), re.M))
        for theme, row in rows:
            if theme not in drawings:
                lost.append(f'{theme} has no drawing in 5-parts/backdrops.js')
            named = re.findall(r"'(\w+)'", ' '.join(re.findall(r'\b(?:centrePictures|oneOfAKind|onGround|inSky): \[(.*?)\]', row, re.S))) + re.findall(r"middle: '(\w+)'", row)
            lost += [f'{theme} names the picture {x}, which is not in pictures.js' for x in sorted(set(named) - pictures)]
            lost += [f'{theme} names the pacer {x}, which is not in pacers.js' for x in re.findall(r"pacer: '(\w+)'", row) if x not in pacers]
        lost += [f'the drawing {d} belongs to no theme' for d in sorted(drawings - {t for t, _ in rows})]
        ok(f'every theme has its backdrop drawing, and every picture and pacer a theme names exists ({len(rows)} themes, {len(pictures)} pictures)',
           not lost and len(rows) >= 20, lost[:5])
        n = 4
    # "Check for update" on a phone fetches this page and looks for the version written exactly like this. A phone that
    # cannot find it says it has the latest version, for good
    page = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    ok('an older version on a phone can read the version of this page, so "Check for update" finds it',
       re.match(r'\d{4}-\d\d-\d\d \w+$', (re.findall(r"const BUILD='([^']+)'", page) or [''])[0]) is not None,
       "7-shell/8-install.js must hold const BUILD='…' with no spaces, above the line that looks for it")
    n += 1
    kb = len(gzip.compress(open(os.path.join(ROOT, 'index.html'), 'rb').read(), 9)) / 1024
    ok(f'the page is {kb:.0f} KB over the wire (limit {MAX_GZIP_KB})', kb <= MAX_GZIP_KB, 'if the growth is wanted, raise MAX_GZIP_KB in tools/check.py')
    named = set(re.findall(r"'([\w.-]+\.(?:html|png|webmanifest))'", open(os.path.join(ROOT, 'sw.js')).read()))
    named |= {i['src'] for i in json.load(open(os.path.join(ROOT, 'manifest.webmanifest')))['icons']}
    named |= set(re.findall(r'(?:href|src)="([\w.-]+\.(?:png|webmanifest|js))"', open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read())) | {'sw.js'}
    missing = sorted(f for f in named if not os.path.exists(os.path.join(ROOT, f)))
    ok(f'every file the page, the offline helper and the install card name is in the repo ({len(named)} files)', not missing, f'missing: {missing}')
    return n


GROUPS = ['opens', 'buttons', 'counter', 'undo', 'game', 'reopen', 'saves', 'boards', 'cards', 'files']


def main():
    began = time.time()
    asked = [a for a in sys.argv[1:] if not a.startswith('-')]
    unknown = [a for a in asked if a not in GROUPS]
    if unknown:
        sys.exit(f'No group called {", ".join(unknown)}. The groups are: {", ".join(GROUPS)}')
    run = asked or GROUPS
    print('Checking the cribbage scorer' + (f' ({", ".join(run)})' if asked else '') + '\n')
    failed, n = [], 0
    if 'files' in run:
        n += files(failed)
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    server = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        with sync_playwright() as p:
            # no way out: a request that slips past is sent to a dead address, never to a real service
            browser = p.chromium.launch(proxy={'server': 'http://127.0.0.1:9', 'bypass': '127.0.0.1'})
            c = Checks(browser, f'http://127.0.0.1:{port}/index.html')
            for group, check in (('opens', c.opens), ('buttons', c.buttons), ('counter', c.counter), ('undo', c.undo), ('game', c.games),
                                 ('reopen', c.reopen), ('saves', c.saves), ('boards', c.boards), ('cards', c.cards), ('cards', c.claims)):
                if group in run:
                    check()
            if 'files' in run:
                c.update()
                c.outside()
            browser.close()
            failed += c.failed
            n += c.n
    finally:
        server.terminate()
    print(f'\n  {n} checks in {time.time() - began:.0f} seconds\n')
    if failed:
        print(f'{len(failed)} check(s) failed: ' + '; '.join(failed))
        sys.exit(1)
    print('All checks passed')


if __name__ == '__main__':
    main()
