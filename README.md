# Midnight Forge

A 3D online party brawler for the browser. Everyone sees the next game, gets two minutes to describe an ability in plain words, then plays it out on a breakable winter map. Each round adds one more ability. First to three round wins takes the match.

## Play

Open `index.html`. It is one file with everything inside, so a double-click works.

To play online with friends, host that one file anywhere that serves static files over https (GitHub Pages, Netlify, Cloudflare Pages, itch.io) and share the link. There is no server to run and no code to type:

- **Find a lobby** starts when 4 players are in. Anyone waiting can press "Start now with bots".
- **Duel** starts when 2 players are in.
- **2D platformer** is the same game seen from the side, online for up to 4 or against bots.
- **Play with bots** starts right away and works offline.

- **Free for all** drops you into one giant map that never closes. Join and leave whenever you like; bots fill the empty places, and every knockout lets you make one more ability. When you fall you lose every ability you made and keep only your starting one.

Matchmaking uses the free public PeerJS service. Players then connect directly to each other. A few strict networks (some offices and mobile carriers) block direct connections; those players can't join online without a TURN relay, which you can add in `src/main.js` with `setPeerOptions({ config: { iceServers: [...] } })`.

Add `?room=anything` to the link to keep a group of friends in their own lobbies.

## Languages

English, Russian, Spanish and Arabic. The game starts in the language of the browser. Change it at any time on the first screen or in the pause, also in the middle of an online match; everyone sees their own language. Abilities can be typed in all four, for example `огненный меч`, `espada de fuego` or `سيف نار`.

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD or arrows | Left thumb |
| Look and aim | Mouse | Right thumb |
| Jump | Space | Jump |
| Punch | Left click | Hit |
| Block | Shift, Z or middle click | Block |
| Starting ability | Q | Round button |
| First person on or off | T | The eye button |
| Your abilities | E or right click, then R, F, C, V, G (or 2 to 7) | Round buttons |

A gamepad also works.

Blocking stops most of the damage from the front and slowly wears your guard down. Raise it just before a hit lands and it is a perfect block: no damage, and whoever swung at you is stunned. A guard that runs out breaks and leaves you open for a moment.

## 2D platformer

Everyone runs, jumps and fights on one flat sheet, with the same forge, the same powers and the same breakable maps. A match draws from seven games: Side dash (an obstacle course), Sky brawl, Gift hop, Hold the peak, Crown chase, Rocket tag and Frost tower (climb before the cold water reaches you). They are played on five kinds of map that are built anew every time.

| | Keyboard and mouse | Touch |
|---|---|---|
| Walk | A and D or the left and right arrows | Left thumb |
| Jump, and again in the air | Space, W or up | Jump |
| Drop through a plank | S or down | Pull the stick down |
| Jump off a wall | Push against it and jump | The same |
| Aim | The mouse pointer | Drag on the right or on an ability button. Without that it aims at the nearest rival ahead |

A short tap is a small hop. Everything else is the same as in 3D.

## Your look

**Change your look** on the first screen: hats, faces, clothes, back items, body shapes, dances and four colours.

## Starting ability

On the ability screen you choose one of five abilities to start with. You keep it on top of the ones you write yourself.

- **Bridge** builds a wooden bridge in front of you, with a short recharge.
- **Dash** is a quick burst forward.
- **Leap** is a high jump forward.
- **Charge hit** is one strong blow. Hold the button to charge it.
- **Blink** puts you behind the nearest enemy.

## The attack forge

It reads about 13,000 words and combines them: weapons, creatures, vehicles, elements, moves, sizes, counts and triggers. The ability menu also has 2,240 ready-made ideas to search, filter by theme and tap to use (`src/forge/ideas.js`, `src/forge/more-ideas.js` and `src/forge/feat-ideas.js`).

On top of that there are more than 5,300 named pieces in `src/forge/pack/`: 831 elements (own colours, status and trait), 689 builds (own blueprint), 810 kinds of destruction (pattern, tool and where the rubble flies), 400 spells (flight path and ending), 463 projectiles (how they fly, what they are and how they end), 457 attacks (several strikes in a row and a finish), 870 moves (path, body turn and hit) and 783 ways to travel (how you move, what you ride and what is extra good about it). Every name works inside any sentence, such as `wyvern flame sword` or `gainer kick then piano drop`, and the Browse button on the forge screen lists them all. A test checks that no two are the same.

Some things to try: `punch barrage`, `fire arrow barrage`, `ice spike cage`, `lava spikes under them`, `fire and ice beam`, `elemental explosion`, `ice punch then hammer smash`. Hitting someone who already carries one element with another sets off a reaction: ice then fire melts, ice then a heavy hit shatters, water then lightning electrocutes, fire then wind makes a firestorm.

