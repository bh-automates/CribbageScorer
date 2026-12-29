# 4 Model: the game as it stands, worked out from the list of taps

- **Reads:** The saved game (`S`, kept by `7-shell/1-saved-game.js`) and the tables.
- **Writes:** `gameNow()` in `score.js` is the one answer every screen reads: scores, pegs, hand, step, dealer, winner. The other files answer one question each.
- **Checked by:** The `game`, `counter` and `cards` groups: whole games to 121, known hands, a stacked deal.

Nothing here draws. A rule or a formula belongs here, not in a part. In workbook terms: the transformed database, and the formulas.

This stage is written to be read: full names, one step per line, a comment for each rule. After a change, format it
with `npx prettier --write "src/4-model/*.js"`. The names inside what is saved (`S.n`, a tap's `p` and `n`, the card
table's `ph`, `cnt`, `st`) stay short, because they are kept on every device: the top of each file says what they mean.

| File | What it holds |
| --- | --- |
| `card-rules.js` | Digital cards: what a card is worth, whose turn it is, who counts next. |
| `guide-rules.js` | The guide: which side can score in each step, and a count that was stepped past with no points. |
| `hand-points.js` | Points in a hand or a crib. |
| `pegging-points.js` | Points for a card as it is played, in digital cards. |
| `players.js` | Who is playing: names, sides and teams. |
| `score.js` | The game as it stands, worked out from the list of taps: scores, pegs, hand, step, dealer, winner. |
| `scorecard.js` | The story of a game for the scorecard: points by hand, where they came from, streaks, comebacks and the lead. |
| `settings.js` | What the saved settings mean, with a safe answer when one is missing or not known. |
