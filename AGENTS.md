# Cribbage Scorer: the map

A cribbage board and scorekeeper for 2, 3 or 4 players, for real cards or with the app dealing digital cards.
It is one web page with no server and no build. Games and settings are kept on the device. GitHub Pages serves the top
of this repo, so `index.html` on `main` is the live app.

## Where everything lives

Everything is in `index.html` today. It has not been split into stage folders yet: `docs/review-2026-12-28.md` says why
that matters and what was found. Until then, find a part by searching for the name in the middle column.

| What | Search `index.html` for | In workbook terms |
| --- | --- | --- |
| Themes, colour sets, backgrounds, scenery pictures, what goes where | `const THEMES`, `const PALS`, `const TPAL`, `LOOKS=`, `const ART`, `const PROPS`, `const SC`, `const PACER` | Mapping and colour tables |
| The score, hand, step and dealer, worked out from the list of taps | `const view=` | The transformed database |
| The scorecard's numbers | `function story(` | A summary off the database |
| Points in a hand or crib | `function tally(` | A formula |
| Points while the cards are played (digital) | `function cgPeg(` | A formula |
| The deal and the rules of play (digital) | `function cgDeal(`, `cgPlay`, `cgGo`, `cgTake` | No equivalent |
| The board: classic, then loop and hill | `function build(`, `function buildT(` | Graph setup |
| Scenery behind the board | `function backdrop(`, `function scatter(` | Graph setup |
| Scorecard and race view | `function scorecard(`, `function raceDraw(` | Graph setup |
| The guide's words for each step | `function stepText(` | Words table |
| Panels, buttons, Menu | `function draw(`, `function frame(`, `function look(` | The dashboard |
| The card table and the seats around it | `function cgLayout(`, `function cgRender(`, `function rtRender(` | The dashboard |
| What is saved, and how an old save is read | `const save=`, `const adopt=`, `const start=` | No equivalent |
| Styles | the three `<style>` blocks | Formatting |
| The version shown in the Menu | `const BUILD=` | |

Other files: `sw.js` keeps the page working offline. `manifest.webmanifest` and the icons are the install card.

## The saved game

One object under the key `cribbage-board-v1`: the settings, `names`, the current game's `log`, finished `games`, and `cg`
(the card table). The `log` is the game: one entry per tap. `{p, n}` is points for a side, `{s:1}` the next step,
`{h:1}` the next hand, `{o}` counting out after a win. Scores are never stored. They are worked out from the log.

## Commands

| Command | What it does |
| --- | --- |
| `python3 tools/check.py` | Runs every check in a real browser with made-up games (about 2 minutes) |
| `python3 tools/check.py cards undo` | Runs only the groups named. The groups are listed at the top of the file |
| `python3 tools/prove.py` | Breaks a copy of the app in one place at a time and shows the right check fails (about 6 minutes) |
| `python3 tools/screens.py` | Records every screen, or takes pictures, and compares two sets: proof of what a change did and did not touch |

For any change: pull, change `index.html`, run the checks, bump `BUILD`, commit with one plain sentence that says what
changed for the players, push to `main`, and wait for GitHub's run of the same checks.

A new check goes in `tools/check.py` in the same push as the fix it proves, with a break for it in `tools/prove.py`.

## What only a real phone can confirm

Double tap and press-and-hold on the cards with a finger. The buzz while holding Show. Install to the home screen,
and opening with no signal. Full screen. How the board reads lying flat between two people.
