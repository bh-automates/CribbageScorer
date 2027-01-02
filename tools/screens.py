#!/usr/bin/env python3
"""Proves that a change left every screen as it was, or shows exactly which screens it touched.

    python3 tools/screens.py record before.json     before the change
    ... make the change ...
    python3 tools/screens.py record after.json
    python3 tools/screens.py compare before.json after.json

    python3 tools/screens.py pictures before/       a picture of every screen, at three screen sizes
    python3 tools/screens.py compare-pictures before/ after/

    python3 tools/screens.py walk                   goes to every screen once and keeps nothing: do the recipes still work?

It opens the page with made-up games and a stacked deck, and writes down what every screen holds: the board for
2, 3 and 4 players, each step, the Menu, the rules, the pad, the scorecard, the card table from the deal to the
count, and every theme on every board. With the same code the record is the same every time, so any difference
between two records comes from the change. Use `record` for a change that should move or rename code without
changing what anyone sees. `record` does not look at how things are styled. `pictures` does: use it for a change
to the styles or to how something looks.

Each screen is reached by a recipe: a saved game to open, then the taps that lead there. When the app changes what a
tap does, a recipe can stop reaching its screen. `walk` finds that in under a minute, and tools/check.py runs it in
its `files` group, so a recipe that has gone stale is seen at the next push and not on the day a comparison is needed.
"""
import json
import os
import re
import socket
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check  # noqa: E402  the made-up games, the stacked deck and the page opener
from check import game, card, cards, stacked  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

SIZES = ((390, 844), (844, 390), (1280, 800))
PLAY = [{'s': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 0, 'n': 12}, {'p': 1, 'n': 7}]               # step 4, Play the cards
LATE = [{'s': 1}, {'p': 0, 'n': 24}, {'p': 1, 'n': 16}, {'h': 1}, {'p': 0, 'n': 20}, {'p': 1, 'n': 29}, {'h': 1},
        {'p': 0, 'n': 14}, {'p': 1, 'n': 22}, {'h': 1}, {'p': 0, 'n': 5}, {'p': 1, 'n': 28}, {'h': 1}, {'s': 1}, {'s': 1}, {'s': 1}, {'p': 1, 'n': 2}]
WON = [{'s': 1}, {'p': 0, 'n': 29}, {'p': 1, 'n': 24}, {'h': 1}, {'p': 0, 'n': 29}, {'p': 1, 'n': 28}, {'h': 1}, {'p': 0, 'n': 29}, {'p': 1, 'n': 20},
       {'h': 1}, {'p': 0, 'n': 29}, {'p': 1, 'n': 8}, {'h': 1}, {'p': 0, 'n': 5}]
DECK = stacked(cards('8S 7H KS JD 2C 3D') + cards('7S 9H KH 5C QC 9S'), cards('6D'))               # the hand tools/check.py plays
DECK3 = stacked(cards('8S 7H KS JD 2C') + cards('7S 9H KH 5C QC') + cards('AD 4D 6C 10H JS'), cards('6D'))
DECK4 = stacked(cards('8S 7H KS JD 2C') + cards('7S 9H KH 5C QC') + cards('AD 4D 6C 10H JS') + cards('3S 3H 9C QD KD'), cards('6D'))

# name: what is already saved on the device. Each is opened as it is.
OPENED = {
    'first-visit': None,
    'who-deals-2': game(2), 'who-deals-3': game(3), 'who-deals-4': game(4),
    'play-2': game(2, log=PLAY), 'play-3': game(3, log=PLAY + [{'p': 2, 'n': 3}]), 'play-4': game(4, log=PLAY),
    'count-3': game(3, log=PLAY + [{'s': 1}, {'p': 1, 'n': 8}, {'s': 1}]),
    'late-game-2': game(2, log=LATE, games=[{'w': 0, 'n': 2, 's': 88, 'first': 0, 'log': WON}]),
    'guide-off-2': game(2, guide=False, log=LATE),
    'light-with-shapes-3': game(3, scene=False, bg='#e6e9ed', pal='safe', theme='classic', shape='classic', log=PLAY),
    'pacer-2': game(2, pacer=True, log=PLAY + [{'s': 1}, {'s': 1}, {'s': 1}, {'h': 1, 'z': 11}, {'s': 1}]),
    'table-2': game(2, rside=False, log=PLAY), 'table-3': game(3, rside=False, log=PLAY), 'table-4': game(4, rside=False, log=PLAY),
    'table-inside-the-loop-2': game(2, rside=False, rin=True, log=PLAY),
    # real cards around the table with the guide off: who leads must read from every seat
    'table-2-no-guide': game(2, rside=False, guide=False, log=PLAY), 'table-2-no-guide-classic': game(2, rside=False, guide=False, shape='classic', log=PLAY),
    'table-3-no-guide': game(3, rside=False, guide=False, log=PLAY), 'table-4-no-guide': game(4, rside=False, guide=False, log=PLAY),
    # the guide on, and another player deals: the panel is at that player's side, turned to them
    'table-2-bob-deals': game(2, rside=False, log=PLAY + [{'h': 1}]), 'table-3-bob-deals': game(3, rside=False, log=PLAY + [{'h': 1}]),
    'table-4-dee-deals': game(4, rside=False, log=PLAY + [{'h': 1}] * 3),
    'cards-who-deals-2': game(2, cards=True), 'cards-who-deals-4': game(4, cards=True),
}

