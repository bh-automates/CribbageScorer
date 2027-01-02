#!/usr/bin/env python3
"""Checks that the cribbage scorer still works, in a real browser, with made-up games.

    python3 tools/check.py              every check (about 2 minutes)
    python3 tools/check.py undo cards   only the groups named

Needs Playwright once:  pip install playwright  &&  python3 -m playwright install chromium
GitHub runs this by itself after every push (.github/workflows/check.yml).

Nothing outside this computer is contacted. The page asks for nothing outside, and anything it did ask for is refused here,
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
  files    the published page matches src/, stays small, asks only the listed services, and the files it names exist.
           And tools/screens.py can still reach every screen it compares

tools/prove.py breaks a copy of the app in one place at a time and shows that the right check fails.
"""
import contextlib
import gzip, json, os, re, socket, subprocess, sys, time
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('CHECK_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # CHECK_ROOT: check another copy of the repo
KEY = 'cribbage-board-v1'                  # where the app keeps its data on a device
AS_ON_A_PHONE = ['--font-render-hinting=none']       # some Linux computers, GitHub's too, round every letter up to a whole dot, which makes words up to 17% wider. No phone does
MAX_GZIP_KB = 160                          # 28 drawn themes, their edging and pegs, the lettering (24 KB of it), and the Menu's cards, tiles and words
GOAL = 121

# Every service the page may ask. Today there is none. A new one belongs here and in the README.
ALLOWED = set()

SIZES = {'a phone held upright': (390, 844), 'a phone held sideways': (844, 390), 'a desktop': (1280, 800)}
LONG = ['Grandpa', 'Dad', 'Grandma', 'Mom']
NAMES = ['Ann', 'Bob', 'Cy', 'Dee']        # made-up players. Each starts with a different letter, which is what a peg shows


def lab(colour):
    """A colour as the eye sees it: lightness 0 to 100, then two numbers for the hue."""
    c = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    x, y, z = (f(sum(a * b for a, b in zip(row, c)) / white) for row, white in (((0.4124, 0.3576, 0.1805), 0.95047), ((0.2126, 0.7152, 0.0722), 1), ((0.0193, 0.1192, 0.9505), 1.08883)))
    return 116 * y - 16, 500 * (x - y), 200 * (y - z)
lightness = lambda colour: lab(colour)[0]
colour_gap = lambda a, b: sum((p - q) ** 2 for p, q in zip(lab(a), lab(b))) ** 0.5     # under 25 or so is hard to tell apart


# Every word that lies on a player's colour, with how far it stands out from what is behind it (1 is no difference,
# 21 is black on white). A word on a patch of its own, like a score button or a card, is left out. Read from the page as drawn.
WORDS_ON_COLOURS = r"""(() => {
  const light = c => { const a = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const rgb = text => text.match(/[\d.]+/g).slice(0, 3).map(Number);
  const found = [];
  for (const part of document.querySelectorAll('#pls .pl, #tbl .seat, #crib')) {
    if (!part.offsetParent) continue;
    const behind = light(rgb(getComputedStyle(part).backgroundColor));
    const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
    for (let node; (node = walk.nextNode());) {
      const e = node.parentElement, words = node.textContent.trim();
      if (!words || !e.offsetParent || e.closest('.cd, .sr, svg')) continue;
      let own = false;                                           // a word on a patch of its own colour is not on the side's colour
      for (let up = e; up !== part; up = up.parentElement) own = own || getComputedStyle(up).backgroundColor !== 'rgba(0, 0, 0, 0)';
      if (own) continue;
      const front = light(rgb(getComputedStyle(e).color));
      found.push({ where: part.id, words: words.slice(0, 16), apart: (Math.max(front, behind) + 0.05) / (Math.min(front, behind) + 0.05) });
    }
  }
  return found;
})()"""
WORDS_CONTRAST = 4.5                       # the same floor as in src/3-tables/limits.js

# Real cards around the table: where the words about the game are. The mirrored copies inside the loop, the news line
# in each seat, what the panel says, its buttons, and how far the panel and the first seat are turned
TABLE_WORDS = r"""(() => {
  const turnOf = e => +(e.style.transform.match(/rotate\((-?\d+)deg\)/) || [0, 0])[1];
  const said = e => e.innerText.replace(/\s*\n\s*/g, ' | ');
  return { mirrored: [...document.querySelectorAll('#cgMid .rmir')].map(said), news: [...document.querySelectorAll('#tbl .seat .nws')].map(said),
           panel: said(document.querySelector('#cgMid .rt')), buttons: [...document.querySelectorAll('#cgMid .rt button')].map(b => b.innerText.trim()),
           turned: turnOf(document.getElementById('cgMid')), seat0: turnOf(document.getElementById('seat0')) };
})()"""
# the points of the hand that every seat or panel shows when a hand is over: where, how many, and the score now
HAND_POINTS = "[...document.querySelectorAll('.hpts:not(.dlr)')].map(e => e.parentElement.id + ' ' + e.querySelector('b').textContent + ' ' + e.querySelector('small').textContent)"
# who deals, in amber on the dealer's own place, and the names that stand in an amber pill
WHO_DEALS = "[...document.querySelectorAll('.hpts.dlr')].map(e => e.parentElement.id + ' ' + e.querySelector('b').textContent)"
IN_A_PILL = "[...document.querySelectorAll('.crb')].filter(e => e.offsetParent).map(e => (e.closest('.seat, .pl') || {}).id + ' ' + e.textContent.trim())"
# the ... in the corner and its list: where they are, and what the list offers
TOOLS = r"""(() => {
  const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const inside = b => b[0] >= -0.5 && b[1] >= -0.5 && b[2] <= innerWidth + 0.5 && b[3] <= innerHeight + 0.5;
  const over = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
  const dots = document.querySelector('#cgTools .tg'), list = document.querySelector('#cgTools .tp'), title = document.getElementById('status');
  return { dots: !!dots && !!dots.offsetParent && inside(box(dots)), overTitle: !!dots && !!title.offsetParent && over(box(dots), box(title)),
           list: list ? [...list.querySelectorAll('button')].filter(b => !b.hidden).map(b => b.textContent.trim()) : null, listFits: !list || inside(box(list)),
           old: ['full', 'raceB', 'open'].filter(id => document.getElementById(id).offsetParent) };
})()"""
# the quick set-up bar: what its chips say, where it lies, and whether its buttons are big enough to tap and hold their words
QUICK = r"""(() => {
  const bar = document.getElementById('quick');
  if (bar.hidden) return null;
  const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, own = box(bar);
  const over = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
  const seats = [...document.querySelectorAll('#tbl .seat')].filter(e => e.offsetParent);
  return { chips: [...bar.querySelectorAll('.chip')].map(chip => chip.querySelector('b').textContent + (chip.disabled ? ' (off)' : '')),
           inside: own[0] >= -0.5 && own[1] >= -0.5 && own[2] <= innerWidth + 0.5 && own[3] <= innerHeight + 0.5,
           onSeats: seats.filter(seat => over(own, box(seat))).map(seat => seat.id),
           poor: [...bar.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 40 || b.scrollWidth > b.clientWidth + 1).map(b => b.textContent),
           restart: !bar.querySelector('[data-q="restart"]').disabled };
})()"""
# what the Menu has pressed for the seating, the board's shape and the play area
MENU_LAYOUT = r"""(() => { const on = row => (document.querySelector('#' + row + ' [aria-pressed="true"]') || { dataset: {} }).dataset;
  return [on('seatSeg').seat, on('shapeSeg').shape, document.getElementById('areaBox').hidden ? 'no choice' : on('areaSeg').area]; })()"""
# one seat of the card table: its buttons, whether its lock is on, and whether its cards are turned over
SEAT = r"""seat => { const own = document.getElementById('seat' + seat), lock = own.querySelector('.lk');
  return { shows: own.querySelector('[data-hold]').textContent.trim(), lock: lock ? lock.getAttribute('aria-pressed') : 'none', open: own.classList.contains('all') }; }"""
# a count that was said: is it still waiting, and what the clock shows on the Agree buttons, in words and in the middle
CLAIM = r"""(() => { const saved = JSON.parse(localStorage.getItem('cribbage-board-v1')), claim = saved.cg && saved.cg.chk;
  return { state: !claim ? 'none' : claim.open ? 'checked' : 'waiting', says: claim ? claim.x : null,
           buttons: [...document.querySelectorAll('.clock')].map(b => b.closest('.seat').id + ' ' + b.textContent.trim()),
           drained: [...document.querySelectorAll('.clock')].map(b => +(1 - b.style.getPropertyValue('--left')).toFixed(1)),
           ticks: [...new Set([...document.querySelectorAll('.tick')].map(t => +t.textContent))],
           middle: document.querySelectorAll('#cgMid .tick').length, big: document.querySelectorAll('.ppts').length };
})()"""
# the points of a card played, large over a seat: what they say, over which seat they lie, and whether taps pass through
PLAY_POINTS = r"""(() => [...document.querySelectorAll('.ppts')].map(shown => {
  const box = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }, own = box(shown);
  const seat = [...document.querySelectorAll('#tbl .seat')].find(place => box(place).every((edge, i) => Math.abs(edge - own[i]) <= 1));
  return (seat ? seat.id : 'no seat') + ': ' + shown.querySelector('b').textContent + ' ' + shown.querySelector('span').firstChild.textContent + ', ' + shown.querySelector('small').textContent
       + (getComputedStyle(shown).pointerEvents === 'none' ? '' : ' (takes taps)');
}))()"""
# the key at the bottom left of the pad: Close, or delete
CORNER_KEY = """(() => { const key = document.querySelector('#cgPadK [data-k="x"], #cgPadK [data-k="b"]'); return key.dataset.k + ' ' + key.textContent.trim(); })()"""
# what is shown over a seat must stay inside it, and its words must not lie over its number
OVER_A_SEAT = r"""(() => [...document.querySelectorAll('.hpts')].flatMap(e => {
  // across, the words themselves are measured and not their box: a box can be squeezed narrow while its words run on
  const box = x => x.getBoundingClientRect(), own = box(e), bad = [];
  const words = x => { if (x.tagName.toLowerCase() === 'svg') return box(x); const range = document.createRange(); range.selectNodeContents(x);
    const run = range.getBoundingClientRect(), its = box(x), seat = e.closest('.seat') || e, upright = !/rotate\((-?90)deg\)/.test(seat.style.transform);
    return upright ? { left: Math.min(run.left, its.left), right: Math.max(run.right, its.right), top: its.top, bottom: its.bottom }
                   : { left: its.left, right: its.right, top: Math.min(run.top, its.top), bottom: Math.max(run.bottom, its.bottom) }; };
  const parts = [...e.children].map(words);
  parts.forEach((part, i) => {
    if (part.left < own.left - 1 || part.right > own.right + 1 || part.top < own.top - 1 || part.bottom > own.bottom + 1) bad.push(e.parentElement.id + ': part of it is outside the seat');
    parts.slice(i + 1).forEach(other => {
      if (part.left < other.right - 1 && other.left < part.right - 1 && part.top < other.bottom - 1 && other.top < part.bottom - 1) bad.push(e.parentElement.id + ': the words lie over the number');
    });
  });
  return bad;
}))()"""
# the play panel of the card table: where it is, how far it is turned, and whether it keeps clear of the board
PLAY_PANEL = r"""(() => {
  const box = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const turnOf = e => +((e.style.transform.match(/rotate\((-?\d+)deg\)/) || [0, 0])[1]);
  const words = document.getElementById('cgMid'), panel = document.getElementById('cgPan'), board = document.getElementById('board'), app = box(document.getElementById('app'));
  const inside = (a, b) => a[0] >= b[0] - 1.5 && a[1] >= b[1] - 1.5 && a[0] + a[2] <= b[0] + b[2] + 1.5 && a[1] + a[3] <= b[1] + b[3] + 1.5;
  const apart = (a, b) => a[0] >= b[0] + b[2] - 1.5 || b[0] >= a[0] + a[2] - 1.5 || a[1] >= b[1] + b[3] - 1.5 || b[1] >= a[1] + a[3] - 1.5;
  const seats = [...document.querySelectorAll('#tbl .seat')].map(seat => ({ turn: turnOf(seat), box: box(seat) }));
  return { turn: turnOf(words), words: box(words), panel: panel.hidden ? null : box(panel), board: box(board), seats,
           fits: panel.hidden ? inside(box(words), box(board)) : inside(box(words), box(panel)) && inside(box(panel), app) && apart(box(panel), box(board)) };
})()"""

HELD = 1200                                # a little longer than HOLD_FOR in src/3-tables/limits.js


def tool(pg, what):
    """Taps one line of the ... list in the corner, the way a player does: 'menu', 'card', 'quick', 'race', 'full' or 'undo'.
    Says whether it could: a list or a line that is missing must fail the check that looks for it, not stop the taps."""
    if not pg.locator('#cgTools [data-cg="tools"]').count():
        return False
    pg.click('#cgTools [data-cg="tools"]')
    line = pg.locator(f'#cgTools [data-cg="{what}"]')
    if not line.count():
        pg.click('#cgTools [data-cg="tools"]')                     # shut the list again
        return False
    line.click()
    return True


def open_quick(pg):
    """Opens the quick set-up bar from the ... list, whatever the step before left open."""
    pg.evaluate("document.querySelector('dialog[open]')?.close()")
    pg.evaluate("document.querySelector('#quick:not([hidden]) [data-q=\"x\"]')?.click()")
    return tool(pg, 'quick')


def quick_tap(pg, what, **how):
    """Taps one button of the quick set-up bar, if the bar is open and the button can be tapped."""
    button = pg.locator(f'#quick:not([hidden]) [data-q="{what}"]:not(:disabled)')
    if button.count():
        button.click(**how)


def tap_at(pg, selector):
    """A tap at the middle of a button, whatever lies over it: the way a finger lands."""
    box = pg.locator(selector).first.bounding_box()
    pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)


def open_menu(pg):
    return tool(pg, 'menu')


# ---- read off the Menu's cards ----
# each tab's cards: the card, whether it is open, and what its heading says is set
FOLDS = """(() => Object.fromEntries([...document.querySelectorAll('#mpages .mpage')].map(page => [page.id.slice(5),
  [...page.querySelectorAll('details.gc')].filter(card => !card.hidden).map(card => [card.dataset.card, card.open, card.querySelector('summary small').textContent])])))()"""
# the names of the tiles of one card that are on, in view and have words of their own
LIT_TILES = """card => [...document.querySelectorAll(`#menu [data-card="${card}"] .tiles [aria-pressed="true"], #menu [data-card="${card}"] .tiles input:checked`)]
  .map(control => control.closest('label, button')).filter(tile => tile.dataset.w && !tile.closest('[hidden]')).map(tile => tile.querySelector('.tn').textContent)"""
# the fill and the tick of every tile in view: those that are on, and those that are off
TILE_LOOK = """(() => { const see = tile => { const own = getComputedStyle(tile), mark = getComputedStyle(tile, '::after'); return [own.backgroundColor, mark.content !== 'none' && mark.backgroundImage !== 'none']; };
  const shown = [...document.querySelectorAll('#menu .tiles button, #menu .tile')].filter(tile => tile.getClientRects().length);
  const isOn = tile => tile.matches('[aria-pressed="true"]') || !!tile.querySelector('input:checked');
  return { on: shown.filter(isOn).map(see), off: shown.filter(tile => !isOn(tile)).map(see) }; })()"""
# the pictures: places left empty, the three boards' tracks, and the drawings of the skunk and the pacer
TILE_PICTURES = """(() => { const track = name => (document.querySelector(`#menu [data-i="${name}"] path`) || { getAttribute: () => '' }).getAttribute('d');
  const places = [...document.querySelectorAll('#menu [data-i]')];
  return { count: places.length, empty: places.filter(place => !place.querySelector('svg')).map(place => place.dataset.i), tracks: ['loop', 'classic', 'hill'].map(track),
           skunk: document.querySelector('#menu [data-i="skunk"]').innerHTML.length, pacer: document.querySelector('#menu [data-i="pacer"]').innerHTML }; })()"""
# the names (ids) that more than one thing on the page carries
SAME_NAME = "(() => { const seen = {}; document.querySelectorAll('[id]').forEach(e => (seen[e.id] = (seen[e.id] || 0) + 1)); return Object.entries(seen).filter(([, times]) => times > 1).map(([name, times]) => `${name} (${times} times)`); })()"
# how many words of one tab's cards were looked at, and which of them do not fit their place
CUT_IN_CARDS = """tab => { const all = [...document.querySelectorAll(['.tiles button', '.tile', '.cap', '.why p', '.gc > summary > b'].map(part => `#page-${tab} ${part}`).join())].filter(part => part.getClientRects().length);
  return [all.length, all.filter(part => part.scrollWidth > part.clientWidth + 1 || part.scrollHeight > part.clientHeight + 1).map(part => part.textContent.trim().slice(0, 28))]; }"""

# Runs before the app, for the checks that are not about folding: when the Menu opens, every card in it is opened
UNFOLD = """addEventListener('DOMContentLoaded', () => { const menu = document.getElementById('menu'); if (!menu) return;
  new MutationObserver(() => menu.open && menu.querySelectorAll('details.gc').forEach(card => (card.open = true)))
    .observe(menu, { attributes: true, attributeFilter: ['open'] }); });"""


def tap_shown(pg):
    """A tap on what is shown over a seat, if anything is. A screen that is missing then fails its own check."""
    if pg.locator('.hpts').count():
        pg.locator('.hpts').first.click()


def go_next(pg, button='#next'):
    """Taps Next the way a player has to. With real cards the tap that ends a hand asks to be held, and the button then
    carries the class "holds". Every other Next is a plain tap."""
    asks = pg.evaluate("selector => document.querySelector(selector).classList.contains('holds')", button)
    pg.click(button, delay=HELD if asks else 0)



