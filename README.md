# Midnight Forge

A 3D online party brawler for the browser. Everyone sees the next game, gets two minutes to describe an ability in plain words, then plays it out on a breakable winter map. Each round adds one more ability. First to three round wins takes the match.

## Play

Open `index.html`. It is one file with everything inside, so a double-click works.

To play online with friends, host that one file anywhere that serves static files over https (GitHub Pages, Netlify, Cloudflare Pages, itch.io) and share the link. There is no server to run and no code to type:

- **Find a lobby** starts when 4 players are in. Anyone waiting can press "Start now with bots".
- **Duel** starts when 2 players are in.
- **Play with bots** starts right away and works offline.

Matchmaking uses the free public PeerJS service. Players then connect directly to each other. A few strict networks (some offices and mobile carriers) block direct connections; those players can't join online without a TURN relay, which you can add in `src/main.js` with `setPeerOptions({ config: { iceServers: [...] } })`.

Add `?room=anything` to the link to keep a group of friends in their own lobbies.

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD or arrows | Left thumb |
| Look and aim | Mouse | Right thumb |
| Jump | Space | Jump |
| Punch | Left click | Hit |
| Block | Shift, Z or middle click | Block |
| Abilities | Q or right click, then E, R, F, C, V (or 1 to 6) | Round buttons |

A gamepad also works.

Blocking stops most of the damage from the front and slowly wears your guard down. Raise it just before a hit lands and it is a perfect block: no damage, and whoever swung at you is stunned. A guard that runs out breaks and leaves you open for a moment.

## The attack forge

It reads about 10,000 words and combines them: weapons, creatures, vehicles, elements, moves, sizes, counts and triggers. The ability menu also has 2,150 ready-made ideas to search, filter by theme and tap to use (`src/forge/ideas.js` and `src/forge/more-ideas.js`).

On top of that there are 2,300 named pieces in `src/forge/pack/`: 400 elements (own colours, status and trait), 400 builds (own blueprint), 400 kinds of destruction (pattern, tool and where the rubble flies), 400 spells (flight path and ending), 400 moves (path, body turn and hit) and 300 ways to travel (how you move, what you ride and what is extra good about it). Every name works inside any sentence, such as `wyvern flame sword` or `gainer kick then piano drop`, and the Browse button on the forge screen lists them all. A test checks that no two are the same.

Some things to try: `punch barrage`, `fire arrow barrage`, `ice spike cage`, `lava spikes under them`, `fire and ice beam`, `elemental explosion`, `ice punch then hammer smash`. Hitting someone who already carries one element with another sets off a reaction: ice then fire melts, ice then a heavy hit shatters, water then lightning electrocutes, fire then wind makes a firestorm.

**Hits that set something off.** `sword that spawns lightning on hit`, `every punch drops an anvil on them`, `arrow that builds a cage on hit`, `when I block teleport behind them`.

**Building.** `ladder`, `ice bridge`, `build a stone tower`, `trap them in a gold cage`, `path in the sky`: 24 things to build in 11 materials. Walk into a ladder to climb it. Everything built can be smashed, and it falls apart by itself after a while.

**Travelling.** `jetpack`, `wings`, `hoverboard`, `zip line`, `portal`, `swing on a vine`, `hot air balloon`, `burrow underground`, `pogo stick`, `wall run`, `rewind time`: 28 different ways to get around. Press the button again to get off early, or write "always" to keep a weaker version on all the time.

**Colours.** `blue sword`, `pink fireball`, `red and gold hammer`, `rainbow tornado`. A colour only changes how the ability looks, never how strong it is.

- `dash with a fire trail`
- `drive an ice car always and freeze people touching it`
- `leap and create fireballs while I fly`
- `fire sword that gains charge while I hold, super hit when I release`
- `grappling hook that pulls me with a boost`
- `20 lightning spawn spell`

"Always" or "passive" makes it permanent, "hold" makes it charge, "toggle", "when I get hit" and "every 3 seconds" also work.

## Games

Races: Race, Parkour, Rising tide, Bridge rush, Grand prix, Sled run, Last one out, Outrun the avalanche, Wing race, Hook race, Breakthrough, Team race, Beacon dash, Broken river, Mystery travel.

Everything else: Fight, Team fight, King of the hill, Keep the crown, Hot rocket, Snowball football, Gift grab, Thin ice, Melting floors, Capture the flag, Frost tag, Power swap, Giant hunt, Snowball war, Blizzard, Demolition.

## Build and test

```
npm install
npm run build     # writes index.html
npm test          # forge words, all 2,150 ideas, all 2,300 pack items, every way to travel, leap heights, barrages and combos, on-hit effects, blocking and building, walking after every ability, every map beatable, full bot matches
```

`tests/dev/` has tools that need Chrome: screenshots, frame timing, memory, and a real two-browser online test (`node tests/dev/online.mjs duo 2`).
