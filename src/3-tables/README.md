# 3 Tables: every colour, word, picture and limit that decides something

- **Reads:** Nothing. These are the lists the rest of the app looks things up in.
- **Writes:** Named tables. Adding a colour set or a background is adding a row here. Adding a theme is a row in `themes.js` and a scene of the same name in `5-parts/scenes.js`: the Menu then shows it.
- **Checked by:** The `boards` group in `tools/check.py`, and "every theme has its backdrop drawing, and every picture and pacer a theme names exists" in the `files` group.

Nothing here draws and nothing here reads the saved game. In workbook terms: the mapping and colour tables.

This stage is written to be read: full names for every table and column, one value per line. After a change, format it
with `npx prettier --write "src/3-tables/*.js"` (the settings are in `.prettierrc.json`). The pictures stay long lines:
they are drawings written as text.

| File | What it holds |
| --- | --- |
| `backgrounds.js` | The plain background colours in the Menu. The first row is the default. |
| `cards.js` | The ranks, the suits and the suit marks. |
| `colour-sets.js` | The sets of peg colours, the colours to pick your own from, and each side's line in a chart. |
| `counting.js` | The buttons on the count pad, their choices and what each is worth. What a wrong muggins call costs, the five parts of a hand, and the orders the cards can be read in. |
| `icons.js` | The small line drawings on buttons, and the Menu's: one for each card's heading and each tile. |
| `menu-words.js` | What each tile of the Menu does, in one line. A card shows the line of every tile that is on. |
| `layouts.js` | Where everything goes on the card table: one row for each mix of cards, guide, seating, players, board and screen. With real cards and the guide off, how who leads reaches every seat. |
| `quick.js` | The chips of the quick set-up bar: the seating, the board's shape and the play area, and what each chip says. |
| `limits.js` | The number the game is played to. The two colours words can be on a player's colour, and how far they must stand out from it. How long a hand's points stay up, and after them who deals. How long a key is held to do its larger job. How narrow a panel is before the words go under the points. How long a count that was said waits before the app checks it, how long after a first Agree, and how long the points of a card played stay up. |
| `pacers.js` | The pacer tokens. One row is one token: its name ("The tortoise wins"), the colour behind it, and its picture. |
| `pictures.js` | Every picture a theme can place on the board, by name. Each is drawn in a box 100 across with its foot at y 46. |
| `themes.js` | The themes, one row each: colours, pegs, pacer, finish mark. |
