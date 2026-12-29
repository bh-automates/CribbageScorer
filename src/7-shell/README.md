# 7 Shell: saving, moves, taps and start-up

- **Reads:** Everything above.
- **Writes:** The saved game, and what every tap does.
- **Checked by:** The `undo`, `reopen` and `saves` groups.

The files are numbered because these are the only lines that do something when the page opens, so their order matters. `9-start.js` stays last. No workbook equivalent.

| File | What it holds |
| --- | --- |
| `1-saved-game.js` | The game and settings kept on the device: a new game, reading a saved one safely, saving. |
| `2-moves.js` | What changes the game: points, undo, play again, a new number of players. Every change saves, redraws and moves the pegs. |
| `3-card-moves.js` | Digital cards: the deal, the crib, the cut, playing a card, go, counting, the next hand, and its own undo. |
| `5-fill-the-page.js` | Buttons that are made once from the tables when the page opens. |
| `6-taps.js` | What each tap, key and switch does on the main screen, the pad and the Menu. |
| `7-card-taps.js` | What each tap does on the card table. |
| `8-install.js` | The version, installing as an app, and checking for an update. |
| `9-start.js` | Start-up: read what is saved, draw, and tell the player if something had to be put right. Stays last. |