# name: where to start, then the taps that lead to the screen
# puts the Menu's cards back as the app opens them: only the first card of each tab is open
FOLD_BACK = "js:document.querySelectorAll('#menu .mpage').forEach(page => page.querySelectorAll('details.gc').forEach((card, index) => (card.open = !index)))"
TAPPED = {
    'menu': ('play-2', ['[data-cg="tools"]', '[data-cg="menu"]']),
    'menu-play': ('late-game-2', ['[data-cg="tools"]', '[data-cg="menu"]', '#mtabs [data-tab="play"]']),
    'menu-theme': ('late-game-2', ['[data-cg="tools"]', '[data-cg="menu"]', '#mtabs [data-tab="theme"]']),
    'menu-pegs': ('late-game-2', ['[data-cg="tools"]', '[data-cg="menu"]', '#mtabs [data-tab="pegs"]']),
    'menu-reading': ('late-game-2', ['[data-cg="tools"]', '[data-cg="menu"]', '#mtabs [data-tab="reading"]']),
    # the Menu's cards as a player first finds them: the first card of each tab open and the others folded. The checks
    # open every card as the Menu opens, so these recipes fold them back
    **{f'menu-folded-{tab}': ('late-game-2', ['[data-cg="tools"]', '[data-cg="menu"]', FOLD_BACK, f'#mtabs [data-tab="{tab}"]'])
       for tab in ('players', 'play', 'theme', 'pegs', 'reading')},
    'menu-digital-play': (game(2, cards=True), ['[data-cg="tools"]', '[data-cg="menu"]', '#mtabs [data-tab="play"]']),
    'menu-everything-open': ('late-game-2', ['[data-cg="tools"]', '[data-cg="menu"]', "js:document.querySelectorAll('#menu details').forEach(d=>d.open=true)", '[data-pal="own"]']),
    'menu-new-game-warning': ('play-2', ['[data-cg="tools"]', '[data-cg="menu"]', '#seg [data-c="3"]', '#fresh']),
    'rules': ('play-2', ['#rulesB']),
    'pad-typed': ('play-2', ['#pl0 [data-more]', '#cgPad [data-k="1"]', '#cgPad [data-k="2"]']),
    'pad-adding-up': ('play-3', ['#pl0 [data-more]', '#cgPad [data-k="fifteen"]', '#cgPad [data-k="run"]']),
    'pad-cards': ('play-2', ['#pl1 [data-more]', '#cgPad [data-k="cards"]'] + [f'#cgPad [data-k="{key}"]' for key in 'r:5 u:1 r:11 u:0 r:5 u:2 r:5 u:3 r:5 u:0'.split()]),
    'pad-turned-to-the-far-seat': (game(2, rside=False, guide=False, log=PLAY), ['#seat1 [data-more]', '#cgPad [data-k="cards"]']),
    'pad-empty': ('play-2', ['#pl0 [data-more]']),
    # the ... list on the main screen, and the quick set-up bar it opens
    'tools-list': ('play-2', ['[data-cg="tools"]']),
    'quick-bar': ('play-2', ['[data-cg="tools"]', '[data-cg="quick"]']),
    'quick-bar-after-a-chip': ('play-2', ['[data-cg="tools"]', '[data-cg="quick"]', '#quick [data-q="shape"]']),
    'quick-bar-around-the-table': (game(2, rside=False, log=PLAY), ['[data-cg="tools"]', '[data-cg="quick"]']),
    'quick-bar-4-players': (game(4, rside=False, log=PLAY), ['[data-cg="tools"]', '[data-cg="quick"]']),
    'hand-points-around-the-table': (game(2, rside=False, guide=False, log=PLAY), ['hold:[data-cg="rnext"]']),
    'hand-points-side-by-side': (game(3, guide=False, log=PLAY), ['hold:#next']),
    # a tap on the points, and the dealer's own place says who deals
    'who-deals-around-the-table': (game(2, rside=False, guide=False, log=PLAY), ['hold:[data-cg="rnext"]', '.hpts']),
    'who-deals-side-by-side': (game(3, guide=False, log=PLAY), ['hold:#next', '.hpts']),
    'undo-asked': ('play-2', ['#undo']),
    'locked-button': ('who-deals-2', ['#pick [data-deal="0"]', '#pl0 [data-n="2"]']),
    'race-view': ('late-game-2', ['[data-cg="tools"]', '[data-cg="race"]']),
    'scorecard': ('late-game-2', ['#o0']),
    'won': (game(2, log=WON), []),                                            # the ending covers the score, so nothing is tapped
    'won-scorecard': (game(2, log=WON), ['[data-cg="card"]']),
    'won-around-the-table': (game(2, rside=False, log=WON), []),
    'past-game': ('late-game-2', ['[data-cg="tools"]', '[data-cg="menu"]', "js:document.querySelector('#games').closest('details').open=true", '#games [data-g="0"]']),   # the list of finished games is folded
    'table-menu': ('table-4', ['[data-cg="tools"]']),
}


