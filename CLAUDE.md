# Sokoban — project notes

Series game (Summing / FruitsNINE / SameGame / Lights Out / Rush Hour): keep
the bright series look, `logic.js` + tests, vanilla JS UI, localStorage keys
prefixed `sokoban.`, Apps Script leaderboard, PWA, GitHub Pages via Actions.

Rules that must not drift:

- Records rank by pushes, then time. Walking is displayed, never ranked.
  Par is the optimal push count.
- Puzzles are dealt only from `puzzles.js` (reverse-pull generated, A*
  optimal-push verified par bands: normal 8x8/3 boxes par 6-9, hard
  9x9/5 boxes par 12-15, each entry stores its optimal solution).
  Regenerate with `node tools/generate-puzzles.js`; never hand-edit the
  bank. `tests/puzzles.test.js` re-verifies every entry.
- Undo is unlimited (deadlocks are frequent); hint is 3 per game and is not
  consumed when the position is unsolvable.
- Apply moves to state immediately; CSS transitions must never block input
  or mode switches.
- Bump `CACHE` in `sw.js` in the same commit whenever a shell file
  (index.html, styles.css, config.js, logic.js, puzzles.js, game.js,
  manifest, icon) changes, or returning visitors keep the old shell. This
  includes deployment-config-only changes such as leaderboard URL injection.
- `config.js` ships with an empty `leaderboardApiUrl`; the real Apps Script
  URL goes in the `LEADERBOARD_API_URL` repository variable, never in git.