**Hits that set something off.** `sword that spawns lightning on hit`, `every punch drops an anvil on them`, `arrow that builds a cage on hit`, `when I block teleport behind them`.

**Change every hit or every block.** `every hit can be charged`, `every hit lands twice`, `every third hit is a critical hit`, `long arms`, `fast hands`, `every block is a parry` (blocked damage goes back to whoever swung), `block from every side`, `unbreakable guard`. They are always on and mix with anything else: `every hit can be charged and fire sword`.

**Big moves.** `throw 3 banana peels`, `orbital beam`, `a super fast car crashes from the sky`, `a police car speeds in from outside the map`, `drive the enemy` (you steer them; they mash jump to shake you off), `grab an enemy and throw them`, `rip out a piece of the map and throw it`, or `break a piece of the map and place or throw it`: tap to place, hold to throw.

**Vehicles and creatures** have moving parts: wheels steer and spin, tank turrets turn, propellers and rotors spin, animals walk, run, bite and flap. `summon a tank` calls one in to fight for you, `drive a tank` lets you drive it.

**Building.** `ladder`, `ice bridge`, `build a stone tower`, `trap them in a gold cage`, `path in the sky`: 24 things to build in 11 materials. Walk into a ladder to climb it. Everything built can be smashed, and it falls apart by itself after a while.

**Travelling.** `jetpack`, `wings`, `hoverboard`, `zip line`, `portal`, `swing on a vine`, `hot air balloon`, `burrow underground`, `pogo stick`, `wall run`, `rewind time`: 28 different ways to get around. Press the button again to get off early, or write "always" to keep a weaker version on all the time.

**Flying.** `I can always fly`, `always wear wings`, `always have a jetpack`: tap jump in the air to take off, hold it to climb, look up or down to steer.

**Areas and traps.** `vortex that pulls everyone in`, `vortex that pushes them away`, `low gravity field`, `upside down gravity`, `bear trap`, `spike pit`, `trapdoor`.

**Ropes.** `throw a rope and climb it`: walk into the rope to grab it, push forward to climb, pull back to slide down, jump to let go.

**Colours.** `blue sword`, `pink fireball`, `red and gold hammer`, `rainbow tornado`. A colour only changes how the ability looks, never how strong it is.

- `dash with a fire trail`
- `drive an ice car always and freeze people touching it`
- `leap and create fireballs while I fly`
- `fire sword that gains charge while I hold, super hit when I release`
- `grappling hook that pulls me with a boost`
- `20 lightning spawn spell`

"Always" or "passive" makes it permanent, "hold" makes it charge, "toggle", "when I get hit" and "every 3 seconds" also work.

## Games

Races: Race, Parkour, Rising tide, Bridge rush, Grand prix, Sled run, Last one out, Outrun the avalanche, Wing race, Hook race, Breakthrough, Team race, Beacon dash, Broken river, Mystery travel, Rope climb, Gravity race, Power-up race, Snowball hill, Windy ridge, Sprint heats, There and back, Dragon race, Hoverboard race, Treasure hunt, Switch race.

Everything else: Fight, Team fight, King of the hill, Keep the crown, Hot rocket, Snowball football, Gift grab, Thin ice, Melting floors, Capture the flag, Frost tag, Power swap, Giant hunt, Snowball war, Blizzard, Demolition, and the open Free for all.

**Power-ups** appear on every map: hearts, swift boots, might, shields, wings, jetpacks, thunder, frost, a vortex, a mystery box with an extra ability and more. Walk into one to use it.

## The living world

Wooden things catch fire from fire attacks, the flames spread to the next plank and they burn through, then grow back like everything else. Water, ice and snow put fires out. People thrown hard into a wall get hurt and can break it. Feet leave prints in the snow, breath shows in the cold, gusts push the falling snow, and now and then a snow squall closes in. Everyone in a game sees the same weather. The code is in `src/sim/alive.js` and `src/view/alive-view.js`.

## IU Arena

`arena/index.html` is the same game packed for IU Arena: it saves through IU storage and plays online through IU rooms instead of PeerJS, and nothing is loaded from other sites. `npm run build` makes it together with `index.html`, and `npm run test:arena` checks it (needs `npx playwright-core install chromium` once). Names are the players' IU nicknames there, and `?room=` links only work on the website. The release steps are in `CLAUDE.md`.

## Build and test

```
npm install
npm run build     # writes index.html and arena/
npm test          # forge words, all 2,240 ideas, all 5,300 pack items, every way to travel, leap heights, barrages and combos, on-hit effects, blocking and building, walking after every ability, every map beatable, power-ups, areas and traps, flying, fire and walls, the free for all, full bot matches
```

`tests/dev/` has tools that need Chrome: screenshots, frame timing, memory, and a real two-browser online test (`node tests/dev/online.mjs duo 2`).