def card_table(pg, shot):
    """One hand of digital cards for two players, from the deal to the next hand, with the deck stacked."""
    play = lambda seat, c: pg.dblclick(f'[data-card="{seat}:{card(c)}"]')
    pg.click('[data-cg="deal:0"]')
    shot('cards-crib')
    play(0, '2C')
    shot('cards-crib-picking')
    play(0, '3D')
    pg.click('[data-cg="send:0"]')
    play(1, 'QC'); play(1, '9S')
    pg.click('[data-cg="send:1"]')
    shot('cards-cut')
    pg.click('[data-cg="cut"]')
    shot('cards-play-starts')
    for seat, c in ((1, '7S'), (0, '8S'), (1, '9H')):
        play(seat, c)
    shot('cards-play')
    pg.click('[data-hold="0"]', delay=1150)                      # Show, held: the cards turn over and the lock stands beside Hide
    pg.click('[data-cg="keep:0"]')
    shot('cards-lock-on')
    pg.click('[data-hold="0"]')                                  # Hide: with the lock on the button then reads Open
    shot('cards-lock-open-on-a-tap')
    pg.click('[data-cg="keep:0"]')                               # the lock off again: everything is as it was
    pg.click('[data-cg="tools"]')
    shot('cards-tools')
    pg.click('[data-cg="tools"]')
    for seat, c in ((0, '7H'), (1, 'KH'), (0, 'KS'), (1, '5C')):
        play(seat, c)
    shot('cards-say-go')
    pg.click('[data-cg="go:0"]')
    play(0, 'JD')
    shot('cards-count')
    pg.click('[data-cg="pad:1"]')
    pg.click('#cgPad [data-k="5"]')
    shot('cards-count-pad')
    pg.click('#cgPad [data-k="ok"]')
    shot('cards-count-claimed')
    pg.click('[data-cg="agree:0"]')                              # Bob said 5. Ann agrees, and the app shows its own count
    shot('cards-count-checked')
    pg.click('[data-cg="take"]')
    for n in (6, 4):                                             # Ann's hand, then her crib. Bob agrees each time
        pg.click('[data-cg="pad:0"]')
        pg.click(f'#cgPad [data-k="{n}"]')
        pg.click('#cgPad [data-k="ok"]')
        pg.click('[data-cg="agree:1"]')
        pg.click('[data-cg="take"]')
    shot('cards-hand-finished')


def app_counts(pg):
    """The same hand with the app counting: from the crib on to the count."""
    for seat, pair in ((0, '2C 3D'), (1, 'QC 9S')):
        for x in pair.split():
            pg.dblclick(f'[data-card="{seat}:{card(x)}"]')
        pg.click(f'[data-cg="send:{seat}"]')
    pg.click('[data-cg="cut"]')
    for seat, x in ((1, '7S'), (0, '8S'), (1, '9H'), (0, '7H'), (1, 'KH'), (0, 'KS'), (1, '5C')):
        pg.dblclick(f'[data-card="{seat}:{card(x)}"]')
    pg.click('[data-cg="go:0"]')
    pg.dblclick(f'[data-card="0:{card("JD")}"]')


