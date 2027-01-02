# 6 Pages: arrange the parts into screens and sheets

- **Reads:** The model, the tables and the parts.
- **Writes:** What is on each screen: the main screen, the Menu, the pad, the scorecard sheet, the card table.
- **Checked by:** The `opens`, `buttons` and `reopen` groups.

In workbook terms: the dashboard.

Every file here is readable: full names and a comment for each step. After a change, format with
`npx prettier --write "src/6-pages/*.js"`.

| File | What it holds |
| --- | --- |
| `card-table.js` | The card table with digital cards: each seat, the play panel, and the ⋯ menu. |
| `quick-bar.js` | The quick set-up bar: three chips to try the seating, the board and the play area, on the board beside the ⋯ that opens it. |
| `card-table-layout.js` | Where everything sits on the card table: the seats, the board and the play panel. With real cards around the table the guide's panel is on the dealer's side and turned to the dealer. |
| `card-table-middle.js` | The middle of the digital table, turned to each player: shared cards, or a panel each. And the news. |
| `card-table-real.js` | Real cards around the table: the same seats, with score buttons. With the guide off, who leads is mirrored inside the loop or on every seat's news line. |
| `guide.js` | The guide's words for each step, and the small bar that asks or explains. |
| `look.js` | The colours of the whole page, and the Menu's pickers for colours, themes and boards. |
| `menu.js` | The Menu: opening it, its little preview board, the choices for how you play, and its cards: what each heading says is set, and the line under the tiles for everything that is on. |
| `pad.js` | The pad for bigger scores with real cards: the count pad of digital cards, adding points. Its calculator face, and the hand counter behind "Enter your cards". |
| `panels.js` | The main screen: each player's panel, the top line, the guide's step, the Menu's lists. |
| `ending.js` | The end of a game: the trophy and the name in the middle, a bar for each side, the buttons. |
| `scorecard-sheet.js` | The sheet that holds the scorecard. It opens from the ending, from the Menu, and for past games. |
