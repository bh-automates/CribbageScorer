#!/usr/bin/env python3
"""Proves that a change left every screen as it was, or shows exactly which screens it touched.

    python3 tools/screens.py record before.json     before the change
    ... make the change ...
    python3 tools/screens.py record after.json
    python3 tools/screens.py compare before.json after.json

    python3 tools/screens.py pictures before/       a picture of every screen, at three screen sizes
    python3 tools/screens.py compare-pictures before/ after/

It opens the page with made-up games and a stacked deck, and writes down what every screen holds: the board for
2, 3 and 4 players, each step, the Menu, the rules, the pad, the scorecard, the card table from the deal to the
count, and every theme on every board. With the same code the record is the same every time, so any difference
between two records comes from the change. Use `record` for a change that should move or rename code without
changing what anyone sees. `record` does not look at how things are styled. `pictures` does: use it for a change
to the styles or to how something looks.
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
    'cards-who-deals-2': game(2, cards=True), 'cards-who-deals-4': game(4, cards=True),
}

# name: where to start, then the taps that lead to the screen
TAPPED = {
    'menu': ('play-2', ['#open']),
    'menu-everything-open': ('late-game-2', ['#open', "js:document.querySelectorAll('#menu details').forEach(d=>d.open=true)", '[data-pal="own"]']),
    'menu-new-game-warning': ('play-2', ['#open', '#seg [data-c="3"]', '#fresh']),
    'rules': ('play-2', ['#rulesB']),
    'pad-10-key': ('play-2', ['#pl0 [data-more]', '#keys10 [data-d="1"]', '#keys10 [data-d="2"]']),
    'pad-all': ('play-3', ['#pl0 [data-more]', '#faces [data-f="all"]']),
    'pad-cards': ('play-2', ['#pl1 [data-more]', '#faces [data-f="cards"]', '#ranks [data-r="5"]', '#suits [data-u="1"]', '#ranks [data-r="11"]', '#suits [data-u="0"]',
                             '#ranks [data-r="5"]', '#suits [data-u="2"]', '#ranks [data-r="5"]', '#suits [data-u="3"]', '#ranks [data-r="5"]', '#suits [data-u="0"]']),
    'undo-asked': ('play-2', ['#undo']),
    'locked-button': ('who-deals-2', ['#pick [data-deal="0"]', '#pl0 [data-n="2"]']),
    'race-view': ('late-game-2', ['#raceB']),
    'scorecard': ('late-game-2', ['#o0']),
    'won': (game(2, log=WON), ['#o0']),
    'past-game': ('late-game-2', ['#open', "js:document.querySelectorAll('#menu details').forEach(d=>d.open=true)", '#games [data-g="0"]']),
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
    pg.click('[data-cg="chk"]')
    shot('cards-count-checked')
    pg.click('[data-cg="take"]')
    for seat, n in ((0, 6), (0, 4)):
        pg.click(f'[data-cg="pad:{seat}"]')
        pg.click(f'#cgPad [data-k="{n}"]')
        pg.click('#cgPad [data-k="ok"]')
        pg.click('[data-cg="chk"]')
        pg.click('[data-cg="take"]')
    shot('cards-hand-finished')


def screens(c, size, shot):
    """Every screen, one after another. `shot(name, page)` is called while each is showing."""
    for name, saved in OPENED.items():
        pg = c.page(saved, size)
        shot(name, pg)
        pg.context.close()
    for name, (start, taps) in TAPPED.items():
        pg = c.page(OPENED[start] if isinstance(start, str) else start, size)
        for tap in taps:
            pg.evaluate(tap[3:]) if tap.startswith('js:') else pg.click(tap)
        shot(name, pg)
        pg.context.close()
    for name, saved, deck in (('', game(2, cards=True), DECK), ('side-by-side-', game(2, cards=True, cside=True), DECK), ('night-', game(2, cards=True, cnight=True, cself=False), DECK)):
        pg = c.page(saved, size, decks=[deck])
        if name:
            pg.click('[data-cg="deal:0"]')
            shot(f'cards-{name}crib', pg)
            if 'night' in name:                                # the same hand with the app counting: on to the count
                for seat, pair in ((0, '2C 3D'), (1, 'QC 9S')):
                    for x in pair.split():
                        pg.dblclick(f'[data-card="{seat}:{card(x)}"]')
                    pg.click(f'[data-cg="send:{seat}"]')
                pg.click('[data-cg="cut"]')
                for seat, x in ((1, '7S'), (0, '8S'), (1, '9H'), (0, '7H'), (1, 'KH'), (0, 'KS'), (1, '5C')):
                    pg.dblclick(f'[data-card="{seat}:{card(x)}"]')
                pg.click('[data-cg="go:0"]')
                pg.dblclick(f'[data-card="0:{card("JD")}"]')
                shot(f'cards-{name}app-counts', pg)
        else:
            card_table(pg, lambda n: shot(n, pg))
        pg.context.close()
    for n, deck in ((3, DECK3), (4, DECK4)):
        pg = c.page(game(n, cards=True), size, decks=[deck])
        pg.click('[data-cg="deal:0"]')
        shot(f'cards-crib-{n}', pg)
        pg.context.close()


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


def themes(c, size, shot):
    """Every theme on every board shape, for two tracks and three."""
    for n in (2, 3):
        pg = c.page(game(n, log=PLAY), size)
        pg.click('#open')
        names = pg.evaluate("[...document.querySelectorAll('#menu [data-theme]')].map(b=>b.dataset.theme)")
        shapes = pg.evaluate("[...document.querySelectorAll('#shapeSeg [data-shape]')].map(b=>b.dataset.shape)")
        for theme in names + ['classic-starry-night']:
            for shape in shapes:
                pg.evaluate(f"document.querySelector('#menu [data-theme={theme.split('-')[0]}]').click();document.querySelector('#shapeSeg [data-shape={shape}]').click()")
                if 'starry' in theme:
                    pg.evaluate("document.getElementById('sceneB').click()")
                shot(f'theme-{theme}-{shape}-{n}', pg)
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
            pg.click('#open')
            for theme in pg.evaluate("[...document.querySelectorAll('#menu [data-theme]')].map(b=>b.dataset.theme)"):
                pg.evaluate(f"document.querySelector('#menu [data-theme={theme}]').click();document.getElementById('menu').close()")
                pg.wait_for_timeout(150)
                pg.screenshot(path=os.path.join(folder, f'{w}x{h}-theme-{theme}.png'), animations='disabled')
                n += 1
            pg.context.close()
    open_browser(run)
    print(f'{n} pictures saved in {folder}')


def compare_pictures(a, b):
    A, B = sorted(os.listdir(a)), sorted(os.listdir(b))
    changed = [f for f in sorted(set(A) | set(B)) if f not in A or f not in B or open(os.path.join(a, f), 'rb').read() != open(os.path.join(b, f), 'rb').read()]
    if changed:
        print(f'{len(changed)} of {len(A)} pictures differ: ' + ', '.join(changed[:14]))
        sys.exit(1)
    print(f'all {len(A)} pictures are the same, dot for dot')


def compare(a, b):
    # the version shown in the Menu changes with every release, so it is left out of the comparison
    load = lambda path: {k: re.sub(r'Version \d{4}-\d\d-\d\d \w+', 'Version', v) for k, v in json.load(open(path)).items()}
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
    elif len(sys.argv) == 4 and sys.argv[1] == 'compare-pictures':
        compare_pictures(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