def screens(c, size, shot):
    """Every screen, one after another. `shot(name, page)` is called while each is showing."""
    def reach(name, saved, taps, decks=None):
        """Opens a saved game and follows a recipe. A recipe that no longer works stops here, with the screen's name."""
        pg = c.page(saved, size, decks=decks)
        try:
            taps(pg)
        except Exception as error:                               # the app has moved on from this recipe
            sys.exit(f'The recipe for the screen "{name}" no longer reaches it, at {size[0]}x{size[1]}. Update it in tools/screens.py.\n'
                     f'  {str(error).splitlines()[0]}\n  On the screen now: {on_screen(pg)}')
        pg.context.close()

    def tapped(name, taps):
        def follow(pg):
            for tap in taps:
                if tap.startswith('js:'):
                    pg.evaluate(tap[3:])
                elif tap.startswith('hold:'):          # with real cards Next hand asks to be held
                    pg.click(tap[5:], delay=check.HELD)
                else:
                    pg.click(tap)
            shot(name, pg)
        return follow

    for name, saved in OPENED.items():
        reach(name, saved, lambda pg, name=name: shot(name, pg))
    for name, (start, taps) in TAPPED.items():
        reach(name, OPENED[start] if isinstance(start, str) else start, tapped(name, taps))

    # digital cards. Around the table a player deals from their own seat. Side by side the dealer is chosen first
    # two stacked decks: when the hand is finished the app deals the next one, and that deal must be the same every time too
    reach('cards', game(2, cards=True), lambda pg: card_table(pg, lambda name: shot(name, pg)), [DECK, DECK])
    reach('cards-side-by-side-crib', game(2, cards=True, cside=True), tapped('cards-side-by-side-crib', ['[data-cg="choose"]', '[data-cg="deal:0"]']), [DECK])

    def night(pg):
        pg.click('[data-cg="deal:0"]')
        shot('cards-night-crib', pg)
        app_counts(pg)
        shot('cards-night-app-counts', pg)
    reach('cards-night', game(2, cards=True, cnight=True, cself=False), night, [DECK])
    for n, deck in ((3, DECK3), (4, DECK4)):
        reach(f'cards-crib-{n}', game(n, cards=True), tapped(f'cards-crib-{n}', ['[data-cg="deal:0"]']), [deck])


ON_SCREEN = """[...([...document.querySelectorAll('dialog[open]')].pop() || document).querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled)
.map(b => (b.textContent.trim() || b.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').slice(0, 18)).filter(Boolean).slice(0, 14).join(' | ')"""


def on_screen(pg):
    """The buttons that can be tapped now, to show where a recipe stopped."""
    try:
        return pg.evaluate(ON_SCREEN)
    except Exception:
        return 'the page could not be read'


def open_browser(then):
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    server = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', check.ROOT],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=['--font-render-hinting=none'], proxy={'server': 'http://127.0.0.1:9', 'bypass': '127.0.0.1'})
            then(check.Checks(browser, f'http://127.0.0.1:{port}/index.html'))
            browser.close()
    finally:
        server.terminate()


WHOLE = """JSON.stringify({page:document.getElementById('app').innerHTML,sheets:[...document.querySelectorAll('dialog[open]')].map(d=>d.id+' '+d.innerHTML),
colours:document.documentElement.style.cssText,body:document.body.className+' '+JSON.stringify(document.body.dataset)})"""


def themes(c, size, shot, only=None):
    """Every theme on every board shape, for two tracks and three. Then the same boards plain, with the scenery off.
    `only=3` looks at the first three themes: enough to know the recipe still works."""
    for n in (2, 3):
        pg = c.page(game(n, log=PLAY), size)
        try:
            check.tool(pg, 'menu')
            names = pg.evaluate("[...document.querySelectorAll('#menu [data-theme]')].map(b=>b.dataset.theme)")[:only]
            shapes = pg.evaluate("[...document.querySelectorAll('#shapeSeg [data-shape]')].map(b=>b.dataset.shape)")
            for theme in names + ['plain']:
                for shape in shapes:
                    if theme == 'plain':                         # a plain background colour turns the scenery off
                        pg.evaluate(f"document.querySelector('#shapeSeg [data-shape={shape}]').click();document.querySelector('#looks [data-bg]').click()")
                    else:
                        pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click();document.querySelector('#shapeSeg [data-shape={shape}]').click()")
                    shot(f'theme-{theme}-{shape}-{n}', pg)
        except Exception as error:
            sys.exit(f'The recipe for the themes no longer works, at {size[0]}x{size[1]}. Update `themes` in tools/screens.py.\n  {str(error).splitlines()[0]}')
        pg.context.close()


