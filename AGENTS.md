# Cribbage Scorer: the map

A cribbage board and scorekeeper for 2, 3 or 4 players, for real cards or with the app dealing digital cards.
It is one web page with no server and no outside data. Games and settings are kept on the device. GitHub Pages serves
the top of this repo, so `index.html` on `main` is the live app.

## Where everything lives

The code is in `src/`, in the order things are worked out. Each folder has one job and a `README.md` that lists its files.
The app has no outside data, so it starts at stage 3.

| Folder | Its one job | In workbook terms |
| --- | --- | --- |
| `src/3-tables/` | Themes, colours, pictures, cards, limits | Mapping and colour tables |
| `src/4-model/` | The game as it stands, worked out from the list of taps. Points in a hand, points in play | The transformed database, and the formulas |
| `src/5-parts/` | Draw one thing each: board, scenery, pegs, cards, scorecard | Graph setup |
| `src/6-pages/` | The main screen, the Menu, the pad, the sheets, the card table | The dashboard |
| `src/7-shell/` | The saved game, what each tap does, start-up | No equivalent |
| `src/styles/` | How everything looks | Formatting |
| `src/page/` | The fixed markup, and the words of the rules | |
| `tools/`, `docs/` | The saved checks, their proofs, the screen comparison. The review | |
| Top of the repo | What GitHub Pages serves. `index.html` is built, never edited by hand | |

## Where to go for a change

| To change | Go to |
| --- | --- |
| A theme, a colour, a picture, a limit | `3-tables` |
| How points are counted | `4-model/hand-points.js` (a hand or crib), `4-model/pegging-points.js` (cards as they are played) |
| How the score, step or dealer is worked out | `4-model/score.js` |
| How one thing is drawn | `5-parts`, and its rules in `styles` |
| What a screen or sheet holds, the guide's words | `6-pages`. The rules' words are in `src/page/3-sheets.html` |
| What a tap does | `7-shell/6-taps.js`, or `7-card-taps.js` for the card table |
| What is saved, and how an old or damaged save is read | `7-shell/1-saved-game.js` |
| The version shown in the Menu | `BUILD` in `7-shell/8-install.js` |

## The saved game

One object under the key `cribbage-board-v1`: the settings, `names`, the current game's `log`, finished `games`, and `cg`
(the card table). The `log` is the game: one entry per tap. `{p, n}` is points for a side, `{s:1}` the next step,
`{h:1}` the next hand, `{o}` counting out after a win. Scores are never stored. They are worked out from the log.

## How the page is put together

- `build.py` joins the stage folders in number order, and the files inside each in name order, into one script.
- Order only matters while the page opens. Stages 3 to 6 hold only tables and functions. Every line that does
  something when the page opens is in `7-shell`, whose files are numbered. `9-start.js` stays last.
- Never edit `index.html` at the top of the repo. Change `src/` and build.
- `sw.js`, `manifest.webmanifest` and the icons are kept at the top by hand.

## Commands

| Command | What it does |
| --- | --- |
| `python3 build.py` | Builds a draft into `dist/site`. Changes nothing live |
| `python3 build.py --publish` | Builds, then copies the page to the top of the repo |
| `python3 build.py --check` | Says whether the published page matches `src/` |
| `python3 tools/check.py` | Runs every check in a real browser with made-up games (about 2 minutes). `python3 tools/check.py cards undo` runs only those groups |
| `python3 tools/prove.py` | Breaks a copy of the app in one place at a time and shows the right check fails (about 7 minutes) |
| `python3 tools/screens.py` | Records every screen, or takes pictures, and compares two sets: proof of what a change did and did not touch |

For any change: pull, change `src/`, build a draft and look at it, bump `BUILD`, publish, run the checks, commit with one
plain sentence that says what changed for the players, push to `main`, and wait for GitHub's run of the same checks.

A new check goes in `tools/check.py` in the same push as the fix it proves, with a break for it in `tools/prove.py`.

## Known leftovers

- The code is still written compactly, with short names (`S` is the saved game, `cg` the card table). Lines moved
  into their folders whole. Readable names and short lines are a later pass, one stage at a time.
- `6-pages/look.js` sets the page's colours and also fills the Menu's pickers. `6-pages/panels.js` redraws everything.
- `styles` is three files, not one per part.
- `docs/review-2026-12-28.md` lists what else is open.

## What only a real phone can confirm

Double tap and press-and-hold on the cards with a finger. The buzz while holding Show. Install to the home screen,
and opening with no signal. Full screen. How the board reads lying flat between two people.
