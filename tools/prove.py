#!/usr/bin/env python3
"""Proves the checks work: breaks a copy of the app in one place at a time and shows that the right check fails.

    python3 tools/prove.py            every break (about 7 minutes)
    python3 tools/prove.py cards      only the breaks for the groups named

The app itself is never touched. Each break is made in the built page of a throw-away copy, and tools/check.py is
pointed at that copy. The text to find is a piece of a line in src/, exactly as it is written there.
A check that still passes on a broken app is not checking anything, so "MISSED" here means the check needs work.
"STALE" means the text a break changes is no longer in the page: the code has moved on and the break needs updating.

Add a break in the same push as a new check: what goes wrong in plain words, the text to find, what to put
there, and the start of the name of the check that must fail.
"""
import concurrent.futures
import os, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = 'index.html'

# group, what goes wrong, find, put instead, the check that must fail (the start of its name), and the file if not the built page
BREAKS = [
    ('opens', 'three players get two score panels',
     "const sideCount = () => (S.n === 3 ? 3 : 2);", "const sideCount = () => 2;", 'the page opens for 3 players'),
    ('opens', 'a seat of the card table is drawn 60 dots above the screen',
     "seats = [seatAt(0, 0, height - depth, width, depth, 0), seatAt(1, 0, 0, width, depth, 180)];", "seats = [seatAt(0, 0, height - depth, width, depth, 0), seatAt(1, 0, -60, width, depth, 180)];", 'nothing is off the screen for 2 players'),
    ('opens', 'the panels are not rebuilt when the number of players changes',
     "const settings = S.n + S.pal + shapesOn() + ownColours();", "const settings = S.pal + shapesOn() + ownColours();", 'a first visit opens, and changing the number of players'),

    ('buttons', 'points go to the other player',
     "const tap = { p: side, n: before.out", "const tap = { p: 1 - side, n: before.out", '2 players: the score buttons move the right peg'),
    ('buttons', 'the back peg never jumps over the front one',
     "now.pegs[tap.p][now.k[tap.p] % 2] = now.score[tap.p];", "now.pegs[tap.p][0] = now.score[tap.p];", '2 players: the score buttons move the right peg'),
    ('buttons', 'the 10 keys add one point too many',
     "return addPoints(padSide, points);", "return addPoints(padSide, points + 1);", '2 players: the 6+ pad adds the number'),
    ('buttons', 'the list of numbers for three players starts at 6, though their buttons stop at 3',
     "const padStartsAt = quickPoints.length + 1;", "const padStartsAt = 6;", '3 players: the 4+ pad adds the number'),
    ('buttons', 'around the table, every seat scores for the first player',
     '<button data-real data-p="${side}" data-n="${points}"', '<button data-real data-p="0" data-n="${points}"', 'around the table, each seat has its own buttons'),
    ('buttons', 'the guide lets points in while the cards are being dealt',
     "  if (step === 1 || step === 2) return ['No points in this step', nextButtonWords(now)];\n", "", 'with the guide on, a button that cannot score'),

    ('counter', 'a fifteen counts 3',
     "found.push([2, names.join('+') + ' = 15']);", "found.push([3, names.join('+') + ' = 15']);", 'the hand counter finds 29'),
    ('counter', 'three and four of a kind count as one pair each card',
     "found.push([count * (count - 1), kind + plural]);", "found.push([count * 2, kind + plural]);", 'the hand counter finds 28'),
    ('counter', 'a run that can be made twice is counted once',
     "found.push([length * ways, 'Run '", "found.push([length, 'Run '", 'the hand counter finds 24'),
    ('counter', 'a four-card flush counts in the crib',
     "else if (!isCrib) found.push([4, 'Flush']);", "else found.push([4, 'Flush']);", 'the hand counter finds 0 in AH 3H 7H 9H with KS as a crib'),
    ('counter', 'any Jack scores, whatever the starter',
     "card.r === 11 && card.u === starterCard.u)", "card.r === 11)", 'the hand counter finds 0 in 2S 4H 6C JD with QS'),
    ('counter', 'a hand with no points is given one',
     "    found.push([1, 'Jack matches starter']);\n  }\n  return found;", "    found.push([1, 'Jack matches starter']);\n  }\n  if (!found.length && held.length === 5) found.push([1, 'A point']);\n  return found;", 'the hand counter finds 0 in 2S 4H 6C 8D'),
    ('counter', '"Add" gives the points to the other player',
     "addPoints(padSide, points, isCrib ? 'crib' : 'hands');", "addPoints(1 - padSide, points, isCrib ? 'crib' : 'hands');", '"Add" in the hand counter'),

    ('undo', 'Undo acts on the first tap',
     "if ($('undo').classList.contains('arm')) return takeBackLastTap();", "return takeBackLastTap();", 'one tap on Undo only asks'),
    ('undo', 'Undo takes back two things',
     "  S.log.pop();\n  gameChanged();", "  S.log.pop();\n  S.log.pop();\n  gameChanged();", '"Yes, undo" puts the game back exactly'),
    ('undo', 'the Undo question stays up for 50 seconds',
     "showMessage(question, 5000);", "showMessage(question, 50000);", 'an Undo that is not confirmed lapses'),
    ('undo', 'Restart game and Clear wins act on the first tap',
     "    if (armedButton === id) {\n", "    if (true) {\n", 'starting over, clearing the wins'),
    ('undo', 'changing the players in the middle of a game does not ask',
     "if (S.log.length && armedButton !== 'c' + players) {", "if (false) {", 'starting over, clearing the wins'),

    ('game', 'nobody wins at 121',
     "if (now.champ < 0 && now.score[tap.p] >= GOAL) {", "if (now.champ < 0 && now.score[tap.p] > GOAL) {", 'a whole game to 121 for 2 players'),
    ('game', 'the deal never passes to the next player',
     "now.dealer = (S.first + now.hand - 1) % S.n;", "now.dealer = S.first % S.n;", 'a whole game to 121 for 3 players'),
    ('game', 'a score of 4 is added as 5',
     "now.score[tap.p] = Math.min(GOAL, now.score[tap.p] + tap.n);", "now.score[tap.p] = Math.min(GOAL, now.score[tap.p] + tap.n + (tap.n === 4 ? 1 : 0));", 'a whole game to 121 for 2 players'),
    ('game', 'with four players, the dealer\'s partner counts in the wrong turn',
     "now.counter = (now.dealer + now.step - 4) % S.n;", "now.counter = (now.dealer + now.step - 3) % S.n;", 'a whole game to 121 for 4 players'),
    ('game', 'the peg\'s hop from hole to hole is broken, which only shows when animations run',
     "if (placeOfHole(hole) > hopStart + 0.5) stops.push(placeOfHole(hole));", "if (placeOfHole(hole) > hopStart + 0.5) stopz.push(placeOfHole(hole));", 'a whole game to 121 for 4 players, with the animations running'),
    ('game', 'the win sheet gives the winner\'s score for the loser',
     "`121 to ${score[losers[0]]}${skunk(losers[0])}`", "`121 to ${score[now.won]}${skunk(losers[0])}`", '2 players: the win sheet names the winner'),
    ('game', 'the scorecard drops the last hand',
     "const story = gameStory(log, playerCount, firstDealer),", "const story = gameStory(log.slice(0, -3), playerCount, firstDealer),", '2 players: the win sheet names the winner'),
    ('game', 'after a game the winner deals first, not the loser',
     "else S.first = S.n === 2 ? 1 - now.won : 0;", "else S.first = S.n === 2 ? now.won : 0;", '2 players: "Play again" keeps the finished game'),

    ('reopen', 'nothing is saved on the device',
     "localStorage.setItem(SAVE_KEY, JSON.stringify(S))", "localStorage.setItem(SAVE_KEY + 'x', JSON.stringify(S))", 'a reopened game carries on where it was'),
    ('reopen', 'the theme is forgotten when the page reopens',
     "  S = saved;\n", "  S = saved;\n  S.theme = 'game';\n", 'a reopened game carries on where it was'),
    ('cards', 'the cards on the table are lost when the page reopens',
     "  S = saved;\n", "  S = saved;\n  delete S.cg;\n", 'a card game that is closed and reopened carries on'),

    ('game', 'the scorecard and the real-cards button row share a style name again',
     ".rtb{display:flex;gap:6px}", ".rtb,.rb{display:flex;gap:6px}", 'the scorecard reads properly'),
    ('game', 'the real-cards button row loses its row',
     ".rtb{display:flex;gap:6px}", ".rtb{display:grid;gap:6px}", 'around the table, Undo, the rules and the next step'),

    ('saves', 'a save from before colour sets is taken as it is',
     "if (typeof S.pal !== 'string') S.pal = 'classic';", "", 'a game saved by the first version opens'),
    ('saves', 'taps that cannot be read are let through',
     "if (firstBad < 0) return;", "return;", 'damaged saved data never leaves a blank page'),
    ('saves', 'the game is cut at a bad tap without a word',
     "repairs.push('The game went back to the last tap that could be read.');", "", 'when part of a save had to be put right the page says'),
    ('saves', 'a bad tap empties the whole game',
     "S.log = S.log.slice(0, firstBad);", "S.log = [];", 'a score for a player who is not there'),
    ('saves', 'the text that could not be read is thrown away',
     "localStorage.setItem(SAVE_KEY + '-unread', savedText);", "", 'what could not be read is kept on the device'),
    ('saves', 'finished games that cannot be read are let through',
     "const sound = S.games.filter(finishedGameIsSound);", "const sound = S.games;", 'an empty finished game is left out'),
    ('saves', 'a finished game keeps taps that cannot be read',
     "if (game.log !== undefined && !tapsAreSound(game.log, tracksFor(game.n))) delete game.log;", "", 'a finished game whose taps cannot be read'),
    ('saves', 'names that are not text are kept',
     "if (typeof S.names[seat] !== 'string')", "if (S.names[seat] === undefined)", 'names that are not text become'),
    ('saves', 'a card table that cannot be read loses the whole game',
     "S.log = lastHand < 0 ? [{ s: 1 }, { s: 1 }] : [...S.log.slice(0, lastHand + 1), { s: 1 }];", "S.log = [{ s: 1 }, { s: 1 }];", 'a half-saved card table'),
    ('saves', 'a dealer who is not at the table is kept',
     "S.first = (((S.first | 0) % S.n) + S.n) % S.n;", "S.first = (S.first | 0) % S.n;", 'a dealer who is not at the table'),
    ('saves', 'the card table is not checked, and there is no last resort',
     [("if (!isObject(table) || table.n !== players || !stages.includes(table.ph)) return false;", "return true;"),
      ("    S = newGame();\n    repairs = ['The saved game could not be shown, so a new one was started.'];\n    drawEverything();", "    throw error;")],
     None, 'damaged saved data never leaves a blank page'),
    ('saves', 'a theme name every object answers to is taken for a theme',
     "const themeId = () => (Object.hasOwn(THEMES, S.theme) ? S.theme : 'classic');", "const themeId = () => (THEMES[S.theme] ? S.theme : 'classic');", 'when part of a save had to be put right the page says'),

    ('boards', 'on the classic board the pegs sit one hole further than the score',
     "alongRow((score - 1) % 30)", "alongRow(score % 30)", 'on every one of them, score N is on hole N'),
    ('boards', 'on the loop and the hill the pegs sit one hole further than the score',
     "const along = (alongOf(score) / centreLine.length) * pieces,", "const along = (alongOf(score + 1) / centreLine.length) * pieces,", 'on every one of them, score N is on hole N'),
    ('boards', 'on the classic board, tapping +1 lands a hole further',
     "alongRow((score - 1) % 30)", "alongRow(score % 30)", 'tapping +1 a hundred and twenty-one times on the classic board'),
    ('boards', 'on the hill, tapping +1 lands a hole further',
     "const along = (alongOf(score) / centreLine.length) * pieces,", "const along = (alongOf(score + 1) / centreLine.length) * pieces,", 'tapping +1 a hundred and twenty-one times on the hill board'),
    ('boards', 'one theme names a picture that does not exist',
     "centrePictures: ['glass', 'cards', 'die'],", "centrePictures: ['glass', 'cards', 'dice'],", 'every theme draws on every board'),
    ('boards', 'one theme is missing its colours',
     "    sky: ['#120a2e', '#0a0a1e'],\n", "", 'every theme draws on every board'),
    ('boards', 'the finish flag is drawn for every theme',
     "if (mark === 'flag')", "if (mark !== 'line')", 'the finish mark is a flag for golf and snow'),

    ('cards', 'every player is dealt the same cards',
     "sortCards(deck.splice(0, cardsEach))", "sortCards(deck.slice(0, cardsEach))", '2 players: a deal is 52 different cards'),
    ('cards', 'the deck is never shuffled',
     "  crypto.getRandomValues(chances);\n", "", '3 players: a deal is 52 different cards'),
    ('cards', 'the starter is not taken out of the deck',
     "table.st = table.deck.pop();", "table.st = table.deck[table.deck.length - 1];", 'after the crib and the cut it is still one deck'),
    ('cards', 'pegging: a fifteen counts 3',
     "if (count === 15) found.push([2, 'fifteen']);", "if (count === 15) found.push([3, 'fifteen']);", 'pegging: a fifteen scores 2'),
    ('cards', 'pegging: a run counts one short',
     "found.push([size, 'a run of ' + size]);", "found.push([size - 1, 'a run of ' + size]);", 'pegging: a run of three scores 3'),
    ('cards', 'pegging: thirty-one counts 1',
     "if (count === 31) found.push([2, 'thirty-one']);", "if (count === 31) found.push([1, 'thirty-one']);", 'pegging: thirty-one scores 2'),
    ('cards', 'pegging: after thirty-one the same player leads again',
     "table.turn = nextToPlay(table.last);", "table.turn = table.cnt === 31 ? table.last : nextToPlay(table.last);", 'pegging: after thirty-one the count starts again'),
    ('cards', 'pegging: a pair counts 4',
     "found.push([alike * (alike - 1), what]);", "found.push([alike * alike, what]);", 'pegging: a pair scores 2'),
    ('cards', 'pegging: a card that passes 31 is let through',
     "if (table.cnt + cardValue(card) > 31) return false;", "if (table.cnt + cardValue(card) > 41) return false;", 'pegging: a card that would pass 31 is refused'),
    ('cards', 'pegging: a go counts 2',
     "scoreForSeat(table.last, 1, 'play');", "scoreForSeat(table.last, why === 'Go' ? 2 : 1, 'play');", 'pegging: a go gives 1'),
    ('cards', 'pegging: the last card counts 2',
     "scoreForSeat(table.last, 1, 'play');", "scoreForSeat(table.last, why === 'Last card' ? 2 : 1, 'play');", 'pegging: the last card scores 1'),
    ('cards', 'in digital cards, Undo puts the card back but leaves the points',
     "  S.log.length = Math.min(S.log.length, before.n);\n", "", 'in digital cards Undo is behind'),
    ('cards', 'the app shows its count before the player has given one',
     "const countIsShown = count && (!S.cself || (table.chk && table.chk.open));", "const countIsShown = !!count;", 'digital cards start as "you count, app checks"'),
    ('cards', 'the app shows its count as soon as the claim is entered',
     "const countIsShown = count && (!S.cself || (table.chk && table.chk.open));", "const countIsShown = count && (!S.cself || table.chk);", 'in "you count, app checks" the claim shows first'),
    ('cards', 'a count that is too high is paid in full',
     "const points = pointsToTake(found);", "const points = table.chk ? table.chk.x : found;", 'a count that is too high is put right'),
    ('cards', 'the line under a claim takes the seat for a team, and names a colour or nobody',
     "`${seatName(whoCounts())} says", "`${shortName(whoCounts())} says", '4 players: a claimed count carries the name'),
    ('cards', 'muggins points go to the player who miscounted',
     "scoreForSeat(caller, missed);", "scoreForSeat(whoCounts(), missed);", 'muggins: the points a player missed'),
    ('cards', 'points during play are not marked as play',
     "scoreForSeat(seat, points, 'play');", "scoreForSeat(seat, points);", 'every point of the hand is kept in order'),
    ('cards', 'a Jack starter gives the dealer 1',
     "if (isJack) scoreForSeat(dealer, 2);", "if (isJack) scoreForSeat(dealer, 1);", 'a Jack turned as the starter'),
    ('cards', '"App counts for you" hides the count too',
     "const countIsShown = count && (!S.cself || (table.chk && table.chk.open));", "const countIsShown = count && table.chk && table.chk.open;", '"App counts for you" shows the count'),
    ('cards', 'turning digital cards on picks "App counts for you"',
     "    S.cself = true; // digital cards start as \"you count, app checks\"\n    $('dcs').checked = true;", "    S.cself = false;\n    $('dcs').checked = false;", 'turning digital cards on in the Menu'),

    ('files', 'the page is changed by hand and src/ is not',
     "<title>Cribbage board</title>", "<title>Cribbage</title>", 'the published page matches src/'),
    ('files', 'a theme is added without its backdrop drawing',
     "  hike: {\n", "  hike: {\n    n: 'A copy',\n  },\n  hiking: {\n", 'every theme has its backdrop drawing', 'src/3-tables/themes.js'),
    ('files', 'a theme scatters a picture that is not in the picture table',
     "onGround: ['pine', 'rock', 'bush', 'pine']", "onGround: ['pine', 'rock', 'shrub', 'pine']", 'every theme has its backdrop drawing', 'src/3-tables/themes.js'),
    ('files', 'a theme names a pacer that is not in the pacer table',
     "pacer: 'goat'", "pacer: 'yak'", 'every theme has its backdrop drawing', 'src/3-tables/themes.js'),
    ('files', 'the page asks a service that is not on the list',
     "const drawEverything = () => {\n", "const drawEverything = () => {\n  fetch('https://example.com/hello').catch(() => {});\n", 'the page only asks the services in ALLOWED'),
    ('files', 'the line with the version is written with spaces, so older versions cannot find it',
     "const BUILD='2", "const BUILD = '2", 'an older version on a phone can read the version of this page'),
    ('files', '"Check for update" says there is nothing newer when there is',
     "if (!found || found[1] === BUILD) {", "if (true) {", '"Check for update" finds a newer version'),
    ('files', 'the page grows by a third',
     "</script>", "</script><!--" + os.urandom(30000).hex() + "-->", 'the page is '),
    ('files', 'an icon the install card names is deleted',
     None, 'icon-192.png', 'every file the page, the offline helper'),
]