def record(path):
    out, errors = {}, []

    def run(c):
        for w, h in SIZES:
            def shot(name, pg):
                pg.wait_for_timeout(1250 if name.startswith('cards') else 250)     # a card that was tapped stays lifted for a second
                out[f'{w}x{h} {name}'] = pg.evaluate(WHOLE)
                errors.extend(f'{w}x{h} {name}: {e}' for e in pg.errors)
                pg.errors.clear()
            screens(c, (w, h), shot)

            def board(name, pg):
                out[f'{w}x{h} {name}'] = pg.evaluate("document.getElementById('board').innerHTML+document.documentElement.style.cssText")
                errors.extend(f'{w}x{h} {name}: {e}' for e in pg.errors)
                pg.errors.clear()
            themes(c, (w, h), board)
    open_browser(run)
    json.dump(out, open(path, 'w'))
    print(f'{len(out)} screens recorded in {path}' + (f'. Errors on the page: {errors[:5]}' if errors else ''))


def pictures(folder):
    os.makedirs(folder, exist_ok=True)
    n = 0

    def run(c):
        nonlocal n
        for w, h in SIZES:
            def shot(name, pg):
                nonlocal n
                pg.wait_for_timeout(1250 if name.startswith('cards') else 350)
                pg.screenshot(path=os.path.join(folder, f'{w}x{h}-{name}.png'), animations='disabled', caret='hide')
                n += 1
            screens(c, (w, h), shot)
        # every theme on its own board, upright and sideways
        for w, h in SIZES[:2]:
            pg = c.page(game(2, log=PLAY), (w, h))
            check.tool(pg, 'menu')
            for theme in pg.evaluate("[...document.querySelectorAll('#menu [data-theme]')].map(b=>b.dataset.theme)"):
                pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click();document.getElementById('menu').close()")
                pg.wait_for_timeout(150)
                pg.screenshot(path=os.path.join(folder, f'{w}x{h}-theme-{theme}.png'), animations='disabled')
                n += 1
            pg.context.close()
    open_browser(run)
    print(f'{n} pictures saved in {folder}')


def walk():
    """Goes to every screen once, at phone size, and keeps nothing. Stops at the first recipe that no longer works."""
    seen = []

    def run(c):
        screens(c, SIZES[0], lambda name, pg: seen.append(name))
        themes(c, SIZES[0], lambda name, pg: seen.append(name), only=3)
    open_browser(run)
    print(f'every recipe still reaches its screen ({len(seen)} screens)')


def compare_pictures(a, b):
    A, B = sorted(os.listdir(a)), sorted(os.listdir(b))
    changed = [f for f in sorted(set(A) | set(B)) if f not in A or f not in B or open(os.path.join(a, f), 'rb').read() != open(os.path.join(b, f), 'rb').read()]
    if changed:
        print(f'{len(changed)} of {len(A)} pictures differ: ' + ', '.join(changed[:14]))
        sys.exit(1)
    print(f'all {len(A)} pictures are the same, dot for dot')


def compare(a, b):
    # the version shown in the Menu changes with every release, so it is left out of the comparison. So is what depends on
    # how many seconds a recipe took: the seconds left on the clock of a count that was said, and the points of a card
    # played, which lie large over a seat for a moment. The checks look at both with a clock of their own
    passing = ((r'Version \d{4}-\d\d-\d\d \w+', 'Version'), (r'(class=\\*"tick\\*">)\d+', r'\1N'), (r'--left: [\d.]+', '--left: N'),
               (r'<div class=\\*"hpts ppts.*?</span></div>', ''))

    def load(path):
        screens = json.load(open(path))
        for find, put in passing:
            screens = {name: re.sub(find, put, text) for name, text in screens.items()}
        return screens
    A, B = load(a), load(b)
    changed = sorted(k for k in set(A) | set(B) if A.get(k) != B.get(k))
    if changed:
        print(f'{len(changed)} of {len(A)} screens differ: ' + ', '.join(changed[:12]))
        sys.exit(1)
    print(f'all {len(A)} screens are the same')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'record':
        record(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == 'compare':
        compare(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 3 and sys.argv[1] == 'pictures':
        pictures(sys.argv[2])
    elif len(sys.argv) == 2 and sys.argv[1] == 'walk':
        walk()
    elif len(sys.argv) == 4 and sys.argv[1] == 'compare-pictures':
        compare_pictures(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
