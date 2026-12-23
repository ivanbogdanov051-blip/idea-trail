// After any ability has run its course you must be able to walk again: casts every idea on open ground, waits, then pushes the stick.
import RAPIER from '@dimforge/rapier3d-compat';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/maps.js'; import { forgeMode } from '../src/sim/modes.js'; import { forge } from '../src/forge/forge.js'; import { ALL_IDEAS } from '../src/forge/ideas.js';
await RAPIER.init(); let fail = 0; const [from = 0, to = 1e9] = process.argv.slice(2).map(Number), L = ALL_IDEAS.slice(from, to);
for (const text of L) {
  const s = forge(text), w = new World(RAPIER, { map: MAPS.range(1), mode: forgeMode(), players: [{ name: 'A', controlled: 1, specs: [s] }, { name: 'B', controlled: 1, specs: [] }], seed: 1, nav: false }), [p, q] = w.players; w.sandbox = true; p.spawnAt(p.pos.clone().set(0, 0.05, 5), Math.PI); q.spawnAt(p.pos.clone().set(0, 0.05, -1), 0);
  let best = 0; const T = Math.ceil(60 * 6); for (let i = 0; i < T; i++) { p.in.ab = [i > 30 && i < 40]; if (i === 200) p.in.punch = true; if (i === 210) p.in.punch = false; w.step(1 / 60); if (p.pos.y < -3) p.spawnAt(p.pos.clone().set(0, 0.05, 5), Math.PI); }
  p.in.ab = []; for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { if (p.rag) for (let i = 0; i < 180 && p.rag; i++) w.step(1 / 60); p.body.setTranslation({ x: 0, y: 1.1, z: 5 }, true); p.pos.set(0, 0.05, 5); const o = p.pos.clone(); p.in.x = x; p.in.z = z; let far = 0; for (let i = 0; i < 40; i++) { w.step(1 / 60); far = Math.max(far, Math.hypot(p.pos.x - o.x, p.pos.z - o.z)); } best = Math.max(best, far); p.in.x = p.in.z = 0; if (best > 2.4) break; }
  if (best <= 2.4) { fail++; console.log(`  STUCK ${text}: moved ${best.toFixed(1)} m, move ${p.mv && p.mv.type}, status ${Object.keys(p.st)}, climb ${!!p.climb}, mount ${!!p.mount}`); } w.free();
}
console.log(`walk after ability: ${L.length} tried, ${fail ? fail + ' STUCK' : 'all fine'}`); process.exit(fail ? 1 : 0);
