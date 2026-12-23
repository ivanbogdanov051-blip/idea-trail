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
| Abilities | Q or right click, then E, R, F, C, V (or 1 to 6) | Round buttons |

A gamepad also works.

## The attack forge

It reads about 7,200 words and combines them: weapons, creatures, vehicles, elements, moves, sizes, counts and triggers. The ability menu also has 1,150 ready-made ideas to search, filter by theme and tap to use (`src/forge/ideas.js`).

Some things to try: `punch barrage`, `fire arrow barrage`, `ice spike cage`, `lava spikes under them`, `fire and ice beam`, `elemental explosion`, `ice punch then hammer smash`. Hitting someone who already carries one element with another sets off a reaction: ice then fire melts, ice then a heavy hit shatters, water then lightning electrocutes, fire then wind makes a firestorm.

- `dash with a fire trail`
- `drive an ice car always and freeze people touching it`
- `leap and create fireballs while I fly`
- `fire sword that gains charge while I hold, super hit when I release`
- `grappling hook that pulls me with a boost`
- `20 lightning spawn spell`

"Always" or "passive" makes it permanent, "hold" makes it charge, "toggle", "when I get hit" and "every 3 seconds" also work.

## Games

Fight, Team fight, King of the hill, Race, Parkour, Rising tide, Keep the crown, Hot rocket, Snowball football, Gift grab, Thin ice, Melting floors.

## Build and test

```
npm install
npm run build     # writes index.html
npm test          # forge words, all 1,150 ideas, leap heights, barrages and combos, walking after every ability, every map beatable, full bot matches
```

`tests/dev/` has tools that need Chrome: screenshots, frame timing, memory, and a real two-browser online test (`node tests/dev/online.mjs duo 2`).
