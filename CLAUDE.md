# Working on Midnight Forge

One game, two builds from the same source in `src/`. Never copy the game or edit a built file by hand.

| | Website | IU Arena |
|---|---|---|
| File | `index.html` (one file) | `arena/index.html` with `style.css`, `game.js`, `fonts/` |
| Saving | `src/platform.js`, browser storage | `src/platform-iu.js`, `IUArena.storage`, key `progress.v1` |
| Online | `src/net/net.js`, PeerJS | `src/net/net-iu.js`, IU rooms |
| Names | typed | picked from a ready-made list, because strangers see them |

The 2D platformer lives in `src/sim/flat.js` (maps, games, moves); `world.flat` tells the rest of the code that everyone stays on the plane z = 0. Its games are in `FLAT_IDS`, not in `MODE_IDS`.

`build.mjs` swaps those files. Both `net` files must keep the same methods and events.

## Every release

1. Read https://iuarena.org/students/studio/guide/v1/ru.md again (no login needed) and compare its version with the last one checked: `IU Arena · v1 · 666fc50923491973`.
2. `npm run build` writes both builds. A push alone builds nothing, so without this step the old game stays in both places.
3. `npm test`, then `npm run test:arena`.
4. Commit `src/`, `index.html` and `arena/` together. `git fetch origin`, then `git push origin HEAD:refs/heads/main`. Never force.
5. `git rev-parse HEAD` must equal `git ls-remote origin refs/heads/main`.

GitHub Pages shows the new website a minute or two after the push. IU Arena reads the repository when its owner sends the game for checking there.

## Rules for the Arena build

- No fetch, WebSocket, WebRTC, workers, iframes, eval, browser storage, outside addresses or `url(` in the script. `npm run test:arena` checks this. Remove the cause, never rename a call to hide it.
- Names for strangers come from the list only. Text that players type never reaches another screen: only names made of known words do.
- Children play it: no insults, gambling, alcohol, drugs or realistic cruelty in words, ideas and pictures.
- Players decide the results among themselves (the host runs the match). There are no coins, records or prizes. If any are added they need a server rule from IU.
- `tests/arena/parity.mjs` compares the Arena files with the present `index.html`. `ORIG=8e0b774` compares with the game from before the Arena version.
- `tests/arena/stand.mjs` is a local imitation of IU Arena written from the guide. Say so whenever you report its results.
