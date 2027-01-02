# 5 Parts: draw one thing each

- **Reads:** The model and the tables.
- **Writes:** A drawing: the board, the scenery, a card, the scorecard.
- **Checked by:** The `boards` and `opens` groups, and `tools/screens.py` for anything that should not change.

A part saves nothing. In workbook terms: graph setup, one chart each.

Every file here is readable: full names and a comment for each step. The long lines that remain are drawings written
as text. After a change, format with `npx prettier --write "src/5-parts/*.js"`.

| File | What it holds |
| --- | --- |
| `0-colours.js` | Colour sums: mixing, brightness, and the greys of the track. |
| `0-helpers.js` | Finding a thing on the page by its name, and making text safe to show. |
| `brushes.js` | The small shapes every scene, piece and edging is drawn with. |
| `edging.js` | What runs along the edge of the track, one row per theme that has any. The Menu can turn it off. |
| `scene-pieces.js` | The pieces a scene is made of: a tent, a sailboat, a mug. |
| `scenes-whole.js` | Scenes that are one picture and draw themselves for any shape: race day, the lake at dawn, balloons, reef. |
| `scenes.js` | The scenes, one per theme, under the theme's name: its background, and which pieces are in it. |
| `stage.js` | Puts a scene's pieces where there is room, on any screen and around the play panel. |
| `theme-pegs.js` | The pegs that belong to a theme, one drawing each. |
| `board.js` | The board: the track, its holes, the pegs on it and how they move. Classic first, then loop and hill. |
| `cards.js` | A playing card: face up, face down, and the small ones in a seat's header. |
| `celebrations.js` | Banners, flying points, puffs, the counting-up score, the shake, confetti. The points of a hand, large on every seat when the hand is over, and then, with real cards and the guide off, who deals, in amber on the dealer's own place. The points of a card played, large over the seat of the player who made them, for a moment. |
| `menu-pictures.js` | The Menu's pictures drawn from the real things: each board's own track, the play area, the skunk and the pacer. |
| `pegs.js` | What a peg looks like: plain, with a shape, the arcade monster, the pacer. |
| `race-view.js` | The race view that takes the place of the board. |
| `scenery.js` | What is behind the track: the backdrop, the pictures placed on it, the finish mark. |
| `scorecard.js` | The scorecard: the race, points by hand, where the points came from. |
| `skunk.js` | The skunk: its drawing, its waves and its warnings. |
| `trophy.js` | The trophy for the winner, at the end of a game. |
