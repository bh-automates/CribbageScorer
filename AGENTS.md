# Cribbage Scorer: the map

A cribbage board and scorekeeper for 2, 3 or 4 players, for real cards or with the app dealing digital cards. One web page,
no server. Games and settings are kept on the device. GitHub Pages serves the top of this repo: `index.html` on `main` is live.

## Where everything lives

The code is in `src/`, in the order things are worked out. Each folder has a `README.md` listing its files. No outside data, so it starts at stage 3.

| Folder | Its one job | In workbook terms |
| --- | --- | --- |
| `src/3-tables/` | Themes, colours, pictures, cards, limits | Mapping and colour tables |
| `src/4-model/` | The game as it stands, worked out from the list of taps. Points in a hand and in play | The transformed database, and the formulas |
| `src/5-parts/` | Draw one thing each: board, scenery, pegs, cards, scorecard | Graph setup |
| `src/6-pages/` | The main screen, the Menu, the pad, the sheets, the card table | The dashboard |
| `src/7-shell/` | The saved game, what each tap does, start-up | No equivalent |
| `src/styles/`, `src/page/` | How everything looks. The fixed markup and the rules' words | Formatting |
| `tools/`, `docs/` | The checks, their proofs, the screen comparison. The review | Macros |
| Top of the repo | What is served. `index.html` is built, never edited by hand. `sw.js`, the install card and icons are kept by hand | |

## Where to go for a change

| To change | Go to |
| --- | --- |
| A theme | One row in `3-tables/themes.js`, one scene of the same name in `5-parts/scenes.js`. Its edging is in `edging.js`, its peg in `theme-pegs.js` |
| A colour, a picture, a limit | `3-tables` |
| How points are counted | `4-model/hand-points.js` (hand or crib), `4-model/pegging-points.js` (cards as they are played) |
| How the score, step or dealer is worked out | `4-model/score.js` |
| How one thing is drawn | `5-parts`, and its rules in `styles` |
| What a screen or sheet holds, the guide's words | `6-pages`. The rules' words are in `src/page/3-sheets.html` |
| Where cards, words and buttons go on the card table | One row in `3-tables/layouts.js` for each way of playing. The first row that fits is used. `card-table-layout.js` and `card-table-middle.js` draw what it says |
| The pad's buttons and what they are worth, the card orders | `3-tables/counting.js`, and `7-shell/7-count-pad.js` for the taps. With real cards the same pad adds points: `6-pages/pad.js` says what it shows then. Keys that must be held (the pad's delete key to close, Next hand with real cards): `7-shell/7-holds.js`. The ⋯ list (`drawToolsMenu` in `6-pages/card-table.js`) and the quick set-up bar (`6-pages/quick-bar.js`, its chips in `3-tables/quick.js`) are the same for real and digital cards |
| What a tap does | `7-shell/6-taps.js`, or `7-card-taps.js` for the card table |
| What is saved, and how an old or damaged save is read | `7-shell/1-saved-game.js`. Its README says what the saved game holds |
| A card, tile or line of the Menu | The card and its tiles: `page/3-sheets.html`. Its words: `3-tables/menu-words.js`. Its pictures: `3-tables/icons.js`, and `5-parts/menu-pictures.js` for the boards, skunk and pacer. What a heading says: `6-pages/menu.js` |
| The version shown in the Menu | `BUILD` in `7-shell/8-install.js` |

`build.py` joins the stage folders in number order, and the files in each in name order. Order only matters while the
page opens: every line that does something then is in `7-shell`, whose files are numbered. `9-start.js` stays last.

## Commands

| Command | What it does |
| --- | --- |
| `python3 build.py` | Builds a draft into `dist/site`. Changes nothing live |
| `python3 build.py --publish` | Builds, then copies the page to the top of the repo |
| `python3 build.py --check` | Says whether the published page matches `src/` |
| `python3 tools/check.py` | Every check, in a real browser with made-up games (about 12 minutes). Add group names to run only those |
| `python3 tools/prove.py` | Breaks a copy of the app in one place at a time and shows the right check fails (about an hour) |
| `python3 tools/screens.py` | Records every screen, or takes pictures, and compares two sets: what a change did and did not touch |
| `python3 tools/same.py` | Plays the same random games on the last commit and on this version, and compares the page after every tap |
| `node tools/rename.js old=new` | Renames a thing everywhere it is used, and nothing else with that name. Needs Node |

For any change: pull, change `src/`, build a draft and look, bump `BUILD`, publish, run the checks, commit with one plain
sentence on what changed for the players, push to `main`, wait for GitHub's run. A new check comes with its break in `tools/prove.py`.

## Known leftovers, and what only a real phone can confirm

- Every stage is readable: full names, formatted with `npx prettier --write "src/[3-7]-*/*.js"`. `styles` is
  three files, not one per part. What is saved keeps its short names (`S`, `S.log`, `S.cg`): `4-model` says what each means.
- A phone only: double tap and press-and-hold on cards, the buzz while holding Show, installing, opening with no
  signal, full screen, how the board reads lying flat between two people.
