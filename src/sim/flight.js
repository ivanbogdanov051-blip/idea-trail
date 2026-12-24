// Flight that never runs out. An always-on "fly", jetpack, wings, balloon, hoverboard or flying mount works here, on the flyer's own machine:
// tap or hold jump in the air to take off, hold it to climb, look up or down while moving to steer, hold block to sink, touch the ground to land.
import { V, clamp, damp, fwd } from './util.js';
import { G } from './groups.js';
const DOWN = { x: 0, y: -1, z: 0 }, f1 = V();
const floor = (w, x, y, z, len) => { const h = w.ray({ x, y, z }, DOWN, len, G.qStatic); return h ? y - h.d : null; };

/** sp: how much faster than running. say: what the ability card tells you. pose: how the body hangs. */
export const FLY = {
  fly: { sp: 1.65, noun: 'Flight', say: 'you can always fly. Hold jump to climb, look up or down to steer, hold block to sink' },
  jetpack: { sp: 1.45, noun: 'Jetpack', say: 'you always wear a jetpack. Hold jump to climb, its fuel comes back on the ground' },
  glide: { sp: 1.4, noun: 'Wings', say: 'you always have wings. Tap jump in the air to flap up, hold it to glide' },
  balloon: { sp: 0.95, noun: 'Balloon', say: 'you always have balloons. Hold jump to float up' },
  cyclone: { sp: 1.4, noun: 'Cyclone', say: 'you always ride on top of a tornado' },
  board: { sp: 1.6, noun: 'Hoverboard', say: 'you always ride a hoverboard that floats over gaps' },
};
const ORDER = ['cyclone', 'board', 'fly', 'jetpack', 'glide', 'balloon'], HOVER = new Set(['cyclone', 'board']);
/** Which kind of flight this player has right now, if any. */
export function flierOf(p) { const t = p.w.time; if (p.perk) for (const id of ORDER) if (p.perk[id] > t) return id; return p.mount && p.mount.fly ? 'mount' : null; }
export const inFlight = (p) => !!p.flyM;
/** In games about staying up or staying alive nobody can hang in the air for good. */
const REST = 6;
export function flightSpeed(p) { const m = p.flyM; if (!m) return HOVER.has(flierOf(p)) ? FLY[flierOf(p)].sp : 1; if (m.tid === 'mount') return 1.1; return FLY[m.tid].sp * (p.w.mode && p.w.mode.course ? 0.75 : 1); }
const pose = (p, id, name) => { if (!p.flyM || p.flyM.tid !== id) p.flyM = { tid: id, pose: name, perk: 1 }; p.flyM.pose = name; };
/** Up and down from where you look. Looking a little down is normal for the camera, so that means level flight. */
export function pitchLift(p, ix, iz, il, sp) { if (il < 0.2) return 0; const a = p.aimPitch, lo = p.fpv ? -0.12 : -0.42, q = a > 0.1 ? a - 0.1 : a < lo ? a - lo : 0; if (!q) return 0; f1.copy(fwd(p.aimYaw)); return clamp(q * 1.25, -1, 1) * sp * Math.max(0, (f1.x * ix + f1.z * iz) / il); }

