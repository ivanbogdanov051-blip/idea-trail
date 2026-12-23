// Moves that should lift you really do: measures the height each one reaches from a standing start and from a run.
import RAPIER from '@dimforge/rapier3d-compat';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/maps.js'; import { forgeMode } from '../src/sim/modes.js'; import { forge } from '../src/forge/forge.js';
await RAPIER.init(); let fail = 0;
function rise(text, { run = 0, hold = 2, air = 0, secs = 3 } = {}) {
  const w = new World(RAPIER, { map: MAPS.range(1), mode: forgeMode(), players: [{ name: 'A', controlled: 1, specs: text ? [forge(text)] : [] }, { name: 'B', controlled: 1, specs: [] }], seed: 1, nav: false }); w.sandbox = true;
  const p = w.players[0], y0 = 0.05; p.spawnAt(p.pos.clone().set(0, y0, 6), Math.PI); w.players[1].spawnAt(p.pos.clone().set(9, y0, -9), 0); const s = w.step.bind(w); for (let i = 0; i < 40; i++) s(1 / 60);
  const base = p.pos.y; let top = 0, t = 0, down = 0; for (let i = 0; i < secs * 60; i++) { p.in.z = run ? -1 : 0; p.in.jump = air || !text ? i < 4 : false; p.in.ab = [i >= air && i < air + hold]; s(1 / 60); const h = p.pos.y - base; if (h > top) top = h; if (h > 0.3) t += 1 / 60; } const r = { top, t, z: p.pos.z - 6 }; w.free(); return r;
}
const jump = rise('').top; console.log(`plain jump ${jump.toFixed(2)} m`);
for (const [text, min, o] of [['leap', 2.2], ['leap', 2.2, { run: 1 }], ['leap', 3, { air: 20 }], ['super leap', 2.9], ['rocket jump', 2.9], ['backflip', 2.2], ['leap and create fire ball projectiles while I fly', 2.4], ['hold to charge a leap', 2.4, { hold: 60 }], ['leap with a fire sword slash', 2.2], ['ground pound', 1.1], ['fly', 2.2]]) {
  const r = rise(text, o), ok = r.top >= jump * min; if (!ok) fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}${o ? ' ' + JSON.stringify(o) : ''}: ${r.top.toFixed(2)} m high, ${r.t.toFixed(2)} s in the air, moved ${r.z.toFixed(1)} m`);
}
{ // teleporting behind someone lands at their back, facing them
  const w = new World(RAPIER, { map: MAPS.range(1), mode: forgeMode(), players: [{ name: 'A', controlled: 1, specs: [forge('teleport behind them and punch')] }, { name: 'B', controlled: 1, specs: [] }], seed: 1, nav: false }); w.sandbox = true; const [p, q] = w.players; p.spawnAt(p.pos.clone().set(0, 0.05, 6), Math.PI); q.spawnAt(p.pos.clone().set(0, 0.05, 0), 0); for (let i = 0; i < 130; i++) w.step(1 / 60);
  const hp = q.hp; p.in.ab = [true]; w.step(1 / 60); p.in.ab = [false]; w.step(1 / 60); const z = p.pos.z - q.pos.z; for (let i = 0; i < 40; i++) w.step(1 / 60); const ok = z < -1 && z > -2.6 && q.hp < hp; if (!ok) fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} teleport behind: ${z.toFixed(1)} m past them, health ${hp} to ${q.hp.toFixed(0)}`); w.free();
}
process.exit(fail ? 1 : 0);