def game(n=2, **more):
    """What the app saves for a new game with `n` players, the way the current version writes it."""
    return {'n': n, 'v': 6, 'pal': 'theme', 'theme': 'game', 'shape': 'loop', 'scene': True, 'cself': True, 'bg': '#14171d',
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


# what is on the ending: anything cut off or covered, the words in the middle, the bars and the buttons
ENDING = """(()=>{const bad=[],app=document.getElementById('app').getBoundingClientRect(),box=e=>e.getBoundingClientRect(),inside=(a,b,by=1.5)=>a.left>=b.left-by&&a.top>=b.top-by&&a.right<=b.right+by&&a.bottom<=b.bottom+by;
for(const h of document.querySelectorAll('.endSeat,.endPanel')){if(!inside(box(h),app))bad.push('off the screen');for(const e of h.querySelectorAll('b,strong,h2,.endWords,.endTrack,button')){if(!inside(box(e),box(h)))bad.push(e.className+' '+e.textContent+' sticks out');if(e.scrollWidth>e.clientWidth+1&&e.className!=='endTrack')bad.push(e.textContent+' is cut off')}
for(const b of h.querySelectorAll('button')){const r=box(b);if(!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))bad.push(b.textContent+' is covered');if(Math.min(r.width,r.height)<36)bad.push(b.textContent+' is small')}
const bars=h.querySelector('.endBars'),btns=box(h.querySelector('.endBtns')),q=box(bars);if(Math.min(q.right,btns.right)-Math.max(q.left,btns.left)>1&&Math.min(q.bottom,btns.bottom)-Math.max(q.top,btns.top)>1)bad.push('buttons over the bars')}
for(const e of document.querySelectorAll('.endBars b,.endBars strong'))if(parseFloat(getComputedStyle(e).fontSize)<12)bad.push(e.textContent+' is too small to read: '+getComputedStyle(e).fontSize);
const won=document.querySelector('.wonBox');if(!won||!inside(box(won),app))bad.push('no trophy');else if(won.getBoundingClientRect().width<44)bad.push('the trophy is tiny');
return {bad,won:won&&won.querySelector('.wonNear').innerText.replace(/\\s+/g,' '),trophy:!!document.querySelector('.wonCup svg'),holders:document.querySelectorAll('.endBars').length,scores:[...(document.querySelector('.endBars')||document.body).querySelectorAll('strong')].map(e=>+e.textContent),buttons:[...(document.querySelector('.endBtns')||document.body).querySelectorAll('button')].map(e=>e.textContent),sheet:document.getElementById('win').open}})()"""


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

    def page(self, saved=None, size=(390, 844), still=True, decks=None, touch=False, folded=False):
        """A fresh browser. `saved` is what is already on the device (default: nothing, a first visit).
        `still` asks for no animation, so pegs land at once. `decks` are the next deals of the digital cards.
        The Menu's cards fold, and a check can only tap what is in view: unless `folded` is asked for, every card is
        opened as the Menu opens, the way a player would open the one they want."""
        ctx = self.browser.new_context(viewport={'width': size[0], 'height': size[1]}, reduced_motion='reduce' if still else 'no-preference',
                                       service_workers='block', has_touch=touch)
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
        if not folded:
            pg.add_init_script(UNFOLD)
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
        """Tap `n` points for the side `to`: a quick button when there is one, otherwise typed on the pad."""
        if n <= (3 if players == 3 else 5):
            return pg.click(f'#pl{to} [data-n="{n}"]')
        pg.click(f'#pl{to} [data-more]')
        for digit in str(n):
            pg.click(f'#cgPad [data-k="{digit}"]')
        pg.click('#cgPad [data-k="ok"]')

    # ---- opens ----
    def opens(self):
        """Every number of players, every screen size, every way of sitting: the page draws, and nothing is off the screen."""
        want = {2: (2, 2), 3: (3, 3), 4: (2, 2)}        # players: (score panels, tracks). Four play as two teams
        started = [{'s': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 0, 'n': 12}, {'p': 1, 'n': 7}]
        ways = {'side by side': {}, 'around the table': {'rside': False}, 'around the table with the guide off': {'rside': False, 'guide': False},
                'digital cards': {'cards': True}}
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
        with self.part('the ... list is the same on every screen'):
            wrong, seen = [], 0
            ways = {'real cards side by side': (game(2, log=[{'s': 1}]), 'Race view'), 'real cards around the table': (game(2, rside=False, log=[{'s': 1}]), 'Race view'),
                    'real cards with the play area inside the loop': (game(2, rin=True, log=[{'s': 1}]), 'Race view'), 'real cards, 3 players': (game(3, log=[{'s': 1}]), 'Race view'),
                    'digital cards around the table': (self.counting(2), 'Undo'), 'digital cards side by side': ({**self.counting(2), 'cside': True}, 'Undo')}
            for way, (saved, own_line) in ways.items():
                for where, size in SIZES.items():
                    pg = self.page(saved, size)
                    shut = pg.evaluate(TOOLS)
                    if shut['dots']:
                        pg.click('#cgTools [data-cg="tools"]')
                    got = pg.evaluate(TOOLS)
                    seen += 1
                    lines = got['list'] or []
                    if not shut['dots'] or shut['overTitle'] or shut['old'] or lines[-3:] != ['Scorecard', 'Quick set-up', 'Menu'] or own_line not in lines or not got['listFits'] or pg.errors:
                        wrong.append(f"{way}, {where}: the ... is there {shut['dots']}, over the title {shut['overTitle']}, old buttons {shut['old']}, the list {lines}, fits {got['listFits']}; errors {pg.errors}")
                    pg.context.close()
            # from the main screen each line does its work
            pg = self.page(game(2, log=[{'s': 1}]))
            opened = []
            for line in ('menu', 'card'):
                tool(pg, line)
                opened.append(pg.evaluate("(() => { const d = document.querySelector('dialog[open]'); const id = d ? d.id : 'nothing'; d && d.close(); return id; })()"))
            tool(pg, 'race')
            race = not pg.evaluate("document.getElementById('race').hidden")
            open_quick(pg)
            quick = pg.evaluate(QUICK) is not None
            self.ok(f'the ... in the corner opens the same list for real and for digital cards, and the header\'s own buttons are gone ({seen} screens)',
                    not wrong, f'{len(wrong)} wrong: {wrong[:3]}')
            self.ok('from the main screen the list opens the Menu, the scorecard, the race view and the quick set-up bar',
                    opened == ['menu', 'win'] and race and quick and not pg.errors, f'opened {opened}, race view {race}, quick set-up {quick}; errors {pg.errors}')
            pg.context.close()
        with self.part('with real cards around the table, the guide\'s panel is at the dealer\'s side and turned to the dealer'):
            wrong, boards, seen = [], {}, 0
            hand = lambda dealer: [{'s': 1}, {'p': 0, 'n': 3}] + [{'h': 1}] * dealer     # Ann deals first, then each player in turn
            for players in (2, 3, 4):
                for where, size in SIZES.items():
                    for dealer in range(players):
                        for extra, how in (({}, 'beside the board'), ({'rin': True}, 'inside the loop'), ({'shape': 'classic'}, 'the classic board')):
                            pg = self.page(game(players, rside=False, log=hand(dealer), **extra), size)
                            got = pg.evaluate(PLAY_PANEL)
                            seen += 1
                            at = f'{players} players, {where}, {NAMES[dealer]} deals, {how}'
                            seat = got['seats'][dealer]
                            if got['turn'] != seat['turn'] or not got['fits'] or pg.errors:
                                wrong.append(f"{at}: the panel is turned {got['turn']}, the dealer's seat {seat['turn']}; fits {got['fits']}: panel {got['panel']}, board {got['board']}; errors {pg.errors}")
                            if players == 2 and got['panel']:
                                # at the dealer's own end: nearer to the dealer's seat than the board is
                                middle = lambda box: (box[0] + box[2] / 2, box[1] + box[3] / 2)
                                far = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1])
                                if far(middle(got['panel']), middle(seat['box'])) >= far(middle(got['board']), middle(seat['box'])):
                                    wrong.append(f"{at}: the panel {got['panel']} is not at the dealer's end, the board {got['board']} is")
                                boards.setdefault((where, how), set()).add(tuple(got['board'][2:]))
                            pg.context.close()
            jumps = {key: sizes for key, sizes in boards.items() if len(sizes) > 1}    # the board moves over, but keeps its size
            pg = self.page(game(2, rside=False, guide=False, shape='classic', log=hand(1)))
            guide_off = pg.evaluate(PLAY_PANEL)['turn']                 # with the guide off nothing is turned to the dealer
            pg.context.close()
            self.ok(f'with real cards around the table, the guide\'s panel is turned to the dealer and sits at the dealer\'s side, clear of the board ({seen} tables)',
                    not wrong and not jumps and guide_off == 0, f'{len(wrong)} wrong: {wrong[:3]}; the board changes size {jumps}; with the guide off it is turned {guide_off}')
        with self.part('with real cards around the table and the guide off, who leads reads from every seat'):
            # Ann has 12 and Bob 7. With the guide off the panel would face one player only, so the words go where
            # 3-tables/layouts.js says: mirrored inside the loop for two players, or on every player's news line
            wrong = []
            phone, sideways, desktop = SIZES['a phone held upright'], SIZES['a phone held sideways'], SIZES['a desktop']
            cases = [   # players, more settings, screen, mirrored copies, news lines, the panel still says who leads
                (2, {}, phone, 2, 0, True), (2, {}, sideways, 2, 0, True), (2, {}, desktop, 2, 0, True),
                (2, {'shape': 'classic'}, phone, 0, 2, False), (2, {'rin': False}, phone, 0, 2, False), (2, {'shape': 'hill'}, sideways, 0, 2, False),
                (3, {}, phone, 0, 3, False), (3, {'shape': 'classic'}, desktop, 0, 3, False),
                (4, {}, phone, 0, 0, True), (4, {}, sideways, 0, 0, True), (4, {}, desktop, 0, 4, False),      # four on a phone: no room for news lines
                (2, {'shape': 'classic', 'news': False}, phone, 0, 0, True),                                        # the news line switched off in the Menu
                (2, {'guide': True}, phone, 0, 0, False), (3, {'guide': True}, phone, 0, 0, False),                 # with the guide on nothing changes
            ]
            for n, more, size, mirrored, news, in_panel in cases:
                pg = self.page(game(n, log=list(started), **{'rside': False, 'guide': False, **more}), size)
                got = pg.evaluate(TABLE_WORDS)
                leads = 'leads by 5'
                bad = []
                if len(got['mirrored']) != mirrored or any(leads not in words or 'crib' not in words for words in got['mirrored']):
                    bad.append(f"mirrored copies {got['mirrored']}")
                if len(got['news']) != news or any(leads not in words or 'crib' not in words for words in got['news']):
                    bad.append(f"news lines {got['news']}")
                if (leads in got['panel']) != in_panel:
                    bad.append(f"the panel says {got['panel']!r}")
                if mirrored and got['turned'] != got['seat0']:
                    bad.append(f"the mirrored words are turned {got['turned']}, the first seat {got['seat0']}")
                if more.get('guide') is not True and 'Next hand' not in got['buttons']:
                    bad.append(f"the buttons are {got['buttons']}")
                if bad or pg.errors:
                    wrong.append(f'{n} players, {more or "the loop"}, {size[0]}x{size[1]}: {"; ".join(bad)} errors {pg.errors}')
                pg.context.close()
            self.ok(f'with real cards around the table and the guide off, who leads reads from every seat: mirrored in the loop for two, on the news lines otherwise ({len(cases)} tables)',
                    not wrong, wrong[:4])
        with self.part('each front peg carries its mark'):
            marks = "[...document.querySelectorAll('#svg text[id^=x]')].map(t => t.textContent).filter(Boolean).sort().join('')"
            seen = {}
            for what, saved in (('2 players', game(2)), ('3 players', game(3)), ('2 players with no names', game(2, names=['', ''])),
                                ('4 players', game(4)), ('4 players around the table', game(4, rside=False)), ('4 players, another colour set', game(4, pal='classic'))):
                pg = self.page(saved)
                seen[what] = pg.evaluate(marks)
                pg.context.close()
            due = {'2 players': 'AB', '3 players': 'ABC', '2 players with no names': '12', '4 players': '12', '4 players around the table': '12', '4 players, another colour set': '12'}
            self.ok('each front peg carries its mark: the first letter of a name, the number of a player with no name, and 1 and 2 for the two teams of four',
                    seen == due, f'on the pegs {seen}, expected {due}')
        with self.part('a first visit opens, and changing the number of players in the Menu redraws everything'):
            pg = self.page()
            first = pg.evaluate(BOARD)
            seen = []
            open_menu(pg)
            for n in (3, 4, 2):
                pg.click(f'#seg [data-c="{n}"]')
                seen.append((n, pg.evaluate("document.querySelectorAll('#pls .pl').length"), pg.evaluate(BOARD)['tracks'], pg.evaluate("document.querySelectorAll('#names input').length"),
                             pg.evaluate("document.querySelectorAll('#pick button').length")))
            good = first and first['tracks'] == 2 and pg.inner_text('#handN') == 'New game' and seen == [(3, 3, 3, 3, 3), (4, 2, 2, 4, 4), (2, 2, 2, 2, 2)] and not pg.errors
            self.ok('a first visit opens, and changing the number of players in the Menu redraws everything', good, f'{seen} errors {pg.errors}')
            pg.context.close()

    # ---- buttons ----
    def buttons(self):
        """A tap on a score button, or points typed or added up on the pad, move that side's peg, and nobody else's."""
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

                # the pad: its label, a number typed, and points added up with 15 and Run
                label = pg.inner_text('#pl0 [data-more]').strip()
                pg.click(f'#pl{k - 1} [data-more]')
                title = pg.inner_text('#cgPadT')
                for digit in '12':
                    pg.click(f'#cgPad [data-k="{digit}"]')
                says = pg.inner_text('#cgPad [data-k="ok"]').strip()
                pg.click('#cgPad [data-k="ok"]')
                at[k - 1] = [at[k - 1][0] + 12, at[k - 1][0]]
                typed = pg.evaluate(BOARD)['pegs'] == at and not pg.evaluate("document.getElementById('cgPad').open")
                pg.click('#pl0 [data-more]')
                for key in ('fifteen', 'fifteen', 'run', '3'):             # 15 for 2, 15 for 4, and a run of three: 7
                    pg.click(f'#cgPad [data-k="{key}"]')
                summed = pg.inner_text('#cgPadN').strip() + ' / ' + pg.inner_text('#cgPad [data-k="ok"]').strip()
                pg.click('#cgPad [data-k="ok"]')
                at[0] = [at[0][0] + 7, at[0][0]]
                added = pg.evaluate(BOARD)['pegs'] == at
                old_pad = pg.evaluate("!!document.getElementById('more') || !!document.querySelector('[data-f], #grid')")
                low = '4' if n == 3 else '6'
                self.ok(f'{n} players: the {low}+ pad adds the points typed or added up to the right peg, and its old faces are gone',
                        typed and added and label == low + '+' and says == 'Add 12' and summed == '7 / Add 7' and 'add points' in title and not old_pad
                        and self.shown(pg, n) == [x[0] for x in at] and not pg.errors,
                        f"typed {typed}, added up {added}, label {label!r}, title {title!r}, the button said {says!r} then {summed!r}, old pad still there {old_pad}, "
                        f"pegs {pg.evaluate(BOARD)['pegs']}, expected {at}, errors {pg.errors}")
                pg.context.close()
        with self.part('around the table the pad opens at the seat of the player who asked, turned to them'):
            turn = "(id => +(document.getElementById(id).style.transform.match(/rotate\\((-?\\d+)deg\\)/) || [0, 0])[1])"
            inside = """(() => { const r = document.getElementById('cgPad').getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })()"""
            wrong, pads = [], 0
            for where, size in SIZES.items():
                for n in (2, 3, 4):
                    pg = self.page(game(n, guide=False, rside=False, log=[{'s': 1}]), size)
                    tot = [0] * (3 if n == 3 else 2)
                    for seat in range(n):
                        pg.click(f'#seat{seat} [data-more]')
                        seat_turn, pad_turn = pg.evaluate(f"{turn}('seat{seat}')"), pg.evaluate(f"{turn}('cgPad')")
                        fits, title = pg.evaluate(inside), pg.inner_text('#cgPadT')
                        pg.click('#cgPad [data-k="8"]')
                        pg.click('#cgPad [data-k="ok"]')
                        tot[side(seat, n)] += 8
                        front = [x[0] for x in pg.evaluate(BOARD)['pegs']]
                        pads += 1
                        if seat_turn != pad_turn or not fits or front != tot or not title.startswith(NAMES[seat] + ':') or pg.errors:
                            wrong.append(f'{n} players on {where}, seat {seat}: the seat is turned {seat_turn}, its pad {pad_turn}, on the screen {fits}, '
                                         f'title {title!r}, pegs {front}, expected {tot}, errors {pg.errors}')
                    pg.context.close()
            # side by side nobody sits across: the pad stays upright
            pg = self.page(game(2, guide=False, log=[{'s': 1}]))
            pg.click('#pl1 [data-more]')
            upright = pg.evaluate(f"{turn}('cgPad')") == 0 and pg.evaluate(inside)
            pg.context.close()
            self.ok(f'around the table the pad opens at the seat of the player who asked, turned to them, and its points go to that seat ({pads} pads). Side by side it is upright',
                    not wrong and upright and pads == 27, f'side by side upright {upright}; {wrong[:3]}')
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
        with self.part('when a hand is over, every player sees what their side made in it'):
            # hand 1: Ann 12, Bob 7. Hand 2: Ann 6 and 2, Bob 9. Ann dealt first, so the third hand is hers, or Cy's
            played = [{'s': 1}, {'p': 0, 'n': 12}, {'p': 1, 'n': 7}, {'h': 1}, {'p': 0, 'n': 6}, {'p': 1, 'n': 9}, {'p': 0, 'n': 2}]
            cases = {
                'around the table': (game(2, guide=False, rside=False, log=played), '[data-cg="rnext"]', ['seat0 +8 total 20', 'seat1 +9 total 16'], 'seat0 Ann'),
                'side by side': (game(2, guide=False, log=played), '#next', ['pl0 +8 total 20', 'pl1 +9 total 16'], 'pl0 Ann'),
                'four players around the table': (game(4, guide=False, rside=False, log=played), '[data-cg="rnext"]',
                                                  ['seat0 +8 total 20', 'seat1 +9 total 16', 'seat2 +8 total 20', 'seat3 +9 total 16'], 'seat2 Cy'),
                'three players side by side': (game(3, guide=False, log=played + [{'p': 2, 'n': 4}]), '#next', ['pl0 +8 total 20', 'pl1 +9 total 16', 'pl2 +4 total 4'], 'pl2 Cy'),
                'four players side by side': (game(4, guide=False, log=played), '#next', ['pl0 +8 total 20', 'pl1 +9 total 16'], 'pl0 Cy'),
                'long names side by side': (game(3, guide=False, names=['Grandpa Joe', 'Alexandria', 'Bartholomew', 'Dee'], log=played + [{'p': 2, 'n': 24}]), '#next',
                                            ['pl0 +8 total 20', 'pl1 +9 total 16', 'pl2 +24 total 24'], 'pl2 Bartholomew'),
            }
            wrong, untidy, no_dealer, no_pill = [], [], [], []
            for way, (saved, next_hand, due, dealer) in cases.items():
                pg = self.page(saved)
                go_next(pg, next_hand)
                seen, tidy = pg.evaluate(HAND_POINTS), pg.evaluate(OVER_A_SEAT)
                tap_shown(pg)                                           # a tap on the points: who deals takes their place
                points_after, deals, tidy_too = pg.evaluate(HAND_POINTS), pg.evaluate(WHO_DEALS), pg.evaluate(OVER_A_SEAT)
                tap_shown(pg)                                           # a tap on that puts it away, and scores nothing
                after_taps, log_after = pg.evaluate(HAND_POINTS) + pg.evaluate(WHO_DEALS), self.kept(pg)[1]['log']
                pill = pg.evaluate(IN_A_PILL)
                if seen != due or points_after or after_taps or log_after[-1] != {'h': 1} or pg.errors:
                    wrong.append(f'{way}: shown {seen}, expected {due}; after a tap {points_after}, after two {after_taps}, last in the list {log_after[-1]}; errors {pg.errors}')
                if tidy or tidy_too:
                    untidy.append(f'{way}: {tidy + tidy_too}')
                if deals != [dealer + ' deals']:
                    no_dealer.append(f'{way}: shown {deals}, expected {dealer} deals')
                if pill != [dealer]:
                    no_pill.append(f'{way}: in a pill {pill}, expected {dealer}')
                pg.context.close()
            pg = self.page(game(2, guide=False, rside=False, log=played))
            go_next(pg, '[data-cg="rnext"]')
            pg.wait_for_timeout(3500)
            stayed, then = pg.evaluate(HAND_POINTS), pg.evaluate(WHO_DEALS)   # the points go by themselves, and who deals comes
            pg.wait_for_timeout(6300)
            stayed_too = pg.evaluate(WHO_DEALS)                         # and that goes by itself as well
            pg.context.close()
            pg = self.page(game(2, log=[{'s': 1}, {'s': 1}]))          # the guide on, in the middle of a hand: a step is not a hand
            go_next(pg)
            at_a_step = pg.evaluate(HAND_POINTS)
            pg.context.close()
            # the guide on: its own panel says who deals, so the seat does not turn amber and the name has no pill
            guided = {}
            for way, saved, next_hand in (('side by side', game(2, log=played + [{'s': 1}] * 6), '#next'), ('around the table', game(2, rside=False, log=played + [{'s': 1}] * 6), '[data-cg="rnext"]')):
                pg = self.page(saved)
                go_next(pg, next_hand)
                shown = pg.evaluate(HAND_POINTS)
                tap_shown(pg)
                guided[way] = (len(shown), pg.evaluate(WHO_DEALS), pg.evaluate(IN_A_PILL), self.kept(pg)[1]['log'][-1])
                pg.context.close()
            self.ok('when a hand is over, every player sees what their side made in it, large, at their own seat or panel. A tap puts it away, and it goes by itself',
                    not wrong and not stayed and not at_a_step, f'{wrong[:3]}; still there after 3.5 seconds {stayed}; shown after a step {at_a_step}')
            self.ok('what is shown over a seat stays inside it, and in a narrow panel the words go under the number', not untidy, untidy[:4])
            self.ok('with real cards and the guide off, after the points the dealer\'s own place says who deals, until a tap or for a few seconds',
                    not no_dealer and then == ['seat0 Ann deals'] and not stayed_too, f'{no_dealer[:3]}; after 3.5 seconds {then}; still there after 10 seconds {stayed_too}')
            self.ok('with real cards and the guide off, the dealer\'s name stands in an amber pill, and nobody else\'s does', not no_pill, no_pill[:3])
            self.ok('with the guide on, the seat does not say who deals and no name has a pill: the guide says it',
                    all(value == (2, [], [], {'h': 1}) for value in guided.values()), guided)
        with self.part('with real cards, Next hand asks to be held'):
            live = "document.getElementById('live').textContent"
            taps = lambda pg: len(self.kept(pg)[1]['log'])
            wrong = []
            for way, saved, button in (('side by side', game(2, guide=False, log=[{'s': 1}, {'p': 0, 'n': 5}]), '#next'),
                                       ('around the table', game(2, guide=False, rside=False, log=[{'s': 1}, {'p': 0, 'n': 5}]), '[data-cg="rnext"]'),
                                       ('four players around the table', game(4, guide=False, rside=False, log=[{'s': 1}, {'p': 0, 'n': 5}]), '[data-cg="rnext"]'),
                                       ('the guide on, at the last step', game(2, log=[{'s': 1}] * 7), '#next'),
                                       ('the guide on, around the table', game(2, rside=False, log=[{'s': 1}] * 7), '[data-cg="rnext"]')):
                pg = self.page(saved)
                before = taps(pg)
                pg.click(button)                                        # a slip of the thumb
                after_tap, said = taps(pg), pg.evaluate(live)
                pg.click(button, delay=350)                             # let go too soon
                after_short = taps(pg)
                pg.click(button, delay=HELD)                            # held
                kept = self.kept(pg)[1]['log']
                if after_tap != before or 'Hold' not in said or after_short != before or len(kept) != before + 1 or kept[-1] != {'h': 1} or pg.errors:
                    wrong.append(f'{way}: a tap added {after_tap - before} ({said!r}), a short hold {after_short - before}, a hold {len(kept) - before} and the last is {kept[-1]}; errors {pg.errors}')
                pg.context.close()
            pg = self.page(game(2, log=[{'s': 1}]))                    # the steps of the guide before the last are plain taps
            steps = []
            for _ in range(6):
                steps.append(pg.evaluate("document.getElementById('next').classList.contains('holds')"))
                pg.click('#next')
            plain = taps(pg) == 7 and not any(steps)
            pg.focus('#next')
            pg.keyboard.press('Enter')                                  # a keyboard's Enter is no slip of a thumb
            by_keyboard = self.kept(pg)[1]['log'][-1]
            pg.context.close()
            self.ok('with real cards, a tap on Next hand only says to hold it, and holding it ends the hand, once', not wrong, wrong[:3])
            self.ok('the steps of the guide before the last are plain taps, and a keyboard needs no hold', plain and by_keyboard == {'h': 1}, f'asked to be held at the steps {steps}; after Enter the last is {by_keyboard}')
        with self.part('the pad closes from its own corner key'):
            corner = CORNER_KEY
            is_open = "document.getElementById('cgPad').open"
            pg = self.page(game(2, guide=False, log=[{'s': 1}]))
            pg.click('#pl0 [data-more]')
            empty, others = pg.evaluate(corner), pg.evaluate("document.querySelectorAll('#cgPadH .x, #cgPad [data-x]').length")
            press = lambda key, **how: pg.locator(f'#cgPad [data-k="{key}"]').count() and pg.click(f'#cgPad [data-k="{key}"]', **how)
            shut = lambda: pg.evaluate("document.getElementById('cgPad').open && document.getElementById('cgPad').close()")   # so the next tap can be made whatever happened
            press('x')
            closed = not pg.evaluate(is_open)
            shut()
            pg.click('#pl0 [data-more]')
            pg.click('#cgPad [data-k="1"]')
            pg.click('#cgPad [data-k="2"]')
            typed = pg.evaluate(corner)
            press('b')                                                 # a tap takes the last figure back
            after_tap = (pg.inner_text('#cgPadN'), pg.evaluate(is_open))
            press('b', delay=HELD)                                     # held, it closes the pad and adds nothing
            after_hold = (pg.evaluate(is_open), self.kept(pg)[1]['log'])
            shut()
            pg.wait_for_timeout(350)
            pg.click('#pl0 [data-n="2"]')                              # and the next tap counts again
            goes_on = self.kept(pg)[1]['log'][-1]
            pg.click('#pl1 [data-more]')
            pg.click('#cgPad [data-k="cards"]')
            cards_empty = pg.evaluate(corner)
            pg.click('#cgPad [data-k="r:5"]')
            cards_one = pg.evaluate(corner)
            press('b', delay=HELD)
            cards_hold = pg.evaluate(is_open)
            self.ok('the pad\'s corner key reads Close while nothing is entered and closes it. After that a tap takes the last entry back and a hold closes the pad',
                    empty == 'x Close' and not others and closed and typed.startswith('b') and 'hold to close' in typed and after_tap == ('1', True)
                    and after_hold == (False, [{'s': 1}]) and goes_on == {'p': 0, 'n': 2} and cards_empty == 'x Close' and cards_one.startswith('b') and not cards_hold and not pg.errors,
                    f'empty {empty!r} with {others} other close buttons, closes {closed}; typed {typed!r}; after a tap {after_tap}; after a hold {after_hold}; next tap {goes_on}; '
                    f'cards: {cards_empty!r}, {cards_one!r}, open after a hold {cards_hold}; errors {pg.errors}')
            pg.context.close()
        with self.part('the quick set-up bar'):
            words = {'table': 'Around', 'side': 'Side by side', 'loop': 'Loop', 'classic': 'Classic', 'hill': 'Hill', 'in': 'In the loop'}
            taps = [{'s': 1}, {'p': 0, 'n': 3}]
            ways = {'real cards side by side': (game(2, guide=False, log=taps), 'rside', 'rin', '#pl1 [data-n="2"]'),
                    'real cards around the table': (game(2, guide=False, rside=False, log=taps), 'rside', 'rin', '#seat1 [data-n="2"]'),
                    'digital cards around the table': (self.counting(2), 'cside', 'cin', '#seat1 [data-cg="pad:1"]'),
                    'digital cards side by side': ({**self.counting(2), 'cside': True}, 'cside', 'cin', '#seat1 [data-cg="pad:1"]')}
            kept = lambda pg: self.kept(pg)[1]
            wrong, unlike, stays, closes, restarts = [], [], [], [], []
            for way, (saved, seat_key, area_key, beside) in ways.items():
                for where, size in SIZES.items():
                    pg = self.page(saved, size)
                    open_quick(pg)
                    first = pg.evaluate(QUICK)
                    at = f'{way}, {where}'
                    if not first or not first['inside'] or first['onSeats'] or first['poor'] or len(first['chips']) != 3 or pg.errors:
                        wrong.append(f'{at}: {first}; errors {pg.errors}')
                        pg.context.close()
                        continue
                    # Seating: there and back. The bar stays open, and what is saved changes with the chip
                    seatings = []
                    for _ in range(2):
                        quick_tap(pg, 'seat')
                        now = pg.evaluate(QUICK)
                        seatings.append((now and now['chips'][0], kept(pg).get(seat_key), bool(now) and now['inside'] and not now['onSeats']))
                    there, back = seatings
                    if {there[0], back[0]} != {'Around', 'Side by side'} or back[0] != first['chips'][0] or there[1] != (there[0] == 'Side by side') or back[1] != (back[0] == 'Side by side') or not (there[2] and back[2]):
                        stays.append(f'{at}: Seating went {first["chips"][0]} -> {there} -> {back}')
                    # Board: three taps go round the three shapes
                    shapes = []
                    for _ in range(3):
                        quick_tap(pg, 'shape')
                        now = pg.evaluate(QUICK)
                        shapes.append((now and now['chips'][1], kept(pg)['shape']))
                    if shapes != [('Classic', 'classic'), ('Hill', 'hill'), ('Loop', 'loop')]:
                        stays.append(f'{at}: Board went {shapes}')
                    # Play area: a choice only where both places work, and then it goes there and back
                    state = pg.evaluate(QUICK)
                    if not state:                                       # it must still be open after five taps on its chips
                        stays.append(f'{at}: the bar closed by itself')
                        pg.context.close()
                        continue
                    area = state['chips'][2]
                    if not area.endswith('(off)'):
                        quick_tap(pg, 'area')
                        other, saved_area = (pg.evaluate(QUICK) or {'chips': ['', '', 'closed']})['chips'][2], kept(pg).get(area_key)
                        if {area, other} != {'In the loop', 'Beside'} or saved_area != (other == 'In the loop'):
                            stays.append(f'{at}: Play area went {area} -> {other}, saved {saved_area}')
                        quick_tap(pg, 'area')
                    chips = (pg.evaluate(QUICK) or {'chips': 'closed'})['chips']
                    quick_tap(pg, 'all')                   # All settings: the Menu opens, and says the same
                    menu, bar = pg.evaluate("document.getElementById('menu').open") and pg.evaluate(MENU_LAYOUT), pg.evaluate(QUICK)
                    said = [words.get(menu[0]), words.get(menu[1]), 'no choice (off)' if menu[2] == 'no choice' else {'in': 'In the loop', 'side': 'Beside'}.get(menu[2])] if menu else None
                    if said != chips or bar:
                        unlike.append(f'{at}: the bar said {chips}, the Menu says {said}; the bar is still open {bool(bar)}')
                    pg.context.close()
                # a tap beside the bar closes it and does nothing else. The next tap counts again
                pg = self.page(saved)
                before = json.dumps(kept(pg), sort_keys=True)
                open_quick(pg)
                tap_at(pg, beside)
                shut, same = pg.evaluate(QUICK) is None, json.dumps(kept(pg), sort_keys=True) == before and not pg.evaluate("!!document.querySelector('dialog[open]')")
                pg.evaluate("document.querySelector('dialog[open]')?.close()")
                pg.wait_for_timeout(350)
                tap_at(pg, beside)
                counts = json.dumps(kept(pg), sort_keys=True) != before or pg.evaluate("!!document.querySelector('dialog[open]')")
                pg.evaluate("document.querySelector('dialog[open]')?.close()")
                open_quick(pg)
                quick_tap(pg, 'x')
                by_cross = pg.evaluate(QUICK) is None
                open_quick(pg)
                pg.keyboard.press('Escape')
                by_key = pg.evaluate(QUICK) is None
                if not (shut and same and counts and by_cross and by_key):
                    closes.append(f'{way}: a tap beside it closes it {shut} and changes nothing {same}, the next tap counts {counts}; the cross closes it {by_cross}, Esc {by_key}')
                # Restart asks to be held, and the bar stays for the new game
                open_quick(pg)
                so_far = len(kept(pg)['log'])
                quick_tap(pg, 'restart')
                tapped, said = len(kept(pg)['log']), pg.evaluate("document.getElementById('live').textContent")
                quick_tap(pg, 'restart', delay=HELD)
                after = pg.evaluate(QUICK)
                if not so_far or tapped != so_far or 'Hold' not in said or kept(pg)['log'] or not after or after['restart'] or pg.errors:
                    restarts.append(f'{way}: after a tap {tapped} taps are kept ({said!r}), after a hold {len(kept(pg)["log"])}; the bar then {after}; errors {pg.errors}')
                pg.context.close()
            # three and four players: the bar keeps off the seats where the board is wide enough for it
            crowded = []
            for players in (3, 4):
                for way, saved in (('real cards', game(players, guide=False, rside=False, log=taps)), ('digital cards', self.counting(players))):
                    for where, size in SIZES.items():
                        pg = self.page(saved, size)
                        open_quick(pg)
                        got = pg.evaluate(QUICK)
                        narrow = pg.evaluate("document.getElementById('board').getBoundingClientRect().width") < 258   # the bar is never narrower than 250
                        if not got or not got['inside'] or got['poor'] or (got['onSeats'] and not narrow) or pg.errors:
                            crowded.append(f'{players} players, {way}, {where}: {got}; errors {pg.errors}')
                        pg.context.close()
            self.ok('the quick set-up bar opens from the ... list on the board, inside the screen and off every seat, with buttons big enough to tap', not wrong and not crowded, (wrong + crowded)[:3])
            self.ok('a tap on a chip moves the seating, the board or the play area on to its next choice, and the bar stays open', not stays, stays[:3])
            self.ok('the bar and the Menu say the same, and All settings opens the Menu', not unlike, unlike[:3])
            self.ok('the bar closes at its cross, at Esc and at a tap anywhere else, and that tap does nothing more', not closes, closes[:3])
            self.ok('Restart on the bar asks to be held, and then starts the game again', not restarts, restarts[:3])
        with self.part('with the guide on, a button that cannot score in this step says why and adds nothing'):
            pg = self.page(game(2, log=[{'s': 1}]))            # step 1, Deal: nobody can score yet
            pg.click('#pl0 [data-n="2"]')
            why = pg.inner_text('#nudgeT')
            self.ok('with the guide on, a button that cannot score in this step says why and adds nothing',
                    self.shown(pg, 2) == [0, 0] and 'No points in this step' in why and not pg.errors, f'scores {self.shown(pg, 2)}, said {why!r}, errors {pg.errors}')
            pg.context.close()

    # ---- counter ----
    def counter(self):
        """The hand counter, behind "Enter your cards" on the pad: tap four cards and the starter, and it adds the points up."""
        def enter(pg, hand, starter):
            for slot, c in [(4, starter)] + list(enumerate(hand.split())):     # the starter first: it is kept from the hand before
                pg.click(f'#cgPad [data-k="slot:{slot}"]')
                pg.click(f'#cgPad [data-k="r:{RANKS.index(c[:-1]) + 1}"]')
                pg.click(f'#cgPad [data-k="u:{"SHCD".index(c[-1])}"]')

        with self.part('the hand counter'):
            pg = self.page(game(2, guide=False, log=[{'s': 1}]))
            pg.click('#pl0 [data-more]')
            pg.click('#cgPad [data-k="cards"]')
            for hand, starter, kind, points, why in HANDS:
                if (kind == 'crib') != (pg.get_attribute('#cgPad [data-k="kind"]', 'aria-pressed') == 'true'):
                    pg.click('#cgPad [data-k="kind"]')
                enter(pg, hand, starter)
                button, total, lines = pg.inner_text('#cgPad [data-k="ok"]').strip(), pg.inner_text('#cgPadN').strip(), pg.inner_text('#cgPadS').replace('\n', '; ')
                good = button == f'Add {points}' and total == str(points) and pg.is_disabled('#cgPad [data-k="ok"]') == (points == 0)
                self.ok(f'the hand counter finds {points} in {hand} with {starter} as a {kind}', good and not pg.errors,
                        f'the button says {button!r} and the total {total}; the app found: {lines}; it should be {points}: {why}')
            # "Add": the 1-point hand goes to Ann, then the 29 to Bob
            seen = []
            for to, (hand, starter) in ((0, ('2S 4H 6C JD', 'QD')), (1, HANDS[0][:2])):
                if to:
                    pg.click(f'#pl{to} [data-more]')
                    pg.click('#cgPad [data-k="cards"]')
                enter(pg, hand, starter)
                pg.click('#cgPad [data-k="ok"]')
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
            go_next(pg)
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
            open_menu(pg)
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
            won = lambda: pg.locator('.wonBox').count() == 1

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
                step('Deal'); go_next(pg)
                step('Fill the crib'); go_next(pg)
                step('Turn the starter')
                if hand.get('cut'):
                    add(dealer, hand['cut'])
                go_next(pg)
                step('Play the cards')
                for seat, pts in hand['play']:
                    add(seat, pts)
                if max(tot) >= GOAL:
                    break
                go_next(pg)
                for i in range(1, n + 1):
                    seat = (dealer + i) % n
                    step(f'Count {NAMES[seat]}’s hand')
                    if hand['count'][seat]:
                        add(seat, hand['count'][seat])
                    if max(tot) >= GOAL:
                        break
                    go_next(pg)
                if max(tot) >= GOAL:
                    break
                step('Count the crib')
                if hand['crib']:
                    add(dealer, hand['crib'])
                go_next(pg)
                if not still:
                    pg.wait_for_timeout(1700)                 # let the pegs finish hopping
                b = pg.evaluate(BOARD)
                if tot != g['after'][h] or b['pegs'] != [[tot[p], was[p]] for p in range(k)]:
                    wrong.append(f"after hand {h + 1}: scores {tot}, the script says {g['after'][h]}; pegs {b['pegs']}, expected {[[tot[p], was[p]] for p in range(k)]}")
            with contextlib.suppress(Exception):
                pg.wait_for_selector('.wonBox', timeout=4000)
            pg.wait_for_timeout(100)
            ending = pg.evaluate(ENDING)
            b = pg.evaluate(BOARD)
            pg.locator('[data-cg="card"]').first.click()
            title, says = pg.inner_text('#winT'), pg.inner_text('#winP')
            race = pg.evaluate("(document.querySelector('#card svg.race')||{getAttribute:()=>''}).getAttribute('aria-label')")
            due = [', '.join(str(a[p]) for a in g['after']) for p in range(k)]
            self.ok(name, not wrong and won() and tot == g['after'][-1] and b['pegs'] == [[tot[p], was[p]] for p in range(k)] and not pg.errors,
                    f"{wrong[:3]}; the ending is there: {won()}; scores {tot}; pegs {b['pegs']}; errors {pg.errors}")
            pg.click('#win [data-x]')
            due_name = {2: 'Bob wins!', 3: 'Ann wins!', 4: 'Bob and Dee win!'}[n]
            self.ok(f'{n} players: with real cards the ending has the winner\'s name, every score and the three buttons',
                    ending['won'] == due_name and ending['scores'] == g['after'][-1] and ending['buttons'] == ['Count on', 'Play again', 'Scorecard'] and not ending['bad'] and not ending['sheet'], f'{ending}; expected {due_name!r}, {g["after"][-1]}')
            self.ok(f'{n} players: the scorecard names the winner and the score, and has every hand\'s running score',
                    g['title'] in title and g['says'] in says and all(d in race for d in due),
                    f'the sheet says {title!r} and {says!r}, expected {g["title"]!r} and {g["says"]!r}; the scorecard reads {race!r}, expected {due}')
            if still:
                pg.locator('[data-cg="again"]').first.click()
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
                pg.click('[data-cg="card"]')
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
            # the panel is turned to the dealer, who sits at one end of a wide screen: the row is a row as the dealer sees it
            row = pg.evaluate("""(()=>{const r=document.querySelector('#cgMid .rtb');if(!r)return null;const b=[...r.children].map(e=>e.getBoundingClientRect());
const onItsSide=/rotate\\((-?90)deg\\)/.test(document.getElementById('cgMid').style.transform),top=x=>onItsSide?x.left:x.top,height=x=>onItsSide?x.width:x.height;
return {flex:getComputedStyle(r).display,n:b.length,tall:b.every(x=>height(x)>=44),inRow:b.every(x=>Math.abs(top(x)-top(b[0]))<2)}})()""")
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
            open_menu(pg)
            pg.click('#seg [data-c="3"]')
            pg.fill('#n1', 'Zed')
            pg.click('#themes summary >> nth=0')            # Nature, where Campfire is
            pg.click('[data-theme="camp"]')
            pg.click('#shapeSeg [data-shape="hill"]')
            pg.click('#menu .mtop [data-x]')
            pg.click('#pick [data-deal="1"]')
            for _ in range(3):
                go_next(pg)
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
                    not same and was['pegs'] == [[3, 0], [0, -1], [3, 2]] and 'Zed' in was['screen'] and 'Play the cards' in was['screen'] and was['look'].startswith('Campfire, on the hill board') and not pg.errors,
                    f"different after reopening: {same}; before: pegs {was['pegs']}, look {was['look']!r}; errors {pg.errors}")
            pg.click('#pl1 [data-n="3"]')
            go_next(pg)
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
                open_menu(pg)
                look = pg.inner_text('#themeS')
                for n in (3, 4, 2):
                    pg.click(f'#seg [data-c="{n}"]')
                    if old['log']:
                        pg.click(f'#seg [data-c="{n}"]')       # in the middle of a game it asks first
                    seen.append((n, pg.evaluate("document.querySelectorAll('#pls .pl').length"), drawn(pg), pg.evaluate("document.querySelectorAll('#names input').length")))
                    pg.click('#menu .mtop [data-x]')
                    open_menu(pg)                          # the Menu must open again
                _, s = self.kept(pg)
                self.ok(f'a game saved by {which} opens with its scores and its classic look, and can change its number of players',
                        seen == [(3, 3, 3, 3), (4, 2, 2, 4), (2, 2, 2, 2)] and first == ([7, 0] if old['log'] else [0, 0]) and look.startswith('Classic, on the classic board')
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
                if before and not dig:
                    go_next(pg)
                else:
                    pg.click('[data-cg^="deal"], #pick [data-deal="0"]' if not before else '.seat [data-card]')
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

    # ---- the Menu ----
    def menu(self):
        """The tabs, a swipe between them, and what the choices under Pegs and Reading do."""
        in_view = "(()=>{const p=document.getElementById('mpages'),l=p.getBoundingClientRect().left;return [[...p.children].find(e=>Math.abs(e.getBoundingClientRect().left-l)<3)?.id.slice(5),document.querySelector('#mtabs [aria-selected=true]').dataset.tab,document.querySelectorAll('#mtabs [aria-selected=true]').length]})()"
        for where, size in SIZES.items():
            with self.part(f"the Menu's tabs on {where}"):
                pg = self.page(game(2), size, touch=True)
                open_menu(pg)
                seen, wide = [], []
                for tab in ('play', 'theme', 'pegs', 'reading', 'players'):
                    pg.click(f'#mtabs [data-tab="{tab}"]')
                    pg.wait_for_timeout(120)
                    seen.append(pg.evaluate(in_view) == [tab, tab, 1])
                    wide += pg.evaluate(f"(()=>{{const p=document.getElementById('page-{tab}');return p.scrollWidth>p.clientWidth+1?['{tab}']:[]}})()")
                self.ok(f"every tab of the Menu brings up its page, and nothing on it is too wide, on {where}", all(seen) and not wide and not pg.errors, f'right page: {seen}; too wide: {wide}; errors {pg.errors}')
                if where != 'a desktop':
                    glass, b = pg.context.new_cdp_session(pg), pg.locator('#mpages').bounding_box()
                    x, y = b['x'] + b['width'] * 0.85, b['y'] + b['height'] * 0.6
                    send = lambda kind, at: glass.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': at, 'y': y}] if at else []})
                    send('touchStart', x)
                    for step in range(1, 13):
                        send('touchMove', x - b['width'] * 0.055 * step)
                        pg.wait_for_timeout(16)
                    send('touchEnd', None)
                    pg.wait_for_timeout(900)
                    self.ok(f'a swipe turns to the next page and marks its tab, on {where}', pg.evaluate(in_view) == ['play', 'play', 1], f'page in view, tab marked, tabs marked: {pg.evaluate(in_view)}')
                pg.context.close()
        # ---- the Menu's cards: they fold, say what is set, and explain what is on ----
        with self.part("the Menu's cards fold"):
            pg = self.page(game(2), folded=True)
            open_menu(pg)
            folds = pg.evaluate(FOLDS)
            first = {'players': 'players', 'play': 'how', 'theme': 'theme', 'pegs': 'pegs', 'reading': 'reading'}
            wrong = [f'{tab}: {card} is {"open" if is_open else "folded"}' for tab, on_tab in folds.items() for card, is_open, _ in on_tab if is_open != (card == first.get(tab))]
            self.ok('the Menu opens with the first card of each tab open and the others folded', sum(len(on_tab) for on_tab in folds.values()) == 13 and not wrong, f'{wrong}; the cards: {folds}')
            pg.click('#mtabs [data-tab="play"]')
            pg.wait_for_timeout(300)
            board = lambda: pg.evaluate("(() => { const card = document.querySelector('#page-play [data-card=\"board\"]'); return [card.open, card.querySelector('[data-shape=\"hill\"]').checkVisibility()]; })()")
            steps = [board()]
            for _ in range(2):
                with contextlib.suppress(Exception):                        # a heading that cannot be tapped fails the check below, not the taps
                    pg.locator('#page-play [data-card="board"] > summary').click(timeout=1500)
                steps.append(board())
            self.ok('a tap on a heading opens its card, and another tap folds it again', steps == [[False, False], [True, True], [False, False]], f'open, and its tiles in view: at first, after one tap, after two: {steps}')
            pg.evaluate("document.querySelector('#page-play [data-card=\"board\"]').open = true")
            pg.click('#menu [data-x]')
            open_menu(pg)
            pg.wait_for_timeout(200)
            self.ok('a card stays open or folded as it was left, while the app is open', board() == [True, True] and pg.evaluate(FOLDS)['play'][2][1] is False and not pg.errors,
                    f'the Board card after the Menu was shut and opened again: {board()}; Extras open: {pg.evaluate(FOLDS)["play"][2][1]}; errors {pg.errors}')
            pg.context.close()
        with self.part("what the cards' headings say"):
            pg = self.page(game(2))
            open_menu(pg)
            says = lambda: {card: pg.evaluate(f"document.querySelector('#menu [data-card=\"{card}\"] summary small').textContent") for card in ('players', 'seating', 'how', 'board', 'extras')}
            at_first = says()
            pg.click('#mtabs [data-tab="play"]')
            pg.wait_for_timeout(300)
            pg.click('#shapeSeg [data-shape="hill"]')
            pg.click('#fx')                                                # Effects: off
            pg.click('#mtabs [data-tab="players"]')
            pg.wait_for_timeout(300)
            pg.fill('#n0', 'Zed')
            pg.wait_for_timeout(150)
            after = says()
            due = {'players': '2 players: Ann, Bob', 'seating': 'Side by side', 'how': 'Real cards, Guide', 'board': 'Loop, Beside the board', 'extras': 'Effects, Skunk'}
            self.ok("a card's heading says what is set in it, and follows each change at once",
                    at_first == due and after == {**due, 'players': '2 players: Zed, Bob', 'board': 'Hill', 'extras': 'Skunk'} and not pg.errors, f'at first {at_first}; after Hill, Effects off and a new name {after}; errors {pg.errors}')
            pg.context.close()
        with self.part('the tiles: a line, a tick and a picture'):
            pg = self.page(game(2))
            open_menu(pg)
            pg.click('#mtabs [data-tab="play"]')
            pg.wait_for_timeout(300)
            lines = lambda card: pg.evaluate(f"[...document.querySelectorAll('#menu [data-card=\"{card}\"] .why:not([hidden]) p')].map(p => [p.querySelector('b').textContent, p.textContent])")
            lit = lambda card: pg.evaluate(LIT_TILES, card)
            seen = [('Extras at first', lit('extras'), lines('extras'))]
            pg.click('#sk')
            pg.wait_for_timeout(60)                                         # the lines are written a moment after the tap, once the change is made
            seen.append(('Extras after a tap on Skunk', lit('extras'), lines('extras')))
            pg.click('#fx')
            pg.wait_for_timeout(60)
            seen.append(('Extras after a tap on Effects', lit('extras'), lines('extras')))
            seen.append(('How you play with real cards', lit('how'), lines('how')))
            pg.click('#modeSeg [data-mode="dig"]')
            pg.wait_for_timeout(150)
            seen.append(('How you play with digital cards', lit('how'), lines('how')))
            wrong = [f'{what}: lit {on}, lines for {[name for name, _ in said]}' for what, on, said in seen if on != [name for name, _ in said] or any(len(words) < len(name) + 12 for name, words in said)]
            kinds = [len(on) for _, on, _ in seen]
            skunk = [words for _, _, said in seen for name, words in said if name == 'Skunk']
            self.ok('under the tiles, each thing that is on has its line, and what is off or hidden has none',
                    not wrong and kinds[0] != kinds[1] and kinds[1] != kinds[2] and 'Guide' in seen[3][1] and 'Guide' not in seen[4][1] and 'Digital cards' in seen[4][1] and (not skunk or 'skunk line' in skunk[0]) and not pg.errors,
                    f'{wrong}; tiles lit at each step {[on for _, on, _ in seen]}; errors {pg.errors}')
            look = pg.evaluate(TILE_LOOK)
            self.ok('a tile that is on is filled and carries a tick, and one that is off has neither',
                    len(look['on']) >= 4 and len(look['off']) >= 4 and all(tick and fill != 'rgba(0, 0, 0, 0)' for fill, tick in look['on']) and not any(tick or fill != 'rgba(0, 0, 0, 0)' for fill, tick in look['off']),
                    f'fill and tick of the tiles that are on {look["on"]}, and of those that are off {look["off"]}')
            pics = pg.evaluate(TILE_PICTURES)
            ends = [[float(v) for v in re.findall(r'-?\d+\.?\d*', d)] for d in pics['tracks']]
            climbs = bool(ends[2]) and ends[2][1] - ends[2][-1] > 20                 # the hill's track ends well above where it starts
            pg.click('#mtabs [data-tab="theme"]')
            pg.wait_for_timeout(300)
            pg.evaluate("document.querySelector('#themes [data-theme=\"stars\"]').closest('details').open = true")
            pg.click('#themes [data-theme="stars"]')
            pg.wait_for_timeout(150)
            pacer_now = pg.evaluate("document.querySelector('#menu [data-i=\"pacer\"]').innerHTML")
            self.ok("every heading and tile has its picture: each board's own track, the app's skunk, and the pacer of the theme in use",
                    not pics['empty'] and pics['count'] > 30 and all(pics['tracks']) and len(set(pics['tracks'])) == 3 and climbs and pics['skunk'] > 1000 and len(pics['pacer']) > 100 and pacer_now != pics['pacer'] and not pg.errors,
                    f'without a picture {pics["empty"]}; {pics["count"]} places; the three tracks differ: {len(set(pics["tracks"])) == 3}; the hill climbs: {climbs}; the skunk drawing is {pics["skunk"]} long; the pacer changed with the theme: {pacer_now != pics["pacer"]}; errors {pg.errors}')
            pg.context.close()
        with self.part('what belongs to one choice shows only with it'):
            pg = self.page(game(2))
            open_menu(pg)
            pg.click('#mtabs [data-tab="play"]')
            pg.wait_for_timeout(300)
            boxes = lambda: pg.evaluate("['realBox', 'digBox', 'costBox', 'areaBox'].filter(id => document.getElementById(id).getClientRects().length).join(' ')")
            seen = [boxes()]
            for tap in ('[data-shape="classic"]', '[data-shape="loop"]', '#modeSeg [data-mode="dig"]', '#cntSeg [data-cnt="self"]', '#dcm'):
                if pg.locator(tap).is_visible():
                    pg.click(tap)
                pg.wait_for_timeout(120)
                seen.append(boxes())
            muggins_on = pg.is_checked('#dcm')
            due = ['realBox areaBox', 'realBox', 'realBox areaBox']
            self.ok('what belongs to one choice shows only with it: the guide with real cards, the play area where there is a choice, the muggins cost with muggins',
                    seen[:3] == due and seen[3].split()[0] == 'digBox' and 'realBox' not in seen[3] and ('costBox' in seen[5]) == muggins_on and ('costBox' in seen[4]) != muggins_on and not pg.errors,
                    f'boxes in view: at first, classic, loop, digital, you count, a tap on Muggins: {seen}; muggins on at the end: {muggins_on}; errors {pg.errors}')
            pg.context.close()
        with self.part("no word in the Menu's cards is cut off"):
            cut, looked = [], 0
            for where, size in SIZES.items():
                for n, digital in ((2, False), (3, False), (4, False), (2, True), (3, True)):
                    pg = self.page(game(n, names=LONG[:n], **({'cards': True} if digital else {})), size)
                    if open_menu(pg) is False:
                        cut.append(f'{where}, {n} players{", digital" if digital else ""}: the Menu did not open')
                    for tab in ('players', 'play', 'theme', 'pegs', 'reading'):
                        if pg.locator(f'#mtabs [data-tab="{tab}"]').is_visible():
                            pg.click(f'#mtabs [data-tab="{tab}"]')
                            pg.wait_for_timeout(250)
                        found = pg.evaluate(CUT_IN_CARDS, tab)
                        looked += found[0]
                        cut += [f'{where}, {n} players{", digital" if digital else ""}, {tab}: {word}' for word in found[1]]
                    if pg.errors:
                        cut.append(f'{where}, {n} players: {pg.errors}')
                    pg.context.close()
            self.ok("no word in the Menu's cards is cut off: tiles, headings, boxes and lines, at three sizes, for 2, 3 and 4 players, with real and digital cards", looked > 600 and not cut, f'{looked} looked at; cut off: {cut[:6]}')
        with self.part('no two things on the page carry the same name'):
            # the sky behind the board once carried the name of the Skunk switch, and the Menu then showed the skunk as off
            twice = []
            for what, saved, decks in (('2 players', game(2, log=[{'s': 1}, {'p': 0, 'n': 7}]), None), ('3 players', game(3), None), ('4 players', game(4), None), ('digital cards', game(2, cards=True), None),
                                       ('a pacer', game(2, pacer=True, log=[{'s': 1}, {'p': 0, 'n': 7}]), None), ('theme pegs', game(2, theme='race', themePegs=True), None)):
                pg = self.page(saved, decks=decks)
                open_menu(pg)
                twice += [f'{what}: {name}' for name in pg.evaluate(SAME_NAME)]
                pg.context.close()
            self.ok('no two things on the page carry the same name, with the Menu open, for 2 to 4 players, digital cards, a pacer and theme pegs', not twice, f'named more than once: {twice[:8]}')
        with self.part('the choices under Pegs and Reading'):
            pg = self.page(game(2, theme='xmas', log=[{'s': 1}, {'p': 0, 'n': 7}]))
            open_menu(pg)
            peg = lambda: pg.evaluate("(()=>{const g=document.getElementById('g00').innerHTML;return g.includes('#f2c14e')?'theme':document.getElementById('g10').innerHTML.includes('<rect')?'shapes':'round'})()")
            kinds = []
            for kind in ('theme', 'shapes', 'round'):
                pg.click(f'[data-pegs="{kind}"]')
                kinds.append(peg())
            beads = lambda: pg.evaluate("document.querySelectorAll('#beads g').length")
            on = beads()
            pg.click('#edging')
            off = beads()
            pg.click('#solid')
            solid = pg.evaluate("document.body.classList.contains('easyread')")
            pg.click('[data-pegs="theme"]')
            pg.reload()
            pg.wait_for_timeout(300)
            self.ok('Pegs offers circles, shapes and theme pegs, and Reading can turn off the edging and make the panels solid; all of it is kept', kinds == ['theme', 'shapes', 'round'] and on > 20 and off == 0 and solid and peg() == 'theme' and beads() == 0 and not pg.errors,
                    f'pegs {kinds}; edging {on} then {off}; solid {solid}; after reopening: pegs {peg()}, edging {beads()}; errors {pg.errors}')
            pg.context.close()
        with self.part('race cars point where they are going'):
            nose = []
            for score, due in ((5, 270), (50, 90), (68, 90), (114, 270)):
                pg = self.page(game(2, theme='race', themePegs=True, log=[{'s': 1}, {'p': 0, 'n': 1}, {'p': 0, 'n': score - 1}]), (1280, 800))
                angle = pg.evaluate("+/rotate\\((-?[\\d.]+)/.exec([...document.querySelectorAll('#g00:not(.bk) .turns,#g01:not(.bk) .turns')].map(e=>e.getAttribute('transform')).join())[1]")
                nose.append((score, round(angle) % 360, due))
                pg.context.close()
            self.ok('race cars point where they are going', all(min(abs(a - d), 360 - abs(a - d)) < 12 for _, a, d in nose), f'score, angle, expected: {nose}')
        with self.part('the old starry Classic'):
            pg = self.page({**game(2, theme='classic', shape='classic', scene=True, log=[{'s': 1}, {'p': 0, 'n': 7}]), 'v': 5})
            self.ok('a game saved with Classic and its starry night opens as Stargazing, with its scores', pg.evaluate("document.querySelector('#menu [data-theme][aria-pressed=true]').dataset.theme") == 'stars' and self.shown(pg, 2) == [7, 0] and not pg.errors, f'errors {pg.errors}')
            pg.context.close()

        with self.part('a theme that is gone'):
            pg = self.page(game(2, theme='rails', shape='loop', scene=True, log=[{'s': 1}, {'p': 0, 'n': 7}]))
            lit = pg.evaluate("[...document.querySelectorAll('#menu [data-theme][aria-pressed=true]')].map(b=>b.dataset.theme)")
            page_ = pg.evaluate("(()=>{for(const e of [document.documentElement,document.body]){const v=getComputedStyle(e).getPropertyValue('--bg').trim();if(v)return v}})()")
            self.ok('a game saved with the railway, a theme that is gone, opens on Classic with its scores', lit == ['classic'] and page_ == '#18263f' and self.shown(pg, 2) == [7, 0] and not pg.errors, f'lit {lit}, page {page_}, errors {pg.errors}')
            pg.context.close()

        with self.part("the words on every player's colour stand out from it"):
            themes = re.findall(r'^  (\w+): \{$', open(os.path.join(ROOT, 'src', '3-tables', 'themes.js'), encoding='utf-8').read(), re.M)
            table = open(os.path.join(ROOT, 'src', '3-tables', 'colour-sets.js'), encoding='utf-8').read()
            sets = re.findall(r'^  (\w+): \{$', table, re.M)
            to_pick = re.findall(r"colour: '(#\w+)'", table)
            looks = [(f'the theme {t}', {'theme': t}) for t in themes] + [(f'the colour set {x}', {'pal': x}) for x in sets]
            looks += [(f'your own colours {to_pick[i:i + 3]}', {'pal': 'own', 'own': to_pick[i:i + 3]}) for i in range(0, len(to_pick) - 2, 3)]
            faint, panels = [], 0
            for name, look in looks:
                for way in ({}, {'rside': False}, {'cards': True}):                # side by side, around the table, digital cards
                    pg = self.page(game(3, log=[{'s': 1}, {'p': 0, 'n': 12}, {'p': 1, 'n': 7}, {'p': 2, 'n': 3}], **look, **way))
                    found = pg.evaluate(WORDS_ON_COLOURS)
                    panels += len({f['where'] for f in found})
                    faint += [f"{name}{', ' + next(iter(way)) if way else ''}: \"{f['words']}\" on {f['where']} stands out {f['apart']:.1f} to 1" for f in found if f['apart'] < WORDS_CONTRAST - 0.005]
                    if not found:
                        faint.append(f'{name}: no words were found on any colour, so nothing was checked')
                    pg.context.close()
            self.ok(f"the words on every player's colour stand out from it, at least {WORDS_CONTRAST} to 1: every theme, every colour set and every colour to pick ({len(looks)} looks, {panels} panels and seats)",
                    not faint and len(themes) >= 25 and len(sets) >= 5 and len(to_pick) == 9, faint[:6])

    # ---- boards ----
    def boards(self):
        """Every theme on every board shape, for two tracks and for three, upright and sideways."""
        measure = """(()=>{const b=document.getElementById('board');let worst=0,at=0;for(let n=-1;n<=120;n++){const d=Math.max(...b.geo(n));if(d>worst){worst=d;at=n}}return [worst,at]})()"""
        with self.part('every theme draws on every board'):
            pg = self.page(game(2))
            open_menu(pg)
            themes = pg.evaluate("[...document.querySelectorAll('#menu [data-theme]')].map(b=>[b.dataset.theme,b.textContent])")
            shapes = pg.evaluate("[...document.querySelectorAll('#shapeSeg [data-shape]')].map(b=>b.dataset.shape)")
            pg.context.close()
            themes.append(['classic', 'Classic on a plain background'])    # the scenery can be switched off under Theme
            bad, far, count = [], [], 0
            for where in ('a phone held upright', 'a phone held sideways'):
                pg = self.page(game(2), SIZES[where])
                open_menu(pg)
                for n in (2, 3):
                    pg.click(f'#seg [data-c="{n}"]')
                    for theme, title in themes:
                        for shape in shapes:
                            pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click();document.querySelector('#shapeSeg [data-shape={shape}]').click()")
                            if 'plain' in title:
                                pg.evaluate("document.querySelector('#looks [data-bg]').click()")
                            b, (worst, at), label = pg.evaluate(BOARD), pg.evaluate(measure), pg.inner_text('#themeS')
                            count += 1
                            what = f'{title} on the {shape} board, {n} tracks, {where}'
                            scenery = pg.evaluate("!!document.getElementById('under')")
                            if pg.errors or not b or b['tracks'] != n or b['holes'] != 122 * n or b['broken'] or b['pegs'] != [[0, -1]] * n or scenery != ('plain' not in title) or title.split(' on a')[0] not in label:
                                bad.append(f"{what}: errors {pg.errors[:1]}, board {b and (b['tracks'], b['holes'], b['broken'], b['pegs'])}, scenery {scenery}, Menu says {label!r}")
                                pg.errors.clear()
                            if worst > 1:
                                far.append(f'{what}: score {at} is {worst:.1f} away from hole {at}')
                pg.context.close()
            self.ok(f'every theme draws on every board ({len(themes) - 1} themes and one plain, {len(shapes)} boards, 2 and 3 tracks, upright and sideways: {count} boards)',
                    not bad and len(themes) >= 26 and len(shapes) == 3, bad[:4])
            self.ok('on every one of them, score N is on hole N, for every N from the start holes to 120', not far, far[:4])
        with self.part('trails and holes that stand out'):
            pg = self.page(game(3, scene=True, pal='theme', themePegs=True, shape='loop'))
            wrong, looked = [], 0
            for theme, title in themes[:-1]:
                pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click()")
                c = pg.evaluate("(()=>{const s=getComputedStyle(document.documentElement),b=getComputedStyle(document.body);return Object.fromEntries(['lane','hole','p0','p1','p2','rim'].map(k=>[k,(b.getPropertyValue('--'+k)||s.getPropertyValue('--'+k)).trim()]))})()")
                looked += 1
                rim = c['rim'] != 'transparent'
                if lightness(c['lane']) > 93:
                    wrong.append(f"{title}: the board is as good as white ({c['lane']})")
                for k in ('p0', 'p1', 'p2'):
                    if colour_gap(c['lane'], c[k]) < 27:
                        wrong.append(f"{title}: the trail {c[k]} is lost on the board {c['lane']}")
                for k in ('lane', 'p0', 'p1', 'p2'):
                    if colour_gap(c['hole'], c[k]) < 25 and not rim:
                        wrong.append(f"{title}: the holes {c['hole']} are lost on {c[k]} and have no light rim")
                if rim != pg.evaluate("getComputedStyle(document.getElementById('holes')).stroke.startsWith('rgba(255, 255, 255')"):
                    wrong.append(f'{title}: the rim is not drawn')
            self.ok(f'on every theme the board is never white, and every trail and hole stands out from it ({looked} themes)', not wrong and looked == 28 and not pg.errors, wrong[:4] or pg.errors)
            # each player's peg: which are told apart, and which turn with the track
            seen = {}
            for theme in ('beach', 'lake', 'woods', 'july'):
                pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click()")
                seen[theme] = pg.evaluate("(()=>{const g=[0,1,2].map(i=>document.getElementById('g'+i+'0'));return [new Set(g.map(e=>[...e.querySelectorAll('path')].map(p=>p.getAttribute('d')).join())).size,g.map(e=>!!e.querySelector('.turns'))]})()")
            self.ok('Beach, Lake and Woods give each player a peg of their own, July 4th gives everyone the burst, and only the fish and the speedboat turn',
                    seen == {'beach': [3, [False] * 3], 'lake': [3, [True, True, False]], 'woods': [3, [False] * 3], 'july': [1, [False] * 3]}, seen)
            pg.context.close()
        with self.part('theme pegs at the edge'):
            cut = []
            for size, n in (((390, 844), 3), ((390, 844), 2), ((844, 390), 3), ((360, 640), 3)):
                pg = self.page({**game(n, scene=True, pal='theme', themePegs=True, shape='loop', log=[{'s': 1}, {'p': 0, 'n': 29}, {'p': 0, 'n': 29}, {'p': 0, 'n': 7}])}, size)
                for theme, title in themes[:-1]:
                    pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click()")
                    over = pg.evaluate("(()=>{const b=document.getElementById('board').getBoundingClientRect(),g=[0,1].map(i=>document.getElementById('g0'+i)).find(e=>!e.classList.contains('bk')).getBoundingClientRect();return Math.max(b.top-g.top,b.left-g.left)})()")
                    if over > 3:
                        cut.append(f'{title}, {n} players, {size}: {over:.1f} dots')
                pg.context.close()
            self.ok('the tops of the theme pegs are on the board, on the outside track too', not cut, f'{len(cut)} cut: {cut[:6]}')
        with self.part('pegs with a front'):
            wrong, seen = [], 0
            for theme, nose in (('race', -20), ('lake', -18), ('reef', -19)):       # how far the front of the drawing is from its middle
                for shape in ('loop', 'classic', 'hill'):
                    pg = self.page(game(2, guide=False, theme=theme, shape=shape, scene=True, log=[{'s': 1}]))
                    for score in range(1, 120):
                        pg.evaluate("document.querySelector('#pl0 [data-n=\"1\"]').click()")
                        if score % 4 and score not in (31, 61, 91) or shape != 'loop' and score in (30, 60, 90):   # at the end of a row it points into the turn
                            continue
                        off = pg.evaluate("""([score,nose])=>{const holes=[...document.getElementById('holes').getAttribute('d').matchAll(/M(-?[\\d.]+) (-?[\\d.]+)a(-?[\\d.]+)/g)].map(m=>[+m[1]+ +m[3],+m[2]]);
const [a,b]=[holes[score+1],holes[score+2]],g=['g00','g01'].map(i=>document.getElementById(i)).find(e=>!e.classList.contains('bk')).querySelector('.turns');if(!g)return 'it does not turn';
const m=g.transform.baseVal.consolidate()?.matrix||{c:0,d:1},front=[m.c*nose,m.d*nose],to=[b[0]-a[0],b[1]-a[1]];
return Math.abs(Math.round(Math.acos(Math.min(1,(front[0]*to[0]+front[1]*to[1])/Math.hypot(...front)/Math.hypot(...to)))*180/Math.PI))}""", [score, nose])
                        seen += 1
                        if off == 'it does not turn' or off > 25:
                            wrong.append(f'{theme}, {shape} board, score {score}: {off} degrees off')
                    if pg.errors:
                        wrong.append(f'{theme}, {shape}: {pg.errors[:1]}')
                    pg.context.close()
            self.ok(f'a car, a lake boat and a fish point along the track, all the way round every board ({seen} places)', not wrong and seen > 200, f'{len(wrong)} wrong: {wrong[:5]}')
        with self.part('the scenery on long and tall boards'):
            wrong, seen = [], 0
            grows = re.compile(r'^(fir|autumn|fern|tulips|bush|palm|shrooms|reed|topTree|cloud|burst)')
            for size, n in (((844, 390), 4), ((844, 390), 3), ((390, 844), 3), ((390, 844), 4)):
                g = self.counting(n)
                pg = self.page({**g, 'scene': True, 'shape': 'loop'}, size)
                for theme, title in themes[:-1]:
                    pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click();document.querySelector('#shapeSeg [data-shape=loop]').click()")
                    pieces = [(p, [int(v) for v in b.split()]) for p, b in pg.evaluate("[...document.querySelectorAll('#under [data-piece]')].map(e=>[e.dataset.piece,e.dataset.box])")]
                    seen += len(pieces)
                    at = f'{title}, {n} players, {size}'
                    single = [(p, b) for p, b in pieces if not grows.search(p)]
                    for i, (p, a) in enumerate(single):
                        if sum(p == q for q, _ in single) > 2:
                            wrong.append(f'{at}: {p} is there more than twice')
                        for q, b in single[i + 1:]:
                            if min(a[2], b[2]) - max(a[0], b[0]) > 3 and min(a[3], b[3]) - max(a[1], b[1]) > 3:
                                wrong.append(f'{at}: {p} lies over {q}')
                            if p == q and max(abs(a[0] - b[0]), abs(a[1] - b[1])) < size[0] * 0.12:
                                wrong.append(f'{at}: two of {p} side by side')
                    if pg.errors:
                        wrong.append(f'{at}: {pg.errors[:1]}')
                        pg.errors.clear()
                pg.context.close()
            self.ok(f'on long and tall boards the scenery does not repeat itself: no piece more than twice, none beside its double, none over another ({seen} pieces)', not wrong and seen > 400, f'{len(wrong)} wrong: {wrong[:5]}')
        with self.part('the finish mark'):
            pg = self.page(game(2))
            open_menu(pg)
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
                self.ok(f'tapping +1 a hundred and twenty-one times on the {shape} board walks the peg through every hole to the finish, and the ending comes',
                        not wrong and seen[120][0] == [121, 120] and pg.locator('.wonBox').count() == 1 and not pg.errors,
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

    @staticmethod
    def counting(n, **more):
        """A saved game in which seat 0 dealt, the cards are played, and seat 1 counts first."""
        keep = [cards('8S 7H KS JD'), cards('7S 9H KH 5C'), cards('2S 4H 6C 8D'), cards('AH 3H 7D 9C')][:n]
        crib, starter = cards('2C 3D QC 9S'), card('6D')
        used = sum(keep, []) + crib + [starter]
        table = {'n': n, 'ph': 'count', 'hands': [[]] * n, 'keep': keep, 'crib': crib, 'deck': [c for c in range(52) if c not in used], 'st': starter, 'sel': [[]] * n,
                 'sent': [True] * n, 'seq': [], 'cnt': 0, 'turn': -1, 'pass': [False] * n, 'last': 0, 'rs': True, 'ci': 0, 'msg': 'Now count the hands.'}
        return game(n, **{'cards': True, 'cself': True, 'log': [{'s': 1}] * 5, 'cg': table, **more})

    def fingers(self):
        """Two players touching the card table at the same time. The touches are real ones, sent finger by finger."""
        ann, bob = cards('8S 7H KS JD 2C 3D'), cards('7S 9H KH 5C QC 9S')
        for size in ((390, 844), (844, 390)):
            where = 'upright' if size[0] < size[1] else 'sideways'
            with self.part(f'two players touching at once, phone {where}'):
                pg = self.page(game(2, cards=True), size=size, decks=[stacked(ann + bob, cards('6D'))], touch=True)
                glass, down = pg.context.new_cdp_session(pg), {}

                def send(kind, points):
                    glass.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in points.items()]})

                def press(finger, what):
                    b = pg.locator(what).bounding_box()
                    down[finger] = (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
                    send('touchStart', down)

                def lift(finger):
                    send('touchEnd', {finger: down.pop(finger)})

                def tap(finger, what):
                    press(finger, what)
                    lift(finger)

                shows = lambda seat: pg.evaluate(f"document.getElementById('seat{seat}').className.split(' ').filter(c=>c==='all'||c==='nums').join()")
                tap(1, '#seat0 [data-cg="deal:0"]')
                pg.wait_for_timeout(100)
                dealt = self.kept(pg)[1].get('cg')
                press(1, '[data-hold="0"]')                                     # Ann keeps holding Show
                for c in ('QC', '9S'):                                          # Bob picks two cards meanwhile
                    tap(2, f'[data-card="1:{card(c)}"]')
                    tap(2, f'[data-card="1:{card(c)}"]')
                pg.wait_for_timeout(60)
                picked = sorted(self.kept(pg)[1]['cg']['sel'][1])
                tap(2, '[data-cg="send:1"]')
                pg.wait_for_timeout(60)
                sent = self.kept(pg)[1]['cg']['sent']
                self.ok(f'phone {where}: while one player holds Show, the other can still pick cards and send them to the crib',
                        dealt and picked == sorted(cards('QC 9S')) and sent == [False, True], f'dealt: {bool(dealt)}; Bob picked {picked}; sent {sent}')
                pg.wait_for_timeout(1100)
                self.ok(f"phone {where}: the other player's taps do not end the hold: the cards still turn over", shows(0) == 'all', f"Ann's seat: {shows(0)!r}")
                lift(1)
                tap(1, '[data-hold="0"]')                                       # hide them again
                for c in ('2C', '3D'):
                    tap(1, f'[data-card="0:{card(c)}"]')
                    tap(1, f'[data-card="0:{card(c)}"]')
                tap(1, '[data-cg="send:0"]')
                tap(2, '#seat1 [data-cg="cut"]')
                pg.wait_for_timeout(500)
                press(1, '[data-hold="0"]')
                press(2, '[data-hold="1"]')
                both = (shows(0), shows(1))
                pg.wait_for_timeout(500)
                lift(2)
                half = (shows(0), shows(1))
                pg.wait_for_timeout(700)
                after = (shows(0), shows(1))
                lift(1)
                self.ok(f'phone {where}: two players can hold Show at once, letting go ends only your own, and one second turns the cards during play too',
                        both == ('nums', 'nums') and half == ('nums', '') and after == ('all', '') and not pg.errors, f'both held {both}, one let go {half}, a second later {after}; errors {pg.errors}')
                pg.context.close()
        with self.part('one finger on the count pad'):
            pg = self.page(self.counting(2), touch=True)
            pg.tap('[data-cg="pad:1"]')
            for digit in '12':
                pg.tap(f'#cgPad [data-k="{digit}"]')
            pg.wait_for_timeout(400)
            typed = pg.inner_text('#cgPadN')
            self.ok('a tap with a finger counts once', typed == '12', f'1 and 2 were tapped, the pad shows {typed!r}')
            pg.context.close()

    def layouts(self):
        """The one layout for each way of sitting: every stage of a hand, for 2, 3 and 4 players, on every kind of board and three screens."""
        look = """(()=>{const box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};const out=[];
const inside=(e,frame,what)=>{const q=box(e),r=box(frame);if(q[0]<r[0]-2||q[1]<r[1]-2||q[2]>r[2]+2||q[3]>r[3]+2)out.push(what+': "'+(e.textContent||e.className).slice(0,24)+'" hangs out')};
const apart=(list,what)=>list.forEach((a,i)=>list.slice(i+1).forEach(b=>{const p=box(a),q=box(b);if(Math.min(p[2],q[2])-Math.max(p[0],q[0])>2&&Math.min(p[3],q[3])-Math.max(p[1],q[1])>2)out.push(what+': "'+(a.textContent||a.className).slice(0,20)+'" lies over "'+(b.textContent||b.className).slice(0,20)+'"')}));
const seen=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
const seats=[...document.querySelectorAll('.seat')],mid=document.getElementById('cgMid'),board=document.getElementById('board');
for(const s of seats){for(const e of s.querySelectorAll('.sh>*,.sb button,.nws>span,.hw>span'))if(seen(e))inside(e,s,s.id);
 apart([...s.querySelectorAll('.sh>b,.sh>.hw>span,.sh>.hi,.sh>.got,.sh>strong')].filter(seen),s.id);
 apart([...s.querySelectorAll('.cds>*,.sa button')].filter(seen),s.id)}
const middle=[...mid.querySelectorAll('.fi>*')].filter(seen);middle.forEach(e=>inside(e,board,'the middle'));apart(middle,'the middle');
const ways=e=>[...e.querySelectorAll('[data-cg]')].map(b=>b.dataset.cg.split(':')[0]);
if(!mid.classList.contains('faces'))for(const e of mid.querySelectorAll('button,h3,.pile,.cl,.cnt,.cmf span'))if(seen(e))inside(e,mid,'the panel');
return {out,faces:mid.classList.contains('faces'),middle:mid.innerText.trim(),cards:mid.querySelectorAll('.shc').length,seats:seats.map(s=>({turn:s.classList.contains('turn'),ways:ways(s),count:!!s.querySelector('.hn'),news:!!s.querySelector('.nws'),words:s.querySelector('.hw')?.innerText||'',end:Math.abs(new DOMMatrix(getComputedStyle(s).transform).b)>.5})),panel:ways(mid),hint:mid.querySelector('em,.ask')?.innerText||'',
 slot:(r=>r.map(Math.round))(box(mid)),loop:box(board).map(Math.round)}})()"""
        wrong, sides, apart, seen = [], [], [], 0
        for where, size in {**SIZES, 'wide computer screen': (1920, 900)}.items():
            for n in (2, 3, 4):
                g = self.counting(n)
                t = g['cg']
                playing = {**t, 'ph': 'play', 'hands': [k[1:] for k in t['keep']], 'turn': 1 % n, 'rs': False}
                played = {**playing, 'seq': [{'p': 0, 'c': t['keep'][0][0]}, {'p': 1, 'c': t['keep'][1][0]}], 'cnt': 15, 'last': 1, 'turn': 2 % n, 'did': 'card', 'got': [{'p': 1, 'n': 2, 'w': 'Fifteen'}]}
                stages = {'who deals': (None, 0), 'the crib': ({**t, 'ph': 'crib', 'hands': [k + [t['crib'][i % 4]] for i, k in enumerate(t['keep'])], 'sent': [False] * n}, 2), 'the cut': ({**t, 'ph': 'cut', 'st': -1}, 3), 'the starter': (playing, 4),
                          'the play': (played, 4), 'the count': (t, 5), 'a claim': ({**t, 'chk': {'x': 7}}, 5), 'the check': ({**t, 'chk': {'x': 5, 'open': True, 'paid': True, 'mug': 0}, 'got': [{'p': 0, 'n': 2, 'w': 'Muggins'}]}, 5), 'the end of the hand': ({**t, 'ph': 'done', 'ci': n + 1}, 5)}
                for side in (False, True):
                    for shape in ('loop', 'classic', 'hill') if size[0] < 1900 else ('loop',):
                        pg = None
                        for stage, (cg, steps) in stages.items():
                            saved = {**g, 'cside': side, 'shape': shape, 'cg': cg, 'log': [{'s': 1}] * steps}
                            if pg is None:
                                pg = self.page(saved, size)
                            else:                          # the same browser, with the next stage saved: quicker than a new one
                                pg.evaluate(f"localStorage.setItem({json.dumps(KEY)},{json.dumps(json.dumps(saved))})")
                                pg.reload()
                                pg.wait_for_timeout(60)
                            got = pg.evaluate(look)
                            seen += 1
                            at = f"{stage}, {n} players, {where}, {'side by side' if side else 'around the table'}, {shape}"
                            if got['out'] or pg.errors:
                                wrong.append(f"{at}: {got['out'][:2]}, errors {pg.errors[:1]}")
                                pg.errors.clear()
                            if side:                       # every step's button is by the player it belongs to, once, and the panel says whose step it is
                                ways = [[w for w in s['ways'] if w != 'send'] for s in got['seats']]
                                due = {'the cut': {1 % n: ['cut']}, 'the count': {1 % n: ['pad']}, 'the check': {2 % n: ['take']}, 'the end of the hand': {1 % n: ['next']},
                                       'a claim': {i: ['pad'] if i == 1 else ['agree', 'mug'] for i in range(n) if n < 4 or i != 3}}.get(stage, {})
                                panel = {'who deals': ['cutdeal', 'choose'], 'the cut': ['cut'], 'the count': ['pad']}.get(stage, [])
                                if ways != [due.get(i, []) for i in range(n)] or got['panel'] != panel or got['faces'] or not (got['hint'] or stage == 'who deals') or any(s['words'] or s['news'] or s['count'] for s in got['seats']):
                                    sides.append(f"{at}: in the seats {ways}, in the panel {got['panel']}, in amber {got['hint']!r}")
                            else:                          # the middle holds cards only, for two facing players. Whoever cannot read it has the count in their header
                                blind = [i for i, s in enumerate(got['seats']) if stage == 'the play' and not s['count'] and (not got['cards'] or s['end'] != (n == 2 and size[0] > size[1] or n == 3 and size[0] > size[1]))]
                                if not got['faces'] or blind or not all(s['words'] for s in got['seats'] if stage != 'the check') or (shape != 'loop' and got['cards']):
                                    apart.append(f"{at}: seats {blind} cannot see the count; cards in the middle {got['cards']}; words {[s['words'] for s in got['seats']]}")
                        pg.context.close()
        self.ok(f"the card table: nothing hangs out of its place or lies over something else ({seen} screens: every stage of a hand, every board, both ways of sitting)", not wrong and seen > 400, f'{len(wrong)} wrong: {wrong[:5]}')
        self.ok('side by side, each step has its button by the player it belongs to, and the panel says in amber what to do next', not sides, f'{len(sides)} wrong: {sides[:4]}')
        self.ok('around the table, the middle holds cards only, and every player can read the count and what to do from their own side', not apart, f'{len(apart)} wrong: {apart[:4]}')

    def turns(self):
        """What each player reads and taps around the table: the pad on their side, the wait for a muggins call, who deals."""
        tap = lambda pg, what: (pg.click(what), pg.wait_for_timeout(60))
        words = lambda pg, seat: pg.inner_text(f'#seat{seat} .hw')
        ss = lambda pg, n: [int(pg.inner_text(f'#ss{i}')) for i in range(n)]
        # the words of the others while a count waits: what was said, and the seconds left before it checks itself
        waits = lambda text, says: re.fullmatch(re.escape(says) + r'\. Checks itself in \d+', text) is not None

        def claim(pg, seat, digit):
            tap(pg, f'#seat{seat} [data-cg="pad:{seat}"]')
            pg.click(f'#cgPad [data-k="{digit}"]')
            tap(pg, '#cgPad [data-k="ok"]')
        with self.part('a count around the table'):
            pg = self.page({**self.counting(2), 'log': [{'s': 1}, {'p': 0, 'n': 20}, {'p': 1, 'n': 10}] + [{'s': 1}] * 4})
            claim(pg, 1, 7)
            told = (words(pg, 0), words(pg, 1), pg.locator('#seat0 [data-cg^="agree"]').count(), pg.locator('#seat1 [data-cg^="agree"]').count())
            self.ok('around the table each player reads their own words, and only the others can agree', waits(told[0], 'Bob says 7') and told[1:] == ('You said 7', 1, 0), told)
            tap(pg, '#seat0 [data-cg="agree:0"]')
            paid, pill, news = ss(pg, 2), pg.inner_text('#seat1 .got').split(), pg.inner_text('#seat0 .nws')
            self.ok('"Agree" adds the points by itself: nobody has to find a Take button', paid == [20, 17] and pill == ['+7', 'Hand'] and 'Score 10 + 7 = 17' in news and not pg.errors,
                    f'scores {paid}, expected [20, 17]; beside the score {pill}; the news says {news!r}; errors {pg.errors}')
            pg.wait_for_timeout(3700)
            for _ in range(2):
                tap(pg, '[data-cg="tools"]')                   # the table is drawn again, and it must not come back
            self.ok('what was scored goes away by itself after a few seconds', pg.locator('.got').count() == 0, 'the +7 is still there')
            tap(pg, '#seat1 [data-cg="take"]')
            self.ok('and one tap on either side goes on to the next hand, without adding the points again', ss(pg, 2) == [20, 17] and words(pg, 0) == 'Count your hand' and 'Ann counts' in words(pg, 1), f'scores {ss(pg, 2)}; {words(pg, 0)!r}, {words(pg, 1)!r}')
            for _ in range(2):
                pg.click('[data-cg="tools"]')
                tap(pg, '[data-cg="undo"]')
            self.ok('Undo takes back the check and its points together', ss(pg, 2) == [20, 10] and waits(words(pg, 0), 'Bob says 7') and pg.locator('#seat0 [data-cg^="agree"]').count() == 1, f'scores {ss(pg, 2)}, {words(pg, 0)!r}')
            pg.context.close()
        with self.part('a crib is counted, and one tap deals the next hand'):
            g = self.counting(2)
            pg = self.page({**g, 'cg': {**g['cg'], 'ci': 2}, 'log': g['log'] + [{'s': 1}] * 2})
            claim(pg, 0, 4)
            tap(pg, '#seat1 [data-cg="agree:1"]')
            tap(pg, '#seat1 [data-cg="take"]')
            cg = self.kept(pg)[1]['cg']
            self.ok('a crib is counted, and one tap deals the next hand', cg['ph'] == 'crib' and [len(h) for h in cg['hands']] == [6, 6] and not pg.errors, f"now in {cg['ph']!r}; errors {pg.errors}")
            # it was the first hand, so what each seat made in it is its whole score
            made, scores = pg.evaluate(HAND_POINTS), ss(pg, 2)
            tap_shown(pg)                                     # the app deals, so no seat has to say who does
            after_tap = pg.evaluate(HAND_POINTS) + pg.evaluate(WHO_DEALS) + pg.evaluate(IN_A_PILL)
            self.ok('with digital cards too, when a hand is over every seat shows what it made in the hand',
                    made == [f'seat{seat} +{scores[seat]} total {scores[seat]}' for seat in (0, 1)] and sum(scores) > 0 and not after_tap and not pg.errors,
                    f'shown {made}, scores {scores}, after a tap {after_tap}, errors {pg.errors}')
            pg.context.close()
        with self.part('with three players, muggins'):
            start = {**self.counting(3), 'log': [{'s': 1}] * 5}
            pg = self.page(start)
            claim(pg, 1, 5)                                   # Bob says 5, he has 7
            tap(pg, '#seat0 [data-cg="agree:0"]')
            one = (ss(pg, 3), words(pg, 0), pg.locator('#seat2 [data-cg="mug:2"]').count(), words(pg, 2))
            tap(pg, '#seat2 [data-cg="mug:2"]')
            got = ss(pg, 3)
            self.ok('with three players one Agree does not close the count: the other can still call muggins and takes the points', one[0] == [0, 0, 0] and 'You agreed' in one[1] and one[2] == 1 and waits(one[3], 'Bob says 5') and got == [0, 5, 2] and not pg.errors, f'{one}; after muggins {got}, expected [0, 5, 2]; errors {pg.errors}')
            pg.context.close()
            pg = self.page(start)
            claim(pg, 1, 5)
            tap(pg, '#seat0 [data-cg="agree:0"]')
            pg.wait_for_timeout(5400)
            self.ok('and when nobody answers, the count is checked by itself after five seconds', ss(pg, 3) == [0, 7, 0] and not pg.errors, f'scores {ss(pg, 3)}, expected [0, 7, 0]')
            pg.context.close()
        with self.part('the count pad stands on the side of the player who counts'):
            wrong = []
            for size, side, n in [(size, side, 2) for size in ((390, 844), (844, 390), (820, 1180)) for side in (False, True)] + [(size, True, n) for size in ((360, 640), (390, 700), (1280, 720)) for n in (3, 4)]:
                if True:
                    for ci in (0, n - 1):
                        g = self.counting(n)
                        seat = (1 + ci) % n
                        pg = self.page({**g, 'cside': side, 'cg': {**g['cg'], 'ci': ci}, 'log': g['log'] + [{'s': 1}] * ci}, size)
                        pg.click(f'[data-cg="pad:{seat}"]')
                        pg.wait_for_timeout(60)
                        got = pg.evaluate("""s=>{const at=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]},ang=e=>{const m=new DOMMatrix(getComputedStyle(e).transform);return Math.round(Math.atan2(m.b,m.a)*180/Math.PI)};
const pad=document.getElementById('cgPad'),seat=document.getElementById('seat'+s),p=at(pad),q=at(seat),key=pad.querySelector('[data-k=ok]'),r=document.createRange();r.selectNodeContents(key);const w=r.getBoundingClientRect(),k=key.getBoundingClientRect();
const out=[];if(ang(pad)!==ang(seat))out.push('turned '+ang(pad)+', the player '+ang(seat));if(p[0]<-1||p[1]<-1||p[2]>innerWidth+1||p[3]>innerHeight+1)out.push('off the screen '+p.map(Math.round));
if(%s){if(Math.abs(p[0]+p[2]-innerWidth)>3)out.push('not in the middle '+p.map(Math.round))}else if(Math.min(p[2],q[2])-Math.max(p[0],q[0])<40||Math.min(p[3],q[3])-Math.max(p[1],q[1])<40)out.push('not on its player');
if(Math.abs((w.left+w.right)-(k.left+k.right))>3||Math.abs((w.top+w.bottom)-(k.top+k.bottom))>4)out.push('Check is not in the middle of its key');
for(const b of pad.querySelectorAll('button,.cd,.shc')){const c=at(b);if(c[0]<p[0]-1||c[1]<p[1]-1||c[2]>p[2]+1||c[3]>p[3]+1){out.push('a key or card hangs out');break}}
if(pad.querySelectorAll('.cd,.shc').length!==5)out.push('its five cards are not shown');return out}""".replace('%s', 'true' if side else 'false'), seat)
                        if got or pg.errors:
                            wrong.append(f"{size}, {n} players, {'side by side' if side else 'around the table'}, seat {seat}: {got} {pg.errors[:1]}")
                        pg.context.close()
            self.ok('the count pad stands on the side of the player who counts, in the middle when everyone sits side by side, with their cards, and "Check" in the middle of its key', not wrong, wrong[:4])
        with self.part('the lock beside Hide'):
            wrong = []
            for side_by_side in (False, True):
                g = self.counting(2)
                hands = [list(hand) for hand in g['cg']['keep']]
                pg = self.page({**g, 'cside': side_by_side, 'log': [{'s': 1}] * 4, 'cg': {**g['cg'], 'ph': 'play', 'hands': hands, 'turn': 1, 'rs': False}})   # Bob is to play
                seat = lambda number: pg.evaluate(SEAT, number)
                lock = lambda number: pg.locator(f'[data-cg="keep:{number}"]').count() and pg.click(f'[data-cg="keep:{number}"]')   # if it is there
                show = lambda number, **how: pg.click(f'[data-hold="{number}"]', **how)
                play = lambda number, name: pg.dblclick(f'[data-card="{number}:{card(name)}"]')
                steps = {}
                steps['at first'] = seat(1)
                show(1)
                steps['a tap on Show'] = seat(1)
                show(1, delay=1150)
                steps['Show held'] = seat(1)
                lock(1)
                steps['the lock tapped'] = seat(1)
                show(1)
                steps['Hide'] = seat(1)
                show(1)
                steps['one tap on Open'] = seat(1)
                play(1, '7S')
                steps['after a card'] = seat(1)
                show(0)
                steps['the other player, a tap'] = seat(0)
                play(0, '8S')
                steps['the turn comes back'] = seat(1)
                show(1)
                steps['one tap again'] = seat(1)
                lock(1)
                show(1)
                steps['the lock off, Hide'] = seat(1)
                show(1)
                steps['the lock off, a tap'] = seat(1)
                show(1, delay=1150)
                lock(1)
                open_quick(pg)
                quick_tap(pg, 'restart', delay=HELD)       # a new game starts with nobody's lock on
                quick_tap(pg, 'x')
                if side_by_side:
                    pg.click('[data-cg="choose"]')
                pg.click('[data-cg="deal:0"]')
                steps['a new game'] = [seat(0)['lock'], seat(1)['lock']]
                due = {'at first': {'shows': 'Show', 'lock': 'none', 'open': False}, 'a tap on Show': {'shows': 'Show', 'lock': 'none', 'open': False},
                       'Show held': {'shows': 'Hide', 'lock': 'false', 'open': True}, 'the lock tapped': {'shows': 'Hide', 'lock': 'true', 'open': True},
                       'Hide': {'shows': 'Open', 'lock': 'true', 'open': False}, 'one tap on Open': {'shows': 'Hide', 'lock': 'true', 'open': True},
                       'after a card': {'shows': 'Open', 'lock': 'true', 'open': False}, 'the other player, a tap': {'shows': 'Show', 'lock': 'none', 'open': False},
                       'the turn comes back': {'shows': 'Open', 'lock': 'true', 'open': False}, 'one tap again': {'shows': 'Hide', 'lock': 'true', 'open': True},
                       'the lock off, Hide': {'shows': 'Show', 'lock': 'none', 'open': False}, 'the lock off, a tap': {'shows': 'Show', 'lock': 'none', 'open': False},
                       'a new game': ['none', 'none']}
                off = {step: got for step, got in steps.items() if got != due[step]}
                if off or pg.errors:
                    wrong.append(f"{'side by side' if side_by_side else 'around the table'}: {off}; errors {pg.errors}")
                pg.context.close()
            self.ok('a lock stands beside Hide once the cards are open. With it on, that player\'s cards open on one tap for the rest of the game, and still turn down after each move',
                    not wrong, wrong[:2])
        with self.part('the lock and its button keep their size'):
            # Hide, Open and the lock stand in the same boxes whether the lock is on or off: only the colour and the word change
            boxes = """[...document.querySelectorAll('#seat1 .hk button')].map(b => { const r = b.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })"""
            cramped = """[...document.querySelectorAll('.seat .sa button')].filter(b => b.offsetParent && (b.scrollWidth > b.clientWidth + 0.5 || b.scrollHeight > b.clientHeight + 0.5)).map(b => b.closest('.seat').id + ' ' + b.textContent.trim())"""
            wrong, seen = [], 0
            for size in ((360, 740), (390, 844), (844, 390), (1280, 800)):
                for players in (2, 3, 4):
                    for side_by_side in (True, False):
                        g = self.counting(players)
                        keep, crib = g['cg']['keep'], g['cg']['crib']
                        stages = {'the play': ({**g['cg'], 'ph': 'play', 'hands': [list(hand) for hand in keep], 'turn': 1, 'rs': False}, 4),
                                  'the crib': ({**g['cg'], 'ph': 'crib', 'hands': [hand + [crib[i % 4]] for i, hand in enumerate(keep)], 'sent': [False] * players}, 2)}
                        for stage, (cg, steps) in stages.items():
                            pg = self.page({**g, 'cside': side_by_side, 'log': [{'s': 1}] * steps, 'cg': cg}, size)
                            if pg.locator('[data-hold="1"]:not(:disabled)').count():      # side by side the crib is filled one player at a time
                                pg.click('[data-hold="1"]', delay=1150)
                                opened = pg.evaluate(boxes)
                                pg.click('[data-cg="keep:1"]')
                                locked, tight = pg.evaluate(boxes), pg.evaluate(cramped)
                                pg.click('[data-hold="1"]')
                                hidden, tight_too = pg.evaluate(boxes), pg.evaluate(cramped)
                                seen += 1
                                if len(opened) != 2 or not (opened == locked == hidden) or tight or tight_too or pg.errors:
                                    wrong.append(f"{players} players, {'side by side' if side_by_side else 'around the table'}, {stage}, {size[0]} wide: Hide and the lock {opened}, "
                                                 f"with the lock on {locked}, as Open {hidden}; words that do not fit {tight + tight_too}; errors {pg.errors}")
                            pg.context.close()
            self.ok(f'Hide, Open and the lock keep the same size with the lock on or off, and every word fits its button, also on a narrow phone ({seen} seats)', not wrong, f'{len(wrong)} wrong: {wrong[:3]}')
        with self.part('the count buttons'):
            start = {**self.counting(2), 'log': [{'s': 1}, {'p': 0, 'n': 20}, {'p': 1, 'n': 10}] + [{'s': 1}] * 4}
            pg = self.page(start)
            tap(pg, '#seat1 [data-cg="pad:1"]')
            corner = lambda: pg.evaluate(CORNER_KEY)
            empty = corner()
            close_it = "document.getElementById('cgPad').open && document.getElementById('cgPad').close()"   # so the next tap can be made whatever happened
            pg.locator('#cgPad [data-k="x"]').count() and tap(pg, '#cgPad [data-k="x"]')    # Close, while nothing is entered
            shut = not pg.evaluate("document.getElementById('cgPad').open")
            pg.evaluate(close_it)
            tap(pg, '#seat1 [data-cg="pad:1"]')
            tap(pg, '#cgPad [data-k="5"]')
            typed = corner()
            pg.click('#cgPad [data-k="b"]', delay=HELD)       # held, it closes the pad, and no count was said
            held = (pg.evaluate("document.getElementById('cgPad').open"), self.kept(pg)[1]['cg'].get('chk'))
            pg.evaluate(close_it)
            pg.wait_for_timeout(350)
            self.ok('the count pad of digital cards has the same corner key: Close while it is empty, and held it closes the pad without a count',
                    empty == 'x Close' and shut and typed.startswith('b') and held == (False, None), f'empty {empty!r}, closes {shut}; typed {typed!r}; after a hold: open {held[0]}, said {held[1]}')
            tap(pg, '#seat1 [data-cg="pad:1"]')
            press = lambda *keys: [pg.click(f'#cgPad [data-k="{k}"]') for k in keys]
            live = lambda: pg.evaluate("[...document.querySelectorAll('#cgPadK button')].filter(b=>!b.disabled).map(b=>b.dataset.k).sort().join(' ')")
            shows = lambda: (pg.inner_text('#cgPadN'), ' '.join(pg.inner_text('#cgPadS').split()))
            press('fifteen')
            one = shows()
            press('fifteen', 'run')
            asked = (live(), shows()[0])
            press('3')
            total = (live(), *shows())
            press('pair')
            pairs = live()
            press('b', 'b')
            back = shows()
            press('run', '3', 'ok')
            told = (words(pg, 0), pg.inner_text('#seat0 .nws'))
            self.ok('the count buttons add up: 15 is 2, 15 again is 4, and a run of 3 makes 7', one == ('2', '15 +2') and total[1:] == ('7', '15 ×2 +4 Run of 3 +3') and back[0] == '4' and not pg.errors, f'{one}, {total}, one step back {back}; errors {pg.errors}')
            self.ok('and only the keys that can follow are there: seven kinds of run, five of pairs', asked == ('3 4 5 b d3 d4 q3 t3', '4') and pairs == '1 2 3 4 5 b' and total[0] == 'b ok', f'run {asked}, pairs {pairs}, after a sum {total[0]}')
            self.ok('the other player sees how the count was made', waits(told[0], 'Bob says 7') and '15 ×2 for 4, Run of 3 for 3' in told[1], told)
            pg.context.close()
            pg = self.page(start)
            tap(pg, '#seat1 [data-cg="pad:1"]')
            for key in ('1', '2', 'Backspace', 'Backspace', '7', 'Enter'):
                pg.keyboard.press(key)
            self.ok('the whole count can be typed too, also on a computer keyboard', waits(words(pg, 0), 'Bob says 7') and not pg.errors, f'{words(pg, 0)!r}; errors {pg.errors}')
            pg.context.close()
        with self.part('the order of the cards'):
            ranks = lambda pg, where: pg.evaluate("w=>[...document.querySelectorAll(w)].map(e=>'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ').indexOf(e.getAttribute('aria-label').replace('Starter: ','').split(' ')[0]))", where)
            pg = self.page({**self.counting(3), 'log': [{'s': 1}] * 5}, (820, 1180))
            tap(pg, '#seat1 [data-cg="pad:1"]')
            places = ('#cgPadC .shc', '#seat1 .cds .cd', '#seat0 .cds .cd', '#cgMid .shc', '#seat2 .cds .cd')
            orders = {}
            for name in ('last', 'low', 'high'):
                orders[name] = [ranks(pg, where) for where in places]
                tap(pg, '#cgPad [data-k="order"]')
            right = all(o[:-1] == sorted(o[:-1]) for o in orders['last']) and all(o == sorted(o) for o in orders['low']) and all(o == sorted(o, reverse=True) for o in orders['high']) and all(len(o) == 5 for o in orders['low'])
            self.ok('Reorder puts the starter in its place among the cards, low to high or high to low, everywhere a hand is counted', right and orders['last'] != orders['low'] and not pg.errors, f'{orders}; errors {pg.errors}')
            pg.context.close()
            pg = self.page({**self.counting(2), 'order': 'nonsense'})
            pg.click('[data-cg="tools"]')
            tap(pg, '[data-cg="menu"]')
            pg.click('[data-tab="reading"]')
            pressed = lambda: pg.inner_text('#orderSeg [aria-pressed=true]')
            first = pressed()
            tap(pg, '[data-order="low"]')
            self.ok('and the Menu has the same choice under Reading', first == 'Starter last' and pressed() == 'Low to high' and self.kept(pg)[1]['order'] == 'low' and not pg.errors, f'{first!r}, then {pressed()!r}; errors {pg.errors}')
            pg.context.close()
        with self.part('the starter shows its suit'):
            pg = self.page({**self.counting(2), 'cside': True})
            hidden = pg.evaluate("""[...document.querySelectorAll('.cd.st')].filter(e=>e.offsetWidth).flatMap(e=>{const k=e.getBoundingClientRect().height/e.offsetHeight,a=getComputedStyle(e,'::after'),top=e.getBoundingClientRect().bottom-parseFloat(a.height)*k-(a.boxSizing==='border-box'?0:(parseFloat(a.paddingTop)+parseFloat(a.paddingBottom))*k);
return [...e.querySelectorAll('.pip')].filter(p=>p.getBoundingClientRect().bottom>top+1).map(p=>Math.round(p.getBoundingClientRect().bottom-top))})""")
            self.ok('the label on the starter covers neither of its suit symbols', not hidden, f'covered by {hidden} pixels')
            pg.context.close()
        with self.part('a wide computer screen'):
            g = self.counting(3)
            t = g['cg']
            pg = self.page({**g, 'theme': 'harbor', 'scene': True, 'cg': {**t, 'ph': 'play', 'hands': [k[1:] for k in t['keep']], 'turn': 0, 'rs': False, 'seq': [{'p': 2, 'c': t['keep'][2][0]}], 'cnt': 5, 'last': 2, 'did': 'card'}, 'log': [{'s': 1}] * 4}, (2560, 1200))
            off = pg.evaluate("""(()=>{const s=document.querySelector('#seat0'),b=s.getBoundingClientRect(),mid=b.left+b.width/2,at=l=>{const r=[...s.querySelectorAll(l)].map(e=>e.getBoundingClientRect());return Math.round((Math.min(...r.map(x=>x.left))+Math.max(...r.map(x=>x.right)))/2-mid)};return [at('.nws span'),at('.hw>span,.hi'),at('.cds .cd,.sa button')]})()""")
            self.ok('on a wide screen the news, the count and the cards stand together in the middle of a player’s side', all(abs(x) < 90 for x in off) and not pg.errors, f'news, words and cards are {off} pixels from the middle; errors {pg.errors}')
            short = pg.evaluate("(()=>{const w=document.getElementById('board').getBoundingClientRect().right;return Math.round(w-Math.max(...[...document.querySelectorAll('#board rect[fill=\"#29315f\"]')].map(e=>e.getBoundingClientRect().right)))})()")
            self.ok('and the scenery reaches the far side', short <= 0, f'the water stops {short} pixels short')
            pg.context.close()
        with self.part('the panel after a change in the Menu'):
            pg = self.page(self.counting(2), (1280, 800))
            fresh = self.page({**self.counting(2), 'cside': True}, (1280, 800))
            size = lambda page: page.evaluate("(()=>{const r=document.getElementById('cgMid').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()")
            pg.click('[data-cg="tools"]')
            tap(pg, '[data-cg="menu"]')
            pg.click('[data-tab="play"]')
            tap(pg, '[data-seat="side"]')
            pg.wait_for_timeout(150)
            self.ok('after changing the seating in the Menu, the panel is as large as its words, not as the loop', size(pg) == size(fresh) and not pg.errors, f'{size(pg)}, expected {size(fresh)}; errors {pg.errors}')
            pg.context.close()
            fresh.context.close()
        with self.part('a tap between the buttons of the count pad'):
            wrong = []
            for side in (False, True):
                pg = self.page({**self.counting(2), 'cside': side, 'log': [{'s': 1}] * 5})
                tap(pg, '[data-cg="pad:1"]')
                shows = lambda: (pg.inner_text('#cgPadN'), pg.locator('#cgPadW [aria-pressed=true]').count())
                gap = lambda: pg.evaluate("(()=>{const e=document.getElementById('cgPadS'),r=e.getBoundingClientRect();e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))})()")
                gap()
                nothing = shows()
                pg.click('#cgPad [data-k="fifteen"]')
                pg.click('#cgPad [data-k="run"]')
                lit = shows()
                gap()
                if nothing != ('0', 0) or lit != ('2', 1) or shows() != ('2', 0) or not pg.locator('#cgPad[open]').count() or pg.errors:
                    wrong.append(f'side by side {side}: {nothing}, {lit}, then {shows()}; errors {pg.errors}')
                pg.context.close()
            self.ok('a tap between the buttons of the count pad adds nothing, and puts a waiting Run back', not wrong, wrong)
        with self.part('both players can read the hand on the count pad'):
            both = []
            for side in (False, True):
                pg = self.page({**self.counting(2), 'cside': side})
                tap(pg, '[data-cg="pad:1"]')
                both.append(pg.locator('#cgPadC .shc .far').count())
                pg.context.close()
            self.ok('around the table the count pad shows the cards at both ends, so the player across can count along', both == [5, 0], both)
        with self.part('amber is the next step'):
            amber = """(()=>{const lit=c=>c.includes('245, 185, 21');return [...document.querySelectorAll('#tbl *,#cgMid,#cgMid *,#cgPan')].filter(e=>e.offsetWidth).flatMap(e=>{const c=getComputedStyle(e);if(!lit(c.backgroundColor)&&!lit(c.boxShadow)&&!lit(c.outlineColor+(c.outlineStyle==='none'?'none':''))&&!lit(c.borderLeftColor+''))return [];
const ok=e.matches('button.big.lit,button.go,.seat.turn .sh>b,.seat.pick .cd,button.deck,#cgMid button.cd,.dealme');return ok?[]:[(e.id||e.className)+' '+e.textContent.slice(0,12)]})})()"""
            stray, missing = [], []
            for side in (False, True):
                g = self.counting(2)
                t = g['cg']
                play = {**t, 'ph': 'play', 'hands': [k[1:] for k in t['keep']], 'turn': 1, 'rs': False, 'seq': [{'p': 0, 'c': t['keep'][0][0]}], 'cnt': 5, 'last': 0, 'did': 'card', 'got': [{'p': 0, 'n': 2, 'w': 'Fifteen'}]}
                crib = {**t, 'ph': 'crib', 'hands': [k + [t['crib'][i]] for i, k in enumerate(t['keep'])], 'sent': [False] * 2}
                for name, cg, steps in (('deal', None, 0), ('crib', crib, 2), ('play', play, 4), ('count', t, 5), ('claim', {**t, 'chk': {'x': 7}}, 5), ('checked', {**t, 'chk': {'x': 7, 'open': True, 'paid': True}}, 5)):
                    pg = self.page({**g, 'cside': side, 'pal': 'classic', 'cg': cg, 'log': [{'s': 1}] * steps})
                    found = pg.evaluate(amber)
                    next_step = pg.locator('.seat.pick .cd, .sa .big.lit, #cgMid .go:not(.line):not(.text)').count()
                    if found or pg.errors:
                        stray.append(f'{name}, side by side {side}: {found} {pg.errors[:1]}')
                    if not next_step:
                        missing.append(f'{name}, side by side {side}')
                    pg.context.close()
            self.ok('amber marks only what to do next and whose turn it is', not stray, stray[:4])
            self.ok('and at every stage something is marked: the cards to tap, or the button', not missing, missing)
        with self.part('the panel has its buttons under the words'):
            wrong = []
            for size in ((390, 844), (844, 390), (1280, 800)):
                for shape in ('loop', 'classic'):
                    for stage in ('who deals', 'the count'):
                        g = self.counting(3)
                        pg = self.page({**g, 'cside': True, 'shape': shape, **({'cg': None, 'log': []} if stage == 'who deals' else {})}, size)
                        over = pg.evaluate("(()=>{const b=e=>e.getBoundingClientRect(),w=[...document.querySelectorAll('#cgMid h3,#cgMid .pile')],k=[...document.querySelectorAll('#cgMid .go,#cgMid .ask')];return Math.round(Math.max(...w.map(e=>b(e).bottom))-Math.min(...k.map(e=>b(e).top)))})()")
                        if over > 1 or pg.errors:
                            wrong.append(f'{size}, {shape}, {stage}: {over} pixels; {pg.errors[:1]}')
                        pg.context.close()
            self.ok('side by side the panel has its buttons under the words and cards, never beside them', not wrong, wrong[:4])
        with self.part('the board keeps its size'):
            place = "['board','seat0','seat1'].flatMap(id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)}).concat(document.documentElement.scrollWidth)"
            wrong = []
            for size in ((390, 700), (360, 640), (844, 390)):
                for n in (2, 3, 4):
                    pg = self.page(game(n, cards=True, cside=True, names=LONG[:n]), size)
                    pg.click('[data-cg="choose"]')
                    pg.click('[data-cg="deal:0"]')
                    was = pg.evaluate(place)
                    moved = lambda after: pg.evaluate(place) != was and wrong.append(f'{size}, {n} players, after {after}: {pg.evaluate(place)}, it was {was}')
                    pg.click('[data-cg="tools"]')
                    tap(pg, '[data-cg="menu"]')
                    pg.keyboard.press('Escape')
                    pg.wait_for_timeout(60)
                    moved('the Menu')
                    for step in range(n):
                        seat = (1 + step) % n
                        if step == 0:                          # hold Show until the cards turn, then hide them
                            spot = pg.locator(f'#seat{seat} [data-hold]').bounding_box()
                            for wait, name in ((1100, 'Show'), (60, 'Hide')):
                                pg.mouse.move(spot['x'] + 8, spot['y'] + 8)
                                pg.mouse.down()
                                pg.wait_for_timeout(wait)
                                pg.mouse.up()
                                moved(name)
                        for i in range(2 if n == 2 else 1):
                            pg.dblclick(f'#seat{seat} .cd >> nth={i}')
                            moved('a picked card')
                        tap(pg, f'[data-cg="send:{seat}"]')
                        moved('the crib')
                    tap(pg, '#seat1 [data-cg="cut"]')
                    moved('the cut')
                    pg.dblclick('#seat1 .cd >> nth=0')
                    pg.wait_for_timeout(60)
                    moved('a played card')
                    if pg.errors:
                        wrong.append(f'{size}, {n} players: {pg.errors[:1]}')
                    pg.context.close()
            self.ok('side by side, Show, Hide, the Menu and every move leave the board exactly where it was', not wrong, wrong[:4])
        with self.part('a screen that changes size'):
            wrong = []
            for n in (2, 3, 4):
                saved = {**self.counting(n), 'cside': True}
                pg = self.page(saved, (390, 844))
                pg.set_viewport_size({'width': 390, 'height': 700})
                pg.wait_for_timeout(200)
                fresh = self.page(saved, (390, 700))
                if pg.evaluate(place) != fresh.evaluate(place):
                    wrong.append(f'{n} players: {pg.evaluate(place)}, a fresh page {fresh.evaluate(place)}')
                fresh.context.close()
                # a phone's browser can move its bars without telling the page that its window changed
                pg.evaluate("document.getElementById('app').style.height='600px'")
                pg.wait_for_timeout(200)
                fresh = self.page(saved, (390, 600))
                if pg.evaluate(place) != fresh.evaluate(place):
                    wrong.append(f'{n} players, no word from the browser: {pg.evaluate(place)}, a fresh page {fresh.evaluate(place)}')
                fresh.context.close()
                pg.context.close()
            self.ok('when the screen changes size in mid game, the table is at once as on a fresh page', not wrong, wrong[:3])
        with self.part('names and scores side by side'):
            wrong = []
            for size in ((360, 640), (390, 844), (844, 390)):
                for n in (2, 3, 4):
                    g = self.counting(n)
                    t = g['cg']
                    crib = {**t, 'ph': 'crib', 'hands': [k + [t['crib'][i % 4]] for i, k in enumerate(t['keep'])], 'sent': [False] * n}
                    play = {**t, 'ph': 'play', 'turn': 0, 'rs': False, 'hands': t['keep'], 'seq': [{'p': 1, 'c': t['keep'][1][0]}], 'cnt': 5, 'last': 1}
                    for name, cg, steps in (('the crib', crib, 2), ('the dealer’s turn', play, 4), ('a claim', {**t, 'chk': {'x': 7}}, 5)):
                        pg = self.page({**g, 'names': LONG[:n], 'cside': True, 'cg': cg, 'log': [{'s': 1}] + [{'p': 0, 'n': 29}] * 3 + [{'p': 0, 'n': 20}] + [{'s': 1}] * (steps - 1)}, size)
                        cut_ = pg.evaluate("""[...document.querySelectorAll('.seat')].flatMap(s=>{const b=s.querySelector('.sh>b'),c=s.querySelector('.sh strong').getBoundingClientRect(),q=s.getBoundingClientRect();
return [...(b.scrollWidth>b.clientWidth?[b.textContent+' is cut off']:[]),...(c.left<q.left||c.right>q.right+.5?['the score of '+b.textContent+' is cut off']:[])]})""")
                        if cut_ or pg.inner_text('#ss0') != '107' or pg.errors:
                            wrong.append(f"{size}, {n} players, {name}: {cut_}, score {pg.inner_text('#ss0')} {pg.errors[:1]}")
                        pg.context.close()
            self.ok('side by side, 2, 3 or 4 players: every name and score is whole, the dealer’s too', not wrong, wrong[:4])
        with self.part('go with four players'):
            wrong, asked, alone, plays = [], 0, 0, 0
            value = lambda c: min(10, c % 13 + 1)
            for hand in range(3):
                pg = self.page(game(4, cards=True))
                pg.click('[data-cg="deal:0"] >> nth=0')
                for seat in (1, 2, 3, 0):
                    pg.dblclick(f'#seat{seat} .cd >> nth={hand}')
                    pg.evaluate("s=>document.querySelector(`[data-cg='send:${s}']`).click()", seat)
                pg.evaluate("document.querySelector('#seat1 [data-cg=cut]').click()")
                for step in range(60):
                    t = self.kept(pg)[1]['cg']
                    if t['ph'] != 'play':
                        break
                    seat, total = t['turn'], 0 if t['rs'] else t['cnt']
                    can = lambda s: any(total + value(c) <= 31 for c in t['hands'][s])
                    if not can(seat):
                        asked += 1
                        if seat == t['last']:
                            wrong.append(f'player {seat + 1} laid the last card and is asked to say go')
                        pg.evaluate("s=>document.querySelector(`#seat${s} [data-cg='go:${s}']`).click()", seat)
                    else:
                        plays += 1
                        pick = max((c for c in t['hands'][seat] if total + value(c) <= 31), key=value)
                        pg.evaluate("k=>{const e=()=>document.querySelector(`[data-card='${k}']`);e().click();e().click()}", f'{seat}:{pick}')
                    after = self.kept(pg)[1]['cg']
                    if after == t:
                        wrong.append(f'player {seat + 1}: nothing happened')
                        break
                    if after['rs'] and after['cnt'] < 31 and any(after['cnt'] + value(c) <= 31 for h in after['hands'] for c in h):
                        wrong.append(f"the pile ended at {after['cnt']}, and someone could still play")
                    if not after['rs'] and any(p and any(after['cnt'] + value(c) <= 31 for c in h) for p, h in zip(after['pass'], after['hands'])):
                        wrong.append(f"at {after['cnt']} a player who can play is passed over")
                    alone += 'Nobody else can play' in after['msg']
                if t['ph'] == 'play' or pg.errors:
                    wrong.append(f'the hand did not end {pg.errors[:1]}')
                pg.context.close()
            self.ok(f'four players: nobody who can play is passed over, and nobody says go to themselves ({plays} cards, {asked} times go)', not wrong and plays == 48, f'{wrong[:3]}; {plays} cards')
            # Dan lays an 8 for 28 when the others have all said go: the pile ends by itself
            g = self.counting(4)
            t = g['cg']
            end = {**t, 'ph': 'play', 'hands': [cards('KS'), cards('QH'), cards('JD'), cards('8C KC')], 'turn': 3, 'rs': False, 'pass': [True] * 3 + [False], 'seq': [{'p': 3, 'c': card('KD')}], 'cnt': 20, 'last': 3, 'did': 'card'}
            pg = self.page({**g, 'cside': True, 'cg': end, 'log': [{'s': 1}] * 4})
            pg.dblclick(f'[data-card="3:{card("8C")}"]')
            after = self.kept(pg)[1]['cg']
            self.ok('the last player left lays 28 and has nothing that fits: the pile ends by itself, with 1 for go', after['rs'] and after['turn'] == 0 and pg.inner_text('#ss3') == '1' and 'Nobody else can play. Go: 1' in after['msg'] and not pg.errors,
                    f"over {after['rs']}, turn {after['turn']}, score {pg.inner_text('#ss3')}, {after['msg']!r} {pg.errors[:1]}")
            pg.context.close()
        with self.part('a count checks itself'):
            say = lambda pg, number: (tap(pg, '[data-cg="pad:1"]'), [tap(pg, f'#cgPad [data-k="{digit}"]') for digit in str(number)], tap(pg, '#cgPad [data-k="ok"]'))
            wrong = []
            for side_by_side in (False, True):
                way = 'side by side' if side_by_side else 'around the table'
                pg = self.page({**self.counting(2), 'cside': side_by_side})
                say(pg, 7)
                said = pg.evaluate(CLAIM)
                pg.wait_for_timeout(3300)
                later = pg.evaluate(CLAIM)
                pg.wait_for_timeout(7400)
                done, score = pg.evaluate(CLAIM), ss(pg, 2)
                in_middle = said['middle'] > 0
                if (said['state'], said['buttons'], said['ticks'], said['drained']) != ('waiting', ['seat0 Agree 10'], [10], [0.0]) or not in_middle \
                        or later['state'] != 'waiting' or later['ticks'] not in ([7], [6]) or later['drained'][0] < 0.25 or done['state'] != 'checked' or score != [0, 7] or done['big'] or pg.errors:
                    wrong.append(f"{way}: when it is said {said}; 3 seconds on {later}; after 10 seconds {done['state']}, scores {score}, shown large {done['big']}; errors {pg.errors}")
                pg.context.close()
            # Agree still ends it at once, and so does a call of muggins
            pg = self.page(self.counting(2))
            say(pg, 7)
            tap(pg, '[data-cg="agree:0"]')
            at_once = pg.evaluate(CLAIM)['state']
            pg.context.close()
            # three players: the first Agree gives the other MUGGINS_WAIT, and then it checks itself
            pg = self.page(self.counting(3))
            say(pg, 7)
            pg.wait_for_timeout(2200)
            tap(pg, '[data-cg="agree:0"]')
            three = pg.evaluate(CLAIM)
            pg.wait_for_timeout(5500)
            three_done = pg.evaluate(CLAIM)['state']
            pg.context.close()
            # while the pad is open the clock stands still, and a changed count starts it again
            pg = self.page(self.counting(2))
            say(pg, 7)
            pg.wait_for_timeout(2200)
            tap(pg, '[data-cg="pad:1"]')                       # Change my count: the pad is open
            pg.wait_for_timeout(9500)
            held = pg.evaluate(CLAIM)
            for key in ('8', 'ok'):                          # the pad opens empty: the new count is typed and said
                tap(pg, f'#cgPad [data-k="{key}"]')
            changed = pg.evaluate(CLAIM)
            pg.context.close()
            # back at a count that was said, by Undo or by opening the app again, the clock runs again
            pg = self.page(self.counting(2))
            say(pg, 7)
            tap(pg, '[data-cg="agree:0"]')
            tool(pg, 'undo')
            undone = pg.evaluate(CLAIM)
            pg.context.close()
            g = self.counting(2)
            pg = self.page({**g, 'cg': {**g['cg'], 'chk': {'x': 7}}})
            reopened = pg.evaluate(CLAIM)
            pg.wait_for_timeout(10600)
            reopened_done = pg.evaluate(CLAIM)['state']
            pg.context.close()
            self.ok('a count that is said is checked by the app after 10 seconds if nobody taps. The Agree button shows the clock and drains, and so does the middle',
                    not wrong and at_once == 'checked', f'{wrong[:2]}; Agree at once: {at_once}')
            self.ok('with three players the first Agree leaves the other 5 seconds, and then the count is checked',
                    (three['state'], three['buttons'], three['ticks']) == ('waiting', ['seat2 Agree 5'], [5]) and three_done == 'checked', f'after the first Agree {three}; 5 seconds on {three_done}')
            self.ok('the clock stands still while the pad is open, and starts again at 10 when the count is changed',
                    held['state'] == 'waiting' and (changed['state'], changed['says'], changed['ticks']) == ('waiting', 8, [10]), f'with the pad open past 10 seconds {held}; after the change {changed}')
            self.ok('back at a count that was said, after Undo or when the app is opened again, the clock runs again',
                    (undone['state'], undone['ticks']) == ('waiting', [10]) and (reopened['state'], reopened['ticks']) == ('waiting', [10]) and reopened_done == 'checked',
                    f'after Undo {undone}; opened again {reopened}, and 10 seconds on {reopened_done}')
        with self.part('the points of a card played'):
            wrong = []
            for players, side_by_side in ((2, False), (2, True), (3, False), (3, True)):
                g = self.counting(players)
                hands = [list(hand) for hand in g['cg']['keep']]
                pg = self.page({**g, 'cside': side_by_side, 'log': [{'s': 1}] * 4, 'cg': {**g['cg'], 'ph': 'play', 'hands': hands, 'turn': 1, 'rs': False}})   # Bob is to play
                play = lambda seat, name: pg.dblclick(f'[data-card="{seat}:{card(name)}"]')
                play(1, '7S')                                   # 7: nothing
                nothing = pg.evaluate(PLAY_POINTS)
                if players == 2:
                    play(0, '8S')                               # 15: two for Ann
                    scorer, due = 0, 'seat0: +2 Fifteen, total 2'
                else:
                    play(2, '8D')                               # 15: two for Cy
                    scorer, due = 2, 'seat2: +2 Fifteen, total 2'
                pg.wait_for_timeout(150)                       # they are drawn once the move is done and the table stands
                shown, tidy = pg.evaluate(PLAY_POINTS), pg.evaluate(OVER_A_SEAT)
                pg.wait_for_timeout(1700)
                gone, small = pg.evaluate(PLAY_POINTS), pg.locator(f'#seat{scorer} .got').count()
                if nothing or shown != [due] or tidy or gone or not small or pg.errors:
                    wrong.append(f"{players} players, {'side by side' if side_by_side else 'around the table'}: after a card with no points {nothing}; after the fifteen {shown}, expected {due}; "
                                 f"untidy {tidy}; after 1.7 seconds {gone}; the small bubble is there {bool(small)}; errors {pg.errors}")
                pg.context.close()
            self.ok('the points of a card played show large over the seat of the player who made them, for a moment, and taps pass through', not wrong, wrong[:2])
        with self.part('the first Agree'):
            wrong = []
            for side in (False, True):
                for n in (2, 3, 4):
                    g = self.counting(n)
                    pg = self.page({**g, 'cside': side, 'cg': {**g['cg'], 'chk': {'x': 5}}, 'log': [{'s': 1}] * 5})
                    others = [s for s in range(n) if s != 1 and not (n == 4 and s == 3)]
                    tap(pg, f'[data-cg="agree:{others[0]}"]')
                    is_open = lambda: bool(self.kept(pg)[1]['cg']['chk'].get('open'))
                    first = (is_open(), pg.locator('.tick').count() > 0, pg.locator('[data-cg^="mug"]').count())
                    if len(others) > 1:
                        tap(pg, f'[data-cg="agree:{others[1]}"]')
                    if first != ((True, False, 0) if n == 2 else (False, True, 1)) or not is_open() or pg.errors:
                        wrong.append(f'{n} players, side by side {side}: checked at once, seconds shown, who can still call {first}; after everyone agreed {is_open()} {pg.errors[:1]}')
                    pg.context.close()
            self.ok('with 3 and 4 players the first Agree starts the same wait in both ways of sitting, partners too, and it ends when both have agreed', not wrong, wrong[:4])
        with self.part('borders, suits and card sizes'):
            cut_, corners, small = [], [], []
            for size in ((390, 700), (360, 640), (844, 390)):
                for n in (2, 3, 4):
                    g = self.counting(n)
                    t = g['cg']
                    play = {**t, 'ph': 'play', 'hands': [[c for c in k if c % 13 > 1][:3] for k in t['keep']], 'turn': 0, 'rs': False, 'seq': [{'p': 1, 'c': t['keep'][1][0]}], 'cnt': 30, 'last': 1, 'did': 'card'}
                    for name, cg, steps in (('Go', play, 4), ('Enter count', t, 5), ('Agree', {**t, 'chk': {'x': 7}}, 5), ('Next', {**t, 'chk': {'x': 7, 'open': True, 'paid': True}}, 5)):
                        pg = self.page({**g, 'cside': False, 'cg': cg, 'log': [{'s': 1}] * steps}, size)
                        # the border is a shadow of 2 pixels: no box around the button may cut it off
                        hidden = pg.evaluate("""[...document.querySelectorAll('.sa .lit')].flatMap(b=>{const r=b.getBoundingClientRect(),out=[];for(let e=b.parentElement;e&&e.id!=='tbl';e=e.parentElement){if(getComputedStyle(e).overflow==='visible')continue;const q=e.getBoundingClientRect();if(r.left-2<q.left-.5||r.top-2<q.top-.5||r.right+2>q.right+.5||r.bottom+2>q.bottom+.5)out.push(b.textContent+' in .'+e.className)}
if(r.left<1.5||r.top<1.5||r.right>innerWidth-1.5||r.bottom>innerHeight-1.5)out.push(b.textContent+' at the edge of the screen');return out})""")
                        if hidden or not pg.locator('.sa .lit').count() or pg.errors:
                            cut_.append(f'{size}, {n} players, {name}: {hidden[:2]} {pg.errors[:1]}')
                        if name == 'Go':
                            corners += [w for w in pg.evaluate("[...document.querySelectorAll('.seat .ck')].map(e=>e.textContent)") if not re.search('[♠♥♣♦]', w)]
                        pg.context.close()
            for size in ((390, 844), (390, 700)):
                for n in (2, 3, 4):
                    pg = self.page({**self.counting(n), 'cside': True}, size)
                    card_, board = pg.evaluate("[document.querySelector('.seat .cd').offsetWidth,document.getElementById('board').offsetHeight/innerHeight]")
                    if card_ < (34 if n == 4 else 44) or not 0.45 < board < 0.75:
                        small.append(f'{size}, {n} players: cards {card_} wide, the board {board:.0%} of the screen')
                    pg.context.close()
            self.ok('around the table the border of the lit button is whole: Go, Enter count, Agree and Next', not cut_, cut_[:4])
            self.ok('the small corner of a card shows its rank and its suit, in the play too', not corners, corners[:4])
            self.ok('side by side on a phone the cards are large enough, and the board keeps about half of the screen', not small, small)
        with self.part('the count pad on a long side'):
            wrong = []
            for size, side, n, seat in (((390, 844), False, 3, 1), ((390, 844), False, 4, 1), ((844, 390), False, 3, 0), ((844, 390), True, 3, 1), ((844, 390), True, 4, 1)):
                g = self.counting(n)
                pg = self.page({**g, 'cside': side, 'cg': {**g['cg'], 'ci': (seat - 1) % n}, 'log': [{'s': 1}] * (5 + (seat - 1) % n)}, size)
                tap(pg, f'#seat{seat} [data-cg="pad:{seat}"]')
                got = pg.evaluate("""(()=>{const l=id=>document.getElementById(id),r=l('cgPad').getBoundingClientRect(),end=e=>{let x=0;for(;e&&e.id!=='cgPad';e=e.offsetParent)x+=e.offsetLeft;return x};
const place=id=>{const e=l(id);return [end(e),e.offsetTop,e.offsetWidth,e.offsetHeight]},K=place('cgPadK'),W=place('cgPadW'),N=place('cgPadN'),C=place('cgPadC');
return [W[0]>=K[0]+K[2]&&W[2]<=80,N[1]+N[3]<=K[1]&&N[0]>=C[0]+C[2]-1&&l('cgPad').offsetWidth<=390,r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight]})()""")
                if got != [True, True, True] or pg.errors:
                    wrong.append(f'{size}, {n} players, side by side {side}: 15 to Jack in a narrow row beside the keys, the total above it beside the cards, on the screen {got} {pg.errors[:1]}')
                pg.context.close()
            self.ok('on a long side the count pad has the cards and the total on top, and 15, Pair, Run, Flush and Jack in a narrow row on the right', not wrong, wrong)
        with self.part('the end of a game'):
            look = ENDING
            pts = lambda s, v: [{'p': s, 'n': min(29, v - x)} for x in range(0, v, 29)]
            wrong = []
            for size in ((360, 640), (390, 844), (844, 390), (820, 1180), (1280, 800)):
                for n in (2, 3, 4):
                    for side_ in (False, True):
                        for shape in ('loop', 'classic', 'hill') if size == (390, 844) else ('loop',):
                            g = self.counting(n)
                            lead = [100, 121, 58][:3 if n == 3 else 2]
                            log = [{'s': 1}] + sum((pts(s, v) for s, v in enumerate(lead) if s != 1), []) + pts(1, 121) + [{'s': 1}] * 4
                            names = ['Bartholomew', 'Christopher', 'Maximiliano', 'Wilhelmina M']
                            pg = self.page({**g, 'cside': side_, 'log': log, 'names': names, 'shape': shape}, size)
                            pg.wait_for_timeout(80)
                            got = pg.evaluate(look)
                            due = 'Christopher and Wilhelmina M win!' if n == 4 else 'Christopher wins!'
                            if got['bad'] or got['won'] != due or not got['trophy'] or got['holders'] != (1 if side_ else n) or got['scores'] != lead or got['buttons'] != ['Count on', 'Play again', 'Scorecard'] or got['sheet'] or pg.errors:
                                wrong.append(f'{size}, {n} players, side by side {side_}, {shape}: {got} {pg.errors[:1]}')
                            pg.context.close()
            self.ok('when a game with digital cards is won, the trophy and the name are in the middle and every player has the bars and the buttons, all on the screen', not wrong, f'{len(wrong)} wrong: {wrong[:3]}')
            wrong = []
            for size in ((360, 640), (390, 844), (844, 390), (1280, 800)):
                for n in (2, 3, 4):
                    for side_ in (False, True):
                        lead = [100, 121, 58][:3 if n == 3 else 2]
                        log = [{'s': 1}] + sum((pts(s, v) for s, v in enumerate(lead) if s != 1), []) + pts(1, 121) + [{'s': 1}] * 4
                        pg = self.page(game(n, rside=side_, log=log, names=['Bartholomew', 'Christopher', 'Maximiliano', 'Wilhelmina M']), size)
                        pg.wait_for_timeout(80)
                        got = pg.evaluate(ENDING)
                        if got['bad'] or not got['trophy'] or got['holders'] != (1 if side_ else n) or got['scores'] != lead or got['buttons'] != ['Count on', 'Play again', 'Scorecard'] or got['sheet'] or pg.errors:
                            wrong.append(f'{size}, {n} players, side by side {side_}: {got} {pg.errors[:1]}')
                        pg.context.close()
            self.ok('a game with real cards ends the same way: the trophy, the bars and the buttons, all on the screen', not wrong, f'{len(wrong)} wrong: {wrong[:3]}')
            for side_ in (True, False):
                how = 'real cards, ' + ('side by side' if side_ else 'around the table')
                key = (lambda p, k: f'#pl{p} [data-n="{k}"]') if side_ else (lambda p, k: f'#seat{p} [data-n="{k}"]')
                forward, back_ = ('#next', '#undo') if side_ else ('[data-cg="rnext"]', '[data-cg="rundo"]')
                pg = self.page(game(2, rside=side_, log=[{'s': 1}] + pts(0, 100) + pts(1, 119) + [{'s': 1}] * 4), still=False)
                ending = lambda: (pg.wait_for_selector('.wonBox', timeout=6000), pg.wait_for_timeout(150), pg.evaluate(ENDING))[2]
                pg.click(key(1, 2))                            # Bob counts first, and is home
                first = ending()
                pg.locator('[data-cg="count-on"]').first.click()
                pg.wait_for_timeout(100)
                again = pg.locator('.wonBox').count(), pg.is_visible(key(1, 4))
                pg.click(key(1, 4))
                go_next(pg, forward)
                pg.click(key(0, 5))
                if side_:
                    tool(pg, 'race')                         # the ending goes back to the board by itself
                go_next(pg, forward)
                button = pg.inner_text(forward)
                crib = pg.inner_text('#stepP') if side_ else pg.inner_text('#cgMid')
                go_next(pg, forward)
                end_ = ending()
                self.ok(f'{how}: Count on brings the score buttons back, and Final totals shows the bars past 121', first['won'] == 'Bob wins!' and first['scores'] == [100, 121] and again == (0, True) and button == 'Final totals' and 'deals' not in crib
                        and end_['won'] == 'Bob wins!' and end_['scores'] == [105, 125] and end_['buttons'] == ['Play again', 'Scorecard'] and not first['bad'] + end_['bad'] and not pg.errors, f'{first}; after Count on {again}; the button says {button!r}, the guide {crib!r}; {end_}; errors {pg.errors}')
                pg.click('[data-cg="tools"]')
                tap(pg, '[data-cg="undo"]')
                raced = pg.is_visible('#race')
                undone = pg.locator('.wonBox').count(), pg.inner_text(forward)
                go_next(pg, forward)
                ending()
                pg.locator('[data-cg="again"]').first.click()
                pg.wait_for_timeout(100)
                s = self.kept(pg)[1]
                self.ok(f'{how}: Undo is in the menu of the ending, and Play again starts a new game on the ordinary screen', undone == (0, 'Final totals') and not raced and len(s['games']) == 1 and s['log'] == [] and pg.locator('.wonBox').count() == 0
                        and pg.is_visible('#pls') == side_ and not pg.errors, f"after Undo {undone}; the race view is still open {raced}; games {len(s['games'])}, taps {len(s['log'])}; errors {pg.errors}")
                pg.context.close()
            wrong = []
            for n in (2, 3, 4):
                pg = self.page(game(n, rside=True, log=[{'s': 1}] + pts(0, 100) + pts(1, 121) + [{'s': 1}] * 4 + [{'o': 1}, {'p': 1, 'n': 6}, {'h': 1}, {'s': 1}] + [{'s': 1}] * (3 + n), names=['Grandpa', 'Dad', 'Grandma', 'Mom']))
                cut_ = pg.evaluate("[...document.querySelectorAll('#pls .nm b,#pls .nm b span,#pls .sub,#crib b,#handN')].filter(e=>e.scrollWidth>e.clientWidth+1||parseFloat(getComputedStyle(e).fontSize)<12&&e.textContent.trim()).map(e=>e.textContent)")
                says = pg.inner_text('#stepP')
                if cut_ or (n == 4 and 'all for Dad and Mom' not in says):
                    wrong.append(f'{n} players: cut off {cut_}, the guide says {says!r}')
                pg.context.close()
            self.ok('while counting out on a phone no name or word beside a score is cut off, and the crib goes to a team by its names', not wrong, wrong)
            for side_ in (True, False):
                how = 'side by side' if side_ else 'around the table'
                log = [{'s': 1}] + pts(0, 100) + pts(1, 118) + [{'s': 1}] * 4
                pg = self.page({**self.counting(2), 'cside': side_, 'log': log}, still=not side_)
                ending = lambda: (pg.wait_for_selector('.wonBox', timeout=6000), pg.wait_for_timeout(150), pg.evaluate(look))[2]
                claim(pg, 1, 7)
                tap(pg, '[data-cg="agree:0"]')                 # 7 for Bob: 118 + 7
                early = pg.locator('[data-cg="again"]').count()
                first = ending()
                self.ok(f'{how}: a count that reaches 121 brings the ending, once the peg is there', first['won'] == 'Bob wins!' and first['scores'] == [100, 121] and first['buttons'] == ['Count on', 'Play again', 'Scorecard']
                        and not first['bad'] and not first['sheet'] and not (side_ and early) and not pg.errors, f'{first}; Play again before the peg landed: {early}; errors {pg.errors}')
                pg.locator('[data-cg="card"]').first.click()
                sheet = (pg.evaluate("document.getElementById('win').open"), pg.locator('#win button:text-is("Play again")').count() > 0, pg.inner_text('#winT'))
                pg.click('#win [data-x]')
                back = pg.evaluate(look)
                self.ok(f'{how}: Scorecard opens the card, and closing it comes back to the ending', sheet == (True, False, 'Bob wins!') and back['won'] == 'Bob wins!' and not back['sheet'], f'{sheet}, then {back}')
                pg.locator('[data-cg="count-on"]').first.click()
                pg.wait_for_timeout(100)
                cards_back = pg.locator('.cd').count()
                tap(pg, '[data-cg="take"]')
                claim(pg, 0, 6)
                tap(pg, '[data-cg="agree:1"]')
                tap(pg, '[data-cg="take"]')
                claim(pg, 0, 4)
                tap(pg, '[data-cg="agree:1"]')
                last = [pg.locator(f'{place} button:text-is("Final totals")').count() for place in ('#cgMid', '#seat0', '#seat1')]
                self.ok(f'{how}: Count on brings the cards back, and after the crib there is a Final totals button ' + ('in the middle' if side_ else 'for each player'),
                        cards_back >= 8 and last == ([1, 0, 0] if side_ else [0, 1, 1]) and not pg.errors, f'{cards_back} cards; Final totals in the middle, by Ann and by Bob: {last}; errors {pg.errors}')
                pg.locator('[data-cg]:text-is("Final totals")').first.click()
                end_ = ending()
                past = pg.locator('.endBars').first.locator('u').count()
                self.ok(f'{how}: the final totals run past 121, and the one who won first keeps the trophy', end_['won'] == 'Bob wins!' and end_['scores'] == [110, 125] and past == 1 and end_['buttons'] == ['Play again', 'Scorecard'] and not end_['bad'], f'{end_}; bars past 121: {past}')
                pg.click('[data-cg="tools"]')
                tap(pg, '[data-cg="undo"]')
                undone = (pg.locator('.wonBox').count(), pg.locator('[data-cg]:text-is("Final totals")').count())
                pg.locator('[data-cg]:text-is("Final totals")').first.click()
                ending()
                pg.locator('[data-cg="again"]').first.click()
                pg.wait_for_timeout(100)
                s = self.kept(pg)[1]
                self.ok(f'{how}: Undo goes back from the final totals, and Play again keeps the game and starts a new one', undone[0] == 0 and undone[1] >= 1 and len(s['games']) == 1 and s['games'][0]['w'] == 1 and s['log'] == [] and pg.locator('.wonBox').count() == 0 and not pg.errors,
                        f"after Undo: {undone}; games kept {len(s['games'])}, taps {len(s['log'])}; errors {pg.errors}")
                pg.context.close()
        with self.part('a player who must say go'):
            wrong = []
            for side in (False, True):
                for n in (2, 3, 4):
                    g = self.counting(n)
                    t = g['cg']
                    cg = {**t, 'ph': 'play', 'hands': [k[1:] for k in t['keep']], 'turn': 0, 'rs': False, 'seq': [{'p': 1, 'c': t['keep'][1][0]}], 'cnt': 30, 'last': 1, 'did': 'card'}

                    pg = self.page({**g, 'cside': side, 'cg': cg, 'log': [{'s': 1}] * 4})
                    got = (pg.locator('#seat0 .big.lit[data-cg="go:0"]').count(), pg.locator('#cgMid [data-cg^="go"]').count(), pg.locator('.seat.pick').count())
                    if got != (1, 0, 0) or pg.errors:
                        wrong.append(f'{n} players, side by side {side}: {got} {pg.errors[:1]}')
                    pg.context.close()
            self.ok('a player who must say go has the button lit beside their own cards, in both ways of sitting', not wrong, wrong)
        with self.part('the first card'):
            g = self.counting(2)
            t = g['cg']
            pg = self.page({**g, 'cg': {**t, 'ph': 'play', 'hands': t['keep'], 'turn': 1, 'rs': False}, 'log': [{'s': 1}] * 4})
            first = words(pg, 1)
            pg.context.close()
            pg = self.page({**g, 'cg': {**t, 'ph': 'play', 'hands': [k[1:] for k in t['keep']], 'turn': 1, 'rs': False}, 'log': [{'s': 1}] * 4})
            self.ok('a player is told to double tap until they have played a card', 'double tap' in first and words(pg, 1) == 'Your turn', f'{first!r}, then {words(pg, 1)!r}')
            pg.context.close()
        with self.part('a pane behind the cards in the middle'):
            seen = []
            for more in ({'scene': True}, {'scene': True, 'solid': True}):
                g = self.counting(2)
                pg = self.page({**g, 'theme': 'harbor', **more})
                colour = pg.evaluate("getComputedStyle(document.querySelector('#cgMid .fi')).backgroundColor")
                seen.append(float(colour.split(',')[3].rstrip(')')) if colour.count(',') == 3 else 0.0 if colour == 'transparent' else 1.0)
                pg.context.close()
            self.ok('with scenery the cards in the middle lie on a pane, and "Solid panels" makes it solid', 0.4 < seen[0] < 0.95 and seen[1] == 1.0, f'how solid it is: {seen}')
        with self.part('a colour of your own while the scenery is on'):
            pg = self.page({**game(2), 'theme': 'harbor', 'scene': True})
            open_menu(pg)
            pg.click('[data-tab="theme"]')
            base_ = re.search(r"\n  harbor: \{.*?background: '(#\w+)'", open(os.path.join(ROOT, 'src/3-tables/themes.js')).read(), re.S)[1]
            tap(pg, '#mine')
            kept = self.kept(pg)[1]
            sliders = pg.is_visible('#mixH')
            pg.evaluate("(()=>{const e=document.getElementById('mixH');e.value=120;e.dispatchEvent(new Event('input',{bubbles:true}))})()")
            after = self.kept(pg)[1]
            tap(pg, '#sceneB')
            self.ok('Custom works while the scenery is on: it starts from the theme’s color, and Scenery brings it back', sliders and kept['bg'] == base_ and kept['scene'] is False and after['bg'] != base_ and self.kept(pg)[1]['scene'] is True and not pg.errors, f"sliders {sliders}, starts at {kept['bg']}, expected {base_}; after a slide {after['bg']}; errors {pg.errors}")
            pg.context.close()
        with self.part('what the count pad can add in one tap'):
            wrong = []
            worth = {'run': {'3': 3, '4': 4, '5': 5, 'd3': 8, 'd4': 10, 't3': 15, 'q3': 16}, 'pair': {'1': 2, '2': 4, '3': 6, '4': 12, '5': 8}, 'flush': {'4': 4, '5': 5}}
            pg = self.page({**self.counting(2), 'cside': True, 'log': [{'s': 1}] * 5})
            tap(pg, '[data-cg="pad:1"]')
            for kind, choices in worth.items():
                for key, points in choices.items():
                    pg.click(f'#cgPad [data-k="{kind}"]')
                    named = len(pg.inner_text(f'#cgPadK [data-k="{key}"]').split()) > 1
                    pg.click(f'#cgPadK [data-k="{key}"]')
                    if pg.inner_text('#cgPadN') != str(points) or not named:
                        wrong.append(f"{kind} {key}: {pg.inner_text('#cgPadN')}, expected {points}; has words {named}")
                    pg.click('#cgPad [data-k="b"]')
            self.ok('double and triple runs, pairs and flushes each have a key that says what it is, and add the right points', not wrong and not pg.errors, wrong[:4] or pg.errors)
            pg.context.close()
        with self.part('the lettering, and words on the buttons'):
            pg = self.page(self.counting(2))
            low = pg.evaluate("""Promise.all([500,700].map(w=>document.fonts.load(w+' 20px "App Slab"'))).then(()=>{const c=document.createElement('canvas').getContext('2d'),out={};for(const weight of [500,700]){c.font=`${weight} 100px "App Slab"`;for(const d of '0123456789')out[weight+' '+d]=c.measureText(d).actualBoundingBoxDescent}
return {out,own:[...document.fonts].filter(f=>f.family.includes('App Slab')&&f.status==='loaded').length,first:getComputedStyle(document.body).fontFamily}})""")
            hang = {d: round(v, 1) for d, v in low['out'].items() if v > 3}
            self.ok('the lettering comes with the page, and no number hangs below the line', low['own'] == 2 and 'App Slab' in low['first'].split(',')[0] and not hang, f"fonts {low['own']}, {low['first']}, hanging {hang}")
            pg.context.close()
            wrong = []
            for size in ((360, 640), (390, 844), (844, 390)):
                for n in (2, 3, 4):
                    for side_ in (True, False):
                        g = self.counting(n)
                        t = g['cg']
                        for name, cg, steps in (('the crib', {**t, 'ph': 'crib', 'hands': [k + [t['crib'][i % 4]] for i, k in enumerate(t['keep'])], 'sent': [False] * n}, 2), ('the cut', {**t, 'ph': 'cut', 'st': -1}, 3),
                                                ('the play', {**t, 'ph': 'play', 'hands': t['keep'], 'turn': 1, 'rs': False}, 4), ('the count', t, 5), ('a claim', {**t, 'chk': {'x': 19}}, 5)):
                            pg = self.page({**g, 'cside': side_, 'cg': cg, 'log': [{'s': 1}] * steps}, size)
                            cut_ = pg.evaluate("""[...document.querySelectorAll('#tbl button:not(.cd),#cgMid button:not(.cd)')].filter(b=>b.offsetWidth&&b.textContent.trim()).filter(b=>{const r=document.createRange();r.selectNodeContents(b);const w=Math.max(...[...r.getClientRects()].map(x=>x.right))-Math.min(...[...r.getClientRects()].map(x=>x.left)),q=b.getBoundingClientRect();return getComputedStyle(b).writingMode==='horizontal-tb'&&Math.abs(q.width-b.offsetWidth)<1&&w>q.width-3}).map(b=>b.textContent.trim())""")
                            if cut_ or pg.errors:
                                wrong.append(f'{size}, {n} players, side by side {side_}, {name}: {cut_} {pg.errors[:1]}')
                            pg.context.close()
            self.ok('no word on a button is cut off, at any stage of a hand', not wrong, f'{len(wrong)} wrong: {wrong[:5]}')
            wrong = []
            for size in ((360, 640), (390, 844), (844, 390), (1280, 800)):
                for n in (2, 3, 4):
                    for side_ in (True, False):
                        for real in (True, False):
                            pg = self.page({**(game(n, rside=side_, log=[{'s': 1}] * 5) if real else {**self.counting(n), 'cside': side_}), 'shape': 'loop'}, size)
                            pg.wait_for_timeout(60)
                            touch = pg.evaluate("""(()=>{const t=[...document.querySelectorAll('#svg>text')].filter(e=>/^(\\d+|(double )?skunk)$/.test(e.textContent)).map(e=>[e.textContent,e.getBoundingClientRect()]),bad=[];
for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){const a=t[i][1],b=t[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>0&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)bad.push(t[i][0]+' and '+t[j][0])}return bad.concat(t.length<12?['only '+t.length+' labels']:[])})()""")
                            if touch:
                                wrong.append(f"{size}, {n} players, {'real' if real else 'digital'} cards, side by side {side_}: {touch}")
                            pg.context.close()
            self.ok('on the loop no number or skunk word lies over another', not wrong, f'{len(wrong)} wrong: {wrong[:5]}')
        with self.part('muggins and the last points of the game'):
            wrong = []
            for score, mugwin, said, due, words_ in ((119, None, 5, 121, 'Ann takes 2'), (119, False, 5, 120, 'Ann goes to 120'), (120, False, 5, 120, 'Ann stays on 120'), (100, False, 5, 102, 'Ann takes 2')):
                for side_ in (True, False):
                    g = self.counting(2)
                    log = [{'s': 1}] + [{'p': 0, 'n': 24}] * 4 + [{'p': 0, 'n': score - 96}, {'p': 1, 'n': 10}] + [{'s': 1}] * 4
                    pg = self.page({**g, 'cside': side_, 'log': log, **({} if mugwin is None else {'mugwin': mugwin})})
                    claim(pg, 1, said)                         # Bob has 7
                    tap(pg, '[data-cg="mug:0"]')
                    s = self.kept(pg)[1]
                    got = (sum(e['n'] for e in s['log'] if e.get('p') == 0), pg.locator('.wonBox').count(), words_ in s['cg']['msg'])
                    if got != (due, int(due == 121), True) or pg.errors:
                        wrong.append(f"{score} points, can win {mugwin}, side by side {side_}: {got}, {s['cg']['msg']!r} {pg.errors[:1]}")
                    elif due == 120:                           # and a point of their own wins
                        tap(pg, '[data-cg="take"]')
                        claim(pg, 0, 6)
                        tap(pg, '[data-cg="agree:1"]')
                        if pg.locator('.wonBox').count() != 1:
                            wrong.append(f'{score} points, side by side {side_}: their own hand did not win')
                    pg.context.close()
            self.ok('muggins can win the game, unless the players say it cannot: then it stops at 120, and a point of their own wins', not wrong, wrong)
            pg = self.page(self.counting(2))
            pg.click('[data-cg="tools"]')
            tap(pg, '[data-cg="menu"]')
            pg.click('[data-tab="play"]')
            start = pg.is_checked('#dcw')
            pg.click('#dcw')
            pg.reload()
            pg.wait_for_timeout(300)
            pg.click('[data-cg="tools"]')
            tap(pg, '[data-cg="menu"]')
            pg.click('[data-tab="play"]')
            after = (pg.is_checked('#dcw'), self.kept(pg)[1].get('mugwin'), pg.inner_text('#winN'))
            pg.click('#dcm')
            pg.wait_for_timeout(60)
            self.ok('the Menu has the choice under Muggins: it starts on, is remembered, and goes away with muggins off', start and after[:2] == (False, False) and '120' in after[2] and not pg.is_visible('#dcw') and not pg.errors, f'at first {start}, then {after}; errors {pg.errors}')
            pg.context.close()
        with self.part('a wrong muggins call'):
            start = {**self.counting(3), 'log': [{'s': 1}, {'p': 0, 'n': 20}, {'p': 1, 'n': 10}, {'p': 2, 'n': 1}] + [{'s': 1}] * 4}
            say = lambda pg, seat, n: (tap(pg, f'[data-cg="pad:{seat}"]'), [pg.click(f'#cgPad [data-k="{d}"]') for d in str(n)], tap(pg, '#cgPad [data-k="ok"]'))
            got = {}
            for name, cost, said, caller, named in (('right, costs 2', None, 7, 0, None), ('right, costs nothing', '0', 7, 0, None), ('short', '2', 5, 0, None), ('too high', '2', 9, 0, None), ('never below zero', '3', 7, 2, None),
                                                    ('named right', 'name', 5, 0, 2), ('named wrong', 'name', 5, 0, 4), ('named, but it was right', 'name', 7, 0, 5)):
                pg = self.page({**start, **({'mugcost': cost} if cost else {})})
                say(pg, 1, said)
                tap(pg, f'[data-cg="mug:{caller}"]')
                if named is not None:
                    pg.click(f'#cgPad [data-k="{named}"]')
                    tap(pg, '#cgPad [data-k="ok"]')
                got[name] = ss(pg, 3)
                if name == 'named wrong':
                    kept = self.kept(pg)[1]
                    again = self.page(kept)
                    reopened = ss(again, 3)
                    again.context.close()
                    pg.click('[data-cg="tools"]')
                    tap(pg, '[data-cg="undo"]')
                    undone = ss(pg, 3)
                if pg.errors:
                    got[name] = pg.errors[:1]
                pg.context.close()
            due = {'right, costs 2': [18, 17, 1], 'right, costs nothing': [20, 17, 1], 'short': [22, 15, 1], 'too high': [20, 17, 1], 'never below zero': [20, 17, 0],
                   'named right': [22, 15, 1], 'named wrong': [16, 17, 1], 'named, but it was right': [15, 17, 1]}
            self.ok('muggins on a count that was right costs what the Menu says, and naming the points wins or loses them', got == due, {k: (got[k], due[k]) for k in due if got[k] != due[k]})
            self.ok('and points that were lost are still lost after reopening, and come back with Undo', reopened == [16, 17, 1] and undone == [20, 10, 1], f'reopened {reopened}, undone {undone}')
        with self.part('the hand beside every name while the pad is open'):
            wrong = []
            for n in (2, 3, 4):
                pg = self.page(self.counting(n), (820, 1180))
                before = [pg.locator(f'#seat{i} .hi .mc').count() for i in range(n)]
                tap(pg, '[data-cg="pad:1"]')
                during = [pg.locator(f'#seat{i} .hi .mc').count() for i in range(n)]
                pg.keyboard.press('Escape')
                pg.wait_for_timeout(120)
                after = [pg.locator(f'#seat{i} .hi .mc').count() for i in range(n)]
                if during != [5] * n or after != before or pg.errors:
                    wrong.append(f'{n} players: before {before}, during {during}, after {after} {pg.errors[:1]}')
                pg.context.close()
            pg = self.page(self.counting(2))
            tap(pg, '[data-cg="pad:1"]')
            covered = pg.evaluate("(()=>{const p=document.getElementById('cgPad').getBoundingClientRect();return [...document.querySelectorAll('#seat0 .mc')].filter(e=>e.getBoundingClientRect().top<p.bottom).length})()")
            if covered:
                wrong.append(f'on a phone the pad covers {covered} of the cards of the player across')
            pg.context.close()
            self.ok('while the count pad is open every player has the hand beside their name, and it goes when the pad closes', not wrong, wrong)
        with self.part('cards turn back down after a play'):
            left = []
            for side in (False, True):
                g = self.counting(2)
                t = g['cg']
                pg = self.page({**g, 'cside': side, 'cg': {**t, 'ph': 'play', 'hands': t['keep'], 'turn': 0, 'rs': False}, 'log': [{'s': 1}] * 4})
                box = pg.locator('#seat0 [data-hold]').bounding_box()
                pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
                pg.mouse.down()
                pg.wait_for_timeout(1150)
                pg.mouse.up()
                up = pg.locator('#seat0.all').count()
                pg.dblclick('#seat0 .cd >> nth=0')
                pg.wait_for_timeout(80)
                left.append((up, pg.locator('#seat0.all').count(), len(self.kept(pg)[1]['cg']['hands'][0])))
                pg.context.close()
            self.ok('cards that were turned up turn back down when their player plays one', left == [(1, 0, 3)] * 2, left)
        with self.part('the parts of a hand have names'):
            wrong = []
            for side in (False, True):
                g = self.counting(2)
                t = g['cg']
                for name, cg, steps in (('Fill the crib', {**t, 'ph': 'crib', 'hands': [k + [t['crib'][i]] for i, k in enumerate(t['keep'])], 'sent': [False] * 2}, 2), ('Cut the starter', {**t, 'ph': 'cut', 'st': -1}, 3),
                                        ('Count cards to 31', {**t, 'ph': 'play', 'hands': t['keep'], 'turn': 1, 'rs': False}, 4), ('Count the hands', t, 5), ('Count the crib', {**t, 'ci': 2}, 7)):
                    pg = self.page({**g, 'cside': side, 'cg': cg, 'log': [{'s': 1}] * steps})
                    if side:
                        said = pg.inner_text('.phase') == name and pg.locator('.phase .here').count() == 1
                    else:
                        words_ = pg.inner_text('#cgMid') + pg.inner_text('#tbl')
                        said = all(w in words_ for w in {'Count the hands': ['Bob’s hand'], 'Count the crib': ['Ann’s crib'], 'Count cards to 31': ['of 31', 'Count cards to 31']}.get(name, [name]))
                    if not said or pg.errors:
                        wrong.append(f'{name}, side by side {side} {pg.errors[:1]}')
                    if name == 'Count cards to 31' and not (pg.locator('#cgMid .aside').count() == 1 and 'starter' in pg.inner_text('#cgMid .aside').lower() and pg.locator('#cgMid .slot').count() == 1):
                        wrong.append(f'the starter does not lie apart with its name, side by side {side}')
                    pg.context.close()
            self.ok('every part of a hand says its name, and the starter lies apart from the place for the first card', not wrong, wrong[:4])
        with self.part('was the count right'):
            got = {}
            for said in (7, 5, 9):
                for side in (False, True):
                    g = self.counting(2)
                    pg = self.page({**g, 'cside': side, 'cg': {**g['cg'], 'chk': {'x': said, 'open': True, 'paid': True}}})
                    got[(said, side)] = pg.inner_text('.vd >> nth=0')[0]
                    pg.context.close()
            self.ok('after a check, a mark and a word say whether the count was right', all(v == ('✓' if k[0] == 7 else '✕') for k, v in got.items()), got)
        with self.part('words beside a name on a small phone'):
            cut = []
            for size in ((360, 640), (390, 844), (640, 360)):
                for n in (3, 4):
                    for claim_ in (None, {'x': 7}, {'x': 5, 'open': True, 'paid': True}, 'play'):
                        g = self.counting(n)
                        more = {'ph': 'play', 'hands': g['cg']['keep'], 'turn': 1, 'rs': False} if claim_ == 'play' else {'chk': claim_} if claim_ else {}
                        pg = self.page({**g, 'names': ['Ann', 'Grandpa', 'Cy', 'Dee'], 'cg': {**g['cg'], **more}, 'log': [{'s': 1}] * (4 if claim_ == 'play' else 5)}, size)
                        bad = pg.evaluate("[...document.querySelectorAll('.hw')].filter(b=>{const w=b.firstElementChild;return w.scrollWidth>b.clientWidth+1||w.offsetWidth>b.clientWidth+1||w.offsetHeight>40}).map(b=>b.innerText+' '+b.clientWidth).concat([...document.querySelectorAll('.nws>span')].filter(l=>l.scrollWidth>l.parentNode.clientWidth-16).map(l=>'news: '+l.innerText),[...document.querySelectorAll('.sh')].filter(h=>h.scrollWidth>h.clientWidth+1).map(h=>'too full: '+h.innerText),[...document.querySelectorAll('.sh>b')].filter(b=>b.innerText.length<4&&b.scrollWidth>b.clientWidth+1).map(b=>'name: '+b.innerText))")
                        if bad:
                            cut.append(f'{size}, {n} players, {claim_}: {bad}')
                        pg.context.close()
            self.ok('on small phones too, the names, the words beside them, the scores and the news are not cut off', not cut, cut[:4])
        with self.part('no player is amber'):
            import colorsys
            near = []
            for path in ('src/3-tables/colour-sets.js', 'src/3-tables/themes.js'):
                text = open(os.path.join(ROOT, path)).read()
                for group_ in re.findall(r"(?:colours|pegs): \[(.*?)\]", text) + re.findall(r"name: '\w+', colour: ('#\w+')", text):
                    for c in re.findall(r'#(\w{6})', group_):
                        h, sat, v = colorsys.rgb_to_hsv(*[int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)])
                        if 30 <= h * 360 <= 62 and sat > .45 and v > .6:
                            near.append('#' + c)
            self.ok('no set of player colors has a yellow that looks like the amber of the next step', not near, near)
        with self.part('going round to the right'):
            wrong = []
            for n in (3, 4):
                for size in ((390, 844), (844, 390)):
                    x = []
                    for way in ('left', 'right'):
                        pg = self.page({**self.counting(n), 'way': way}, size)
                        x.append(pg.evaluate("[...document.querySelectorAll('.seat')].map(e=>{const r=e.getBoundingClientRect();return Math.round(r.left+r.width/2)})"))
                        pg.context.close()
                    if any(abs(size[0] - a - b) > 2 for a, b in zip(*x)) or x[0][1] >= x[0][0]:
                        wrong.append(f'{n} players, {size}: {x}')
            pg = self.page({**self.counting(3), 'way': 'right'})
            pg.click('[data-cg="tools"]')
            tap(pg, '[data-cg="menu"]')
            pg.click('[data-tab="players"]')
            shown = pg.inner_text('#waySeg [aria-pressed=true]')
            pg.click('#howto')
            told_ = pg.evaluate("document.querySelector('#rules').textContent.includes('dealer’s right') && !document.querySelector('#rules').textContent.includes('dealer’s left')")
            self.ok('play goes round to the left, or to the right when the Menu says so, and the rules say the same', not wrong and shown == 'Right' and told_ and not pg.errors, f'{wrong[:3]}; the Menu says {shown}; the rules follow {told_}')
            pg.context.close()
        with self.part('where things are in the Menu'):
            pg = self.page(self.counting(3))
            pg.click('[data-cg="tools"]')
            tap(pg, '[data-cg="menu"]')
            order = pg.evaluate("""(()=>{const page=id=>document.getElementById(id).closest('.mpage').id,before=(a,b)=>!!(document.getElementById(a).compareDocumentPosition(document.getElementById(b))&4);return [page('seatSeg'),page('waySeg'),before('modeSeg','cntSeg'),before('cntSeg','costSeg'),before('costSeg','shapeSeg'),before('names','seatSeg')]})()""")
            groups = pg.evaluate("[...document.querySelectorAll('#themes details')].map(d=>[d.querySelector('summary').firstChild.textContent,d.querySelectorAll('[data-theme]').length])")
            pg.click('[data-tab="theme"]')
            seen_ = set()
            same = 0
            for _ in range(8):
                before_ = self.kept(pg)[1]['theme']
                tap(pg, '#anyTheme')
                now_ = self.kept(pg)[1]['theme']
                same += before_ == now_
                seen_.add(now_)
            visible = pg.is_visible(f'[data-theme="{now_}"]')
            self.ok('seating and direction are under Players, counting comes right after how you play, and themes are in groups', order == ['page-players', 'page-players', True, True, True, True] and [g_[0] for g_ in groups] == ['Nature', 'Games and nights out', 'Holidays'] and sum(g_[1] for g_ in groups) == 28, f'{order}, {groups}')
            self.ok('"Surprise me" picks another theme each time, and opens its group', same == 0 and len(seen_) > 2 and visible and not pg.errors, f'the same {same} times, {len(seen_)} themes, in view {visible}; errors {pg.errors}')
            pg.context.close()
        with self.part('cut for dealer'):
            wrong, dealt = [], set()
            for side in (False, True):
                for n in (2, 3, 4):
                    pg = self.page(game(n, cards=True, cside=side))
                    pg.click('[data-cg="cutdeal"] >> nth=0')
                    pg.wait_for_timeout(60)
                    ranks = pg.evaluate("[...document.querySelectorAll('.seat .cd')].map(e=>['A','2','3','4','5','6','7','8','9','10','J','Q','K'].indexOf(e.getAttribute('aria-label').split(' ')[0]))")
                    due = pg.get_attribute('[data-cg^="deal:"] >> nth=0', 'data-cg')
                    pg.click('[data-cg^="deal:"] >> nth=0')
                    first = self.kept(pg)[1]['first']
                    if len(ranks) != n or -1 in ranks or ranks.index(min(ranks)) != first or ranks.count(min(ranks)) != 1 or due != f'deal:{first}' or pg.errors:
                        wrong.append(f'{n} players, side by side {side}: cards {ranks}, dealer {first}, button {due}, errors {pg.errors}')
                    pg.context.close()
            self.ok('cut for dealer: every player gets a card, and the lowest deals', not wrong, wrong[:3])
            pg = self.page(game(3, cards=True, cside=True))
            tap(pg, '[data-cg="choose"]')
            tap(pg, '#seat2 [data-cg="deal:2"]')
            self.ok('or choose the dealer, side by side too', self.kept(pg)[1]['first'] == 2 and self.kept(pg)[1]['cg']['ph'] == 'crib' and not pg.errors, self.kept(pg)[1]['first'])
            pg.context.close()
        with self.part('a change in the Menu during a card game'):
            pg = self.page({**self.counting(2), 'cside': True, 'shape': 'loop'})
            state = lambda: pg.evaluate("(()=>{const a=document.getElementById('cgMid').getBoundingClientRect(),b=document.getElementById('board').getBoundingClientRect();return [Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>4,document.getElementById('svg').innerHTML.length]})()")
            before = state()
            pg.click('[data-cg="tools"]')
            tap(pg, '[data-cg="menu"]')
            pg.click('#shapeSeg [data-shape="classic"]')
            pg.wait_for_timeout(120)
            after = state()
            self.ok('a new board shape during a card game is drawn at once, with the play area beside it', before[0] and not after[0] and after[1] != before[1] and not pg.errors, f'the play area is on the board: before {before[0]}, after {after[0]}; errors {pg.errors}')
            pg.context.close()
        with self.part('the starter is shown, then put away'):
            ann, bob = cards('8S 7H KS JD 2C 3D'), cards('7S 9H KH 5C QC 9S')
            pg = self.page(game(2, cards=True), decks=[stacked(ann + bob, cards('6D'))])
            pg.click('[data-cg="deal:0"]')
            for seat, pair in ((0, '2C 3D'), (1, 'QC 9S')):
                for x in pair.split():
                    pg.dblclick(f'[data-card="{seat}:{card(x)}"]')
                pg.click(f'[data-cg="send:{seat}"]')
            pg.click('#seat1 [data-cg="cut"]')
            shown = lambda: pg.evaluate("!!document.querySelector('#cgMid .start')")
            first = shown()
            pg.dblclick(f'[data-card="1:{card("7S")}"]')
            pg.wait_for_timeout(60)
            gone = not shown() and '6♦' not in pg.inner_text('#app')
            pg.click('[data-cg="tools"]')
            pg.click('[data-cg="starter"]')
            back = shown()
            pg.dblclick(f'[data-card="0:{card("8S")}"]')
            pg.wait_for_timeout(60)
            news = [pg.inner_text(f'#seat{i} .nws') for i in (0, 1)]
            self.ok('the starter is shown large when it is turned, put away with the first card, and can be called back', first and gone and back and not shown(), f'shown at first {first}, put away {gone}, called back {back}, put away again {not shown()}')
            self.ok('the news says what was played, the count, and what it scored, to each player in their own words',
                    'You played 8♠. Count 7 + 8 = 15' in news[0] and 'Fifteen: +2 for you. Score 0 + 2 = 2' in news[0] and 'Ann played 8♠' in news[1] and 'for Ann' in news[1] and not pg.errors, f'{news}; errors {pg.errors}')
            pg.context.close()

    def cards(self):
        self.deals()
        self.layouts()
        self.turns()
        self.fingers()
        # One hand for two players with the deck stacked, so every point is known. Ann (seat 0) deals, Bob plays first.
        ann, bob = cards('8S 7H KS JD 2C 3D'), cards('7S 9H KH 5C QC 9S')
        second = stacked(cards('AS 2S 3S 4S 6S 10S') + cards('AH 2H 3H 4H 6H 10H'), cards('JC'))      # the next deal ends with a Jack as the starter
        deck = stacked(ann + bob, cards('6D'))
        with self.part('digital cards: playing a hand'):
            pg = self.page(game(2, cards=True, cside=True), still=False, decks=[deck, second])
            ss = lambda: [int(pg.inner_text('#ss0')), int(pg.inner_text('#ss1'))]
            said = lambda: pg.inner_text('#cgMid .cmf span')
            play = lambda seat, c: pg.dblclick(f'[data-card="{seat}:{card(c)}"]')
            pg.click('[data-cg="choose"]')
            pg.click('[data-cg="deal:0"]')
            _, s = self.kept(pg)
            self.ok('the stacked deck is dealt as stacked: the check controls the cards, the app still does its own shuffle and deal',
                    sorted(s['cg']['hands'][0]) == sorted(ann) and sorted(s['cg']['hands'][1]) == sorted(bob), f"hands {s['cg']['hands']}")
            for seat, pair in ((1, 'QC 9S'), (0, '2C 3D')):
                for c in pair.split():
                    play(seat, c)
                pg.click(f'[data-cg="send:{seat}"]')
            pg.click('[data-cg="cut"]')
            _, s = self.kept(pg)
            out, _ = self.all_cards(s['cg'])
            self.ok('after the crib and the cut it is still one deck: 4 cards each, 4 in the crib, one starter',
                    sorted(out) == list(range(52)) and [len(h) for h in s['cg']['hands']] == [4, 4] and sorted(s['cg']['crib']) == sorted(cards('2C 3D QC 9S')) and s['cg']['st'] == card('6D')
                    and ss() == [0, 0] and 'Bob: double tap a card' in said(), f"cards {len(set(out))}, crib {s['cg']['crib']}, starter {s['cg']['st']}, scores {ss()}, message {said()!r}")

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
            cannot = pg.evaluate("!document.querySelector('#seat0 [data-cg=\"go:0\"]')")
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
                    start[2] is True and not start[0] and 'Counting: Bob' in start[1], f'you count: {start[2]}; a count is showing: {start[0]}; the middle says {start[1]!r}')
            claim(1, 5)                                        # Bob says 5; he has 7
            told = (counted(), mid(), pg.inner_text('#seat0 .sa'), ss(), pg.evaluate("!!document.querySelector('[data-cg=take]')"))
            self.ok('in "you count, app checks" the claim shows first: everyone sees "Bob says 5", and the app\'s count is still hidden',
                    not told[0] and 'Bob says 5' in told[1] and 'Agree' in told[2] and 'Muggins' in told[2] and told[3] == [10, 4] and not told[4],
                    f"the app's count is showing: {told[0]}; the middle says {told[1]!r}; the buttons say {told[2]!r}; scores {told[3]}; a Take button: {told[4]}")
            pg.click('[data-cg^="agree"]')
            pg.wait_for_timeout(60)
            opened = (counted(), mid())
            pg.click('[data-cg="take"]')
            self.ok('"Agree" then shows the app\'s count with its reasons, and a hand counted short still gets its full points',
                    opened[0] and 'Bob’s hand: 7' in opened[1] and 'Missed 2: it is 7' in opened[1] and 'The app finds 7' in opened[1] and ss() == [10, 11], f'the middle says {opened[1]!r}; scores {ss()}, expected [10, 11]')
            claim(0, 8)                                        # Ann says 8; she has 6
            hidden = counted()
            pg.click('[data-cg^="agree"]')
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
            self.ok('muggins: the points a player missed go to the one who called it', not hidden and 'Muggins! Ann missed 2, so Bob takes 2' in mug[0] and mug[1] == [18, 13] and ss() == [18, 13],
                    f'hidden first: {not hidden}; the middle says {mug[0]!r}; scores {mug[1]} then {ss()}, expected [18, 13] both times')
            _, s = self.kept(pg)
            kinds = [(e['p'], e['n'], e.get('k', '')) for e in s['log'] if 'p' in e]
            self.ok('every point of the hand is kept in order, with where it came from',
                    kinds == [(0, 2, 'play'), (1, 3, 'play'), (0, 5, 'play'), (0, 2, 'play'), (1, 1, 'play'), (0, 1, 'play'), (1, 7, 'hands'), (0, 6, 'hands'), (1, 2, ''), (0, 2, 'crib')], kinds)

            # the next hand: Bob deals, and the starter is a Jack
            for seat, pair in ((0, 'AS 2S'), (1, 'AH 2H')):
                for c in pair.split():
                    play(seat, c)
                pg.click(f'[data-cg="send:{seat}"]')
            pg.click('[data-cg="cut"]')
            self.ok('a Jack turned as the starter gives the dealer 2', ss() == [18, 15] and '2 for Bob' in said() and not pg.errors, f'scores {ss()}, expected [18, 15]; the app said {said()!r}; errors {pg.errors}')
            pg.context.close()
        with self.part('"App counts for you" shows the count straight away'):
            pg = self.page(game(2, cards=True, cself=False, cside=True), decks=[deck])
            pg.click('[data-cg="choose"]')
            pg.click('[data-cg="deal:0"]')
            for seat, pair in ((1, 'QC 9S'), (0, '2C 3D')):
                for c in pair.split():
                    pg.dblclick(f'[data-card="{seat}:{card(c)}"]')
                pg.click(f'[data-cg="send:{seat}"]')
            pg.click('[data-cg="cut"]')
            for seat, c in ((1, '7S'), (0, '8S'), (1, '9H'), (0, '7H'), (1, 'KH'), (0, 'KS'), (1, '5C')):
                pg.dblclick(f'[data-card="{seat}:{card(c)}"]')
            pg.click('[data-cg="go:0"]')
            pg.dblclick(f'[data-card="0:{card("JD")}"]')
            text = pg.inner_text('#cgMid')
            self.ok('"App counts for you" shows the count straight away, with a Take button', 'Bob’s hand: 7' in text and pg.inner_text('[data-cg="take"]') == 'Take 7' and not pg.errors, f'the middle says {text!r}; errors {pg.errors}')
            pg.context.close()
        with self.part('turning digital cards on in the Menu picks "you count, app checks"'):
            pg = self.page(game(2, cself=False))
            open_menu(pg)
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
                pg = self.page(game(n, cards=True, cside=True, log=[{'s': 1}] * (4 + turn), cg={**table, 'ci': turn}), (844, 390))
                try:
                    pg.click('[data-cg^="pad:"]')
                    pg.click('#cgPad [data-k="7"]')
                    pg.click('#cgPad [data-k="ok"]')
                    panel = pg.inner_text('#cgMid .cl')
                    while pg.locator('[data-cg^="agree"]').count():     # everyone who can call muggins
                        pg.click('[data-cg^="agree"]')
                    line = pg.inner_text('#cgMid h3')
                except Exception as e:                            # no button to count with, or no claim to read
                    panel, line = '', str(e).split('\n')[0]
                if panel != f'{who} says 7' or not line.startswith(f'{who}’s {"hand" if turn < n else "crib"}'):
                    wrong.append(f'{who} claims 7: the panel says "{panel}", after Agree it says "{line}"')
                pg.context.close()
            self.ok(f'{n} players: a claimed count carries the name of the player who made it, before and after it is checked', not wrong, wrong)

    def update(self):
        """"Check for update" with a newer page on the site, with this same page, and with no connection."""
        page, said = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(), {}
        newer = re.sub(r"const BUILD='[^']+'", "const BUILD='2099-01-01 z'", page, count=1)
        for what, served in (('newer', newer), ('same', page), ('none', None)):
            pg = self.page()
            pg.route('**/*?u=*', lambda route: route.abort() if served is None else route.fulfill(body=served, content_type='text/html; charset=utf-8'))
            pg.evaluate('window.notReloaded=true')
            open_menu(pg)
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
    """Checks on the files themselves. Returns how many were run."""
    def ok(name, good, detail=''):
        print(('  ok   ' if good else '  FAIL ') + name + ('' if good else f'\n         {detail}'))
        if not good:
            failed.append(name)

    n = 2
    if os.path.exists(os.path.join(ROOT, 'build.py')):
        built = subprocess.run([sys.executable, 'build.py', '--check'], cwd=ROOT, capture_output=True, text=True)
        ok('the published page matches src/', built.returncode == 0, (built.stderr or built.stdout).strip()[-300:])
        n = 3
        # every row of the theme table must find what it points at: its scene, the pieces in it, its pacer
        read = lambda name: open(os.path.join(ROOT, 'src', name), encoding='utf-8').read()
        themes, lost = read('3-tables/themes.js'), []
        names = set(re.findall(r'^  (\w+): \{$', themes, re.M))
        table = lambda name, file, ending=r'\n\};': re.search(r'const ' + name + r' = \{\n(.*?)' + ending, read(file), re.S).group(1)
        scenes = {m[1]: m[0] for m in re.finditer(r'^  (\w+): \{.*?(?=^  \w+: \{|\Z)', table('SCENES', '5-parts/scenes.js'), re.S | re.M)}
        drawn = read('5-parts/scene-pieces.js') + read('5-parts/scenes.js')
        pieces = set(re.findall(r"(?:stands|floats)\(\s*'([\w-]+)'", drawn))
        for group, standing in re.findall(r"fromTable\(\s*'([^']+)',\s*(\w+)", drawn):
            pieces |= {('' if standing == 'true' else '~') + x for x in group.split()}
        pieces |= {'in-heart', 'in-spade', 'in-diamond', 'in-club'}
        pictures = set(re.findall(r'^  (\w+):', read('3-tables/pictures.js'), re.M))
        pacers = set(re.findall(r'^  (\w+): \{', read('3-tables/pacers.js'), re.M))
        lost += [f'{theme} has no scene in 5-parts/scenes.js' for theme in sorted(names - set(scenes))]
        lost += [f'the scene {x} belongs to no theme' for x in sorted(set(scenes) - names)]
        for theme, scene in scenes.items():
            cast = re.findall(r"hero: '([^']+)'", scene) + re.findall(r"'([^']+)'", ' '.join(re.findall(r'(?:sides|covered|air): \[(.*?)\]', scene, re.S)))
            lost += [f'{theme} names the piece {x}, which is not in scene-pieces.js' for x in sorted(set(cast) - pieces)]
        used = set(re.findall(r"placePicture\('(\w+)'", drawn)) | set(re.findall(r'PICTURES\.(\w+)', drawn)) | {x for g, _ in re.findall(r"fromTable\(\s*'([^']+)',\s*(\w+)", drawn) for x in g.split()}
        lost += [f'a piece uses the picture {x}, which is not in pictures.js' for x in sorted(used - pictures)] + [f'nothing uses the picture {x}' for x in sorted(pictures - used)]
        lost += [f'a theme names the pacer {x}, which is not in pacers.js' for x in re.findall(r"pacer: '(\w+)'", themes) if x not in pacers]
        edged = set(re.findall(r'^  (\w+): \{', table('EDGINGS', '5-parts/edging.js'), re.M))
        lost += [f'the edging {x} belongs to no theme' for x in sorted(edged - names)]
        ok(f'every theme has its scene, and every piece, picture and pacer it names exists ({len(names)} themes, {len(pieces)} pieces, {len(pictures)} pictures)',
           not lost and len(names) >= 25 and set(scenes) == names, lost[:5])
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
    # tools/screens.py reaches each screen by a recipe of taps. When the app changes what a tap does, a recipe goes stale,
    # and nobody sees it until a comparison is needed. So every recipe is walked here, once, at phone size
    walked = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'screens.py'), 'walk'],
                            env={**os.environ, 'CHECK_ROOT': ROOT}, capture_output=True, text=True)
    ok('the screen comparison still reaches every screen it records: no recipe in tools/screens.py has gone stale',
       walked.returncode == 0 and 'every recipe still reaches its screen' in walked.stdout, (walked.stderr or walked.stdout).strip()[-400:])
    return n + 1


GROUPS = ['opens', 'buttons', 'counter', 'undo', 'game', 'reopen', 'saves', 'menu', 'boards', 'cards', 'files']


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
            browser = p.chromium.launch(args=AS_ON_A_PHONE, proxy={'server': 'http://127.0.0.1:9', 'bypass': '127.0.0.1'})
            c = Checks(browser, f'http://127.0.0.1:{port}/index.html')
            for group, check in (('opens', c.opens), ('buttons', c.buttons), ('counter', c.counter), ('undo', c.undo), ('game', c.games),
                                 ('reopen', c.reopen), ('saves', c.saves), ('menu', c.menu), ('boards', c.boards), ('cards', c.cards), ('cards', c.claims)):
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
