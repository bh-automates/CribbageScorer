# 3 Tables: every colour, word, picture and limit that decides something

- **Reads:** Nothing. These are the lists the rest of the app looks things up in.
- **Writes:** Named tables. Adding a colour set or a background is adding a row here. Adding a theme is a row in `themes.js` and a drawing of the same name in `5-parts/backdrops.js`: the Menu then shows it.
- **Checked by:** The `boards` group in `tools/check.py`, and "every theme has its backdrop drawing, and every picture and pacer a theme names exists" in the `files` group.

Nothing here draws and nothing here reads the saved game. In workbook terms: the mapping and colour tables.

| File | What it holds |
| --- | --- |
| `backgrounds.js` | The plain background colours in the Menu. The first is the default. |
| `cards.js` | The ranks, the suits and the suit marks. |
| `colour-sets.js` | The sets of peg colours, the colours to pick your own from, and the line style that tells each side apart in a chart. |
| `icons.js` | The small line drawings on buttons: the cards, the tick, the nine dots of the pad, full screen. |
| `limits.js` | The numbers the game is played to. |
| `pacers.js` | The pacer tokens: name, background and picture. |
| `pictures.js` | Every picture a theme can place on the board. |
| `themes.js` | The themes, one row each: colours, pegs, pictures and where they go, pacer, finish mark. |
