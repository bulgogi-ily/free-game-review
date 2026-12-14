# Free Game Review (desktop app)

A Mac app with two parts:

- **Game Review**: paste a chess.com or lichess link, or a PGN, and get a full move-by-move
  review. Moves are classified Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy,
  Mistake, Miss or Blunder, and you get accuracy scores, an evaluation graph and the best line
  wherever a better move existed. The engine is **Stockfish 19**, running on your own computer.
- **Openings**: 16 courses (8 for White, 8 for Black) with 74 lines. **Learn** steps through a
  line with an explanation for each move. **Practice** has you play your side from memory
  while the app plays the opponent. If you play something else, Stockfish tells you whether
  your move was fine too or a real mistake.

## Using it

Open **Free Game Review** from `~/Applications` (Launchpad or Spotlight work too).

| You paste | What happens |
| --- | --- |
| a lichess link (`lichess.org/abcd1234`) | fetched from lichess's export API |
| a chess.com link (`chess.com/game/live/…`) | found in the player's public game archive (enter your chess.com username once) |
| a PGN (chess.com: Share → PGN) | reviewed directly |
| a chess.com username | lists that player's recent games |

When you return to the app with a game link already copied, it offers to review that game.
Reviews are saved: reopening a game from **Recently reviewed** is instant.

Keyboard: ← → step through moves, ↑ ↓ jump to the start or end, `f` flips the board. In Learn
mode, ← → step through the line. In Practice, `h` gives a hint.

Only **finished** games can be reviewed. chess.com's public archive only contains finished
games, and a PGN whose result is `*` (still in progress) is refused, so the app can't be used
to get help during a game.

### Settings (gear icon)

- **Engine**: Stockfish 19 full NNUE (strongest, multi-threaded) or Lite (smaller, faster to load).
- **Depth**: Fast (depth 14), Standard (18) or Deep (22).
- **Threads**: how many CPU threads the engine may use.

## Development

```sh
npm install                 # Electron, the packager and Stockfish 19 (npm `stockfish@19.0.2`).
                            #   If `npm start` says Electron failed to install, run
                            #   node node_modules/electron/install.js
npm start                   # run from source
npm run validate -- 18      # check every opening line with Stockfish at depth 18
npm run package -- --install   # build dist/Free Game Review.app, sign it ad hoc, copy to ~/Applications
FGR_SELFTEST=/tmp/fgr npx electron .   # automated run-through in a hidden window, with screenshots
                                       #   (uses its own data folder)
```

The Stockfish files in `web/engine/` aren't in git (the full build is ~95 MB). `start`, `validate`
and `package` copy them from `node_modules/stockfish` first (`tools/copy-engine.mjs`).

Layout:

- `main.cjs`: the main process. It serves `web/` over a private `app://` scheme with the
  cross-origin isolation headers that multi-threaded Stockfish needs, and makes the HTTP
  requests to api.chess.com and lichess.org (only those two hosts).
- `web/`: the interface. `review-view.js` (home and review), `openings-view.js` (trainer),
  `analysis.js` (classification and accuracy), `engine.js` (Stockfish worker), `sources.js`
  (fetching games), `openings/courses.js` (the repertoire, plain SAN with `{comments}`).
- `web/engine/`: Stockfish 19 WebAssembly builds, copied from npm `stockfish@19.0.2`.
- `tools/validate-repertoire.mjs`: checks that the course moves are legal and that none of
  your moves gives away more than 7% winning chances.

To add or change an opening line, edit `web/openings/courses.js` and run `npm run validate`.

## Credits and licences

- Stockfish 19: GPL-3.0 (`web/engine/COPYING-stockfish.txt`); WebAssembly port by Nathan Rugg.
- chess.js (BSD-2), chessground (GPL-3.0).
- Opening names: lichess chess-openings (CC0).

This app is GPL-3.0. It is not affiliated with chess.com or lichess.
