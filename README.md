# Cribbage Scorer

A cribbage board and scorekeeper to use with a real deck of cards, for 2, 3 or 4 players (4 play as two teams). Open it on a phone and set it between the players.

**Play it:** https://bh-automates.github.io/CribbageScorer/

## What it does

- A 121-hole board with two leapfrogging pegs per player, skunk lines and a marker showing whose crib it is.
- Quick buttons for small scores, and a pad for the rest (6+, or 4+ with three players). Type the number or add it up with 15, Pair, Run, Flush and Jack. "Enter your cards" on it is the hand counter: tap the cards and the starter, and it adds up the points and shows why. Around the table the pad opens turned to the player who asked for it.
- No deck at hand? The app can deal digital cards on the same device, and checks each count after you make it.
- 28 themes, each with its own scenery, board color and pegs.
- Muggins is a choice in the Menu, and so is whether muggins can win the game.
- A step-by-step guide through each hand (deal, crib, starter, play, counting), with the rules one tap away. Turn it off in the Menu once you know the flow.
- Undo, full screen, dark mode by default, background colors and a board shade slider.
- A scorecard for every game: the race to 121, points by hand, where the points came from, best hand and streaks.

## Good to know

- Games, names and colors are saved on the device you play on. Each phone keeps its own games; nothing is sent anywhere.
- To make it feel like an app, open the link and choose **Add to Home Screen** (iPhone: Share button; Android: browser menu).
- The lettering is Zilla Slab by Typotheque for Mozilla, under the SIL Open Font License. It comes with the page.

## Files

- `index.html` is the whole app as it is served. It is built from `src/` by `python3 build.py --publish`. Change `src/`, never `index.html`. Push to `main`, and the live page updates in a minute or two.
- `src/` holds the code in stage folders: tables, model, parts, pages, shell.
- `tools/check.py` runs the saved checks in a real browser with made-up games: `python3 tools/check.py`. GitHub runs them after every push.
- `AGENTS.md` is the map: where each part of the app is, and the commands. `docs/` holds the review of 28 December 2026.
