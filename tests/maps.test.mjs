// Proves every map of every mode is beatable: builds many seeds and checks reachability with running and jumping only.
import RAPIER from '@dimforge/rapier3d-compat';
import { World } from '../src/sim/world.js'; import { MODE_IDS, FLAT_IDS, buildMap } from '../src/sim/modes.js'; import { verify } from '../src/sim/maps.js';
await RAPIER.init(); const only = process.argv[2]?.split(','), N = +(process.argv[3] || 25); let fail = 0, tot = 0;
for (const id of only && only[0] ? only : [...MODE_IDS, ...FLAT_IDS]) { let bad = 0, ex = '', bl = 0, nn = 0; const t0 = performance.now(); for (let s = 1; s <= N; s++) { const w = new World(RAPIER, { map: buildMap(id, s * 7717), players: [], seed: s }); const e = verify(w); bl = Math.max(bl, w.blocks.length); nn = Math.max(nn, w.nav.nodes.length); tot++; if (e.length) { bad++; ex ||= `seed ${s * 7717}: ${e.slice(0, 3).join('; ')}`; } w.free(); } fail += bad; console.log(`${bad ? 'FAIL' : 'ok  '} ${id.padEnd(10)} ${N - bad}/${N} beatable  blocks ${bl}  nodes ${nn}  ${((performance.now() - t0) / N).toFixed(0)} ms/map ${ex}`); }
process.exit(fail ? 1 : 0);