/** One step of flight. Returns the gravity to use. */
export function flight(p, I, ix, iz, il, dt, grav, rooted) {
  const w = p.w, id = flierOf(p); if (p.ground) p.flyT = Math.max(0, (p.flyT || 0) - dt * 6); if (!id || p.mv || p.lad || p.climb || p.rope || p.kbT > 0.1 || p.held || p.drv) { p.flyM = null; return grav; }
  const top = (w.map.bounds.maxY || 12) + 16, free = !(w.mode && (w.mode.lives || w.mode.course || w.mode.id === 'sumo' || w.mode.id === 'melt')), hold = I.jump && !rooted, tap = p.jb > 0 && !rooted;
  if (HOVER.has(id)) { // these carry you all the time, a little above whatever is below
    const g0 = floor(w, p.pos.x, p.pos.y + 1, p.pos.z, 9), g1 = il > 0.2 ? floor(w, p.pos.x + ix * 1.1, p.pos.y + 1.5, p.pos.z + iz * 1.1, 5) : null, g = g0 === null ? g1 : g1 === null ? g0 : Math.max(g0, g1), h = id === 'board' ? 0.4 : 2.5; pose(p, id, id === 'board' ? 'stand' : 'spin'); p.ground = false; p.started = false; p.jg = Math.max(p.jg || 0, 0.04);
    if (p.hopT > 0) { p.hopT -= dt; p.vel.y -= 24 * dt; return 0; } if (tap && g !== null && p.pos.y - g < h + 0.9) { p.jb = 0; p.vel.y = 10.5; p.hopT = 0.5; w.fx.jump(p); return 0; }
    if (g !== null && g > w.map.killY) { p.gapT = 0; p.vel.y = damp(p.vel.y, clamp((g + h - p.pos.y) * 9, -12, 9), 13, dt); } else { p.gapT = (p.gapT || 0) + dt; p.vel.y = p.gapT < 3.2 ? damp(p.vel.y, -0.7, 5, dt) : p.vel.y - 14 * dt; } return 0;
  }
  if (p.ground && !(hold && p.flyM)) { p.flyM = null; p.fuel = Math.min(4.5, (p.fuel ?? 4.5) + dt * 4); return grav; }
  if (!p.flyM) { if (p.ground || !(tap && p.coy <= 0 || hold && p.vel.y < 6.5)) { if (id === 'glide' && p.vel.y < -9) return 0; return grav; } pose(p, id, ''); p.fuel ??= 4.5; if (tap) p.jb = 0; p.flapT = 0; if (id === 'glide' || id === 'fly') w.fx.jump(p); if (id === 'glide') p.vel.y = Math.max(p.vel.y, 8.5); }
  p.ground = false; if (hold) p.jg = Math.max(p.jg || 0, 0.06); const v = Math.hypot(p.vel.x, p.vel.z), high = p.pos.y > top;
  if (!free && (p.flyT = (p.flyT || 0) + dt) > REST) { if (!p.flyN) { p.flyN = 1; if (w.fx.note) w.fx.note(p, 'You need to touch the ground to fly on'); } p.started = false; p.vel.y = damp(p.vel.y, -5, 4, dt); return 0; } p.flyN = 0;
  let to = 0, k = 6; const sink = I.block ? -9 : 0;
  if (id === 'fly' || id === 'mount') { pose(p, id, id === 'mount' ? '' : v > 5 ? 'soar' : 'hang0'); to = hold ? 8.5 : sink || pitchLift(p, ix, iz, il, 12) + (il < 0.2 ? Math.sin(w.time * 2.4) * 0.3 : 0); }
  else if (id === 'jetpack') { pose(p, id, 'hang0'); const on = hold && p.fuel > 0 && !(p.dry && p.fuel < 0.5); if (on) { p.dry = 0; p.fuel -= dt; to = 9.5; } else { if (hold) p.dry = 1; p.fuel = Math.min(4.5, p.fuel + dt * 0.55); to = sink || (hold ? -2 : -5); k = hold ? 4 : 1.6; } p.flyM.on = on; }
  else if (id === 'balloon') { pose(p, id, 'hang'); to = hold ? 4.6 : sink || -2; k = 3; }
  else { // wings: every tap is a flap, holding trades height for speed and back
    pose(p, id, 'soar'); p.flapT -= dt; if (tap && p.flapT <= 0 && !high) { p.jb = 0; p.flapT = 0.24; p.vel.y = Math.min(11, Math.max(p.vel.y, 0) + 8.8); p.flyM.flap = w.time; w.fx.jump(p); w.send({ t: 'jp', p: p.id }); }
    if (hold && p.flapT < -0.12 && p.vel.y < 1.5) { const a = clamp(p.aimPitch, -1, 0.8), L = p.fpv ? a : a < -0.42 ? a + 0.42 : Math.max(0, a - 0.05); p.gv = clamp((p.gv ?? 11) - Math.sin(L) * (L < 0 ? 16 : 10) * dt - ((p.gv ?? 11) - 11.5) * 0.25 * dt, 6, 24); const d = il > 0.2 ? f1.set(ix / il, 0, iz / il) : f1.copy(fwd(p.yaw)); p.vel.x = damp(p.vel.x, d.x * p.gv, 3.5, dt); p.vel.z = damp(p.vel.z, d.z * p.gv, 3.5, dt); to = -1.4 + Math.sin(L) * p.gv * (L > 0 ? (p.gv > 8 ? 0.55 : 0) : 0.9); k = 5; }
    else { p.gv = Math.max(9, v); if (p.vel.y > -8) { p.started = false; p.vel.y -= (I.block ? 30 : 15) * dt; return 0; } to = I.block ? -20 : -8; }
  }
  if (high && to > 0) to = 0; p.started = false; p.vel.y = damp(p.vel.y, to, k, dt); return 0;
}