def one(b):
    group, what, find, put, must, where = (*b, PAGE)[:6]          # a break is made in the built page unless it names a file in src/
    with tempfile.TemporaryDirectory() as copy:
        for f in os.listdir(ROOT):
            if os.path.isfile(os.path.join(ROOT, f)):
                shutil.copy(os.path.join(ROOT, f), copy)
        shutil.copytree(os.path.join(ROOT, 'src'), os.path.join(copy, 'src'))
        if find is None:
            os.remove(os.path.join(copy, put))
        else:
            page = open(os.path.join(copy, where), encoding='utf-8').read()
            for a, b in (find if isinstance(find, list) else [(find, put)]):          # most breaks change one place, a few need two
                if page.count(a) != 1:
                    return 'STALE', what, f'the text to change is in {where} {page.count(a)} times, not once: {a[:70]!r}'
                page = page.replace(a, b)
            open(os.path.join(copy, where), 'w', encoding='utf-8').write(page)
        run = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'check.py'), group], env={**os.environ, 'CHECK_ROOT': copy}, capture_output=True, text=True)
        fails = [line[7:] for line in run.stdout.splitlines() if line.startswith('  FAIL ')]
        hit = [f for f in fails if f.startswith(must)]
        if hit:
            return 'ok', what, f'failed: {hit[0]}' + (f' (and {len(fails) - 1} more)' if len(fails) > 1 else '')
        return 'MISSED', what, f'"{must}…" did not fail. Failed instead: {fails or "nothing"}' + (run.stderr.strip()[-300:] and f' | {run.stderr.strip()[-300:]}')


def main():
    asked = sys.argv[1:]
    todo = [b for b in BREAKS if not asked or b[0] in asked]
    print(f'Breaking a copy of the app in {len(todo)} places, one at a time\n')
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        results = list(pool.map(one, todo))
    for (group, *_), (state, what, detail) in zip(todo, results):
        print(f'  {state:6} {group:8} {what}\n                  {detail}')
    bad = [r for r in results if r[0] != 'ok']
    print(f'\n{len(results) - len(bad)} of {len(results)} breaks were caught')
    if bad:
        sys.exit(1)


if __name__ == '__main__':
    main()
