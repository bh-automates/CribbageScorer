# 7 Shell: saving, moves, taps and start-up

- **Reads:** Everything above.
- **Writes:** The saved game, and what every tap does.
- **Checked by:** The `undo`, `reopen` and `saves` groups.

The files are numbered because these are the only lines that do something when the page opens, so their order matters. `9-start.js` stays last. No workbook equivalent.

Every file here is readable: full names and a comment for each step. After a change, format with
`npx prettier --write "src/7-shell/*.js"`. The line with `BUILD` in `8-install.js` keeps its exact form: phones with an older
version look for it.

| File | What it holds |
| --- | --- |
| `1-saved-game.js` | The game and settings kept on the device: a new game, reading a saved one safely, saving. |
| `2-moves.js` | What changes the game: points, undo, play again, a new number of players. Every change saves, redraws and moves the pegs. |
| `3-card-moves.js` | Digital cards: the deal, the crib, the cut, playing a card, go, counting, the clock of a count that was said, the next hand, and its own undo. |
| `5-fill-the-page.js` | Buttons that are made once from the tables when the page opens. |
| `6-taps.js` | What each tap, key and switch does on the main screen, the pad and the Menu. |
| `7-card-taps.js` | What each tap does on the card table, and the Menu's buttons for how you play. |
| `7-card-touches.js` | Follows each finger on the card table on its own, so players can tap at the same time. |
| `7-count-pad.js` | The pad for a player's own count: typed whole, or added up with the 15, Run, Pair, Flush and Jack buttons. It opens at the player's own edge, turned to them. With real cards the same pad adds points to a score. Its corner key reads Close while nothing is entered. |
| `7-quick-taps.js` | The taps on the quick set-up bar. |
| `7-holds.js` | Keys that do their larger job only when held, filling while a finger is down: the pad's delete key closes the pad, and with real cards Next hand ends the hand. |
| `8-install.js` | The version, installing as an app, and checking for an update. |
| `9-start.js` | Start-up: read what is saved, draw, and tell the player if something had to be put right. Stays last. |

## The saved game

One object under the key `cribbage-board-v1`: the settings, `names`, the current game's `log`, finished `games`, and `cg`
(the card table). The `log` is the game, one entry per tap: `{p, n}` is points for a side, `{s:1}` the next step,
`{h:1}` the next hand, `{o}` counting out after a win. Scores are never stored. They are worked out from the log by
`4-model/score.js`. `1-saved-game.js` checks each part when a save is read and puts right what it cannot read.
