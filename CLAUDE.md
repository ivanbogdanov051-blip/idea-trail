# Working on Midnight Forge

One game, two builds from the same source in `src/`. Never copy the game or edit a built file by hand.

| | Website | IU Arena |
|---|---|---|
| File | `index.html` (one file) | `arena/index.html` with `style.css`, `game.js`, `fonts/` |
| Saving | `src/platform.js`, browser storage | `src/platform-iu.js`, `IUArena.storage`, key `progress.v1` |
| Online | `src/net/net.js`, PeerJS | `src/net/net-iu.js`, IU rooms |
| Names | typed | the player's IU nickname (`IUArena.playerName`, `room.players[].playerName`); a ready-made list only without IU |

The 2D platformer lives in `src/sim/flat.js` (maps, games, moves); `world.flat` tells the rest of the code that everyone stays on the plane z = 0. Its games are in `FLAT_IDS`, not in `MODE_IDS`.

**Languages** (`src/i18n/`): English, Russian, Spanish, Arabic. The code is written in English; `index.js` looks up everything that appears on the page and shows it in the chosen language, so nothing else has to know about languages. A new text needs a row in `screens.js` (or `games.js`, `help.js`); `tests/i18n.test.mjs` fails if it is missing. Names of abilities go through `abilityName`, names of people through `raw`. Typed text is turned into the forge's English by `read.js`, and only that travels to other players. `node tests/dev/langs.mjs out` plays all four languages and takes pictures.

**Demo for videos** (`src/demo.js`, Arena build only): runs instead of the game when `IUArenaRecording` is true before the start. Scenes, beats and `IU-VIDEO.md` must say the same. `src/chance.js` has to stay the first import of `main.js`: it fixes `Math.random` while filming, so two runs give the same pictures. `node tests/dev/demo.mjs out 15 ru` takes pictures.

`build.mjs` swaps those files. Both `net` files must keep the same methods and events.

## Every release

1. Read https://iuarena.org/students/studio/guide/v1/ru.md again (no login needed) and compare its version with the last one checked: `IU Arena · v1 · 4e809952f68f6c21`.
2. `npm run build` writes both builds. A push alone builds nothing, so without this step the old game stays in both places.
3. `npm test`, then `npm run test:arena`. (`npm run release` does steps 2 and 3 in one go. It does not push.)
4. Commit `src/`, `index.html` and `arena/` together. `git fetch origin`, then `git push origin HEAD:refs/heads/main`. Never force.
5. `git rev-parse HEAD` must equal `git ls-remote origin refs/heads/main`.

GitHub Pages shows the new website a minute or two after the push. IU Arena reads the repository when its owner sends the game for checking there.

## Rules for the Arena build

- No fetch, WebSocket, WebRTC, workers, iframes, eval, browser storage, outside addresses or `url(` in the script. `npm run test:arena` checks this. Remove the cause, never rename a call to hide it.
- The Arena script never looks at the page address and never reloads: a new match resets the state inside the game. Test settings (`?mode=`, `?quick=`) come from `platform.options()` and work only on the website; tests set them with `app.options.set(...)`. `build.mjs` also cuts four unused lines out of the libraries, each with its reason, and stops if a library update changes them.
- Strangers see only the nicknames IU gives, or names from the list. Nicknames are shown as text, never used as a key or as HTML. Text that players type never reaches another screen: only names made of known words do.
- Children play it: no insults, gambling, alcohol, drugs or realistic cruelty in words, ideas and pictures.
- Players decide the results among themselves (the host runs the match). There are no coins, records or prizes. If any are added they need a server rule from IU.
- `tests/arena/parity.mjs` compares the Arena files with the present `index.html`. `ORIG=8e0b774` compares with the game from before the Arena version.
- `tests/arena/stand.mjs` is a local imitation of IU Arena written from the guide. Say so whenever you report its results.
