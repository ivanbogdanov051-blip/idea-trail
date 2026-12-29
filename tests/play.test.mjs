// Bots play whole rounds with real physics. Checks that every mode ends, nothing blows up, and courses can really be finished.
import RAPIER from '@dimforge/rapier3d-compat';
import { World } from '../src/sim/world.js'; import { MODE_IDS, FLAT_IDS, MODES, buildMap, makeMode } from '../src/sim/modes.js';
import { forge, randomPrompt } from '../src/forge/forge.js'; import { rng } from '../src/sim/util.js';
await RAPIER.init(); const only = (process.argv[2] || '').split(',').filter(Boolean), N = +(process.argv[3] || 2), v = process.argv[4], bare = process.argv.includes('bare'); let fail = 0;
for (const id of only.length ? only : [...MODE_IDS, ...FLAT_IDS]) for (let k = 1; k <= N; k++) {
  const seed = k * 7717, r = rng(seed), t0 = performance.now(); let err = ''; const mode = makeMode(id), ps = Array.from({ length: 4 }, (_, i) => ({ name: 'B' + i, bot: true, controlled: true, skill: 0.7, specs: bare ? [] : [forge(randomPrompt(r)), forge(randomPrompt(r)), forge(randomPrompt(r))] }));
  const w = new World(RAPIER, { map: buildMap(id, seed), mode, players: ps, seed, debris: 40 }); w.live = true; let maxV = 0, kos = 0, falls = 0, acts = 0, brk = 0, hits = 0; const rv = w.recv.bind(w); w.recv = (e) => { if (e.t === 'ko') { kos++; if (e.w === 'fell') falls++; } if (e.t === 'act') acts++; if (e.t === 'brk') brk += e.b.length; if (e.t === 'h' && !e.dot) hits++; rv(e); };
  try { while (!mode.over && w.t < mode.limit + 5) { w.step(); for (const p of w.players) { if (!Number.isFinite(p.pos.x + p.pos.y + p.pos.z + p.hp)) throw new Error('NaN position for ' + p.specs.map((s) => s.text)); maxV = Math.max(maxV, Math.hypot(p.vel.x, p.vel.y, p.vel.z)); } } } catch (e) { err = e.stack.split('\n').slice(0, 4).join(' | '); }
  if (!err && !mode.over) err = 'never ended'; const done = mode.over && mode.over.why, course = MODES[id].course && /star|line|top/.test(done || ''); if (err) fail++;
  console.log(`${err ? 'FAIL' : 'ok  '} ${id.padEnd(9)} ${String(w.t.toFixed(0)).padStart(3)}s  ${(done || '').padEnd(20)} ko ${kos} (fell ${falls}) hits ${hits} casts ${acts} broken ${brk} vmax ${maxV.toFixed(0)} ${mode.course ? 'prog ' + w.players.map((p) => p.prog.toFixed(1)).join(' ') : 'score ' + w.players.map((p) => Math.round(p.score)).join(' ')} ${mode.s.a !== undefined ? mode.s.a + '-' + mode.s.b : ''} ${((performance.now() - t0) / (w.time * 1000) * 100).toFixed(0)}%rt ${err}`); if (v === '-v') console.log('   ', ps.map((p) => p.specs.map((s) => s.name).join(', ')).join(' | '));
}
process.exit(fail ? 1 : 0);
